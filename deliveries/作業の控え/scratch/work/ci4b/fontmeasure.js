// CI4 第1段.2 B-8(b) の調べ：配球の一覧の文字の幅を、ゲームの字体（16px NPBDot）で測る。書いた時刻はファイルの保存の時刻を見ること。
// 使い方：node fontmeasure.js <HTML> <出力の json>
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const [html, out] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
  await pg.goto('file://' + path.resolve(html)); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(async () => {
    const S = ['直球 148', 'スラ 132', 'カーブ 118', 'フォーク 138', 'チェンジ 128', 'シュート 140', 'カット 141', 'シンカー 130', 'フォーク', 'シンカー', '138km', '空振り', 'ファウル', 'ボール', '見逃し', 'ストライク', 'インプレー', '安打', '本塁打', '→12 ↓30cm', '←25 ↓38cm', 'ノビ+3cm', 'ノビ−12cm', '←31 ↑5cm'];
    await document.fonts.load('16px NPBDot', S.join(''));
    const c = document.createElement('canvas').getContext('2d'); c.font = '16px "NPBDot", "NPBSans", sans-serif';
    const o = {}; for (const s of S) o[s] = Math.ceil(c.measureText(s).width); return o;
  });
  fs.writeFileSync(out, JSON.stringify(r, null, 1)); console.log(JSON.stringify(r)); await b.close();
})().catch(e => { console.log(e.stack); process.exit(1); });
