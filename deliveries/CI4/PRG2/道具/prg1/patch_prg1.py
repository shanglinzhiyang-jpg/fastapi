# CI4 PRG2 PRG-1：差しかえの所（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §10 D13 の追記）を mods の写しに当てる。python3 -I patch_prg1.py <mods の dir>
#  土台は PRG-0 の mods（work/prg0/mods_O57zh2a。zzci4a の CI4_LIVE・球跡タブ・alog の差しかえはもう入っている）。
#  ・zzci4a：CI4_PRE（理由を作った瞬間の状態の写し。WeakMap 鍵＝finalEvidence が返した理由の物）を宣言し、第2段.1 の finalEvidence の包みの中で、
#            生中継の試合（ctx.live）だけ、返った理由ごとに写しを置く（読むだけ・1行。記録の行の欄と同じ名前と値：打席の球の数は記録の前に +1 されるので n＋1）。
#            投げる前の球跡タブの文を、投げたあとの記録の行の文と同じ作り方にするため（PRG-0 の P9-live-before-after を保つ）。
#  ・zzci4r（この dir の tm_O53_99_zzci4r.js。prg2_build.py がデータの区間を書いた物）を mods に写す。
#  どの所も1回だけ当たることを確かめる（当たらない・2回以上は止める）。書いた時刻はファイルの保存の時刻（git の commit）を見ること。
import sys, os, shutil
M = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))


def sub(path, old, new):
    s = open(path, encoding='utf-8').read()
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'STOP {os.path.basename(path)}：当てる所が {n} 回（1回であること）：{old[:80]}')
    open(path, 'w', encoding='utf-8').write(s.replace(old, new))


a = os.path.join(M, 'tm_O53_99_zzci4a.js')
sub(a, 'const CI4_LIVE = new WeakMap();\n',
    'const CI4_LIVE = new WeakMap();\n'
    '// CI4 PRG2 PRG-1（計画 §10 D13 の追記）：生中継の試合で、finalEvidence が理由を作った瞬間の状態の写し。鍵＝返った理由の物（WeakMap）。読むだけ。\n'
    '//   欄は記録の行（finalCommit の trace）と同じ名前と値。打席の球の数（n）は finalCommit の前に +1 されるので、判断のときの値に +1 する\n'
    'const CI4_PRE = new WeakMap();\n')
sub(a, "    try { const s0 = r && r.st; if (s0 && s0.ctx && s0.ctx.live && s0.g && s0.g.final) CI4_LIVE.set(s0.ctx, s0.g.final); } catch (e) { }   // CI4 PRG2 PRG-0 D1：参照を置くだけ（深い検査の切りかえに関係なく）\n",
    "    try { const s0 = r && r.st; if (s0 && s0.ctx && s0.ctx.live && s0.g && s0.g.final) CI4_LIVE.set(s0.ctx, s0.g.final); } catch (e) { }   // CI4 PRG2 PRG-0 D1：参照を置くだけ（深い検査の切りかえに関係なく）\n"
    "    try { const s0 = r && r.st; if (Array.isArray(out) && s0 && s0.ctx && s0.ctx.live && s0.cnt && s0.F && s0.F.T && s0.b && s0.p) { const sn = Object.freeze({ pa: s0.pa, n: (s0.cnt.n | 0) + 1, before: Object.freeze([s0.cnt.b, s0.cnt.s]), mask: s0.bit, outs: s0.outs, diff: s0.diff, inn: s0.inn, bt: +s0.bottom, side: s0.side, b: s0.b.id, p: s0.p.id, team: s0.F.T.id });"
    " for (const x of out) if (x && typeof x === 'object') CI4_PRE.set(x, sn); } } catch (e) { }   // CI4 PRG2 PRG-1：写しを置くだけ\n")
shutil.copyfile(os.path.join(HERE, 'tm_O53_99_zzci4r.js'), os.path.join(M, 'tm_O53_99_zzci4r.js'))
print('PATCH_PRG1_OK')
