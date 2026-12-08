// 2.2c-2 の試し：名前の印（nowrap の span、終わりに空白）と形成中の印（inline-block）の間で行が折れるか。width:1px の列で測る（ゲームは使わない）
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 400 } });
  await p.setContent(`<style>td{padding:0 3.2px;border:1px solid #888;font-size:12px} .nw{white-space:nowrap;font-size:.72rem} .f{display:inline-block;padding:0 .35em;border:1px solid #8a6a1f;white-space:nowrap;font-size:.7rem} .s{margin-left:.25em} td:first-child{white-space:normal;overflow-wrap:anywhere;width:1px;min-width:0} table{width:auto}</style>
  <table><tr><th style="white-space:nowrap">捕手</th><th>x</th></tr><tr><td id=a><span class=nw>和田 </span><span class="f s">形成中</span></td><td>1</td></tr><tr><td><span class=nw>ガジェゴス</span></td><td>2</td></tr>
  <tr><td id=b><span class=nw>和田</span> <span class="f s">形成中</span></td><td>3</td></tr></table>`);
  const r = await p.evaluate(() => ['a', 'b'].map(id => { const td = document.getElementById(id), n = td.querySelector('.nw').getBoundingClientRect(), f = td.querySelector('.f').getBoundingClientRect(); return { id, tdW: td.getBoundingClientRect().width, below: f.top >= n.bottom - 1 }; }));
  console.log(JSON.stringify(r)); await b.close(); })();
