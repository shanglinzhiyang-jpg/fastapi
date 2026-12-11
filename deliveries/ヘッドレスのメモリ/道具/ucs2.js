// UCS-2 の Buffer → toString('ucs2') が外部の文字（ヒープの外）になるか・時間
const fs = require('fs'), v8 = require('v8'); const gc = () => { global.gc(); global.gc(); };
const J = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); const st = JSON.stringify(J.state || J); const MB = b => +(b / 1048576).toFixed(1);
const now = () => Number(process.hrtime.bigint()) / 1e6; const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
const T = (f, n = 7) => { const t = []; let r; for (let i = 0; i < n; i++) { const a = now(); r = f(); t.push(now() - a); } return [Math.round(med(t) * 10) / 10, r]; };
console.log('len', st.length);
const [tu8, bu] = T(() => Buffer.from(st, 'utf8')); const [tu16, b16] = T(() => Buffer.from(st, 'ucs2'));
console.log('from utf8', tu8, MB(bu.length), 'from ucs2', tu16, MB(b16.length));
const [d8] = T(() => bu.toString('utf8').length); const [d16] = T(() => b16.toString('ucs2').length);
console.log('toString utf8', d8, 'toString ucs2', d16);
gc(); let h0 = process.memoryUsage(); let s1 = b16.toString('ucs2'); gc(); let h1 = process.memoryUsage(); console.log('ucs2 string: heap +', MB(h1.heapUsed - h0.heapUsed), 'ext +', MB(h1.external - h0.external)); s1 = null;
gc(); h0 = process.memoryUsage(); let s2 = bu.toString('utf8'); gc(); h1 = process.memoryUsage(); console.log('utf8 string: heap +', MB(h1.heapUsed - h0.heapUsed), 'ext +', MB(h1.external - h0.external)); s2 = null;
const [p0] = T(() => JSON.parse(st) && 1, 5); const [p16] = T(() => JSON.parse(b16.toString('ucs2')) && 1, 5); const [p8] = T(() => JSON.parse(bu.toString('utf8')) && 1, 5);
console.log('parse string', p0, 'parse via ucs2', p16, 'parse via utf8', p8);
process.exit(0);
