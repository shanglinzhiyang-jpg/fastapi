# CI4 第2段.2b-3：ci4OwnSigns の説明（source）と cut の直し（計画 work/ci4e/CI4_S2_2b3_PLAN.md の K1・K4）。書いた時刻はファイルの保存の時刻を見ること。
# python3 -I fix22b3.py <mods_e4> <mods_e5>：mods_e4 を写して mods_e5 を作り、tm_O53_99_zzci4a.js の3か所を置きかえる（どれも1か所だけにあることを確かめる）。
import sys, shutil, os
src, dst = sys.argv[1], sys.argv[2]
if os.path.exists(dst): sys.exit('EXISTS ' + dst)
shutil.copytree(src, dst)
F = os.path.join(dst, 'tm_O53_99_zzci4a.js'); s = open(F, encoding='utf-8').read()
def one(a, b, what):
    global s
    if s.count(a) != 1: sys.exit('FIX_FAIL %s count=%d' % (what, s.count(a)))
    s = s.replace(a, b)
one("元は S.ai1035.recent（全球団で共通の直近3試合・記録が詳しく残った試合・各600球まで・確定したサインだけ）。",
    "元は S.ai1035.recent（記録が詳しく残った試合の直近3つ。列は全球団で1つで、ふつうは自分の球団の試合だけが詳しく残る。各600球まで・確定したサインだけ。第2段.2b-3 で説明を直した）。", 'comment')
one("source: 'S.ai1035.recent（全球団で共通の直近3試合のうち、記録が詳しく残った試合。各試合600球まで。確定したサインだけで、失効したサインは記録に無い。試合の途中の球は、試合が終わるまで入らない）'",
    "source: 'S.ai1035.recent（記録が詳しく残った試合の直近3つ。列は全球団で1つ。ふつうは自分の球団の試合だけが詳しく残る。ai1035Log=\\'all\\' などでほかの試合も詳しく残ると、自分の試合が押し出される。各試合600球まで。確定したサインだけで、失効したサインは記録に無い。試合の途中の球は、試合が終わるまで入らない）'", 'source')
one("cut: all.length >= 600 && Number(g.pitches) > all.length, rows });   // cut：600球の上限で行が切れた（第2段.2b-2。pitches そのものは返さない）",
    "cut: all.length < 600 ? false : Number.isFinite(Number(g.pitches)) && g.pitches !== null && g.pitches !== '' ? Number(g.pitches) > all.length : null, rows });   // cut：600球の上限で行が切れた（第2段.2b-2。pitches そのものは返さない）。第2段.2b-3：行が600以上で pitches が数でない（古い記録）ときは null（分からない）", 'cut')
open(F, 'w', encoding='utf-8').write(s); print('FIX22B3_OK')
