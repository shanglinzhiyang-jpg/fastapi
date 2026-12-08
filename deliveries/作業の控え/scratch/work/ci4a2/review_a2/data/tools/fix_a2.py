# CI4 本体A-2：shadow のモジュール tm_O53_99_zzci4b.js を直す（計画 CI4_BODY_A2_PLAN.md の M1〜M9）。書いた時刻はファイルの保存の時刻を見ること。
# python3 -I fix_a2.py <もとの mods_h1 のモジュール> <書き出す先>。区間の頭と終わりの行の文字を確かめてから、区間を丸ごと置きかえる。view の1行は文字が1か所だけにあることを確かめて置きかえる。
import sys,os
src,dst=sys.argv[1],sys.argv[2]; D=os.path.dirname(os.path.abspath(__file__))
L=open(src,encoding='utf-8').read().split('\n')
def chk(i,start): assert L[i-1].startswith(start),(i,L[i-1][:60],start)
chk(1,'// ===== CI4 本体 第A段'); chk(22,'}'); chk(23,'{'); chk(29,'  const now = ');
chk(30,'  // ---- 記録（メモリだけ） ----'); chk(38,'  const bin = '); chk(39,'  // ---- 着く区画の求積'); chk(155,'  // ---- 1球の記録を作る'); chk(280,'}')
assert len(L) in (280,281),len(L)
rd=lambda f: open(os.path.join(D,f),encoding='utf-8').read().rstrip('\n').split('\n')
out=rd('p_head.js')+L[22:29]+rd('p_rec.js')+L[38:154]+rd('p_tail.js')
s='\n'.join(out)+'\n'
old="    const p = st.p || {}, b = st.b || {}, ps = st.pitcher,"
assert s.count(old)==1
new=("    // M1：能力（ctl・sta・th）は試合の選手の表の素の選手から読む。自分の選手の球の st.p は rat の写し（その日の調子 ctx.me.cond と隠れた補正 ctx.me.adj を足した値）なので読まない\n"
     "    const sp = st.p || {}, cx = st.ctx || {}, me = cx.me && cx.me.p ? cx.me.p : null; let raw = null; try { raw = sp.id != null && typeof cx.P === 'function' ? cx.P(sp.id) : null; } catch (e) { raw = null; }\n"
     "    const p = raw && typeof raw === 'object' ? raw : me && sp.id != null && sp.id === me.id ? me : sp, b = st.b || {}, ps = st.pitcher,")
s=s.replace(old,new)
code='\n'.join(l for l in s.split('\n') if not l.lstrip().startswith('//'))  # 注の行は除いて確かめる
for bad in ['ST.games','CI4SH_VER.games','G.s.','Math.random','RND(','gauss(','chance(']: assert bad not in code,bad
open(dst,'w',encoding='utf-8').write(s); print('WROTE',dst,len(s.split('\n')))
