#!/bin/bash
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/prg2e/cs114
AI5='{"duelLearning":0}'
AI3b='{"batterBrain":1,"pitcherBrain":2,"counterLead":2,"pitchEngine":1}'
AI2='{"batterBrain":1,"pitcherBrain":1,"counterLead":2,"pitchEngine":1}'
AI4='{"batterBrain":2,"pitcherBrain":2,"counterLead":2,"pitchEngine":1}'
r() { bash /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness/heavy.sh hl timeout 1800 node -r /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/prg2e/keep_err.js /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/prg2e/cs114/tool.js /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/headless172d /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/prg2e/cs114/$1 --mode strict --year $2 --seed $3 --opts "$4" --call 0 --e1 0 > /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/prg2e/cs114/$1.log 2>&1; echo "$1 rc=$?" >> /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/prg2e/cs114/done.txt; }
r c1 2004 601 "$AI5"
r c3 2007 602 "$AI3b"
r c5 2011 601 "$AI2"
r c7 2013 602 "$AI4"
echo ALLDONE >> /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/prg2e/cs114/done.txt
