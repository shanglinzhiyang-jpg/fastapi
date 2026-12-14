// 納品132 調整用（データの分け方 3.）の G と G−x の並びを作る。使い方: node mk_tune.js <outdir> [adopt] > q.txt
const S='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad', out=process.argv[2];
const sets=[]; const add=(name,save,spec)=>sets.push({name,save,spec});
add('TE_EA_S2014_9401',`${S}/c131/saves/S2014_open.json`,`${S}/c131/spec/final/EA_S2014_open_9401.json`);
add('TD_BL_L2018_9201',`${S}/c131/saves/L2018_0531.json`,`${S}/c131/spec/final/BL_L2018_0531_9201.json`);
add('TD_BL_D2007_2101',`${S}/c131/saves/D2007_0531.json`,`${S}/c131/spec/tune/BL_D2007_2101.json`);
add('TB_B_T2000_2001',`${S}/camp/saves/T2000_0430.json`,`${S}/c131/spec/tune/B_T2000_2001.json`);
add('TB_B_T2000_2002',`${S}/camp/saves/T2000_0430.json`,`${S}/c131/spec/tune/B_T2000_2002.json`);
add('TL_LT50_H2011open_2501',`${S}/c131/saves/H2011_open.json`,`${S}/c131/spec/tune/LT50_H2011open_2501.json`);
add('TC_CL_H2011_3101',`${S}/c131/saves/H2011_0531.json`,`${S}/c131/spec/tune/CL_H2011_3101.json`);
add('TC_CL_M2010_9301',`${S}/c131/saves/M2010_0531.json`,`${S}/c131/spec/final/CL_M2010_0531_9301.json`);
for (const sv of ['C2016','L2018','M2010']) for (const t of ['Z','W']) for (const sd of [9101,9102,9103,9104]) add(`TS_${t}_${sv}_${sd}`,`${S}/c131/saves/${sv}_0531.json`,`${S}/c131/spec/final/${t}_${sv}_0531_${sd}.json`);
for (const sv of ['BW2000','D2020']) for (const t of ['Z','W']) for (const sd of [9802,9803]) add(`TS2_${t}_${sv}_${sd}`,`${S}/c131/saves/${sv}_0531.json`,`${S}/c131/spec/fs2/${t}_${sv}_0531_${sd}.json`);
const V={G:{searchVersion:4}}; if (process.argv[3]!=='adopt') for (const k of ['laGate','defer','dep','modes','stage']) V['G-'+k]={searchVersion:4,searchOptions:{asc:{[k]:false}}}; V['G-injWait']={searchVersion:4,searchOptions:{injWait:false}}; /* adopt：採った部品だけの既定（patch_v4e）の版で、G と G−injWait だけ */
const fs=require('fs'); for (const s of sets) for (const f of [s.save,s.spec]) if (!fs.existsSync(f)) throw new Error('missing '+f);
const L=[]; for (const s of sets) for (const [k,o] of Object.entries(V)) L.push(`${s.save} ${s.spec} ${out}/${s.name}__${k}.json ${JSON.stringify(o)}`);
console.log(L.join('\n')); console.error(sets.length+' sets, '+L.length+' runs'); process.exit(0);
