// 2.2c-2 の試し：直したモジュールから CI4_CSS と ci4TblFit を取り出し、bat に似た表・plog 表1 に似た表に当てる（ゲームは使わない。判定には使わない）
const { chromium } = require('playwright'); const fs = require('fs');
const src = fs.readFileSync(process.argv[2], 'utf8');
const css = src.match(/const CI4_CSS = `([\s\S]*?)`;/)[1]; const fit = src.match(/function ci4TblFit\(body\) \{[\s\S]*?\n\}\n/)[0];
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 800 } });
  const names = ['里崎', 'ガジェゴス', '和田', '前田']; const rowsB = names.map((n, i) => `<tr><td>${n}${i >= 2 ? ' <span class="ci4-form ci4-form-s">形成中</span>' : ''}</td><td>12.3%<small class="ci4-ci">1/2・幅 1%〜2%</small></td><td>99.9%</td><td>99.9%</td><td>99.9%</td><td>99.9%</td></tr>`).join('');
  const rowsP = ['0-0', '0-1', '3-2'].map(n => `<tr><td>${n}</td><td>12.3%</td><td>45.6%</td></tr>`).join('');
  await p.setContent(`<style>body{font-size:16px;background:#000;color:#fff} #npb-ai-strategy table{border-collapse:collapse} #npb-ai-strategy td,#npb-ai-strategy th{padding:2px 3.2px;font-size:.72rem}${css}</style><div id="npb-ai-strategy"><div class="ci4-body">
  <div class="aiui-tbl" id="B"><table><thead><tr><th>捕手</th><th>a</th><th>b</th><th>c</th><th>d</th><th>e</th></tr></thead><tbody>${rowsB}</tbody></table></div>
  <div class="aiui-tbl" id="P"><table><thead><tr><th>投球前</th><th>a</th><th>b</th></tr></thead><tbody>${rowsP}</tbody></table></div>
  <div class="aiui-tbl" id="L"><table><thead><tr><th>項目</th><th>a</th></tr></thead><tbody><tr><td>短い</td><td>1</td></tr><tr><td>とても長い名前の項目</td><td>2</td></tr></tbody></table></div></div></div>`);
  const r = await p.evaluate(fit => { window.aiuiE = (t, c, par, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; if (par) par.append(e); return e; }; (0, eval)(fit); const body = document.querySelector('.ci4-body'); const t0 = [...body.querySelectorAll('td')].map(x => x.textContent).join('|'); ci4TblFit(body); const h1 = body.innerHTML; ci4TblFit(body); const same2 = body.innerHTML === h1;
    const m = id => { const w = document.getElementById(id), tds = [...w.querySelectorAll('tr')].map(tr => tr.children[0]); return { cls: w.className, colW: Math.round(tds[0].getBoundingClientRect().width * 10) / 10, below: [...w.querySelectorAll('td')].filter(td => td.querySelector('.ci4-form')).map(td => td.querySelector('.ci4-form').getBoundingClientRect().top >= td.querySelector('.ci4-nw').getBoundingClientRect().bottom - 1), headLines: Math.round(tds[0].getBoundingClientRect().height) }; };
    return { textSame: t0 === [...body.querySelectorAll('td')].map(x => x.textContent).join('|'), same2, B: m('B'), P: m('P'), L: m('L') }; }, fit);
  console.log(JSON.stringify(r)); await b.close(); })();
