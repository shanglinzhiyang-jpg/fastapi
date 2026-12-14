S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/c132
for k in dep defer modes laGate stage; do
  node --expose-gc --max-old-space-size=2096 probe/run3.js $S/headless180 $S/c131/saves/L2018_0531.json $S/c131/spec/final/W_L2018_0531_9104.json - dbg/W4_G-$k.json "{\"searchVersion\":4,\"searchOptions\":{\"asc\":{\"$k\":false}}}" > dbg/W4_G-$k.log 2>&1
done
touch dbg/w4abl.done
