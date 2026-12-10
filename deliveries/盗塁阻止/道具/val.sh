cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/csr
H=../../headless173l; rm -f res/VAL
run(){ node cal.js $H "$@" > res/$(basename $5 .json).txt 2>&1; }
run 11 2004 G on res/f_11_on.json & run 23 2010 G on res/f_23_on.json & run 41 2004 G on res/f_41_on.json & run 42 2010 G on res/f_42_on.json & wait
run 43 2004 T on res/f_43_on.json & run 44 2004 G on res/f_44_on.json physics-v1 & run 41 2004 G base res/f_41_base.json & run 42 2010 G base res/f_42_base.json & wait
run 43 2004 T base res/f_43_base.json & run 44 2004 G base res/f_44_base.json physics-v1 & wait
echo done > res/VAL
