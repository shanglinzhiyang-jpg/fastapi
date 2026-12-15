// 納品133 調整用（データの分け方 3.：132 の調整用 40 組＋132 の最終評価用 40 組）の並びを書く。
// 使い方: node mk_tune133.js <outdir> <label>=<上書きJSON> [<label>=<JSON> ...] [--only=t2|f1] > q.txt
// 出力の名前：<組>__<label>.json（132 の調整用は 132 と同じ組の名前、132 の最終評価用は 132 の f1 と同じ名前）
const S='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad',fs=require('fs');
const args=process.argv.slice(2),out=args[0],only=(args.find(a=>a.startsWith('--only='))||'').slice(7);const V=args.slice(1).filter(a=>!a.startsWith('--')).map(a=>{const k=a.indexOf('=');return [a.slice(0,k),a.slice(k+1)];});
const sets=[];const add=(name,save,spec,grp,cost)=>sets.push({name,save,spec,grp,cost});
// 132 の調整用（mk_tune.js と同じ）
add('TE_EA_S2014_9401',`${S}/c131/saves/S2014_open.json`,`${S}/c131/spec/final/EA_S2014_open_9401.json`,'t2',9);
add('TD_BL_L2018_9201',`${S}/c131/saves/L2018_0531.json`,`${S}/c131/spec/final/BL_L2018_0531_9201.json`,'t2',8);
add('TD_BL_D2007_2101',`${S}/c131/saves/D2007_0531.json`,`${S}/c131/spec/tune/BL_D2007_2101.json`,'t2',8);
add('TB_B_T2000_2001',`${S}/camp/saves/T2000_0430.json`,`${S}/c131/spec/tune/B_T2000_2001.json`,'t2',7);
add('TB_B_T2000_2002',`${S}/camp/saves/T2000_0430.json`,`${S}/c131/spec/tune/B_T2000_2002.json`,'t2',7);
add('TL_LT50_H2011open_2501',`${S}/c131/saves/H2011_open.json`,`${S}/c131/spec/tune/LT50_H2011open_2501.json`,'t2',3);
add('TC_CL_H2011_3101',`${S}/c131/saves/H2011_0531.json`,`${S}/c131/spec/tune/CL_H2011_3101.json`,'t2',2);
add('TC_CL_M2010_9301',`${S}/c131/saves/M2010_0531.json`,`${S}/c131/spec/final/CL_M2010_0531_9301.json`,'t2',2);
for (const sv of ['C2016','L2018','M2010']) for (const t of ['Z','W']) for (const sd of [9101,9102,9103,9104]) add(`TS_${t}_${sv}_${sd}`,`${S}/c131/saves/${sv}_0531.json`,`${S}/c131/spec/final/${t}_${sv}_0531_${sd}.json`,'t2',1);
for (const sv of ['BW2000','D2020']) for (const t of ['Z','W']) for (const sd of [9802,9803]) add(`TS2_${t}_${sv}_${sd}`,`${S}/c131/saves/${sv}_0531.json`,`${S}/c131/spec/fs2/${t}_${sv}_0531_${sd}.json`,'t2',1);
// 132 の最終評価用（mkfinal132.js の sets.json と同じ）
const F=JSON.parse(fs.readFileSync(`${S}/c132/spec/final132/sets.json`));const cost={FE:9,FD:8,FL:3,FF:2,FC:2,FS:1,FG:0};
for (const fam of Object.keys(F)) for (const x of F[fam]) add(x.key,`${S}/c132/saves/${x.save}.json`,x.spec,'f1',cost[fam]);
for (const s of sets) for (const f of [s.save,s.spec]) if (!fs.existsSync(f)) throw new Error('missing '+f);
const L=[];const ss=sets.filter(s=>!only||s.grp===only).sort((a,b)=>b.cost-a.cost);
for (const s of ss) for (const [k,o] of V) L.push(`${s.save} ${s.spec} ${out}/${s.name}__${k}.json ${o}`);
console.log(L.join('\n'));console.error(ss.length+' sets, '+L.length+' runs');process.exit(0);
