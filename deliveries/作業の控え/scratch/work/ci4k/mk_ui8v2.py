# ci4k_ui8.js を版2にする（試験の前の直し）。python3 -I mk_ui8v2.py <ci4k_ui8.js>
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
def one(old, new):
    global s
    assert s.count(old) == 1, (s.count(old), old[:80]); s = s.replace(old, new)
one("        const sticky = first.every(c => getComputedStyle(c).position === 'sticky'); let hold = null;\n",
    "        const sticky = bodyFirst.length > 0 && bodyFirst.every(c => getComputedStyle(c).position === 'sticky'), thSticky = first.filter(c => c.tagName === 'TH').map(c => getComputedStyle(c).position); let hold = null;\n")
one("hold = { moved: box.scrollLeft - s0, d: Math.round(Math.max(...first.map(c => Math.abs(c.getBoundingClientRect().left - bl))) * 10) / 10 };",
    "hold = { moved: box.scrollLeft - s0, d: Math.round(Math.max(...bodyFirst.map(c => Math.abs(c.getBoundingClientRect().left - bl))) * 10) / 10 }; box.dataset.l8 = id + '_' + ti;")
one("out.push({ id, table: ti, hint, sticky, hold, cls,", "out.push({ id, table: ti, hint, sticky, thSticky, hold, cls,")
a = s.index("    await shot(`an_${w}_${v}`, w);\n")
b = s.index("\n", s.index("scrShots = ids; put(); }", a))
new = ("    if (w === 320) { const ids = await P.evaluate(() => [...document.querySelectorAll('#npb-ai-strategy .aiui-tbl[data-l8]')].map(b => b.dataset.l8));\n"
       "      for (const k of ids) { const el = await P.$(`#npb-ai-strategy .aiui-tbl[data-l8=\"${k}\"]`); if (!el) continue; await el.evaluate(b => { b.scrollIntoView({ block: 'center' }); b.scrollLeft = b.scrollWidth; }); await W(250); await el.screenshot({ path: `${dir}/scr_${v}_${k}.png` }); await el.evaluate(b => { b.scrollLeft = 0; }); } R.data[`${w}_${v}`].scrShots = ids; put(); }\n"
       "    await P.evaluate(() => document.querySelectorAll('#npb-ai-strategy .aiui-tbl[data-l8]').forEach(b => b.removeAttribute('data-l8')));\n"
       "    await shot(`an_${w}_${v}`, w);")
s = s[:a] + new + s[b:]
one("左の列のセル（見出しもふくむ）の position が全部 sticky か（sticky）、\n//   横に動く表を右へ 80px 動かしたときに左の列のセルが表の箱の左に止まっているか（hold：セルの左 − 箱の左 が 1px 以内。",
    "左の列の本文のセル（td。止める CSS は td だけに当たる）の position が全部 sticky か（sticky。見出し th の position は thSticky に並べるだけ）、\n//   横に動く表を右へ 80px 動かしたときに左の列の本文のセルが表の箱の左に止まっているか（hold：セルの左 − 箱の左 の最大。")
one("縦 320 で、横に動く表を右の端まで動かした写真を1枚ずつ（scr_<表>_<番号>.png）。",
    "縦 320 で、横に動く表を右の端まで動かした写真を1枚ずつ（scr_<画面>_<表>_<番号>.png。全体の写真の前に撮る）。\n//   版2（試験の前の直し）：版1（ci4k_ui8.v1.js）は見出しまで sticky を数え（見出しは前の版から止めていない）、横に動かした写真が撮れなかった（全体の写真のあとに探して見つからなかった）。")
open(p, 'w', encoding='utf-8').write(s); print('ok')
