kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; node -e "
const j=require('$S/work/ci4/in/real_2004_G_O57wa.json'); console.log(Object.keys(j)); const st=j.state||j.save||j; console.log(Object.keys(st).slice(0,20));
const N=st.npb||(st.state&&st.state.npb); console.log(N?Object.keys(N).length:'noN'); console.log(Object.keys(N.plog.y), N.plog.v); const Y=N.plog.y['2004']; console.log(Object.keys(Y), Y.g.length, Y.id.length, Y.tp, Y.rk.slice(0,20)); console.log(JSON.stringify(Y.g[0]).slice(0,300));
const B=N.S.ai1035; console.log(Object.keys(B)); console.log(B.recent.length, B.recent.map(g=>[g.key,g.rows.length,g.tuning]).slice(0,3)); console.log(JSON.stringify(B.recent[0].rows[5]).slice(0,1500));
"