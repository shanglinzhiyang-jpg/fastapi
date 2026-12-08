#!/bin/bash
# 作業の控え：scratchpad の作業（モジュール・試験の道具・試験の台本・報告・結果・覚え書き）を
# 作業ブランチに押す。コンテナの再起動で scratchpad とローカルのリポジトリは消えるため。
# 使い方: 控え.sh ["コミットの見出し"]
#   - 1 ファイル 3 MB 以下だけ写す。大きいもの・HTML・engine.js は写さず、大きさと sha256 を SKIPPED.tsv / BUILDS.tsv に書く。
#   - flock で 1 つずつ動く（自動の繰り返しと手で呼ぶのが重なっても壊れない）。
set -u
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
R=/home/user/fastapi
B=claude/new-session-z3bet9
D=$R/deliveries/作業の控え/scratch
MSG=${1:-"作業の控え（自動）"}
exec 9>/tmp/hikae.lock
flock -w 600 9 || { echo "HIKAE lock timeout"; exit 1; }
cd $R || exit 1
cur=$(git rev-parse --abbrev-ref HEAD)
[ "$cur" = "$B" ] || { echo "HIKAE wrong branch $cur"; exit 1; }
python3 - "$S" "$D" <<'PY'
import os, sys, shutil, hashlib, fnmatch
S, D = sys.argv[1], sys.argv[2]
MAX = 3*1024*1024
EXT = ('.js','.mjs','.sh','.md','.tsv','.json','.txt','.log','.py','.csv','.out','.err')
# 写す場所（S からの相対）。glob 可。
# 2026-12-08 02:21 の再起動のあと：CI4 の各段・第3段.2・修正51-2・#123 の作業と結果、回帰試験 r110〜r123 を足した（それまで work/ci4 と out/ci4 だけだった）
ROOTS = ['work/ci4[a-z0-9]*','work/s32','work/b2b5','work/b2b6','work/f512','out/ci4[a-z0-9]*','out/s32','out/b2b5','out/b2b6','out/f512','out/i123','work/i123v4','out/r11[0-9]','out/r12[0-3]','locks/stale_*',
         'work/s1','work/s2','work/s3','work/ci4','work/bp10/mods_v','work/eq44','work/regen','harness','recover','NOTES.md','*.md','work/*.sh','work/*.md',
         'out/r99','out/r102','out/r103','out/r104','out/r105','out/r106','work/rl','out/rl','work/ci4b','out/ci4b','out/ci4c','out/rerun','out/r100','out/r101*','out/s31','out/ci4','out/r76/*.log','inputs/MANIFEST.json','review_s2s3']
SKIP_SUB = ('/replay_quarantine/', '/cmdout/')
HL_GLOBS = ['headless14[1-9]*','headless15*','headless16*']
SKIP_DIRS = {'node_modules','.git'}
skipped, builds, n, tot = [], [], 0, 0
def sha(p):
    h = hashlib.sha256()
    with open(p,'rb') as f:
        for b in iter(lambda: f.read(1<<20), b''): h.update(b)
    return h.hexdigest()[:16]
def put(src, rel):
    global n, tot
    st = os.stat(src)
    if not rel.endswith(EXT) and not os.path.basename(src) in ('Makefile',):
        return
    if st.st_size > MAX:
        skipped.append((rel, st.st_size, sha(src))); return
    dst = os.path.join(D, rel)
    if os.path.exists(dst):
        d = os.stat(dst)
        if d.st_size == st.st_size and int(d.st_mtime) >= int(st.st_mtime):
            n += 1; tot += st.st_size; return
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copy2(src, dst); n += 1; tot += st.st_size
def walk(rel0):
    p0 = os.path.join(S, rel0)
    if os.path.isfile(p0):
        put(p0, rel0); return
    for dp, dns, fns in os.walk(p0):
        dns[:] = [d for d in dns if d not in SKIP_DIRS]
        for fn in fns:
            src = os.path.join(dp, fn); rel = os.path.relpath(src, S)
            if os.path.islink(src): continue
            if any(k in '/'+rel for k in SKIP_SUB): continue
            put(src, rel)
import glob
for r in ROOTS:
    for p in sorted(glob.glob(os.path.join(S, r))):
        walk(os.path.relpath(p, S))
for g in HL_GLOBS:
    for p in sorted(glob.glob(os.path.join(S, g))):
        if not os.path.isdir(p): continue
        for dp, dns, fns in os.walk(p):
            for fn in fns:
                src = os.path.join(dp, fn); rel = os.path.relpath(src, S)
                if fn == 'engine.js':
                    builds.append((rel, os.stat(src).st_size, sha(src))); continue
                put(src, rel)
for p in sorted(glob.glob(os.path.join(S, 'out', 'dot-npb.O57[w-z]*.html'))):
    builds.append((os.path.relpath(p, S), os.stat(p).st_size, sha(p)))
os.makedirs(D, exist_ok=True)
with open(os.path.join(D, 'SKIPPED.tsv'), 'w') as f:
    f.write('path\tbytes\tsha256_16\n'); [f.write('%s\t%d\t%s\n' % r) for r in sorted(skipped)]
with open(os.path.join(D, 'BUILDS.tsv'), 'w') as f:
    f.write('path\tbytes\tsha256_16\n'); [f.write('%s\t%d\t%s\n' % r) for r in sorted(builds)]
print('HIKAE files=%d bytes=%d skipped=%d builds=%d' % (n, tot, len(skipped), len(builds)))
if tot > 400*1024*1024: print('HIKAE too big'); sys.exit(3)
PY
rc=$?; [ $rc -eq 0 ] || exit $rc
git add -A deliveries/作業の控え
if git diff --cached --quiet; then echo "HIKAE nothing new"; exit 0; fi
git commit -q -m "$MSG

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_018JtMvLWoGS1AZgH1D8ZESZ" || exit 1
for i in 1 2 3 4 5; do
  if git push -q -u origin $B 2>/tmp/hikae.push.err; then echo "HIKAE pushed $(git rev-parse --short HEAD)"; exit 0; fi
  if grep -q 'rejected\|fetch first\|non-fast-forward' /tmp/hikae.push.err; then
    git fetch -q origin $B && git merge -q --no-edit FETCH_HEAD
  fi
  sleep $((i*4))
done
echo "HIKAE push FAILED"; cat /tmp/hikae.push.err; exit 1
