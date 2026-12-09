# CI4 PRG2 PRG-2.2：ヘッドレス（headless172b を雛形にした headless172c・headless172d）の README の PRG2 の節に、PRG-2.2 の直し（計画 §10 D40・D41・D43）の説明を足す。
#  D43（headless172d の組み立ての前）：説明を O57zh4d（辞書 prg2-d2.3・コード prg2-2.2）に合わせた（文の主張の照らし、代わりの文面、登録 1,384）。
# 命令は変えない（getPitchReasons・getReasonDictionary）。python3 -I patch_hl_prg2c.py <headlessDir>
#  当てる所がちょうど1つ無ければ止める。書いた時刻はファイルの保存の時刻（git の commit）を見ること。
import sys, os
D = sys.argv[1]
R = os.path.join(D, 'README.md')
t = open(R, encoding='utf-8').read()
if 'PRG-2.2（headless172d〜' in t:
    print('ALREADY'); sys.exit(0)
anchor = "状況の意味は、文に書いた状況がその球の記録の行で成り立つときだけ選ぶ。配球・試合・乱数・セーブは変えない。"
if t.count(anchor) != 1:
    raise SystemExit('PATCH_FAIL readme-anchor')
add = ("\n- PRG-2.2（headless172d〜。辞書 prg2-d2.3・コード prg2-2.2）：文面に「立てば使わない条件」（forbids）を足した。"
       "選ぶ（select）ときは、文の言うことと、その球の記録の行の事実を照らし、食いちがう文面を表示に使わない：前の球と「別の高さ」「反対側」と言う文は、同じ打席の前の球の実際のコースと、要求（合意の段は合意）のコースが同じ区分（高め・真ん中・低め／内角・真ん中・外角）のとき、"
       "首振りのあとの合意の文の「別の候補」「球種を変え」「コースを変え」「球種だけ」「コースだけ」は、要求と合意の球種・コースと食いちがうとき、「早めに追い込む」は 2 ストライクのとき、「代わりにフォーク」と、差し込みがフォークになる「代わりに{pitch}」。"
       "前の球の結果（空振り・見逃し・ファウル・ボール）で分けた、高さ・横を変えると言わない代わりの文面を足した。その規則の文面が全部除かれたときは、その規則にむすんだ意味の文を使い、それも無いときだけ記録の文のまま。"
       "記録に固定（record）と記録の文は変えない。登録は 1,384（既存 1,035＋新 349）。配球・試合・乱数・セーブは変えない。")
t = t.replace(anchor, anchor + add)
open(R, 'w', encoding='utf-8').write(t)
print('PATCH_HL_PRG2C_OK')
