// 修正版 S3 の試験の共通の道具：処理を始める前とエラーから復旧したあとを、項目ごとに比べる（計画 3章の「一致」）
const crypto = require('crypto');
const h = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o === undefined ? null : o)).digest('hex').slice(0, 16);
const pick = (o, ks) => { const r = {}; for (const k of ks) r[k] = o ? o[k] : undefined; return r; };
// 状態（セーブと同じ中身：__hm を含む）から、項目ごとのハッシュ
// opt.dropMs：エンジンの記憶（__hm）の中の、壁時計で計った時間の欄（キー ms）を比べない（ブラウザの時計は止められない：計画 L3。ヘッドレスは時計を固定するので使わない）
const dropMsKeys = o => JSON.parse(JSON.stringify(o === undefined ? null : o, (k, v) => (k === 'ms' && typeof v === 'number' ? undefined : v)));
// opt.dropMs は、1035 の詳しい記録の一覧（npb.ai1035Arc.g[]）の保存した時刻 at（Date.now()）も比べない（計画 L3 の壁の時計の値。
//   時計の進み方だけを変えた2回の診断 work/s3/t/clock_diag.js で、状態の中で時計から変わるのは __hm の K69_STAT.ms と ai1035Arc.g[].at だけだった）
//   同じ一覧の st（IndexedDB への保存が終わると非同期で ok になる）は壁の時計ではないので、比べる
const dropArcAt = N => { const A = N && N.ai1035Arc; if (!A || !Array.isArray(A.g)) return N; return { ...N, ai1035Arc: { ...A, g: A.g.map(e => { if (!e || typeof e !== 'object') return e; const { at, ...r } = e; return r; }) } }; };
function items(st, opt) {
  if (opt && opt.dropMs && st && st.npb && st.npb.__hm) st = { ...st, npb: { ...st.npb, __hm: dropMsKeys(st.npb.__hm) } };
  if (opt && opt.dropMs && st && st.npb) st = { ...st, npb: dropArcAt(st.npb) };
  const N = st.npb || {}, S = N.S || {}, X = {};
  X['日付と日程'] = h({ day: st.day, clock: st.clock, lastDay: N.lastDay, ...pick(S, ['y', 'N', 'I', 'done', 'curMd', 'post', 'champ', 'farmDay', 'fsDone', 'fsK', 'fsN']) });
  X['全選手'] = h({ L: N.L, mgr: N.mgr, me: N.me });
  X['一軍の成績'] = h(pick(S, ['bs', 'ps', 'st', 'log', 'rel', 'fb', 'fp', 'news', 'tm']));
  X['二軍の成績'] = h(pick(S, ['farm', 'fs', 'fsT', 'fsOF', 'fst', 'fsr', 'fha', 'fvs', 'fsRest', 'flog', 'fq']));
  X['練習・経験値・疲労・体'] = h({ life: st.life, stamina: st.stamina, maxStamina: st.maxStamina, bd: N.bd, fat: S.fat, duelBook: N.duelBook, leadBook: N.leadBook, flags: st.flags });
  X['物理（セーブの中）'] = h(pick(N, ['bpMode', 'bpModeVer', 'bpExtras', 'bpTrace']));
  X['エンジンの記憶（__hm）'] = h(N.__hm);
  X['お金・名声ほか'] = h(pick(st, ['money', 'fame', 'fans', 'name', 'profile', 'mode', 'route']));
  X['セーブ全体'] = h(st);
  return X;
}
// どこがちがうか（npb と S の1段目のキー）
function diffKeys(a, b) {
  const out = [], cmp = (x, y, p) => { for (const k of new Set([...Object.keys(x || {}), ...Object.keys(y || {})])) if (JSON.stringify(x ? x[k] : undefined) !== JSON.stringify(y ? y[k] : undefined)) out.push(p + k); };
  const A = { ...a }, B = { ...b }; delete A.npb; delete B.npb; cmp(A, B, 'state.');
  const NA = { ...(a.npb || {}) }, NB = { ...(b.npb || {}) }; delete NA.S; delete NB.S; cmp(NA, NB, 'npb.'); cmp((a.npb || {}).S, (b.npb || {}).S, 'npb.S.');
  return out.slice(0, 40);
}
// どこがちがうか（深いパス。報告用。判定には使わない）
function deepPaths(a, b, lim) { const out = [], f = (x, y, p) => { if (out.length >= (lim || 30)) return; if (JSON.stringify(x) === JSON.stringify(y)) return; if (x && y && typeof x === 'object' && typeof y === 'object') { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) f(x[k], y[k], p + '.' + k); return; } out.push(p + ' ' + JSON.stringify(x === undefined ? null : x).slice(0, 40) + ' | ' + JSON.stringify(y === undefined ? null : y).slice(0, 40)); }; f(a, b, 'state'); return out; }
const sameItems = (x, y) => Object.keys(x).filter(k => x[k] !== y[k]);
// 物理の記録（BP2.mark）を比べる形に：中の JSON の文字列（agg・b4・b5）もひらき、壁時計で計った時間（キー ms）を除く（計画 L3。ヘッドレスも物理の時間は生の時計 __rawNow で計る）
function normMark(m) { const f = v => { if (typeof v === 'string' && /^[\[{]/.test(v)) { try { return f(JSON.parse(v)); } catch (e) { return v; } } if (v && typeof v === 'object') { const o = Array.isArray(v) ? [] : {}; for (const k of Object.keys(v)) { if (k === 'ms' && typeof v[k] === 'number') continue; o[k] = f(v[k]); } return o; } return v; }; return f(m === undefined ? null : m); }
module.exports = { h, items, diffKeys, deepPaths, sameItems, dropMsKeys, dropArcAt, normMark };
