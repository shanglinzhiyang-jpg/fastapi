kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; H=$S/out/dot-npb.O57z.html; python3 - <<EOF
import re
L=open('$H',encoding='utf-8').readlines()
ff=L[27508]; names=re.findall(r'this\.(\w+)=p(\d+)',ff); names=[n for n,_ in sorted(names,key=lambda x:int(x[1]))]
ret=L[27538]; a=ret[ret.index('new FinalFacts(')+len('new FinalFacts('):]
# split top-level commas
args=[];depth=0;cur=''
for ch in a:
    if ch in '([{': depth+=1
    if ch in ')]}':
        if depth==0: args.append(cur); break
        depth-=1
    if ch==',' and depth==0: args.append(cur); cur=''; continue
    cur+=ch
print(len(names),len(args))
want=['first','sparse','two','three','full','ahead','ballsAhead','c00','c01','c02','c10','c11','c12','c22','c30','c32','last','whiff','foul','runner','dp','third','twoOut','loaded','empty','close','big','behind','early','tieLate','oneLead','pressure','setup','samples','lastFast','lastFork','lastSlider','lastCurve','lastChange','prevInner','prevOuter','prevHigh','prevLow','lastOK','lastGround','miss','fastRunner','repeated','cycle','success','lastTake','prior','priorHit']
for i,n in enumerate(names):
    if n in want: print(i,n,'=',args[i].strip()[:160])
EOF