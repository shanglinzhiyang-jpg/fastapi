# CI4 第2段.2c-3 の直し（N1・N2）を tm_O53_99_zzci4a.js に当てる。python3 -I patch_c3.py <tm_O53_99_zzci4a.js>
# N1：案内の測りなおし（ResizeObserver 1つ。WeakSet で同じ箱は1回だけ）。N2：偶数の行の止める列を不透明の #172139 に。
# 書いた時刻はファイルの保存の時刻を見ること。セルの文字・案内の文・class は変えない。
import sys
f = sys.argv[1]; s = open(f, encoding='utf-8').read()
def one(old, new):
    global s
    assert s.count(old) == 1, (s.count(old), old[:80]); s = s.replace(old, new)
# 頭の注の1行（2.2c-2 の行のすぐ後）
i = s.index('//  ・第2段.2c-2：'); j = s.index('\n', i) + 1
s = s[:j] + '//  ・第2段.2c-3：分析タブの表で、隠れていた表が見えるようになったときにも「横に動かせます」の案内を付けなおす（ResizeObserver。無い環境では今のまま）。偶数の行の止める列を不透明の色（#172139）にして、横に動かしたとき下の文字が透けないようにする。表示する文字は同じ。\n' + s[j:]
# N2
one("#npb-ai-strategy .ci4-body .aiui-tbl td:first-child{position:sticky;left:0;z-index:1;background:#101a33}\n",
    "#npb-ai-strategy .ci4-body .aiui-tbl td:first-child{position:sticky;left:0;z-index:1;background:#101a33}\n"
    "#npb-ai-strategy.aiui .ci4-body .aiui-tbl tbody tr:nth-child(even) td:first-child{background:#172139}\n")
# N1：関数（ci4TblFit の前）と呼び出し（ci4TblFit の表ごとの最後）
one("function ci4TblFit(body) {\n",
    "/* CI4 第2段.2c-3（N1）：ci4TblFit が見た表の箱を ResizeObserver 1つで見る（同じ箱は1回だけ）。箱の大きさが変わったとき（隠れていた表が見えるようになったときをふくむ）、\n"
    "   箱が文書の中にあり幅が 0 より大きければ、横に動くなら前に案内が無いときだけ案内を足し、横に動かないなら前の案内を外す。文書から外れた箱は見るのをやめる。\n"
    "   ResizeObserver か WeakSet が無い環境（ヘッドレスなど）では何もしない。 */\n"
    "const CI4_RO_SEEN = typeof WeakSet === 'function' ? new WeakSet() : null; let CI4_RO = null;\n"
    "function ci4HintSync(w) {\n"
    "  try {\n"
    "    if (!w) return; if (!w.isConnected) { if (CI4_RO) CI4_RO.unobserve(w); return; }\n"
    "    if (!(w.clientWidth > 0)) return;\n"
    "    const p = w.previousElementSibling, has = !!(p && p.classList.contains('ci4-scroll')), over = w.scrollWidth > w.clientWidth + 2;\n"
    "    if (over && !has) w.before(aiuiE('p', 'ci4-scroll', null, '表は横に動かせます（左の列は固定）→')); else if (!over && has) p.remove();\n"
    "  } catch (e) { }\n"
    "}\n"
    "function ci4HintWatch(w) {\n"
    "  try {\n"
    "    if (!w || !CI4_RO_SEEN || typeof ResizeObserver !== 'function' || CI4_RO_SEEN.has(w)) return;\n"
    "    if (!CI4_RO) CI4_RO = new ResizeObserver(es => { for (const e of es) ci4HintSync(e.target); });\n"
    "    CI4_RO_SEEN.add(w); CI4_RO.observe(w);\n"
    "  } catch (e) { }\n"
    "}\n"
    "function ci4TblFit(body) {\n")
one("      if (!has && w.clientWidth > 0 && w.scrollWidth > w.clientWidth + 2) w.before(aiuiE('p', 'ci4-scroll', null, '表は横に動かせます（左の列は固定）→'));\n    }\n",
    "      if (!has && w.clientWidth > 0 && w.scrollWidth > w.clientWidth + 2) w.before(aiuiE('p', 'ci4-scroll', null, '表は横に動かせます（左の列は固定）→'));\n"
    "      ci4HintWatch(w); // CI4 第2段.2c-3（N1）\n    }\n")
open(f, 'w', encoding='utf-8').write(s); print('ok')
