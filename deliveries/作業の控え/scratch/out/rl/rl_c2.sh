#!/bin/bash
# 直し版 RL1：継投の打席で、ヘッドコーチの助言と采配のボタンが前後の版でどう変わるか（写真で「ヘッド『マウンドへ』・マウンドへ(3)」に変わったのを見つけたため足した。合否の基準は無い。報告に書く）。
# 続き（再起動 2026-12-07 08時55分ごろのあと）：adv_O57zc9 は終わっていたので回さない。止まった adv_O57zd1 の記録は adv_O57zd1.log.interrupted_0859。
# 書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。道具は rl_probe.js の RL_ADV=1（同じセーブ・同じ手順）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/rl/c; mkdir -p $H/adv; SD=$S/out/ci4/k/c2d_state.json
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; tail -1 $H/$n.log | cut -c1-200; }
for v in O57zd1; do C2_SCENES=X C2_RELIEF=シコースキー,前田 C2_RINN=3 RL_ADV=1 run browser adv_$v 1800 node rl_probe.js $S/out/dot-npb.$v.html $SD $H/adv $v with "" 390x844 1 200; done
python3 -I - $H/adv/O57zc9.json $H/adv/O57zd1.json > $H/adv_cmp.txt 2>&1 <<'PY'
import json,sys
A=[json.load(open(f,encoding='utf-8'))['runs'][0] for f in sys.argv[1:3]]
for name,r in zip(['前 O57zc9','後 O57zd1'],A):
    print('==',name,'relief',r['relief']['at'],r['relief']['label'],'errs',len(r['errs']))
    for x in r['rtrace'][:6]:
        t=x['tr']; a=t.get('adv')
        print(' 段',x['k'],'打席の投手',t['ePid'],'守備の投手',t['Fpit'],'打者',t['bat'])
        print('   助言:',json.dumps(a,ensure_ascii=False)[:900])
        print('   ボタン:',t.get('cmds'))
ga=[x['tr'] for x in A[0]['rtrace']]; gb=[x['tr'] for x in A[1]['rtrace']]
keys=['Fpit','Fpc','bat','cnt','lastQ','logF','swPid','lead']
print('試合の状態（Fpit・Fpc・打者・カウント・球・記録・次の球の投手・1035）が全段で同じ:', len(ga)==len(gb) and all(all(a.get(k)==b.get(k) for k in keys) for a,b in zip(ga,gb)))
PY
echo "EXIT adv_cmp $?"; echo "RL_C_DONE $(date +%T)"
