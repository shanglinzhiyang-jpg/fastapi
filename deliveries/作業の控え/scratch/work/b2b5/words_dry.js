// 2.2b-5 の下調べ：前の版の試験（own3 の I-T6・own4 の J-T4）の README の言葉の判定が、直しの前と後でどう変わるか（判定には使わない）
const fs = require('fs'); const [h, oldR, newR] = process.argv.slice(2);
const src = f => fs.readFileSync(h + '/' + f, 'utf8');
const arr = (s, name) => { const m = s.match(new RegExp('const ' + name + ' = (\\[[^\\]]*\\])')) || s.match(new RegExp('[ ,]' + name + ' = (\\[[^\\]]*\\])')); return m ? JSON.parse(m[1].replace(/'/g, '"').replace(/\\"/g, "'")) : null; };
const sec = f => { const rd = fs.readFileSync(f, 'utf8'), at = rd.lastIndexOf('## CI4 第2段.2b：'); return at >= 0 ? rd.slice(at) : ''; };
for (const [f, w, n] of [['ci4_own3.js', 'w6', 'n6'], ['ci4_own4.js', 'w4', 'n4']]) { const s = src(f), W = arr(s, w), Nn = arr(s, n);
  for (const [tag, R] of [['old', oldR], ['new', newR]]) { const t = sec(R); console.log(f, tag, 'missing', JSON.stringify(W && W.filter(x => !t.includes(x))), 'stillThere', JSON.stringify(Nn && Nn.filter(x => t.includes(x)))); } }
