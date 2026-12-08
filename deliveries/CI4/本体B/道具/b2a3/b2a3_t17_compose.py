#!/usr/bin/env python3
# CI4 本体B-2a-3 T17（B-2a-2 の b2a2_t17_compose.py の写し。回した版の名前 hd・html を足した）：ヘッドレスの (a)(b)(c)（b2a3_rollback.js の出力）とブラウザの (d)（b2a2_rollback_ui.js の出力）を、判定が読む t17_rollback.json にまとめる（読むだけ）。
# python3 -I b2a3_t17_compose.py <t17_hl.json> <t17_ui.json> <t17_rollback.json>   書いた時刻はファイルの保存の時刻を見ること。
# wordingFixed：計画 §2 T17 の「確かめられなければ画面と README の文を直す」をしたか。この台本は文を直さないので、いつも偽（直したときは報告に書いて、この値を手で変えない）。
import json, os, sys
hl, ui, out = sys.argv[1:4]
def L(p):
    try: return json.load(open(p, encoding='utf-8'))
    except Exception as e: return {'_err': str(e)}
H, U = L(hl), L(ui)
o = {k: H.get(k) or {'ok': None, 'why': '出力が無い：' + str(H.get('_err'))} for k in ('a', 'b', 'c')}
o['d'] = U.get('d') or {'ok': None, 'why': '出力が無い：' + str(U.get('_err'))}
o['wordingFixed'] = False
o['hd'] = H.get('hd'); o['html'] = U.get('html')
o['src'] = {'hl': os.path.basename(hl), 'ui': os.path.basename(ui), 'uiErrs': U.get('errs')}
json.dump(o, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('B2A3_T17', json.dumps({k: o[k].get('ok') for k in 'abcd'}))
