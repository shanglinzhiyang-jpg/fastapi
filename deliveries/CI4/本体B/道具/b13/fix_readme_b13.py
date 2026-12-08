# CI4 本体B-1-3（計画 CI4_BODY_B13_PLAN.md §1 の M3）：ヘッドレスの README の「CI4 本体 第A段」の節を今の作りに合わせる（B-1-2 の審査 B12-T11 の指摘2・6）。
# python3 -I fix_readme_b13.py <README.md>   直す所が、節の中と README 全体にちょうど1か所でなければ止まる。書いた時刻はファイルの保存の時刻を見ること。
import sys
f = sys.argv[1]; s = open(f, encoding='utf-8').read()
H = '## CI4 本体 第A段：CI4 のモード（legacy・shadow）と shadow の記録'
assert s.count(H) == 1, 'section head'
a = s.index(H); b = s.find('\n## ', a + len(H)); b = len(s) if b < 0 else b
sec = s[a:b]; n = 0
def one(old, new):
    global sec, n
    assert sec.count(old) == 1 and s.count(old) == 1, (sec.count(old), s.count(old), old[:60]); sec = sec.replace(old, new); n += 1
one("新しい評価（CIShadow v0）を裏で計算して記録するだけ。", "新しい評価（CIShadow。型の名前は `model` で分かる）を裏で計算して記録するだけ。")
one("`model`（'ci4s-v0'）", "`model`（いまの型は 'ci4s-v3'）")
one("`end`（打席の終わりの記号）。", "`end`（打席の終わりの記号）。`us`（その球の評価にかかった時間〔µs〕。時計の値なので、同じ入力でも毎回変わる。記録どうしを比べるときは外す）。")
one("観測（捕手の感じた制球・打者の観測・今季の成績）だけ。", "観測（捕手の感じた制球・打者の観測・今季の成績）と、リーグ全体の今季の成績の合計（その回の初めの値。同じ回のほかの試合の成績は入れない。開幕すぐはその年の使用球の決まり〔使用球の設定の画面に出る値〕をかけた値に寄せる）だけ。")
one("**値は校正していない（第A段は数を出すだけで、どちらがよいかは言わない）**。", "**係数は校正の種の場面で合わせた（本体B-1・B-1-2。合わせ方と確かめの結果は CI4 本体B の報告）。shadow は数を出すだけで、どちらがよいかは言わない**。")
one("`configHash` は shadow の型の設定（リーグの値・重み・版）の hash。", "`configHash` は shadow の型の設定（リーグの値・係数・版）の hash。")
s = s[:a] + sec + s[b:]; open(f, 'w', encoding='utf-8').write(s); print('FIX_README_B13_OK', n)
