kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; for R in r99 r100; do D=$S/out/$R; cp -n $D/run.sh $D/run.sh.preheavy; cp -n $D/p61.sh $D/p61.sh.preheavy; cp -n $D/go.sh $D/go.sh.preheavy
python3 - "$D" <<'PY'
import sys,re
D=sys.argv[1]
def fix(fn, lanes_browser, single):
    t=open(fn,encoding='utf-8').read()
    hd='t() { local name=$1 to=$2; shift 2; ( timeout $to "$@" > $O/$name.log 2>&1; echo EXIT $? >> $O/$name.log ); }'
    assert hd in t, fn
    t=t.replace(hd, hd+'\n# 重い試験の同時実行の制限（harness/heavy.sh）：Chromium の試験は tb、大きなメモリのヘッドレスは tz\ntb() { local name=$1 to=$2; shift 2; ( bash $S/harness/heavy.sh browser timeout $to "$@" > $O/$name.log 2>&1; echo EXIT $? >> $O/$name.log ); }\ntz() { local name=$1 to=$2; shift 2; ( bash $S/harness/heavy.sh zh timeout $to "$@" > $O/$name.log 2>&1; echo EXIT $? >> $O/$name.log ); }',1)
    out=[];lane=None
    for line in t.split('\n'):
        m=re.match(r'^(lane[A-E])\(\) \{',line)
        if m: lane=m.group(1)
        elif line.startswith('}'): lane=None
        if lane in lanes_browser and re.match(r'^ t ',line): line=' tb '+line[3:]
        for name,cls in single:
            if re.match(r'^ ?t '+name+r' ',line): line=re.sub(r'^( ?)t ',r'\1'+cls+' ',line)
        out.append(line)
    open(fn,'w',encoding='utf-8').write('\n'.join(out))
fix(D+'/run.sh',{'laneA','laneB'},[('s2_open','tb')])
fix(D+'/p61.sh',set(),[('p61_three','tb'),('p61_years','tz')])
g=open(D+'/go.sh',encoding='utf-8').read()
line='echo "%s start' % D.split('/')[-1]
chk='# 試験の入力の台帳（inputs/MANIFEST.json）を確かめる。無いものは保管の写しから戻す（ログに出す）。中身がちがうものがあれば始めない\n(cd $S/harness && node inputs_protect.js check --restore) > $S/out/%s/inputs_check.log 2>&1 || { echo "inputs check FAILED（inputs_check.log）" >> $S/out/%s/started.txt; exit 1; }\n' % (D.split('/')[-1],D.split('/')[-1])
i=g.index('\n',g.index(line))+1
g=g[:i]+chk+g[i:]
open(D+'/go.sh','w',encoding='utf-8').write(g)
PY
bash -n $D/run.sh && bash -n $D/p61.sh && bash -n $D/go.sh && echo "$R syntax ok"; grep -c "^ tb " $D/run.sh; grep -nE "tb s2_open|tb p61_three|tz p61_years" $D/run.sh $D/p61.sh | cut -c1-120; done; cat $S/out/r100/go.sh