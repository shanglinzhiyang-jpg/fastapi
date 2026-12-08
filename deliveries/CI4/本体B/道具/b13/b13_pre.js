// CI4 本体B-1-3 の作る前の確かめ (i)（計画 deliveries/CI4/本体B/CI4_BODY_B13_PLAN.md §7 の 2・§8.2。判定に使わない）。
// b12_pre.js の ident の写し。ちがいは1つだけ：場面の lg を外さずに、そのまま _test.evaluate(v) に渡す（B-1-2 の校正の場面は lg を持つ）。
// headless160（B-1-2）と headless164（B-1-3）で回し、cmp で比べる。B-1-3 で変えたのは lg の作り方（view の側）だけなので、lg を渡した評価の値は同じになるはず。ゲームのコードは変えない。
// node b13_pre.js ident <headlessDir> <cap.jsonl.gz> <out.json> [--n 200]
// node b13_pre.js cmp <a.json> <b.json>
// 書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const a = process.argv.slice(2), mode = a[0], opt = (k, d) => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : d; };
const hh = o => crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 16);
const run = (H, command, args) => H.run({ command, args: args || {} });
const must = (r, w) => { if (!r || r.ok === false) throw new Error(w + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
const arr = x => x && typeof x.length === 'number' && typeof x !== 'string' ? Array.from(x) : x;
(async () => {
  if (mode === 'cmp') {
    const A = JSON.parse(fs.readFileSync(a[1], 'utf8')), B = JSON.parse(fs.readFileSync(a[2], 'utf8'));
    const n = Math.min(A.h.length, B.h.length); let diff = 0, first = null; for (let i = 0; i < n; i++) if (A.h[i] !== B.h[i]) { diff++; if (!first) first = { i, a: A.h[i], b: B.h[i] }; }
    const o = { a: path.basename(a[1]), b: path.basename(a[2]), nA: A.h.length, nB: B.h.length, hadLgA: A.hadLg, hadLgB: B.hadLg, diff, first, allA: A.all, allB: B.all,
      same: diff === 0 && A.h.length === B.h.length && A.h.length > 0 && A.hadLg === A.h.length && B.hadLg === B.h.length };
    console.log('IDENT_LG_CMP', JSON.stringify(o)); process.exit(o.same ? 0 : 1);
  }
  if (mode === 'ident') {
    const hd = a[1], capF = a[2], outF = a[3], N = Number(opt('n', 200)), { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
    const H = new DotHeadless({ seed: 1, quiet: true }); must(await run(H, 'newSeason', { team: 'G' }), 'ns');
    const T = H.ev('CI4SH_API')._test; const lines = zlib.gunzipSync(fs.readFileSync(capF)).toString('utf8').split('\n').filter(Boolean);
    const step = Math.max(1, Math.floor(lines.length / N)), h = []; let hadLg = 0;
    for (let i = 0; i < lines.length && h.length < N; i += step) {
      const v = JSON.parse(lines[i]); if (v.lg) hadLg++; v.est = Float64Array.from(v.est);
      const R = T.evaluate(v); h.push(hh({ q2: arr(R.q2), q1: arr(R.q1), best: R.best, best1: R.best1, nodes: R.nodes, R0: arr(R.R0) }));
    }
    const o = { mode, hd: path.basename(hd), cap: path.basename(capF), lines: lines.length, step, n: h.length, hadLg, model: H.ev('CI4SH_VER').model, all: hh(h), h };
    fs.writeFileSync(outF, JSON.stringify(o)); console.log('IDENT_LG', o.hd, o.model, o.n, o.all, 'hadLg', hadLg); process.exit(0);
  }
  console.error('usage: ident|cmp'); process.exit(2);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
