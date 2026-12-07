// CI4 第1段.2 B-6 の調べ：ドットの字体（NPBDot）に、その字の形が入っているかを、画面の HTML で確かめる。書いた時刻はファイルの保存の時刻を見ること。
// 方法：同じ字を「NPBDot＋serif」と「NPBDot＋monospace」で描き、描いた点が同じなら NPBDot の字（後ろの字体は使われていない）、ちがえば NPBDot に字が無い。
// 使い方：node fontprobe.js <HTML> <出力の json> <字…>
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const [html, out, chars] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
  await pg.goto('file://' + path.resolve(html)); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(async (chars) => {
    const res = {};
    for (const ch of Array.from(chars)) {
      try { await document.fonts.load('16px NPBDot', ch); } catch (e) { }
      const draw = f => { const c = document.createElement('canvas'); c.width = 24; c.height = 24; const x = c.getContext('2d'); x.textBaseline = 'top'; x.font = f; x.fillStyle = '#fff'; x.fillText(ch, 2, 2); const d = x.getImageData(0, 0, 24, 24).data; let s = '', n = 0; for (let i = 3; i < d.length; i += 4) { s += d[i] > 127 ? '1' : '0'; if (d[i] > 127) n++; } return { s, n }; };
      const a = draw('16px "NPBDot", serif'), m = draw('16px "NPBDot", monospace');
      res[ch] = { inDot: a.s === m.s, inkSerif: a.n, inkMono: m.n };
    }
    return res;
  }, chars);
  fs.writeFileSync(out, JSON.stringify(r, null, 1)); console.log(JSON.stringify(r)); await b.close();
})().catch(e => { console.log(e.stack); process.exit(1); });
