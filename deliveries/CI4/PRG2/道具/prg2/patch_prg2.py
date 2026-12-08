# CI4 PRG2 PRG-2：差しかえの所（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §10 D22）を mods の写しに当てる。python3 -I patch_prg2.py <mods の dir>
#  土台は PRG-1 の mods（work/prg1/mods_O57zh3b。zzci4a の CI4_LIVE・CI4_PRE・球跡タブ・alog の差しかえはもう入っている）。
#  ・zzci4a：CI4_PRE（理由を作った瞬間の状態の写し）に、捕手の主の型 style（記録の行の style と同じ形の配列。値は st.prof.main だけ）を足す。
#            1035 の finalCommit の記録の行は style:[st.prof.main, 対戦の投手の型, 対戦の打者の型]。PRG2 は style[0] しか読まないので写しは [st.prof.main] だけ。
#            st は判断と記録で同じ物（leadSetup が投球ごとに作る）なので、投げる前と投げたあとで同じ値になる（P9-live-before-after を保つ）。
#  ・zzci4r（この dir の tm_O53_99_zzci4r.js。prg2_build2.py がデータの区間を書いた物）を mods に写す。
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
sub(a, "side: s0.side, b: s0.b.id, p: s0.p.id, team: s0.F.T.id });",
    "side: s0.side, b: s0.b.id, p: s0.p.id, team: s0.F.T.id, style: s0.prof ? Object.freeze([s0.prof.main]) : null });")
sub(a, "CI4_PRE.set(x, sn); } } catch (e) { }   // CI4 PRG2 PRG-1：写しを置くだけ\n",
    "CI4_PRE.set(x, sn); } } catch (e) { }   // CI4 PRG2 PRG-1：写しを置くだけ（PRG-2：捕手の主の型 style を足した。計画 §10 D22）\n")
shutil.copyfile(os.path.join(HERE, 'tm_O53_99_zzci4r.js'), os.path.join(M, 'tm_O53_99_zzci4r.js'))
print('PATCH_PRG2_OK')
