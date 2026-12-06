// 修正48：選手カードの「体調」のページの故障の記録に、故障の判定の倍率が出る（ヘッドレスで、画面の部品のデータを確かめる）／getBody の atInjury
const path=require('path'),fs=require('fs');const [d,outF]=process.argv.slice(2);const D=require(path.resolve(d)+'/headless-api.js').DotHeadless;
(async()=>{const H=new D({seed:48,quiet:true});await H.run({command:'newSeason',args:{team:'G'}});await H.run({command:'advanceMonth'});await H.run({command:'advanceMonth'});
const N=H._N(),B=N.bd;const ev=(B.ev||[]).filter(e=>e.k==='inj'&&e.rk&&e.rk.m!=null);const e=ev[ev.length-1];
const blocks=H.ev('bdCardBlocks')(N,e.id);const rows=JSON.stringify(blocks);const m=rows.match(/故障の判定の倍率 ×[0-9.]+[^"]*/);
const gb=await H.run({command:'getBody',args:{id:e.id}});const hist=(gb.player||{}).injuryHistory||[];const at=hist.find(x=>x.atInjury);
const ok=!!m&&!!at&&Math.abs(at.atInjury.multiplier-e.rk.m)<1e-9;
const out={ok,id:e.id,name:(N.L.players[e.id]||{}).n,rk:e.rk,cardText:m&&m[0],getBodyAtInjury:at&&at.atInjury};fs.writeFileSync(outF,JSON.stringify(out,null,1));
process.stdout.write(`${ok?'PASS':'FAIL'} R48-CARD 選手カードの故障の記録に「故障の判定の倍率」が出て、getBody の atInjury と同じ値 ${JSON.stringify(out).slice(0,700)}\n`);process.exit(0);})().catch(e=>{process.stdout.write('ERROR '+e.stack+'\n');process.exit(1)});
