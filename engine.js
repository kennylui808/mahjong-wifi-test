"use strict";
/* Browser port of the tested simplified Mahjong rules. No network or storage. */
(() => {
 const setCount=4, reserve=14;
 function randomId(){const b=new Uint8Array(16);globalThis.crypto.getRandomValues(b);return Array.from(b,c=>c.toString(16).padStart(2,"0")).join("");}
 class Bot {
  static shanten(h,open){let c=Array(34).fill(0);for(let t of h)c[t]++;return Bot.search(c,open,0,0,8);}
  static search(c,m,t,p,best){
   let i=c.findIndex(x=>x>0);if(i<0)return Math.min(best,8-2*m-Math.min(t,4-m)-p);
   if(m>4||t>4)return best;
   let run=(xs,mm,tt,pp)=>{for(let x of xs)c[x]--;best=Bot.search(c,mm,tt,pp,best);for(let x of xs)c[x]++;};
   if(m<4&&c[i]>=3)run([i,i,i],m+1,t,p);
   if(m<4&&i<27&&i%9<=6&&c[i+1]&&c[i+2])run([i,i+1,i+2],m+1,t,p);
   if(c[i]>=2){if(!p)run([i,i],m,t,1);if(t<4-m)run([i,i],m,t+1,p);}
   if(t<4-m&&i<27){if(i%9<=7&&c[i+1])run([i,i+1],m,t+1,p);if(i%9<=6&&c[i+2])run([i,i+2],m,t+1,p);}
   run([i],m,t,p);return best;
  }
  static connected(h,t){let val=0;for(let x of h){if(x===t)val+=3;else if(t<27&&x<27&&Math.floor(t/9)===Math.floor(x/9)){let d=Math.abs(x-t);if(d===1)val+=1.5;if(d===2)val+=.5;}}return val;}
  static choose(h,open,seen,level,rand){
   if(!h.length)return -1;if(level==="easy")return h[Math.floor(rand()*h.length)];
   let best=h[0],cost=Infinity,bs=Infinity,bo=-1;
   for(let tile of new Set(h)){let c=Bot.connected(h,tile);if(level!=="hard"){if(c<cost){best=tile;cost=c;}continue;}
    let a=h.slice();a.splice(a.indexOf(tile),1);let s=Bot.shanten(a,open);if(s>bs)continue;let outs=0;
    for(let i=0;i<34;i++){let n=4-seen[i];if(n<=0)continue;a.push(i);if(Bot.shanten(a,open)<s)outs+=n;a.pop();}
    if(s<bs||outs>bo||(outs===bo&&c<cost)){best=tile;bs=s;bo=outs;cost=c;}
   }return best;
  }
 }
 function priority(m){return m.kind==="win"?3:m.kind==="pung"||m.kind==="kong"?2:m.kind==="chow"?1:0;}
 function player(){return {name:"",token:"",bot:false,botLevel:"",wins:0,hand:[],flowers:[],melds:[],discards:[]};}
 class Game {
  constructor(rand=Math.random){this.rand=rand;this.players=Array.from({length:4},player);this.wall=[];this.claims=new Map();this.decisions=new Map();this.turn=0;this.dealer=0;this.seq=0;this.claimSeq=0;this.discarder=-1;this.last=-1;this.winner=-1;this.round=0;this.phase="lobby";this.reason="";this.level="normal";this.pacedSeq=-1;this.nextAiAt=0;this.timedClaimSeq=-1;this.claimDeadline=0;}
  static deck(){let a=[];for(let i=0;i<34;i++)for(let j=0;j<4;j++)a.push(i);for(let i=34;i<42;i++)a.push(i);return a;}
  static win(tiles,exposed){let n=4-exposed;if(n<0||tiles.length!==n*3+2)return false;let c=Array(34).fill(0);for(let x of tiles){if(x<0||x>33||++c[x]>4)return false;}
   function meldable(n){let i=c.findIndex(x=>x>0);if(i<0)return n===0;if(n<=0)return false;if(c[i]>=3){c[i]-=3;let ok=meldable(n-1);c[i]+=3;if(ok)return true;}if(i<27&&i%9<=6&&c[i+1]&&c[i+2]){c[i]--;c[i+1]--;c[i+2]--;let ok=meldable(n-1);c[i]++;c[i+1]++;c[i+2]++;if(ok)return true;}return false;}
   for(let i=0;i<34;i++)if(c[i]>=2){c[i]-=2;let ok=meldable(n);c[i]+=2;if(ok)return true;}return false;
  }
  join(name,host){if(this.phase!=="lobby")return -1;for(let i=host?0:1;i<(host?1:4);i++){let p=this.players[i];if(!p.token&&!p.bot){p.name=name;p.token=randomId();p.bot=false;p.botLevel="";this.seq++;return i;}}return -1;}
  setLevel(actor,v){if(actor!==0||!["lobby","end"].includes(this.phase)||!["easy","normal","hard"].includes(v))return false;this.level=v;this.seq++;return true;}
  botSeat(seat){let p=this.players[seat];p.bot=true;p.botLevel="";p.name="Bot "+(seat+1);p.token="";this.seq++;}
  aiLevel(seat){return this.players[seat].botLevel||this.level;}
  setBotLevel(actor,seat,v){if(actor!==0||!Number.isInteger(seat)||seat<1||seat>3||!this.players[seat].bot||!["lobby","end"].includes(this.phase)||!["","easy","normal","hard"].includes(v))return false;this.players[seat].botLevel=v;this.seq++;return true;}
  setBot(actor,seat,on){if(actor!==0||seat<1||seat>3||this.phase!=="lobby"||this.players[seat].token)return false;if(on)this.botSeat(seat);else{this.players[seat].bot=false;this.players[seat].botLevel="";this.players[seat].name="";this.seq++;}return true;}
  replace(actor,seat){if(actor!==0||seat<1||seat>3||this.players[seat].bot)return false;this.botSeat(seat);return true;}
  start(actor){if(actor!==0||!["lobby","end"].includes(this.phase))return false;this.players.forEach((p,i)=>{if(!p.token&&!p.bot)this.botSeat(i);p.hand=[];p.flowers=[];p.discards=[];p.melds=[];});
   this.wall=Game.deck();for(let i=this.wall.length-1;i>0;i--){let j=Math.floor(this.rand()*(i+1));[this.wall[i],this.wall[j]]=[this.wall[j],this.wall[i]];}this.claims.clear();this.decisions.clear();this.winner=-1;this.last=-1;this.discarder=-1;this.reason="";this.round++;
   if(this.round===1){let hi=-1;for(let i=0;i<4;i++){let x=2+Math.floor(this.rand()*6)+Math.floor(this.rand()*6);if(x>hi){this.dealer=i;hi=x;}}}else this.dealer=(this.dealer+1)%4;
   for(let r=0;r<13;r++)for(let i=0;i<4;i++)this.draw((this.dealer+i)%4,false);this.draw(this.dealer,false);this.turn=this.dealer;this.phase="discard";this.seq++;return true;}
  draw(p,replacement){while(this.wall.length&&(replacement||this.wall.length>reserve)){let t=replacement?this.wall.pop():this.wall.shift();if(t>=34){this.players[p].flowers.push(t);replacement=true;continue;}this.players[p].hand.push(t);this.players[p].hand.sort((a,b)=>a-b);return true;}this.phase="end";this.reason="wall";this.winner=-1;return false;}
  count(p,t){return this.players[p].hand.filter(x=>x===t).length;}
  canWin(p,t){let a=this.players[p].hand.slice();if(t>=0)a.push(t);return Game.win(a,this.players[p].melds.length);}
  options(p){if(this.phase==="claim")return this.decisions.has(p)?[]:(this.claims.get(p)||[]);if(this.phase!=="discard"||p!==this.turn)return [];
   let a=[];if(this.canWin(p,-1))a.push({kind:"win",tile:-1});if(this.wall.length)for(let t=0;t<34;t++){if(this.count(p,t)===4)a.push({kind:"closedKong",tile:t});else if(this.count(p,t)&&this.players[p].melds.some(m=>m.length===3&&m.every(x=>x===t)))a.push({kind:"upgradeKong",tile:t});}return a;}
  remove(p,t){let a=this.players[p].hand,i=a.indexOf(t);if(i<0)return false;a.splice(i,1);return true;}
  act(p,kind,t,nonce){if(!Number.isInteger(p)||p<0||p>3)return false;if(this.phase==="claim"){if(nonce!==this.claimSeq||this.decisions.has(p)||!this.claims.has(p))return false;let m=this.claims.get(p).find(o=>o.kind===kind&&o.tile===t);if(!m)return false;this.decisions.set(p,m);this.seq++;this.resolve();return true;}
   if(this.phase!=="discard"||p!==this.turn||nonce!==this.seq)return false;
   if(kind==="discard"){if(!this.remove(p,t))return false;this.players[p].discards.push(t);this.last=t;this.discarder=p;this.seq++;this.offer();return true;}
   if(!this.options(p).some(o=>o.kind===kind&&o.tile===t))return false;if(kind==="win"){this.finish(p,"self");return true;}
   if(kind==="closedKong"){for(let i=0;i<4;i++)this.remove(p,t);this.players[p].melds.push([t,t,t,t]);}else if(kind==="upgradeKong"){this.players[p].melds.find(m=>m.length===3&&m.every(x=>x===t)).push(t);this.remove(p,t);}this.draw(p,true);this.seq++;return true;
  }
  offer(){this.claims.clear();this.decisions.clear();let last=this.last;for(let d=1;d<4;d++){let p=(this.discarder+d)%4,a=[];if(this.canWin(p,last))a.push({kind:"win",tile:last});if(this.count(p,last)>=2)a.push({kind:"pung",tile:last});if(this.count(p,last)>=3&&this.wall.length)a.push({kind:"kong",tile:last});if(d===1&&last<27){let suit=Math.floor(last/9);for(let lo=Math.max(suit*9,last-2);lo<=Math.min(last,suit*9+6);lo++)if([lo,lo+1,lo+2].every(x=>x===last||this.count(p,x)>0))a.push({kind:"chow",tile:lo});}
    if(a.length){a.push({kind:"pass",tile:-1});this.claims.set(p,a);}}
   if(!this.claims.size){this.nextTurn();return;}this.phase="claim";this.claimSeq=this.seq;
  }
  resolve(){if(this.decisions.size!==this.claims.size)return;let p=-1,best=null;for(let d=1;d<4;d++){let s=(this.discarder+d)%4,m=this.decisions.get(s);if(m&&priority(m)>0&&(!best||priority(m)>priority(best))){p=s;best=m;}}this.claims.clear();this.decisions.clear();if(!best){this.nextTurn();return;}
   this.players[this.discarder].discards.pop();if(best.kind==="win"){this.players[p].hand.push(this.last);this.finish(p,"discard");return;}
   let m=[this.last];if(best.kind==="chow"){for(let t=best.tile;t<best.tile+3;t++)if(t!==this.last){this.remove(p,t);m.push(t);}}else{for(let i=0;i<(best.kind==="kong"?3:2);i++){this.remove(p,this.last);m.push(this.last);}}
   m.sort((a,b)=>a-b);this.players[p].melds.push(m);this.turn=p;this.phase="discard";if(best.kind==="kong")this.draw(p,true);this.seq++;
  }
  nextTurn(){this.turn=(this.discarder+1)%4;this.phase="discard";this.draw(this.turn,false);this.seq++;}
  finish(p,why){this.winner=p;this.players[p].wins++;this.phase="end";this.reason=why;this.seq++;}
  timedHumanClaim(p){return this.phase==="claim"&&!this.players[p].bot&&this.claims.has(p)&&!this.decisions.has(p)&&this.players.some(v=>v.bot);}
  claimRemaining(p,nowMs){if(!this.timedHumanClaim(p))return -1;return this.timedClaimSeq===this.claimSeq?Math.max(0,this.claimDeadline-nowMs):10000;}
  pausePacing(){this.pacedSeq=-1;this.timedClaimSeq=-1;}
  pacedTick(nowMs){let timed=this.players.some((_,p)=>this.timedHumanClaim(p));if(timed){if(this.timedClaimSeq!==this.claimSeq){this.timedClaimSeq=this.claimSeq;this.claimDeadline=nowMs+10000;}if(nowMs>=this.claimDeadline){for(let p=0;p<4;p++)if(this.timedHumanClaim(p))this.act(p,"pass",-1,this.claimSeq);}}else this.timedClaimSeq=-1;
   if(this.seq!==this.pacedSeq){this.pacedSeq=this.seq;this.nextAiAt=nowMs+5000;return;}if(nowMs<this.nextAiAt)return;this.tick();if(this.seq!==this.pacedSeq){this.pacedSeq=this.seq;this.nextAiAt=nowMs+5000;}}
  tick(){if(this.phase==="claim"){for(let d=1;d<4;d++){let p=(this.discarder+d)%4;if(!this.players[p].bot||!this.claims.has(p)||this.decisions.has(p))continue;let o=this.options(p),best=o.slice().sort((a,b)=>priority(b)-priority(a))[0];if(this.aiLevel(p)==="easy"&&best.kind!=="win")best=o[Math.floor(this.rand()*o.length)];else if(this.aiLevel(p)==="hard"&&priority(best)>0&&best.kind!=="win"){let h=this.players[p].hand.slice(),baseline=Bot.shanten(h,this.players[p].melds.length);if(best.kind==="chow"){for(let t=best.tile;t<best.tile+3;t++)if(t!==this.last)h.splice(h.indexOf(t),1);}else for(let i=0;i<(best.kind==="kong"?3:2);i++)h.splice(h.indexOf(this.last),1);if(Bot.shanten(h,this.players[p].melds.length+1)>baseline)best={kind:"pass",tile:-1};}this.act(p,best.kind,best.tile,this.claimSeq);return;}}
   else if(this.phase==="discard"&&this.players[this.turn].bot){let p=this.turn,o=this.options(p);if(o.length){this.act(p,o[0].kind,o[0].tile,this.seq);return;}let seen=Array(34).fill(0);for(let x of this.players[p].hand)seen[x]++;for(let v of this.players){for(let x of v.discards)seen[x]++;for(let m of v.melds)for(let x of m)seen[x]++;}let t=Bot.choose(this.players[p].hand,this.players[p].melds.length,seen,this.aiLevel(p),this.rand);if(t>=0)this.act(p,"discard",t,this.seq);}}
  totalTiles(){return this.wall.length+this.players.reduce((n,p)=>n+p.hand.length+p.flowers.length+p.discards.length+p.melds.reduce((s,m)=>s+m.length,0),0);}
  seat(token){return token?this.players.findIndex(p=>p.token&&p.token===token):-1;}
  state(p){return {me:p,phase:this.phase,level:this.level,seq:this.seq,claimSeq:this.claimSeq,claimMs:this.claimRemaining(p,performance.now()),turn:this.turn,dealer:this.dealer,round:this.round,winner:this.winner,reason:this.reason,last:this.last,discarder:this.discarder,wall:Math.max(0,this.wall.length-14),hand:this.players[p].hand.slice(),players:this.players.map((x,i)=>({name:x.name,bot:x.bot,botLevel:x.botLevel,aiLevel:x.bot?this.aiLevel(i):"",occupied:x.bot||!!x.token,count:x.hand.length,wins:x.wins,flowers:x.flowers.slice(),discards:x.discards.slice(),melds:x.melds.map(m=>m.slice())})),options:this.options(p).map(x=>({...x}))};}
 }
 const api={Game,Bot,randomId};if(typeof module!=="undefined")module.exports=api;else globalThis.MahjongEngine=api;
})();
