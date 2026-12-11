// 写し・復元の中の時間の内わけ
const path = require('path'), zlib = require('zlib'), v8 = require('v8');
const [HD, SAVE] = process.argv.slice(2); const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const H = new DotHeadless({ seed: 501, logs: false, quiet: true }); H.loadSave(SAVE);
const now = () => Number(process.hrtime.bigint()) / 1e6, T = {}; const tm = (k, f) => { const a = now(); const r = f(); (T[k] = T[k] || []).push(+(now() - a).toFixed(1)); return r; };
for (let i = 0; i < 5; i++) {
  const st = tm('snap.saveJson(stringify)', () => H._saveJson(() => JSON.stringify(H.G.state)));
  tm('snap.stringifyOnly', () => JSON.stringify(H.G.state));
  tm('snap.hmSnap', () => H.ev('hmSnap')(H.G.state));
  tm('snap.vol', () => H.ev('hmVolatile')());
  const buf = tm('buf.from', () => Buffer.from(st, 'utf8'));
  const z1 = tm('deflate1', () => zlib.deflateRawSync(buf, { level: 1 }));
  tm('inflate1', () => zlib.inflateRawSync(z1));
  const ser = tm('v8.serialize', () => v8.serialize(H.G.state));
  tm('v8.deserialize', () => v8.deserialize(ser));
  tm('buf.toString', () => buf.toString('utf8'));
  const o = tm('restore.parse', () => JSON.parse(st));
  tm('restore.structuredClone', () => structuredClone(o));
  H.G.state = o; tm('restore.hmLoad', () => H.ev('hmLoad')(H.G));
  if (i === 0) console.log(JSON.stringify({ len: st.length, utf8: buf.length, z1: z1.length, ser: ser.length }));
}
const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1]; console.log(JSON.stringify(Object.fromEntries(Object.entries(T).map(([k, v]) => [k, med(v)]))));
process.exit(0);
