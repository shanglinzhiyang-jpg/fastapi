kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; cp -p s3_browser.js bak_v3/s3_browser.js.v4m5; python3 - <<'EOF'
p='s3_browser.js'; s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a[:70],s.count(a)); s=s.replace(a,b)
# PAGE: week の auto、kmOne・openM
rep("  async week(seed, K, days) {", "  async week(seed, K, days, auto) {")
rep("try { await window.__tmEval('soloNext')(sc, G, N, days || 7, true); }", "try { await window.__tmEval('soloNext')(sc, G, N, days || 7, auto === false ? false : true); }")
rep("  info() { try { return window.__daytx ? window.__daytx.info() : null; }",
"""  async kmOne(seed) { const G = window.__game, N = G.state.npb; window.__reseed(seed); const rs = window.__rget(), c0 = window.__rcnt; const sc = { queue: [], say: (t) => { sc.said = t; } }; let thrown = null, ret = null;
    try { ret = await window.__tmEval('kmPlayOne')(sc, G, N); } catch (e) { thrown = String(e && e.message || e).slice(0, 200); }
    return { rngSeed: rs, rngEnd: window.__rget(), draws: window.__rcnt - c0, thrown, ret: ret === true ? true : ret === false ? false : typeof ret, said: sc.said, queue: sc.queue.map(q => ({ title: q.title, text: (q.text || []).join(' / ').slice(0, 400) })).filter(q => /処理のエラー|物理エンジンの設定/.test(q.title)), nQueue: sc.queue.length }; },
  openM(j) { const c0 = window.__rcnt; window.__s3.open(j); const G = window.__game, N = G.state.npb; const notes = (G.morningNotes || []).map(String); G.morningNotes = [];
    return { draws: window.__rcnt - c0, notes: notes.filter(t => /物理エンジンの設定|処理のエラー/.test(t)).map(t => t.slice(0, 500)), nNotes: notes.length, lastDay: N ? N.lastDay : null, day: G.state.day, done: N && N.S ? N.S.done : null }; },
  info() { try { return window.__daytx ? window.__daytx.info() : null; }""")
# 版5 の見出し
rep("const { chromium } = require('playwright');\n", "const { chromium } = require('playwright');\n"
"// 版5（2026-12-06 17:10）：A-1 を計画のとおりにそろえた（版4までは「physics-v9」「版 bp-0.9」×「1日（ホストの1日）」「1週間」だけで、計画の A-1 より少なかった）。\n"
"//   A-1x：未知のモード4種（physics-v9・PHYSICS-V1・空の文字・数の2）と版のちがい（bp-9.9）× 5つの操作（次の日へ・1週間・監督の次の試合へ・プロ野球を開く（残りの日あり）・眠る＝ホストの1日）。\n"
"//   A-3 を shadow・physics-v1 にも（版4までは legacy だけ）。合否の基準は計画の A-1・A-3 のまま（あとから変えていない）。最終の版 O57z3 の試験（r101f）の前に足した。\n")
# A-1x と A-3 の追加（A ブロックの最後）
rep("    R.errsA = B.errs.slice(0, 6); await B.b.close(); }",
r"""    // ---- A-1x（版5）：計画 A-1 の全部（未知のモード4種と版のちがい × 5つの操作） ----
    const OPENM = async j => { await B.p.reload({ waitUntil: 'load', timeout: 180000 }); await B.p.waitForTimeout(1200); await B.p.evaluate(PAGE); if (B.armed) await B.p.evaluate(() => window.__s3.arm()); RL.n++; R.reload = RL; return B.p.evaluate(x => window.__s3.openM(x), j); };
    const VX = { 'physics-v9': N => { N.bpMode = 'physics-v9'; }, 'PHYSICS-V1': N => { N.bpMode = 'PHYSICS-V1'; }, '空の文字': N => { N.bpMode = ''; }, '数の2': N => { N.bpMode = 2; }, '版 bp-9.9': N => { N.bpMode = 'physics-v1'; N.bpModeVer = 'bp-9.9'; } };
    const msgOK = m => /物理エンジン/.test(m) && /選びなおす/.test(m) && /何も進めていない/.test(m);
    for (const [vk, vf] of Object.entries(VX)) {
      const jv = variant(physJ, vf);
      for (const [ok, run, pick] of [
        ['次の日へ', () => p.evaluate(() => window.__s3.week('a1x', 0, 1, false)), r => (r.queue || []).map(q => q.title + ' ' + q.text).join('\n')],
        ['1週間', () => p.evaluate(() => window.__s3.week('a1x', 0, 7)), r => (r.queue || []).map(q => q.title + ' ' + q.text).join('\n')],
        ['監督の次の試合へ', () => p.evaluate(() => window.__s3.kmOne('a1x')), r => (r.queue || []).map(q => q.title + ' ' + q.text).join('\n')],
        ['眠る（ホストの1日）', () => p.evaluate(() => window.__s3.day('a1x', 0)), r => (r.notes || []).join('\n')]]) {
        await OPEN(B, jv); const s0 = await p.evaluate(() => window.__s3.snap()); const i0 = await p.evaluate(() => window.__s3.info());
        const r = await run(); const s1 = await p.evaluate(() => window.__s3.snap()); const i1 = await p.evaluate(() => window.__s3.info()); const d = cmp(s0, s1), msg = pick(r);
        C(`A-1x[${vk}・${ok}]`, `物理のモードが「${vk}」のセーブで${ok}：始める前に止まり、日付・日程・選手・成績・練習・経験値・疲労・物理・セーブの中身が前と同じ。乱数を1回も引かない。理由と選びなおし方の窓が出る`,
          d.length === 0 && r.draws === 0 && r.rngEnd === r.rngSeed && !r.thrown && i1.stop === i0.stop + 1 && msgOK(msg), { diff: d, draws: r.draws, rng: [r.rngSeed, r.rngEnd], thrown: r.thrown, day: [s0.day, s1.day], stop: [i0.stop, i1.stop], msg: msg.slice(0, 300) });
      }
      // プロ野球を開く（残りの日あり）：lastDay を1日前にしたセーブを開く。残りの日の処理（advance）が始める前に止まる。比べる相手は、同じモードで残りの日の無いセーブを開いた回（lastDay だけそろえる）
      { const jn = jv, jp = variant(physJ, N => { vf(N); N.lastDay = Number(N.lastDay) - 1; });
        const on = await OPENM(jn); const sn = await p.evaluate(() => window.__s3.snap()); const inn = await p.evaluate(() => window.__s3.info());
        const op = await OPENM(jp); const sp = await p.evaluate(() => window.__s3.snap()); const ip = await p.evaluate(() => window.__s3.info());
        const o = JSON.parse(sp.json); const pendKept = o.npb && Number(o.npb.lastDay) === Number(JSON.parse(sn.json).npb.lastDay) - 1; if (o.npb) o.npb.lastDay = JSON.parse(sn.json).npb.lastDay; const spN = { ...sp, json: JSON.stringify(o) };
        const d = cmp(sn, spN), msg = (op.notes || []).join('\n');
        C(`A-1x[${vk}・プロ野球を開く（残りの日あり）]`, `物理のモードが「${vk}」で残りの日があるセーブを開く：残りの日の処理の前に止まり、残りの日のまま（lastDay が進まない）。ほかは残りの日の無いセーブを開いた回と同じ。開くときに引いた乱数の数も同じ（S3 が引かない）。理由と選びなおし方`,
          pendKept && d.length === 0 && op.draws === on.draws && ip.stop === inn.stop + 1 && msgOK(msg), { pendKept, diff: d, draws: [on.draws, op.draws], lastDay: [on.lastDay, op.lastDay], stop: [inn.stop, ip.stop], msg: msg.slice(0, 300) }); }
    }
    // ---- A-3（版5）：shadow・physics-v1 を選びなおしても、最初からそのモードのセーブと同じ ----
    for (const M of ['shadow', 'physics-v1']) {
      const jU = variant(physJ, N => { delete N.bpExtras; N.bpMode = 'physics-v9'; });
      await OPEN(B, jU); const rStop = await p.evaluate(() => window.__s3.day('a1', 0));
      const rs = await p.evaluate(m => { const N = window.__game.state.npb; const s = window.__bp2.setMode(N, m); return { ok: s && s.ok, err: s && s.err }; }, M);
      const r3 = await p.evaluate(() => window.__s3.day('a3', 0)); const s3 = await p.evaluate(() => window.__s3.snap());
      await OPEN(B, ST[M]); const rM = await p.evaluate(() => window.__s3.day('a3', 0)); const sM = await p.evaluate(() => window.__s3.snap());
      const dd = cmp(s3, sM).filter(x => x !== 'セーブ全体' && x !== '物理（セーブの中）');
      C(`A-3[${M}]`, `未知のモードで止まったあと、物理エンジンの設定で ${M} を選びなおすと進み、最初から ${M} のセーブで1日進めた回と、日付・選手・成績・練習・乱数が同じ（物理の設定の項目そのものとセーブ全体は、選びなおしの記録があるので除く）`,
        !!(rStop.draws === 0 && rs.ok && dd.length === 0 && r3.draws === rM.draws && s3.rng === sM.rng && s3.day === sM.day), { stopDraws: rStop.draws, reselect: rs, diff: dd, diffAll: cmp(s3, sM), draws: [r3.draws, rM.draws], rng: [s3.rng, sM.rng], day: [s3.day, sM.day] });
    }
    R.errsA = B.errs.slice(0, 6); await B.b.close(); }""")
open(p+'.tmp.js','w',encoding='utf-8').write(s); print('OK')
EOF
node --check s3_browser.js.tmp.js && echo SYNTAX_OK; grep -n "const RL\|RL = " s3_browser.js.tmp.js | head -3; grep -n "^const variant\|const variant" s3_browser.js.tmp.js | head -2; pgrep -af 'node s3_browser' | head -2