# 会話の記録（ops.json）の操作を時間の順に再生して、消えたファイルを作りなおす。
# 試験は走らせない（fakebin の node は、エンジン・ブラウザを使うものを飛ばす。setsid/nohup は何もしない）。
# リポジトリへの書きこみは fakerepo に向ける（リポジトリはリモートから最新）。
import json, os, subprocess, signal, time, sys
S='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad'; R=S+'/recover'
ops=json.load(open(R+'/ops.json'))
START=int(sys.argv[1]); END=int(sys.argv[2])
SKIP={1226:'heavy.sh の試験（試験だけ）', 376:'会話の記録の grep（読むだけ）'}
FAKE=R+'/fakerepo'
env=dict(os.environ); env['PATH']=R+'/fakebin:'+env['PATH']; env['S']=S
PRE='kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }\n'
log=open(R+'/replay_log.jsonl','a'); prog=open(R+'/replay_progress.txt','a')
def rec(o, act, **kw):
    d=dict(i=o['i'], ts=o['ts'], name=o['name'], act=act); d.update(kw)
    log.write(json.dumps(d, ensure_ascii=False)+'\n'); log.flush()
    prog.write('%d %s %s %s %s\n' % (o['i'], o['ts'][11:19], o['name'], act, kw.get('note',''))); prog.flush()
def score(orig, out):
    L=[l.strip() for l in (orig or '').split('\n') if l.strip() and 'Shell cwd was reset' not in l][:200]
    if not L: return None
    return round(sum(1 for l in L if l in out)/len(L), 3)
for o in ops:
    i=o['i']
    if i<START or i>END: continue
    nm=o['name']
    if nm=='Read': continue
    if i in SKIP: rec(o,'skip',note=SKIP[i]); continue
    if nm in ('Write','Edit'):
        p=o['input']['file_path']
        if p.startswith('/home/user/fastapi'): rec(o,'repo-skip',note=p[-80:]); continue
        if o.get('isError'): rec(o,'orig-error-skip',note=p[-80:]); continue
        if nm=='Write':
            os.makedirs(os.path.dirname(p), exist_ok=True); open(p,'w').write(o['input']['content']); rec(o,'write',note=p[len(S)+1:]); continue
        try: s=open(p).read()
        except Exception as e: rec(o,'EDIT-NOFILE',note=p[len(S)+1:]); continue
        old=o['input']['old_string']; new=o['input']['new_string']; c=s.count(old)
        if o['input'].get('replace_all'):
            if c==0: rec(o,'EDIT-MISS',note=p[len(S)+1:]); continue
            s=s.replace(old,new)
        else:
            if c!=1: rec(o,'EDIT-MISS',note='%s count=%d'%(p[len(S)+1:],c)); continue
            s=s.replace(old,new,1)
        open(p,'w').write(s); rec(o,'edit',note=p[len(S)+1:]); continue
    if nm!='Bash': continue
    cmd=o['input']['command'].replace('/home/user/fastapi', FAKE)
    sf=R+'/cmd/%d.sh'%i; os.makedirs(R+'/cmd',exist_ok=True); open(sf,'w').write(PRE+cmd)
    of=R+'/cmdout/%d.out'%i; os.makedirs(R+'/cmdout',exist_ok=True)
    env['REPLAY_OP']=str(i); t0=time.time()
    with open(of,'w') as f:
        p=subprocess.Popen(['bash',sf], cwd=FAKE, env=env, stdin=subprocess.DEVNULL, stdout=f, stderr=subprocess.STDOUT, start_new_session=True)
        try: rc=p.wait(timeout=1800)
        except subprocess.TimeoutExpired:
            os.killpg(p.pid, signal.SIGKILL); rc='TIMEOUT'
        t1=time.time()
        while True:
            try: os.killpg(p.pid,0)
            except ProcessLookupError: break
            if time.time()-t1>1800: os.killpg(p.pid, signal.SIGKILL); rc=str(rc)+'+BGKILL'; break
            time.sleep(0.5)
    out=open(of,errors='replace').read()
    rec(o,'bash',rc=rc, sec=round(time.time()-t0,1), score=score(o.get('result'), out), out=out[:3000], orig=(o.get('result') or '')[:3000], note='rc=%s %.0fs score=%s'%(rc,time.time()-t0,score(o.get('result'),out)))
prog.write('REPLAY_DONE %d-%d\n'%(START,END)); prog.flush()
