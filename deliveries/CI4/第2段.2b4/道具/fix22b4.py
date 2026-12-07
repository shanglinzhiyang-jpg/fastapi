# CI4 第2段.2b-4：モジュールの頭の注（L3）と cut の型の確かめ（L4）。計画 work/ci4g/CI4_S2_2b4_PLAN.md。書いた時刻はファイルの保存の時刻を見ること。
# python3 -I fix22b4.py <mods_f1> <mods_g1>：mods_f1（O57ze6）を写して mods_g1 を作り、tm_O53_99_zzci4a.js の2か所を置きかえる（どれも1か所だけにあることを確かめる）。
import sys, shutil, os
src, dst = sys.argv[1], sys.argv[2]
if os.path.exists(dst): sys.exit('EXISTS ' + dst)
shutil.copytree(src, dst)
F = os.path.join(dst, 'tm_O53_99_zzci4a.js'); s = open(F, encoding='utf-8').read()
def one(a, b, what):
    global s
    if s.count(a) != 1: sys.exit('FIX_FAIL %s count=%d' % (what, s.count(a)))
    s = s.replace(a, b)
one("//  ・第2段.2b-2（2026-12-07）：own の答えの source の文を正確にし（全球団で共通の直近3試合・確定したサインだけ・試合の途中の球は入らない）、\n",
    "//  ・第2段.2c-1：球跡タブ・分析タブの画面の直し（凡例を行の頭の印に・合意の枠・十字の位置・行の名前と折り返し・表の左の列）。ヘッドレスの答えは同じ。\n"
    "//  ・第2段.2b-4：cut は、行が600以上で pitches が数の型（number）で有限のときだけ真偽を出し、ほかは null（I-T11 の指摘4）。この注の言い方も直した（指摘3）。\n"
    "//  ・第2段.2b-3：own の答えの source の文を「記録が詳しく残った試合の直近3つ（列は全球団で1つ。ふつうは自分の球団の試合だけが詳しく残る）」に直し、\n"
    "//    cut は行が600以上で pitches が無い古い記録のとき null にした（G-T14 の指摘）。\n"
    "//  ・第2段.2b-2（2026-12-07）：own の答えの source の文を足し（確定したサインだけ・試合の途中の球は入らない。記録の範囲の言い方は 2b-3 で直した）、\n", 'header')
one("cut: all.length < 600 ? false : Number.isFinite(Number(g.pitches)) && g.pitches !== null && g.pitches !== '' ? Number(g.pitches) > all.length : null, rows });",
    "cut: all.length < 600 ? false : typeof g.pitches === 'number' && Number.isFinite(g.pitches) ? g.pitches > all.length : null, rows });   /* 第2段.2b-4：数の型で有限のときだけ（文字・真偽・配列などは null） */", 'cut')
open(F, 'w', encoding='utf-8').write(s); print('FIX22B4_OK')
