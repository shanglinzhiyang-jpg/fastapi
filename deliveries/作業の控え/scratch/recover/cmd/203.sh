kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; for n in O57wa O57wb; do python3 -c "import json;g=json.load(open('root90/var/$n/out/manifest.O53.json'))['guards'];print('$n',g['outside_factory_identical'],g['final1035_only_det_pow_rewrites'],g['final1035_sha256'][:16])"; done
cat > harness/s1_base.js <<'EOF'
// S1：シーズンの終わりのセーブを作る（AI DIRECT。p7_c.js の C2-3 と同じ手順）。node s1_base.js <headlessDir> <outDir> <mode> <seed>
const fs = require('fs'), path = require('path');
const [hdir, odir, mode, seedA] = process.argv.slice(2), { AiDirect } = require(path.resolve(hdir) + '/ai-direct.js');
(async () => { fs.rmSync(odir, { recursive: true, force: true }); fs.mkdirSync(odir, { recursive: true }); const base = path.join(odir, 'cur.json');
  const D = new AiDirect({ save: base, mode: 'continuous', diag: () => {} }); let r = await D.run('init', { save: base, team: 'G', seed: +seedA }); if (!r.ok) throw new Error('init ' + JSON.stringify(r.error));
  if (mode !== 'legacy') { r = await D.run('physics', { save: base, set: mode }); if (!r.ok) throw new Error('physics ' + JSON.stringify(r.error)); }
  let n = 0; do { r = await D.run('advance', { save: base, mode: 'continuous', until: 'season-end', report: 'none' }); n++; } while (r.ok && r.stopReason !== 'season-end' && n < 30);
  console.log('done', r.ok, r.stopReason, n); process.exit(r.ok ? 0 : 1); })().catch(e => { console.error(e); process.exit(1); });
EOF
mkdir -p work/s1/t; cd harness
nohup bash -c "timeout 7200 node s1_zh.js ../headless141a ../work/s1/t/zh_a ../work/s1/t/zh_a.json 30 > ../work/s1/t/zh_a.log 2>&1; echo EXIT \$? >> ../work/s1/t/zh_a.log" > /dev/null 2>&1 &
nohup bash -c "timeout 7200 node s1_zh.js ../headless140 ../work/s1/t/zh_old ../work/s1/t/zh_old.json 30 legacy,shadow,physics-v1 1 > ../work/s1/t/zh_old.log 2>&1; echo EXIT \$? >> ../work/s1/t/zh_old.log" > /dev/null 2>&1 &
nohup bash -c "timeout 3600 node s1_base.js ../headless140 ../work/s1/t/base_leg legacy 27 > ../work/s1/t/base_leg.log 2>&1; echo EXIT \$? >> ../work/s1/t/base_leg.log" > /dev/null 2>&1 &
sleep 60; tail -3 ../work/s1/t/zh_a.log ../work/s1/t/zh_old.log ../work/s1/t/base_leg.log | cut -c1-300