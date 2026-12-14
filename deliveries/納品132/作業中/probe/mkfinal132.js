// 納品132：最終評価用の spec を作り（gen_specs.js、新しいセーブから）、q3.sh のキューを書く。コードを固めたあとで 1 回だけ流す（データの分け方 4.）。
// 使い方: node mkfinal132.js <HD> <specDir> <outDir> <queue.txt>
const {execFileSync}=require('child_process'),fs=require('fs'),path=require('path');const [HD,SD,OD,Q]=process.argv.slice(2);fs.mkdirSync(SD,{recursive:true});fs.mkdirSync(OD,{recursive:true});
const SV=path.join(__dirname,'..','saves');const sv=n=>path.join(SV,`${n}.json`);
const gen=(save,tpl,seed)=>{const out=path.join(SD,`${tpl}_${save}_${seed}.json`);if(!fs.existsSync(out)){const r=execFileSync('node',[path.join(__dirname,'gen_specs.js'),HD,sv(save),tpl,String(seed),out]).toString();process.stderr.write(r.slice(0,400)+'\n');}return {save,tpl,seed,spec:out,key:`${tpl}_${save}_${seed}`};};
const M={A:{strategy:'naive'},B:{searchVersion:1},C:{searchVersion:2},D:{searchVersion:3},E:{searchVersion:3,searchOptions:{budget:true}},F:{searchVersion:3,searchOptions:{injWait:true}},G:{searchVersion:4},Gall:{searchVersion:4,searchOptions:{asc:{laGate:true,defer:true,dep:true,modes:true,stage:true}}}}; /* Gall：ASC の 5 つの部品を全部入れた版 4（参考だけ。採否・合格基準には使わない。最終評価を流す前に決めた。調べ_132-3 §7） */
const sets={FS:[],FD:[],FC:[],FE:[],FL:[],FF:[],FG:[]};
for(const t of ['Z','W'])for(const s of ['Bu2004_0531','G2004_0531','T2004_0531','C2004_0531'])for(const seed of [13101,13102,13103])sets.FS.push(gen(s,t,seed));
for(const s of ['Bu2004_0531','G2004_0531'])for(const seed of [13201,13202])sets.FD.push(gen(s,'BL',seed));
for(const s of ['YB2008_0531','C2004_0531'])sets.FC.push(gen(s,'CL',13301));
sets.FE.push(gen('S2004_open','EA',13401));
sets.FL.push(gen('L2004_open','LT50',13501),gen('L2004_open','LT100',13502));
for(const s of ['H2008dh_0531','F2008_0531','M2004_0531'])sets.FF.push(gen(s,'FF',13601));
for(const t of ['FG1','FG2','FG3','FG4'])sets.FG.push(gen('T2004_0531',t,13701));
const L=[];const line=(x,m)=>L.push([sv(x.save),x.spec,path.join(OD,`${x.key}__${m}.json`),JSON.stringify(M[m])].join(' '));
/* 長いものから（FE・FL・FD を先に） */
for(const fam of ['FE','FL','FD','FF','FC'])for(const x of sets[fam])for(const m of ['C','D','E','F','G','Gall'])line(x,m);
for(const fam of ['FE','FL','FD','FF','FC']){const x=sets[fam][0];for(const m of ['A','B'])line(x,m);}
for(const x of sets.FS)for(const m of ['A','B','C','D','E','F','G','Gall'])line(x,m);
for(const x of sets.FG)for(const m of ['C','G'])line(x,m);
fs.writeFileSync(Q,L.join('\n')+'\n');fs.writeFileSync(path.join(SD,'sets.json'),JSON.stringify(sets,null,1));console.log('lines',L.length);process.exit(0);
