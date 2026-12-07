// CI4 本体B-1 B1-T8（ブラウザ、読むだけ）：分析タブの欄「CI4（新しい評価）：shadow の記録（読むだけ）」を開き、表のセルの文字を CI4SH_API の記録から
// この道具が別に作った文字と照合する。写真（縦 390・320）を、(A) 記録あり（shadow のセーブで日を進めた）、(B) 記録なし（shadow のセーブ・日を進めない）、
// (C) legacy のセーブ で撮る。欄を開く・切りかえる前後で、ゲームの状態（G.state の JSON のハッシュ）が同じかを見る。合否は道具では付けず、数を書く。
// 日の進め方・写真の撮り方は ci4k_ui9.js（版2）と同じ（読みこみと1日ごとに Math.random の種を入れなおす。画面の縦を欄の中身に合わせて撮る）。
// node ci4_b1ui.js <html> <shadow のセーブ> <legacy のセーブ> <out.json> <写真のフォルダ> [日数=2]。書いた時刻はファイルの保存の時刻を見ること。
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const [file, shF, lgF, outF, dir, daysA] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true });
if (!file || !shF || !lgF || !outF) { console.error('usage: node ci4_b1ui.js <html> <shadowSave> <legacySave> <out.json> <shotDir> [days]'); process.exit(2); }
const DAYS = +(daysA || 2), R = { html: path.basename(file), days: DAYS, states: {} }; const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const INIT = () => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; /* 版2（本番の前の試し）：__TM_TEST を入れる（無いと __tmEval が無い） */ let x = 1; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; }; window.__reseed('boot61'); Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
(async () => {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const run = async (key, saveF, days) => {
    const st = { key, save: path.basename(saveF), days }; R.states[key] = st; put();
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const P = await ctx.newPage(); const errs = [];
    P.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 600))); P.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 400)); });
    await P.addInitScript(INIT);
    const save = JSON.parse(fs.readFileSync(saveF, 'utf8')), stJ = JSON.stringify(save.state || save);
    await P.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await P.waitForTimeout(1200);
    await P.evaluate(j => { window.__reseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, stJ); await P.waitForTimeout(300);
    for (let d = 0; d < days; d++) await P.evaluate(d => { const G = window.__game, N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; window.__reseed('day' + d); G.soloNextDay(); G.morningNotes = []; }, d);
    // 版3：日を進めたあと、捕手リードの記録の保存（ai1035Arc.g の st が 'saving'）が終わるまで待ってから測る（最大 15 秒。待った時間と残りを書く）。
    // 版2 では、この保存が hash0 のあとに終わって状態 A のハッシュが変わった（b1ui_hashprobe.js で、タブを開く各段の差は 0 と確かめた）
    st.arcWait = await P.evaluate(async () => { const t0 = performance.now(); const left = () => { const N = window.__game.state.npb, A = N && N.ai1035Arc, g = A && A.g; return g ? Object.values(g).filter(e => e && e.st === 'saving').length : 0; }; while (left() && performance.now() - t0 < 15000) await new Promise(r => setTimeout(r, 100)); return { ms: Math.round(performance.now() - t0), saving: left() }; });
    const W = ms => P.waitForTimeout(ms || 250);
    const hash = () => P.evaluate(() => { const s = JSON.stringify(window.__game.state); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16) + ':' + s.length; });
    const open = () => P.evaluate(async () => { const d0 = document.querySelector('#npb-ai-strategy'); if (d0) d0.remove(); const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; ev('finalCenter')(sc, ev('CUR_N')); await new Promise(r => setTimeout(r, 300)); });
    const card = t => P.evaluate(t => { const d = document.querySelector('#npb-ai-strategy'); const bb = [...d.querySelectorAll('.aicards button')].find(x => (x.querySelector('strong') || {}).textContent === t); if (bb) bb.click(); return !!bb; }, t);
    const src = v => P.evaluate(async v => { const bs = [...document.querySelectorAll('#npb-ai-strategy main>.zpl-src button')]; const bb = bs.find(x => x.dataset.v === v); if (bb) bb.click(); await new Promise(r => setTimeout(r, 300)); return !!bb; }, v);
    const expand = () => P.evaluate(async () => { const d = document.querySelector('#npb-ai-strategy details[data-ci4="vsh"]'); if (!d) return false; if (!d.open) d.querySelector('summary').click(); await new Promise(r => setTimeout(r, 400)); return d.open; });
    const shot = async (name, w) => { const h = await P.evaluate(() => { const d = document.querySelector('#npb-ai-strategy'), m = d.querySelector('main'); const v = d.querySelector('details[data-ci4="vsh"]'); if (v) v.scrollIntoView({ block: 'start' }); return Math.ceil(d.getBoundingClientRect().height - m.clientHeight + m.scrollHeight) + 4; });
      await P.setViewportSize({ width: w, height: Math.min(Math.max(h, 844), 16000) }); await W(300);
      const fit = await P.evaluate(w => { const d = document.querySelector('#npb-ai-strategy'), m = d.querySelector('main'); return { w, dialogW: Math.round(d.getBoundingClientRect().width * 10) / 10, docW: document.documentElement.scrollWidth, mainOverY: m.scrollHeight - m.clientHeight, mainOverX: m.scrollWidth - m.clientWidth }; }, w);
      (st.shotFit = st.shotFit || {})[name] = fit; put();
      // 欄だけの写真も撮る（全体の写真は縦に長いので、見やすい1枚を別に）
      await P.screenshot({ path: `${dir}/${name}_full.png`, fullPage: true });
      const el = await P.$('#npb-ai-strategy details[data-ci4="vsh"]'); if (el) await el.screenshot({ path: `${dir}/${name}_sec.png` });
      await P.setViewportSize({ width: w, height: 844 }); };
    // ページの中で：記録から、この道具が別に作る期待の文字と、画面の文字を比べる
    const check = () => P.evaluate(() => {
      const ev = window.__tmEval, G = window.__game, N = G.state.npb, A = ev('CI4SH_API'), PTN = ev('PT_N'), ZN = ev('ZONE_NAME'), TM = ev('TEAM'), KN = ev('PLOG_KN'), CN = ev('PLOG_CN'), nm = ev('plogNm');
      const sec = document.querySelector('#npb-ai-strategy details[data-ci4="vsh"]'); if (!sec) return { found: false };
      const loc = x => typeof x === 'number' && isFinite(x) ? x.toLocaleString() : '未記録', f3 = x => typeof x === 'number' && isFinite(x) ? x.toFixed(3) : '未記録';
      const rate = (k, n) => n ? `${(k / n * 100).toFixed(1)}%${k.toLocaleString()}/${n.toLocaleString()}` : '—分母 0';
      const tz = c => c && c.t != null ? `${PTN[c.t] || c.t}・${Number.isInteger(c.z) && c.z >= 0 && c.z < ZN.length ? ZN[c.z] : '未記録'}` : '未記録';
      const panels = [...sec.querySelectorAll('.aiui-panel')], tbl = p => p ? [...p.querySelectorAll('.aiui-tbl table tbody tr')].map(tr => [...tr.children].map(td => td.textContent)) : null;
      const notes = [...sec.querySelectorAll(':scope>.ci4-body>p.aiui-note')].map(p => p.textContent);
      const st = A.status(N), Rd = A.read({ limit: 1 }), S = Rd.ok ? Rd.summary : null, out = { found: true, open: sec.open, mode: st.mode, model: st.model, records: S ? S.records : null, notes, mis: [], n: { summary: 0, games: 0, pitches: 0 } };
      const cmp = (where, got, want) => { if (got !== want) out.mis.push({ where, got, want }); };
      if (!S || !S.records) { out.panels = panels.length; return out; }
      // 全体の要約
      const sumWant = [['計算した球', loc(S.n)], ['1035 の要求と CI4 の最良が同じ（球種と区画）', rate(S.sameReq, S.reqN)], ['球種が同じ', rate(S.sameType, S.reqN)], ['区画が同じ', rate(S.sameZone, S.reqN)],
        ['期待失点の差の平均（要求−最良）', f3(S.dqMean)], ['合意した狙いと CI4 の最良が同じ', rate(S.sameAgr, S.agrN)], ['手動の球（一致から外す）', loc(S.manual)], ['監督の指示（作戦）の球（一致から外す）', loc(S.cons)],
        ['実投球の予測を書いた球', `${loc(S.act.n)}書けなかった ${loc(S.act.nul + S.act.typeMismatch)}`]];
      const T1 = tbl(panels[0]) || []; cmp('summary.rows', T1.length, sumWant.length); sumWant.forEach((w, i) => { const g = T1[i] || []; cmp(`summary[${i}].label`, g[0], w[0]); cmp(`summary[${i}].value`, g[1], w[1]); out.n.summary++; });
      // 試合ごと（自分の球団の試合。新しい順）
      const my = (N.mgr && N.mgr.team) || (N.me && N.me.team), teams = gid => { const m = String(gid).split('-'); return m.length >= 6 && TM[m[3]] && TM[m[4]] ? { h: m[3], a: m[4] } : null; };
      const all = Rd.recentGames.slice().reverse(), rows = my ? all.filter(g => { const t = teams(g.gid); return t && (t.h === my || t.a === my); }) : all;
      const T2 = tbl(panels[1]) || []; cmp('games.rows', T2.length, rows.length);
      rows.forEach((g, i) => { const t = teams(g.gid), name = t ? `${g.y != null ? g.y + '年 ' : ''}${TM[t.h].short}－${TM[t.a].short}` : String(g.gid), w = [name + g.gid, loc(g.n), rate(g.sameReq, g.reqN), f3(g.dqMean), loc(g.manual), loc(g.cons)];
        (T2[i] || []).forEach((c, j) => cmp(`games[${i}][${j}]`, c, w[j])); out.n.games++; });
      out.games = { all: all.length, mine: rows.length, my };
      // 1球の記録（選んだ試合＝いちばん新しい自分の試合。最初の40球）
      if (rows.length) { const Gm = A.game(rows[0].gk, 1000), L = Gm.records, T3 = tbl(panels[2]) || [], shown = L.slice(0, 40); cmp('pitch.rows', T3.length, shown.length); out.pitch = { gk: rows[0].gk, total: Gm.total, read: L.length };
        shown.forEach((r, i) => { const req = (r.exc === 'MANUAL' ? '手動' : tz(r.req)) + (r.cons ? '作戦' : ''), res = r.res ? (KN[r.res] || r.res) + (r.end ? '→' + (CN[r.end] || r.end) : '') : '未記録';
          const w = [r.inn != null ? `${r.inn}回${r.bot ? '裏' : '表'}` : '未記録', r.bat != null ? nm(N, r.bat) : '未記録', `${r.b}-${r.s}・${r.outs}アウト`, req, tz(r.best), r.act ? tz(r.act) : '未記録', res, f3(r.dq)];
          (T3[i] || []).forEach((c, j) => cmp(`pitch[${i}][${j}]`, c, w[j])); out.n.pitches++; }); }
      out.mis = out.mis.slice(0, 40); out.misN = out.mis.length; return out; });
    try {
      st.hash0 = await hash();
      await open(); st.card = await card('配球分析'); await W(400); st.src = await src('ai'); await W(300); st.expanded = await expand(); await W(300);
      st.check = await check(); put();
      if (key === 'A') {
        // すべて出す
        st.more = await P.evaluate(async () => { const sec = document.querySelector('#npb-ai-strategy details[data-ci4="vsh"]'), bs = [...sec.querySelectorAll('button.ci4-more')], bb = bs.find(x => x.textContent === 'すべて出す'); if (!bb) return { button: false };
          bb.click(); await new Promise(r => setTimeout(r, 400)); const P3 = [...sec.querySelectorAll('.aiui-panel')][2], n = P3 ? P3.querySelectorAll('.aiui-tbl tbody tr').length : -1;
          const ev = window.__tmEval, A = ev('CI4SH_API'), sel = P3.querySelector('select'), gk = null; return { button: true, rows: n }; });
        st.more.want = st.check.pitch ? st.check.pitch.read : null;
        // 最初の40球にもどす
        await P.evaluate(async () => { const sec = document.querySelector('#npb-ai-strategy details[data-ci4="vsh"]'), bb = [...sec.querySelectorAll('button.ci4-more')].find(x => x.textContent === '最初の40球だけにする'); if (bb) { bb.click(); await new Promise(r => setTimeout(r, 300)); } });
        // すべての試合に切りかえ
        st.allGames = await P.evaluate(async () => { const sec = document.querySelector('#npb-ai-strategy details[data-ci4="vsh"]'), P2 = [...sec.querySelectorAll('.aiui-panel')][1], sel = P2 && P2.querySelector('select'); if (!sel) return { sel: false };
          sel.value = 'all'; sel.dispatchEvent(new Event('change')); await new Promise(r => setTimeout(r, 400)); const P2b = [...document.querySelectorAll('#npb-ai-strategy details[data-ci4="vsh"] .aiui-panel')][1];
          const rows = P2b ? P2b.querySelectorAll('.aiui-tbl tbody tr').length : -1, A = window.__tmEval('CI4SH_API'); return { sel: true, rows, want: A.read({ limit: 1 }).recentGames.length }; });
        // 自分の球団の試合にもどす
        await P.evaluate(async () => { const P2 = [...document.querySelectorAll('#npb-ai-strategy details[data-ci4="vsh"] .aiui-panel')][1], sel = P2 && P2.querySelector('select'); if (sel) { sel.value = 'mine'; sel.dispatchEvent(new Event('change')); await new Promise(r => setTimeout(r, 400)); } });
      }
      for (const w of [390, 320]) { await P.setViewportSize({ width: w, height: 844 }); await open(); await card('配球分析'); await W(300); await src('ai'); await W(200); await expand(); await W(300); await shot(`${key}_${w}`, w); }
      st.hash1 = await hash(); st.hashSame = st.hash0 === st.hash1;
    } catch (e) { st.toolError = String(e && e.stack || e).slice(0, 800); }
    st.errs = errs.slice(0, 20); st.nErr = errs.length; put(); await ctx.close();
    console.log('B1UI', key, JSON.stringify({ found: st.check && st.check.found, records: st.check && st.check.records, misN: st.check && st.check.misN, n: st.check && st.check.n, more: st.more, allGames: st.allGames, hashSame: st.hashSame, arcWait: st.arcWait, nErr: st.nErr, toolError: st.toolError ? 'yes' : undefined }));
  };
  await run('A', shF, DAYS); await run('B', shF, 0); await run('C', lgF, 0);
  put(); console.log('B1UI_DONE'); await b.close();
})();
