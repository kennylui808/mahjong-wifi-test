import {STAGES,MONSTERS} from './stages.mjs?v=1.2.0';
export const RIDERS=[
{id:'r1',en:'Rider 1',zh:'一號',move:'Rider Kick',zhMove:'超人飛踢',speed:205,jump:465,power:1,range:68,special:4,color:'#4be876'},
{id:'r2',en:'Rider 2',zh:'二號',move:'Rider Punch',zhMove:'超人拳',speed:185,jump:455,power:2,range:70,special:5,color:'#ff5954'},
{id:'v3',en:'V3',zh:'V3',move:'V3 Mach Kick',zhMove:'V3 馬赫飛踢',speed:250,jump:455,power:1,range:85,special:4,color:'#76ff8d'},
{id:'riderman',en:'Riderman',zh:'騎士人',move:'Rope Arm',zhMove:'繩索手臂',speed:210,jump:455,power:1,range:135,special:3,color:'#ffd451'},
{id:'x',en:'X',zh:'X',move:'X Kick',zhMove:'X 飛踢',speed:205,jump:470,power:1,range:108,special:4,color:'#9de6ff'},
{id:'amazon',en:'Amazon',zh:'亞馬遜',move:'Amazon Cutting Kick',zhMove:'亞馬遜切斷踢',speed:235,jump:525,power:2,range:58,special:4,color:'#fb7744'},
{id:'stronger',en:'Stronger',zh:'強人',move:'Stronger Electric Kick',zhMove:'強人電踢',speed:190,jump:465,power:1,range:90,special:6,color:'#ffdf38'},
{id:'black',en:'BLACK',zh:'BLACK',move:'Rider Kick',zhMove:'超人飛踢',speed:220,jump:475,power:2,range:80,special:5,color:'#ed5758',unlockStage:5},
{id:'blackrx',en:'BLACK RX',zh:'BLACK RX',move:'RX Kick',zhMove:'RX 飛踢',speed:245,jump:495,power:2,range:95,special:6,color:'#78de9b',unlockStage:10}];
// The old save records exact cleared stages, including previously possible
// out-of-order clears. Retain every record, but only its contiguous prefix
// can unlock the next stage or bonus rider.
export function contiguousCleared(completed=[]){
  if(!Array.isArray(completed))return 0;
  let through=0;while(through<STAGES.length&&completed.includes(through+1))through++;
  return through;
}
export function maxUnlockedStage(completed=[]){
  return Math.min(STAGES.length,contiguousCleared(completed)+1);
}
export function isStageUnlocked(stage,completed=[]){
  return Number.isInteger(stage)&&stage>=1&&stage<=maxUnlockedStage(completed);
}
export function selectableStage(stage,completed=[]){
  const requested=Number(stage);
  return Math.min(maxUnlockedStage(completed),Math.max(1,Number.isFinite(requested)?Math.trunc(requested):1));
}
export function isRiderUnlocked(id,completed=[]){
  const rider=RIDERS.find(r=>r.id===id);
  return !!rider&&(!rider.unlockStage||contiguousCleared(completed)>=rider.unlockStage);
}
export function selectableRider(id,completed=[]){
  return isRiderUnlocked(id,completed)?RIDERS.find(r=>r.id===id):null;
}
export function recordStageClear(completed,g){
  completed=Array.isArray(completed)?completed:[];
  const stage=g?.stage?.id;
  if(g?.phase!=='won'||!isStageUnlocked(stage,completed)||completed.includes(stage))return {completed,unlocked:[]};
  const next=[...completed,stage];
  return {completed:next,unlocked:RIDERS.filter(r=>!isRiderUnlocked(r.id,completed)&&isRiderUnlocked(r.id,next)).map(r=>r.id)};
}
const stageGround=[[0,450],[510,920],[980,1450],[1510,1970],[2030,2460],[2520,3200]];
const plats=[[275,355,220],[580,700,195],[820,900,235],[1150,1260,215],[1600,1710,210],[1910,1970,230],[2180,2280,188]];
export const WORLD=6400,FLOOR=300;
// Small arcade balance variations by the creature's tier. Easy keeps HP
// modest while stages still increase movement, contact strength and boss HP.
const enemyTiers={
  soldier:{hp:1,pace:1,damage:1},
  light:{hp:1,pace:1.08,damage:1.15},
  medium:{hp:1.5,pace:.98,damage:1.24},
  heavy:{hp:2.1,pace:.86,damage:1.4}
};
const monsterBySprite=new Map(MONSTERS.map(m=>[m.sprite,m]));
function regularEnemy(stage,raw,i,safeX,difficulty,m,regularM){
  const sprite=stage.regularSprites[i%stage.regularSprites.length];
  const tier=monsterBySprite.get(sprite)?.tier||'soldier';
  const stats=enemyTiers[tier];
  const hp=Math.ceil(stats.hp*regularM);
  const contactDamage=Math.max(1,Math.round((difficulty==='easy'?4:difficulty==='hard'?14:10)*stats.damage*(1+(stage.id-1)*.006)));
  return {x:safeX(raw),start:safeX(raw),y:300,hp,maxHp:hp,v:36*m*stats.pace,dir:i%2?-1:1,boss:false,hit:0,id:i,sprite,tier,contactDamage};
}
export function makeGame(id,difficulty='normal',stageNumber=1){const rider=RIDERS.find(r=>r.id===id);if(!rider)throw Error('Unknown Rider');if(!['easy','normal','hard'].includes(difficulty))throw Error('Unknown difficulty');const stage=STAGES[stageNumber-1];if(!stage)throw Error('Unknown stage');const m=(difficulty==='easy'?.8:difficulty==='hard'?1.3:1)*(1+(stageNumber-1)*.032);
const firstGround=stageGround.map((a,i)=>i===0?[a[0],a[1]+stageNumber-1]:i===stageGround.length-1?[a[0],a[1]]:[a[0]+((stageNumber*i)%17)-8,a[1]+((stageNumber*(i+2))%21)-10]);const secondGround=[[3265,3680],[3745,4140],[4200,4620],[4685,5055],[5115,5540],[5605,6400]].map((a,i)=>[a[0]+(i?stageNumber%7:0),a[1]-(i===5?0:(stageNumber+i)%11)]);let ground=firstGround.concat(secondGround);if(stageNumber>5){const count=11,gaps=Array.from({length:count},(_,i)=>52+(stageNumber*17+i*13)%25),weights=Array.from({length:count},(_,i)=>330+(stageNumber*71+i*97)%160),total=5700-gaps.reduce((a,b)=>a+b,0),sum=weights.reduce((a,b)=>a+b,0);let at=0;ground=[];for(let i=0;i<count;i++){let width=i===count-1?5700-at-gaps[i]:Math.floor(total*weights[i]/sum);ground.push([at,at+width]);at+=width+gaps[i];}ground.push([5700,WORLD]);}
const regularM=difficulty==='easy'?Math.min(1,.8+(stageNumber-1)*.01):m;
let platforms=plats.concat([[3380,3500,205],[3620,3735,230],[3890,4010,180],[4290,4430,212],[4510,4620,238],[4790,4915,190],[5210,5350,220],[5465,5550,199],[5670,5800,217]]).map((a,i)=>[a[0]+(stageNumber-1)%13,a[1]+(stageNumber-1)%13,a[2]+((stageNumber+i)%7)*4-12]);
if(stageNumber>5){platforms=[];for(let i=0;i<ground.length-1;i++){let [a,b]=ground[i],n=stageNumber+i,w=94+(n*9)%40,x=a+Math.round((b-a)*(.23+(n%4)*.08));platforms.push([x,x+w,194+(n%5)*13]);if(n%2===0&&b-x>w+128)platforms.push([b-125,b-20,228]);}}
const safeX=x=>{let seg=ground.find(([a,b])=>x>=a+36&&x<=b-36);if(seg)return x;return ground.map(([a,b])=>Math.min(b-40,Math.max(a+40,x))).sort((a,b)=>Math.abs(a-x)-Math.abs(b-x))[0]};
return {rider,stage,difficulty,sounds:[],projectiles:[],heals:(difficulty==='easy'?[430,870,1280,1760,2200,2700,3070,3500,3980,4450,4900,5400,5790,5960]:[1010,2045,2800,3330,4255,4890,5680,5900]).map(x=>({x:safeX(x),taken:false})),phase:'playing',clock:0,p:{x:80,y:300,vx:0,vy:0,face:1,hp:100,coins:0,energy:50,ground:true,inv:0,cool:0,fx:0,score:0,checkpoint:80},ground,platforms,tokens:[140,230,315,400,543,635,760,860,1035,1200,1370,1575,1655,1820,2100,2240,2380,2600,2730,2860,3020,3320,3430,3550,3650,3820,3950,4070,4250,4350,4500,4570,4760,4850,4980,5180,5300,5430,5500,5650,5760,5890,6010].map((raw,i)=>{let x=safeX(raw),surface=platforms.find(a=>x>a[0]&&x<a[1]);return {x,y:surface?surface[2]-23:265,id:i,taken:false}}),enemies:[340,660,820,1110,1390,1650,1840,2150,2380,2830,3470,3600,3900,4310,4470,4830,4975,5290,5430,5700,5850].map((raw,i)=>regularEnemy(stage,raw,i,safeX,difficulty,m,regularM)).concat({x:6090,start:6090,y:300,hp:Math.ceil(12*m),maxHp:Math.ceil(12*m),v:45*m,dir:-1,boss:true,hit:0,id:99,name:stage.boss,shot:2.1,bossPattern:stageNumber%5}),bossDead:false}}
export function collect(g,id){const t=g.tokens.find(t=>t.id===id);if(!t||t.taken)return false;t.taken=true;g.sounds.push('pickup');g.p.coins++;g.p.energy=Math.min(100,g.p.energy+9);g.p.score+=30;return true}
export function damage(g,n){const p=g.p;if(p.inv>0||g.phase!=='playing')return false;p.hp=Math.max(0,p.hp-n);g.sounds.push('hurt');p.inv=1.0;if(!p.hp){g.phase='lost';g.restartIn=3};return true}
function resolveAttack(g,special,normalPose,hitIds){const p=g.p,r=g.rider;const punch=!special&&normalPose==='punch';const reach=special?r.range+90:r.range;for(const e of g.enemies){if(e.hp<=0||hitIds.has(e.id)||Math.abs(e.y-p.y)>(punch?75:65))continue;const dx=(e.x-p.x)*p.face;const padding=punch?(e.boss?22:14):0;if(dx>=-20-padding&&dx<=reach+padding){hitIds.add(e.id);e.hp=Math.max(0,e.hp-(special?r.special:r.power));e.hit=.22;g.sounds.push('hit');if(!e.hp){p.score+=e.boss?1000:100;p.energy=Math.min(100,p.energy+10);if(e.boss){g.bossDead=true;g.sounds.push('boss');}}}}}
export function queuePunch(g){if(g?.phase==='playing')g.p.punchBuffer=.36;}
export function attack(g,special=false,normalPose='punch'){let p=g.p,r=g.rider;if(g.phase!=='playing'||p.cool>0||special&&p.energy<50)return false;if(special)p.energy-=50;p.cool=special?.7:.32;p.fx=special?.36:normalPose==='punch'?.23:.16;p.special=special;p.attackPose=special?(r.id==='r2'?'punch':r.id==='riderman'?'rope':'kick'):normalPose;g.sounds.push(special?'special':normalPose==='punch'?'punch':'kick');p.hitIds=new Set();p.punchActive=!special&&normalPose==='punch'?p.fx:0;if(p.punchActive)p.punchBuffer=0;resolveAttack(g,special,normalPose,p.hitIds);return true}
export function step(g,input,dt){dt=Math.max(0,Math.min(.1,dt));if(g.phase==='lost'){g.restartIn=Math.max(0,g.restartIn-dt);if(g.restartIn<=1e-8)Object.assign(g,makeGame(g.rider.id,g.difficulty,g.stage.id),{restartIn:0});return;}if(g.phase!=='playing')return;g.clock+=dt;const p=g.p,r=g.rider;p.inv=Math.max(0,p.inv-dt);p.cool=Math.max(0,p.cool-dt);p.fx=Math.max(0,p.fx-dt);
p.vx=((input.right?1:0)-(input.left?1:0))*r.speed;if(p.vx)p.face=Math.sign(p.vx);const jumped=!!(input.jump&&p.ground);if(jumped){g.sounds.push('jump');p.vy=-r.jump;p.ground=false;}const oldY=p.y;p.x=Math.max(25,Math.min(WORLD-25,p.x+p.vx*dt));p.vy+=1250*dt;p.y+=p.vy*dt;p.ground=false;
const surfaces=g.ground.map(a=>[...a,FLOOR]).concat(g.platforms).sort((a,b)=>a[2]-b[2]);if(p.vy>=0){for(let [a,b,y] of surfaces){if(p.x>a&&p.x<b&&oldY<=y+1&&p.y>=y){p.y=y;p.vy=0;p.ground=true;if(y===FLOOR&&p.x>a+50&&p.x<b-50)p.checkpoint=p.x;break;}}}
if(p.y>450){if(damage(g,25)&&g.phase==='playing'){p.x=p.checkpoint;p.y=FLOOR;p.vy=0;p.ground=true;}else if(g.phase==='playing'){p.x=p.checkpoint;p.y=FLOOR;p.vy=0;}}
for(const t of g.tokens)if(!t.taken&&Math.abs(t.x-p.x)<30&&Math.abs(t.y-(p.y-24))<33)collect(g,t.id);
for(let e of g.enemies){e.hit=Math.max(0,e.hit-dt);if(e.hp<=0)continue;let lim=e.boss?135:45;if(e.x>e.start+lim)e.dir=-1;if(e.x<e.start-lim)e.dir=1;e.x+=e.v*e.dir*dt;if(Math.abs(e.x-p.x)<(e.boss?43:24)&&Math.abs(e.y-p.y)<43){if(p.vy>80&&!e.boss&&p.y<e.y-12){e.hp=Math.max(0,e.hp-1);g.sounds.push('hit');p.vy=-270;p.score+=e.hp?0:100;}else damage(g,e.boss?(g.difficulty==='easy'?6:g.difficulty==='hard'?25:17):e.contactDamage);}}
for(const h of g.heals)if(!h.taken&&p.hp<100&&Math.abs(h.x-p.x)<28&&Math.abs(p.y-FLOOR)<35){h.taken=true;g.sounds.push('pickup');p.hp=Math.min(100,p.hp+30);}
const boss=g.enemies.at(-1);if(boss.hp>0&&Math.abs(boss.x-p.x)<430){boss.shot-=dt;if(boss.shot<=0){boss.shot=Math.max(1.15,2.8-g.stage.id*.065)+(g.difficulty==='easy'?.2:0);let side=Math.sign(p.x-boss.x)||-1,kind=boss.bossPattern;
 const add=(offset,velocity=180,vy=0,gravity=0,type='orb')=>g.projectiles.push({x:boss.x,y:boss.y-offset,vx:side*velocity,vy,gravity,type,life:2.5});
 if(kind===0){add(50,170,0,0,'shadow');if(g.difficulty!=='easy')add(18,125,0,0,'shadow');}
 else if(kind===1)add(18,200,0,0,'energy');
 else if(kind===2)add(62,155,0,0,'wing');
 else if(kind===3)add(45,135,-85,100,'arc');
 else {add(30,195,0,0,'energy');if(g.difficulty==='hard')add(70,160,0,0,'wing');}
}}
for(const b of g.projectiles){b.life-=dt;b.x+=b.vx*dt;b.vy+=b.gravity*dt;b.y+=b.vy*dt;if(b.y>FLOOR+18)b.life=0;if(Math.abs(b.x-p.x)<18&&Math.abs(b.y-(p.y-25))<22){damage(g,g.difficulty==='easy'?4:g.difficulty==='hard'?15:10);b.life=0}}
g.projectiles=g.projectiles.filter(b=>b.life>0);
if(p.punchActive>0&&g.phase==='playing'){resolveAttack(g,false,'punch',p.hitIds);p.punchActive=Math.max(0,p.punchActive-dt);}
if(input.special&&attack(g,true)){}else if(jumped){if(!attack(g,false,'kick')&&!p.special){p.attackPose='kick';p.fx=Math.max(.16,p.fx);}}else if(input.kick||p.punchBuffer>0)attack(g);p.punchBuffer=Math.max(0,(p.punchBuffer||0)-dt);if(g.phase==='playing'&&p.x>=WORLD-75&&p.vx>0&&g.bossDead)g.phase='won';
}
