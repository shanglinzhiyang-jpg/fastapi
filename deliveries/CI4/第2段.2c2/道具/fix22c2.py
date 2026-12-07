# CI4 第2段.2c-2：分析タブの CI4 の表の左の列を中身の幅に合わせる（計画 CI4_S2_2c2_PLAN.md の L1・L2 と §4.3）。書いた時刻はファイルの保存の時刻を見ること。
# python3 -I fix22c2.py <もとの tm_O53_99_zzci4a.js（本体A-2 の mods_a2）> <書き出す先>。置きかえる前の文が1か所だけにあることを確かめてから置きかえる。
import sys
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
def one(old,new,w):
    global s
    assert s.count(old)==1,(w,s.count(old)); s=s.replace(old,new)
# 頭の注の1行
one("//  ・第2段.2c-1：球跡タブ・分析タブの画面の直し（凡例を行の頭の印に・合意の枠・十字の位置・行の名前と折り返し・表の左の列）。ヘッドレスの答えは同じ。\n",
    "//  ・第2段.2c-1：球跡タブ・分析タブの画面の直し（凡例を行の頭の印に・合意の枠・十字の位置・行の名前と折り返し・表の左の列）。ヘッドレスの答えは同じ。\n"
    "//  ・第2段.2c-2：分析タブの表で、左の列が6字までの名前（と形成中の印）だけの表は、左の列を中身の幅に合わせる（class ci4-short1。名前と印の間の空白で印を下の行に送れるよう、空白は名前の印の外に置く）。表示する言葉と数字・ヘッドレスの答えは同じ。\n",'head')
# CSS（L1・§4.3）：ci4-wide1 の後に書いて、こちらを効かせる。見出しは折らない
one("#npb-ai-strategy .ci4-body .aiui-tbl.ci4-wide1 td:first-child{min-width:7em}\n",
    "#npb-ai-strategy .ci4-body .aiui-tbl.ci4-wide1 td:first-child{min-width:7em}\n"
    "#npb-ai-strategy .ci4-body .aiui-tbl.ci4-short1 td:first-child{min-width:0;width:1px}\n"
    "#npb-ai-strategy .ci4-body .aiui-tbl.ci4-short1 th:first-child{min-width:0;white-space:nowrap}\n",'css')
# L2・§4.3：名前の文字だけを印で包み、前後の空白は印の外に残す（セルの文字は変わらない）
one("if (!j && f && f.nodeType === 3 && f.nodeValue.trim() && Array.from(f.nodeValue.trim()).length <= 6) { const sp = document.createElement('span'); sp.className = 'ci4-nw'; td.insertBefore(sp, f); sp.appendChild(f); } });",
    "if (!j && f && f.nodeType === 3 && f.nodeValue.trim() && Array.from(f.nodeValue.trim()).length <= 6) { const v = f.nodeValue, t = v.trim(), i = v.indexOf(t), a = v.slice(0, i), z = v.slice(i + t.length); const sp = document.createElement('span'); sp.className = 'ci4-nw'; td.insertBefore(sp, f); sp.appendChild(f); f.nodeValue = t; if (a) td.insertBefore(document.createTextNode(a), sp); if (z) sp.after(document.createTextNode(z)); /* CI4 第2段.2c-2（L2）：前後の空白は名前の印の外に置く（印の中の空白では、形成中の印を名前の下の行に送れないため） */ } });",'wrap')
# L1：見分けて class を付ける（2回呼ばれても同じ結果）
one("      if (w.querySelector('td.ci4-txt')) w.classList.add('ci4-wide1');\n",
    "      if (w.querySelector('td.ci4-txt')) w.classList.add('ci4-wide1');\n"
    "      /* CI4 第2段.2c-2（L1）：本文の行が1つ以上あり、どの行の最初のセルも td で、子が「名前の印 span.ci4-nw（0か1つ）・形成中の印 span.ci4-form（0か1つ、名前の印より後）・空白だけの文字」のほかを持たない表は、左の列を中身の幅に合わせる */\n"
    "      { const rows = w.querySelectorAll('tbody tr'); let short = rows.length > 0;\n"
    "        for (const tr of rows) { const td = tr.children[0]; if (!td || td.tagName !== 'TD') { short = false; break; } let nw = 0, fm = 0;\n"
    "          for (const c of td.childNodes) { if (c.nodeType === 3 && !c.nodeValue.trim()) continue; const sp = c.nodeType === 1 && c.tagName === 'SPAN';\n"
    "            if (sp && c.classList.contains('ci4-nw') && !nw && !fm) { nw = 1; continue; } if (sp && c.classList.contains('ci4-form') && !fm) { fm = 1; continue; } short = false; break; }\n"
    "          if (!short) break; }\n"
    "        w.classList.toggle('ci4-short1', short); }\n",'detect')
strip=lambda x: '\n'.join(l for l in x.split('\n') if not l.lstrip().startswith('//'))  # 注の行は除いて比べる
code,code0=strip(s),strip(open(src,encoding='utf-8').read())
for bad in ['Math.random','RND(','gauss(','chance(']: assert code.count(bad)==code0.count(bad),bad  # 乱数を呼ぶ所を足していない
open(dst,'w',encoding='utf-8').write(s); print('FIXED',dst)
