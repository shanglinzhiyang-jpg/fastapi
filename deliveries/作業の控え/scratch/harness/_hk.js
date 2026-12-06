const {boot,newMgrGame}=require('./lib');
(async()=>{const {b,p,errs}=await boot(process.argv[2]);
await p.evaluate(()=>{for(const id of ['title','newgame'])document.getElementById(id).classList.add('hide'); try{window.__TitleFX.stop()}catch(e){} });
await newMgrGame(p,{team:'BW',league:{BW:1988,H:1988}}); await p.waitForTimeout(5000);
for(let i=0;i<3;i++){await p.keyboard.press('KeyX');await p.waitForTimeout(300);}
await p.screenshot({path:process.argv[3]});console.log(errs.slice(0,3));await b.close();process.exit(0)})();
