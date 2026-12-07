// CI4 第1段.2 B-6 の調べ：「投手の代案」をドットの字体の大きさ 16・18・20・24・32 で描いた写真を作る（どの大きさで「案」が読めるか）。書いた時刻はファイルの保存の時刻を見ること。
// 使い方：node fontshot.js <HTML> <出力の png> <文>
const { chromium } = require('playwright'); const path = require('path');
const [html, out, text] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
  await pg.goto('file://' + path.resolve(html)); await pg.waitForTimeout(1500);
  const url = await pg.evaluate(async (text) => {
    for (const s of [16, 18, 20, 24, 32]) { try { await document.fonts.load(s + 'px NPBDot', text); } catch (e) { } }
    const c = document.createElement('canvas'); c.width = 360; c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#0e1430'; x.fillRect(0, 0, 360, 200); x.textBaseline = 'top'; x.fillStyle = '#eef2ff';
    let y = 4; for (const s of [16, 18, 20, 24, 32]) { x.font = s + 'px "NPBDot", "NPBSans", sans-serif'; x.fillText(s + '　' + text, 4, y); y += s + 8; }
    return c.toDataURL('image/png');
  }, text);
  require('fs').writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); await b.close(); console.log('ok');
})().catch(e => { console.log(e.stack); process.exit(1); });
