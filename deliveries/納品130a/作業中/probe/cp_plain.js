// 案 a の代わりの確かめ（納品130a）：写しから戻さず・読みこみと同じにもしない（ふつうに続けて遊んだのと同じ）R1 と、区切り K の状態のファイルを読みこんだだけの R2 を比べる。
// （元は cp_lock.js）区切り K のあとで止めて新しい実体で読みこんだもの（R2）と、続けて走らせたもの（R1）を、試合ごとに並べて比べる。
// 次の試行の直前に、エンジンのいちばん外側の変数の指紋の違いと、最初に状態が分かれた試合の違う所を出す（調べるためだけ）
const path = require('path'), fs = require('fs'), crypto = require('crypto'); const [HD, SAVE, DIR, K0, OUT] = process.argv.slice(2); const K = +K0;
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const src = fs.readFileSync(path.join(HD, 'engine.js'), 'utf8'); const names = new Set();
for (const m of src.matchAll(/^(?:let|var|const) ([^\n]*)/gm)) { const line = m[1]; let depth = 0, cur = '', parts = []; for (const ch of line) { if ('([{'.includes(ch)) depth++; else if (')]}'.includes(ch)) depth--; if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; } else if (ch === ';' && depth === 0) { parts.push(cur); cur = ''; break; } else cur += ch; } if (cur) parts.push(cur); for (const p of parts) { const mm = /^\s*([A-Za-z_$][\w$]*)\s*(=|$)/.exec(p); if (mm) names.add(mm[1]); } }
const ser = (v) => { const seen = new Map(); let n = 0; const h = crypto.createHash('sha1'); const walk = (x, d) => { if (++n > 3e6) { h.update('#TRUNC'); return; } const t = typeof x; if (x === null || t !== 'object' && t !== 'function') { h.update(t + ':' + String(x) + ';'); return; } if (t === 'function') { h.update('f;'); return; } if (seen.has(x)) { h.update('@' + seen.get(x) + ';'); return; } seen.set(x, seen.size); if (x instanceof Map) { h.update('M{'); for (const [k, y] of x) { walk(k, d + 1); walk(y, d + 1); } h.update('}'); return; } if (x instanceof Set) { h.update('S{'); for (const y of x) walk(y, d + 1); h.update('}'); return; } if (ArrayBuffer.isView(x)) { h.update('B' + Buffer.from(x.buffer, x.byteOffset, x.byteLength).toString('base64').slice(0, 2e5)); return; } if (Array.isArray(x)) { h.update('['); for (const y of x) walk(y, d + 1); h.update(']'); return; } h.update('{'); for (const k of Object.keys(x)) { h.update(k + ':'); walk(x[k], d + 1); } h.update('}'); }; walk(v, 0); return h.digest('hex').slice(0, 16) + (n > 3e6 ? '+T' : ''); };
const sha = t => crypto.createHash('sha256').update(t).digest('hex').slice(0, 16);
const diffPaths = (a, b) => { const out = new Map(); const add = p => out.set(p, (out.get(p) || 0) + 1);
  const walk = (x, y, p, d) => { if (x === y || out.size >= 30 && !out.has(p)) return; const ox = x && typeof x === 'object', oy = y && typeof y === 'object';
    if (ox && oy && d < 14 && Array.isArray(x) === Array.isArray(y)) { const A = Array.isArray(x); for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[k], y[k], p + (A ? '[]' : '.' + k), d + 1); return; }
    if (JSON.stringify(x) !== JSON.stringify(y)) add(p || '.'); };
  walk(a, b, '', 0); return [...out].map(([path, n]) => ({ path, n })); };
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR, run: false } }); const C = h._camp;
  const mk = () => { const R = new DotHeadless({ seed: 1, quiet: true }); R.loadSave(SAVE); R._camp = C; R._cmpZ = { spec: C.spec, my: C.my, year: C.year, lg: C.lg, G: C.G, sched: C.sched, issues: [] }; R._cmpHooks(); R._cmpCC = R._cmpCompile(R._cmpZ).conds; return R; };
  const C2 = { ...C, settings: { backup: C.settings.backup } };
  const fp = R => { const o = {}; for (const nm of names) { let v; try { v = R.ev(`(function(){ try { return ${nm}; } catch (e) { return undefined; } })`)(); } catch (e) { continue; } if (typeof v === 'function' || v === undefined) continue; try { o[nm] = ser(v); } catch (e) { o[nm] = 'ERR'; } } return o; };
  const CP = { ...C, fresh: 1 }; const pre = R => { R.trialBegin({}); R._cmpBase(C2); };
  const play = async (R, g) => { R._cmpBufNew(C.my); await R.trialRun({ games: 1, seed: g.seed }); R._cmpBuf = null; await R.trialCommit({}); };
  const R1 = mk(); R1._cmpLoadStateText(R1._cmpReadState(C.dir, C.init), CP); R1._cmpSettingsApply(C2);
  for (const g of C.ledger.slice(0, K)) { pre(R1); await play(R1, g); }
  const T = R1._cmpStateText(); const R2 = mk(); R2._cmpLoadStateText(T, CP);
  pre(R1); pre(R2); const f1 = fp(R1), f2 = fp(R2); const changed = [...new Set([...Object.keys(f1), ...Object.keys(f2)])].filter(k => f1[k] !== f2[k]);
  const res = { mode: 'plain-continue-vs-load', K, fresh: C.fresh, names: names.size, fpCount: Object.keys(f1).length, changedBeforeNext: changed, rows: [] };
  let first = true; for (const g of C.ledger.slice(K)) { if (!first) { pre(R1); pre(R2); } first = false; await play(R1, g); await play(R2, g); const t1 = R1._cmpStateText(), t2 = R2._cmpStateText(); const row = { g: g.g, s1: sha(t1), s2: sha(t2) }; if (row.s1 !== row.s2) { row.diff = diffPaths(JSON.parse(t1), JSON.parse(t2)); res.rows.push(row); const a = fp(R1), b = fp(R2); res.changedAtFirst = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k]); break; } res.rows.push(row); }
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write(JSON.stringify(res).slice(0, 5000) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
