kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; python3 - <<'EOF'
p='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness/ci4_fix.js'; s=open(p,encoding='utf8').read()
a="pitches: [P(0, 0, 0, 0, 0, 0, 2), P(0, 0, 0, 0, 1, 0, 2)"; assert s.count(a)==1; s=s.replace(a,"pitches: [P(0, 0, 1, 0, 0, 0, 2), P(0, 0, 0, 0, 1, 0, 2)")
s=s.replace("// 3ボールから四球","// 3ボールから四球（1球目は要求ストレート・実投球カーブ＝区画だけ一致）")
b="const wC = { n: 250, shake: [50, 250], agreed: [225, 250], req: [7, 5, 6], forming: [false, true] };"; assert s.count(b)==1; s=s.replace(b,"const wC = { n: 250, shake: [50, 250], agreed: [225, 250], req: [7, 4, 5], forming: [false, true] };")
s=s.replace("要求7球のうち球種と区画 5・区画 6","要求7球のうち球種と区画 4・区画 5")
c="condT('CI-265 条件', ['zoneOnly', 'pitchOnly'], '合意の規則の条件 zoneOnly・pitchOnly（コースだけ・球種だけ変えた）の理由で、合意の球種と区画を両方書きかえ → cond', x => {"
assert s.count(c)==1
s=s.replace(c,"T('CI-265 条件', '合意の規則の条件 zoneOnly・pitchOnly（コースだけ・球種だけ変えた）の理由で、合意の球種と区画を両方書きかえ → cond', x => rq(x)[0] && rq(x)[0].ca && ruleHas(x, ['zoneOnly', 'pitchOnly'], 'agreement'), x => {")
d="const o = otherPitch(x.ag[0]); x.ag = [o, (x.ag[1] + 3) % 9]; });"; assert s.count(d)==1; s=s.replace(d,"const o = otherPitch(x.ag[0]); x.ag = [o, (x.ag[1] + 3) % 9]; }, 'cond');")
open(p,'w',encoding='utf8').write(s)
EOF
node --check ci4_fix.js && echo OK; pkill -f "ci4_quick.js"; sleep 1; cat > $S/out/ci4/chain1.sh <<EOF
#!/bin/bash
# CI4 第1段：本物の記録の確かめ（quick → real）と fixture（fix）を、ヘッドレス1つ分の枠で順に
S=$S; cd \$S/harness; O=\$S/out/ci4
node ci4_quick.js ../headless150c ../work/ci4/in/real_2004_G_O57wa.json \$O/quick1.json > \$O/quick1.log 2>&1; echo "EXIT quick \$?"
node ci4_real.js ../out/dot-npb.O57zc1.html ../work/ci4/in/real_2004_G_O57wa.json \$O/quick1.json \$O/real1.json > \$O/real1.log 2>&1; echo "EXIT real \$?"; grep SUMMARY \$O/real1.log
node ci4_fix.js ../headless150c ../work/ci4/in/real_2004_G_O57wa.json \$O/fix1.json > \$O/fix1.log 2>&1; echo "EXIT fix \$?"; grep SUMMARY \$O/fix1.log
EOF
chmod +x $S/out/ci4/chain1.sh; (timeout 3600 bash heavy.sh hl bash $S/out/ci4/chain1.sh > $S/out/ci4/chain1.out 2>&1; echo "CHAIN1_DONE $?" >> $S/out/ci4/chain1.out) & sleep 1; echo queued