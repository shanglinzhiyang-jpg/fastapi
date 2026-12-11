// 診断（M4）：同じ中身の JSON でも、元の文字の作られ方で JSON.parse の結果のヒープの大きさが違うか（エンジンなし）。
// node --expose-gc parsediag.js <save>
const fs = require('fs'); const SAVE = process.argv[2]; const MB = b => +(b / 1048576).toFixed(1);
const h = () => { global.gc(); global.gc(); return process.memoryUsage().heapUsed; };
const meas = (tag, mk) => { let src = mk(); const h0 = h(); let o = JSON.parse(src); const h1 = h(); const r = { tag, srcLen: src.length, parsedMB: MB(h1 - h0) }; o = null; src = null; h(); return r; };
const raw = fs.readFileSync(SAVE, 'utf8'); const stText = JSON.stringify(JSON.parse(raw).state);
const out = [];
out.push(meas('file text (whole save)', () => raw));
out.push(meas('stringify(state)', () => stText));
out.push(meas('stringify(state) + ucs2 external', () => Buffer.from(stText, 'ucs2').toString('ucs2')));
out.push(meas('stringify(state) via utf8 Buffer', () => Buffer.from(stText, 'utf8').toString('utf8')));
out.push(meas('file text again', () => raw));
console.log(JSON.stringify({ rawNonAscii: /[^\x00-\x7f]/.test(raw), out }, null, 1)); process.exit(0);
