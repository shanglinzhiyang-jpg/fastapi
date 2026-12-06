// S1 B-4：納品93までの版で作ったセーブを、修正前（O57v）と修正版（S1B・S1）で読みこんで進め、エラーがないこと・結果が同じことを確かめる
// node s1_b4.js <workDir> <out.json> <hdBase> <hdList(comma)> <save1,save2,...>
//   オフの途中のセーブは、最初のセーブ（シーズンの終わり）から hdBase の AI DIRECT で md:10・md:40 まで進めて作る（引数 "OFF:<seasonEndSave>"）
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [wdir, outF, hdBase, hdListA, savesA] = process.argv.slice(2);
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const h = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o)).digest('hex').slice(0, 16);
const AD = hd => require(path.resolve(hd) + '/ai-direct.js').AiDirect;
const drOf = st => { const n = st && st.npb; return n && n.tm && n.tm.off && n.tm.off.dr ? n.tm.off.dr : null; };
const stripDr = st => { const j = JSON.parse(JSON.stringify(st)); const d = drOf(j); if (d) { for (const y of Object.keys(d)) if (d[y] && d[y].cands) for (const c of Object.values(d[y].cands)) if (c) delete c.p; delete d.later; } if (j.npb) delete j.npb.ilSave; return j; };
const fp = f => { const j = JSON.parse(fs.readFileSync(f, 'utf8')); const st = j.state; return { state: h(st), stateNoDr: h(stripDr(st)), plog: h(st && st.npb && st.npb.plog || null), rng: j.meta && j.meta.rng, clock: j.meta && j.meta.clock, y: st && st.npb && st.npb.S && st.npb.S.y, done: st && st.npb && st.npb.S && st.npb.S.done, bytes: fs.statSync(f).size }; };
// セーブ本体と、同じ名前で始まるとなりのファイル・フォルダ（cur.json.logs・.manifest.json・.prev など）を写す
const copySave = (src, dstDir) => { fs.mkdirSync(dstDir, { recursive: true }); const dst = path.join(dstDir, 'cur.json'); fs.copyFileSync(src, dst); const b = path.basename(src);
  for (const f of fs.readdirSync(path.dirname(src))) if (f !== b && f.startsWith(b + '.')) fs.cpSync(path.join(path.dirname(src), f), dst + f.slice(b.length), { recursive: true }); return dst; };
const out = { hdBase, saves: [] }; const put = () => fs.writeFileSync(outF, JSON.stringify(out, null, 1));
(async () => {
  const list = [];
  for (const s of savesA.split(',')) {
    if (s.startsWith('OFF:')) { // オフの途中のセーブを作る（修正前の版で）
      const src = s.slice(4);
      for (const md of [10, 40]) { const d = path.join(wdir, 'mk_md' + md), F = copySave(src, d); const D = new (AD(hdBase))({ save: F, mode: 'continuous', diag: () => {} });
        const r = await D.run('offseason', { save: F, mode: 'continuous', _: ['advance'], until: 'md:' + md }); list.push({ name: 'off_md' + md + '(' + path.basename(path.dirname(src)) + ')', file: F, made: { ok: r.ok, stop: r.stopReason || (r.error && r.error.code) } }); }
    } else list.push({ name: path.basename(path.dirname(s)) + '/' + path.basename(s), file: s });
  }
  for (const it of list) {
    const row = { name: it.name, made: it.made || null, src: fp(it.file), runs: {} };
    const j0 = JSON.parse(fs.readFileSync(it.file, 'utf8')); const S0 = j0.state.npb.S; const inOff = !!(j0.state.npb.tm && j0.state.npb.tm.off && j0.state.npb.tm.off.stage) || num(S0.done) >= 140;
    row.path = inOff ? 'offseason→opening→2日' : '3日';
    for (const hd of hdListA.split(',')) {
      const F = copySave(it.file, path.join(wdir, it.name.replace(/[^\w.-]/g, '_'), path.basename(hd))); const log = [];
      try {
        const mkD = () => new (AD(hd))({ save: F, mode: 'continuous', diag: () => {} });
        if (inOff) { let x; for (let k = 0; k < 40; k++) { x = await mkD().run('offseason', { save: F, mode: 'continuous', _: ['advance'], until: 'opening' }); log.push([x.ok, x.stopReason || (x.error && x.error.code), x.ok ? undefined : String(x.error && x.error.message).slice(0, 160)]); if (!x.ok || /opening/.test(String(x.stopReason || ''))) break; }
          const a = await mkD().run('advance', { save: F, mode: 'continuous', days: 2, report: 'none' }); log.push([a.ok, a.stopReason || (a.error && a.error.code), a.ok ? undefined : String(a.error && a.error.message).slice(0, 160)]); }
        else { const a = await mkD().run('advance', { save: F, mode: 'continuous', days: 3, report: 'none' }); log.push([a.ok, a.stopReason || (a.error && a.error.code), a.ok ? undefined : String(a.error && a.error.message).slice(0, 160)]); }
        row.runs[path.basename(hd)] = { ok: log.every(l => l[0]), log, fp: fp(F) };
      } catch (e) { row.runs[path.basename(hd)] = { ok: false, err: String(e && e.stack || e).slice(0, 600), log }; }
      put();
    }
    out.saves.push(row); put();
    console.log(it.name, JSON.stringify(Object.fromEntries(Object.entries(row.runs).map(([k, v]) => [k, v.ok ? { st: v.fp.state, nd: v.fp.stateNoDr, rng: v.fp.rng } : { err: v.err || v.log }]))));
  }
  process.exit(0);
})().catch(e => { console.error(e); out.err = String(e && e.stack || e); put(); process.exit(1); });
function num(x) { const n = Number(x); return Number.isFinite(n) ? n : 0; }
