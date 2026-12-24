"use strict";
(() => {
 const {Game,randomId}=MahjongEngine;const key="mjLocalHost-v1";
 const clean=n=>String(n||"").replace(/[\x00-\x1f\x7f]/g," ").trim().replace(/\s+/g," ").slice(0,24);
 const normal=n=>clean(n).toLocaleLowerCase("en");
 async function digest(s){let a=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(String(s||"").replace(/-/g,"").trim().toUpperCase()));return Array.from(new Uint8Array(a),x=>x.toString(16).padStart(2,"0")).join("");}
 function recoveryCode(){return randomId().slice(0,16).toUpperCase().match(/.{4}/g).join("-");}
 class LocalScores {
  constructor(storage=localStorage){this.storage=storage;this.data=JSON.parse(storage.getItem(key)||'{"hostName":"","devices":{},"codes":{},"scores":{},"rounds":{}}');}
  save(d){this.storage.setItem(key,JSON.stringify(d));this.data=d;}
  copy(){return JSON.parse(JSON.stringify(this.data));}
  lock(id,name){let old=this.data.devices[id];return !old||normal(old)===normal(name);}
  name(id){return this.data.devices[id]||"";}
  async register(id,name,recovery,host){if(!this.lock(id,name)||host&&this.data.hostName&&normal(this.data.hostName)!==normal(name))throw Error("Username is locked");if(this.name(id))return "";
   let d=this.copy(),k=normal(name),code="";if(d.codes[k]){if(d.codes[k]!==await digest(recovery))throw Error("Enter your private recovery code for this username");}else{code=recoveryCode();d.codes[k]=await digest(code);}
   d.devices[id]=name;if(host)d.hostName=name;this.save(d);return code;}
  stat(name){let r=this.data.scores[normal(name)]||{name,wins:0,losses:0,draws:0};let played=r.wins+r.losses+r.draws;return {...r,played,rate:played?100*r.wins/played:0};}
  top(mode){return Object.values(this.data.scores).map(r=>this.stat(r.name)).sort((a,b)=>(mode==="wins"?b.wins-a.wins:b.rate-a.rate)||(mode==="wins"?b.rate-a.rate:b.played-a.played)||b.wins-a.wins||a.name.localeCompare(b.name)).slice(0,10);}
  record(id,players,winner){if(this.data.rounds[id])return;let d=this.copy();for(let name of new Set(players)){let k=normal(name),r=d.scores[k]||{name,wins:0,losses:0,draws:0};if(winner===null)r.draws++;else if(winner&&normal(winner)===k)r.wins++;else r.losses++;d.scores[k]=r;}d.rounds[id]=true;this.save(d);}
  backup(){return JSON.stringify({version:1,data:this.data});}
  restore(raw){if(Object.keys(this.data.devices).length||Object.keys(this.data.scores).length||raw.length>5000000)return false;try{let x=JSON.parse(raw);if(x.version!==1||!x.data||!["hostName","devices","codes","scores","rounds"].every(k=>k in x.data))return false;for(let r of Object.values(x.data.scores)){if(typeof r.name!=="string"||!["wins","losses","draws"].every(k=>Number.isSafeInteger(r[k])&&r[k]>=0))return false;}this.save(x.data);return true;}catch(_){return false;}}
 }
 class LocalHost {
  constructor(storage){this.scores=new LocalScores(storage);this.game=new Game();this.room=randomId();this.session=randomId();this.rankedRound=false;this.recorded=-1;this.participants=[];this.forfeiter="";this.seatPeers=new Map();this.seatDevices=new Map();this.peers=new Set();this.queue=Promise.resolve();this.saveError="";}
  request(op,p,peer){const task=this.queue.then(()=>this.api(op,p,peer));this.queue=task.catch(()=>{});return task;}
  recordIfFinished(){let g=this.game;if(g.phase!=="end"||g.round===this.recorded)return;if(!this.rankedRound){this.recorded=g.round;return;}try{this.scores.record(this.session+":"+g.round,this.participants,g.winner<0?null:g.players[g.winner].name);this.recorded=g.round;this.saveError="";g.seq++;}catch(e){this.saveError="Scores not saved. Keep host open and try again.";}}
  paused(){let g=this.game;if(!["discard","claim"].includes(g.phase))return false;for(let i=1;i<4;i++)if(!g.players[i].bot&&g.players[i].token&&!(this.seatPeers.get(i)?.connected()))return true;return false;}
  state(i){this.recordIfFinished();let g=this.game.state(i);return {...g,myStats:this.scores.stat(this.game.players[i].name),topRate:this.scores.top("rate"),topWins:this.scores.top("wins"),ranked:this.rankedRound,forfeiter:this.forfeiter,saveError:this.saveError,paused:this.paused(),room:i===0?this.room:undefined};}
  addPeer(peer){this.peers.add(peer);peer.onmessage=async msg=>{if(!msg||typeof msg.id!=="string"||typeof msg.op!=="string"||!msg.params||typeof msg.params!=="object")return;try{let v=await this.request(msg.op,msg.params,peer);peer.send({id:msg.id,value:v});}catch(e){try{peer.send({id:msg.id,error:String(e.message||e)});}catch(_){}}};}
  async api(op,p={},peer=null){let g=this.game,host=!peer,device=host?"host-device":p.device;
   if(op==="profile"){if(host)return {name:this.scores.data.hostName,myStats:this.scores.stat(this.scores.data.hostName),topRate:this.scores.top("rate"),topWins:this.scores.top("wins")};if(!device||!/^[a-f0-9]{32}$/.test(device))throw Error("Browser profile unavailable");return {name:this.scores.name(device)};}
   if(op==="join"){
    if(!host&&(!device||!/^[a-f0-9]{32}$/.test(device)))throw Error("Browser profile unavailable");let name=clean(p.name);if(!name)throw Error("Enter a username");let old=host?0:g.seat(p.token);
    // Existing seat may resume only with previous seat token and device ID.
    if(!host&&old>0&&this.seatDevices.get(old)===device&&normal(g.players[old].name)===normal(name)){this.seatPeers.set(old,peer);return {token:g.players[old].token,seat:old,recoveryCode:""};}
    if(g.phase!=="lobby")throw Error("Table full or started");if(g.players.some(v=>!v.bot&&v.token&&normal(v.name)===normal(name)))throw Error("Username already at table");
    if(!g.players.some((v,i)=>host?i===0&&!v.token: i>0&&!v.token&&!v.bot))throw Error("Table is full");
    let code=await this.scores.register(device,name,p.recovery,host);let i=g.join(name,host);if(i<0)throw Error("Table is full");if(!host){this.seatPeers.set(i,peer);this.seatDevices.set(i,device);}return {token:g.players[i].token,seat:i,recoveryCode:code};
   }
   let i=g.seat(p.token);if(i<0||host&&i!==0||!host&&(i===0||this.seatPeers.get(i)!==peer))throw Error("Seat not found. Join the table again.");
   if(op==="state")return this.state(i);
   if(op==="start"){this.recordIfFinished();if(this.saveError)throw Error(this.saveError);if(!g.start(i))throw Error("Only host starts");this.participants=g.players.filter(v=>!v.bot&&v.token).map(v=>v.name);this.rankedRound=this.participants.length===4;this.forfeiter="";}
   else if(op==="botLevel"){if(!g.setBotLevel(i,Number(p.seat),String(p.level||"")))throw Error("Host selects AI seat level between rounds");}
   else if(op==="level"){if(!g.setLevel(i,p.level))throw Error("Host selects AI level between rounds");}
   else if(op==="bot"){if(!g.setBot(i,Number(p.seat),p.enabled==="1"))throw Error("Cannot change this seat");}
   else if(op==="replace"){if(!g.replace(i,Number(p.seat)))throw Error("Cannot replace this seat");if(!["lobby","end"].includes(g.phase))this.rankedRound=false;}
   else if(op==="move"){if(this.paused())throw Error("Waiting for disconnected player");if(!g.act(i,p.kind,Number(p.tile),Number(p.seq)))throw Error("Move unavailable");}
   else if(op==="leave"){let active=!["lobby","end"].includes(g.phase);if(active&&this.rankedRound){let name=g.players[i].name;this.scores.record(this.session+":"+g.round,[name],"");this.rankedRound=false;this.recorded=g.round;this.forfeiter=name;g.reason="forfeit";g.phase="end";g.winner=-1;g.seq++;}
    if(i===0){this.peers.forEach(x=>x.close?.());this.peers.clear();this.seatPeers.clear();this.seatDevices.clear();this.game=new Game();this.room=randomId();this.session=randomId();this.recorded=-1;this.rankedRound=false;}else if(g.phase==="lobby"){g.players[i].name="";g.players[i].token="";g.players[i].bot=false;g.seq++;}else g.botSeat(i);return {left:true};
   }else throw Error("Unknown action");
   return this.state(i);
  }
  tick(){if(!this.paused())this.game.pacedTick(performance.now());else this.game.pausePacing();this.recordIfFinished();}
 }
 window.LocalHost=LocalHost;window.LocalScores=LocalScores;
})();
