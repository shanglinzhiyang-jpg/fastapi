// 納品133：最終評価用の spec を新しいセーブから作る（gen_specs.js）。spec を作るだけで、キャンペーンは流さない（データの分け方 4.）。
// 使い方: node mkspec133.js <HD> <specDir>
const {execFileSync}=require('child_process'),fs=require('fs'),path=require('path');const [HD,SD]=process.argv.slice(2);fs.mkdirSync(SD,{recursive:true});
const SV=path.join(__dirname,'..','saves');const sv=n=>path.join(SV,`${n}.json`);
const gen=(save,tpl,seed)=>{const out=path.join(SD,`${tpl}_${save}_${seed}.json`);if(!fs.existsSync(out)){const r=execFileSync('node',[path.join(__dirname,'gen_specs.js'),HD,sv(save),tpl,String(seed),out]).toString();process.stderr.write(r.slice(0,300)+'\n');}return {save,tpl,seed,spec:out,key:`${tpl}_${save}_${seed}`};};
const sets={FS:[],FD:[],FC:[],FE:[],FL:[],FF:[],FG:[]};
for(const t of ['Z','W'])for(const s of ['S2009_0630','D2016_0630','F2025_0615','YB2011_0531'])for(const seed of [14101,14102,14103])sets.FS.push(gen(s,t,seed));
for(const s of ['G2014_0630','H2018_0531'])for(const seed of [14201,14202])sets.FD.push(gen(s,'BL',seed));
for(const s of ['L2009_0531','T2016_0531'])sets.FC.push(gen(s,'CL',14301));
sets.FE.push(gen('T2010_open','EA',14401));
sets.FL.push(gen('C2007_open','LT50',14501),gen('C2007_open','LT100',14502));
for(const s of ['G2018dh_0531','S2025_0531','T2014_0531'])sets.FF.push(gen(s,'FF',14601));
for(const t of ['FG1','FG2','FG3','FG4'])sets.FG.push(gen('M2016_0531',t,14701));
fs.writeFileSync(path.join(SD,'sets.json'),JSON.stringify(sets,null,1));console.log('sets',Object.values(sets).reduce((a,b)=>a+b.length,0));process.exit(0);
