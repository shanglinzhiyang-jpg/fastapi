kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; python3 - <<'EOF'
S='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad'
p=S+'/out/r100/run.sh'; s=open(p).read()
old=" t p7_c 5400 env BP_UNKNOWN=stop node p7_c.js $HD $O/p7/c $O/p7/c.json\n}"
new=""" t p7_c 5400 env BP_UNKNOWN=stop node p7_c.js $HD $O/p7/c $O/p7/c.json
 # 修正版 S2 の試験（計画 U-1〜U-6・L-1〜L-7・7章）
 t bp2_api 2400 env BP_UNKNOWN=stop node bp2_api.js $HD ../headless121 $O/bp2_api.json
 t s2_mode 3600 node s2_mode.js $HD $S/work/s2/r100_mode $O/s2_mode.json 41
 t s2_h1 1800 node s2_h1.js $S/work/s2/r100_h1 $O/s2_h1.json ../headless141,$HD
 t s2_open 3600 node s2_open.js ../out/dot-npb.O57w.html $H ../out/r98/p61/three/s0.browser.json ../work/trk/browser.json $O/s2_open.json
}"""
assert old in s; s=s.replace(old,new,1); open(p,'w').write(s)
p=S+'/out/r99/run.sh'; s=open(p).read()
old=" t p7_c 5400 node p7_c.js $HD $O/p7/c $O/p7/c.json\n}"
new=" t p7_c 5400 node p7_c.js $HD $O/p7/c $O/p7/c.json\n t bp2_api 2400 node bp2_api.js $HD ../headless121 $O/bp2_api.json # 修正版 S2 の r100 とくらべる土台（BP2-A10 の前の決まり）\n}"
assert old in s; s=s.replace(old,new,1); open(p,'w').write(s)
EOF
bash -n out/r99/run.sh && bash -n out/r100/run.sh && echo ok