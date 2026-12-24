"use strict";
const $=id=>document.getElementById(id);
let host="browser-host",room="";
const words={
 en:{title:"Hong Kong Mahjong",subtitle:"Social play · Local Wi-Fi",host:"Host table",join:"Join table",create:"Create table",name:"Your name",hint:"Connect all players to the same Wi-Fi.",foot:"No accounts. No real money.",waiting:"Your table",invite:"Invite friends on the same Wi-Fi.",qr:"Scan with your phone camera.",start:"Start game",bots:"Empty seats become computer players.",open:"Open seat",bot:"Computer",next:"Next round",replace:"Replace with bot",wall:"Tiles left",self:"You",turn:"Your turn: choose a tile",wait:"Waiting for",claim:"Claim the discarded tile or pass",claimWait:"Waiting for other players’ claims",draw:"Draw — wall exhausted",wins:"wins!",win:"Win",pass:"Pass",pung:"Pung",kong:"Kong",chow:"Chow",closedKong:"Closed kong",upgradeKong:"Upgrade kong",discard:"Discard",round:"Round",won:"Wins",flower:"Flowers",guide:"How to play",close:"Close",tileGuide:"Tiles: Characters (萬), Bamboo, Dots, Winds and Dragons. Flowers are replaced automatically. Draw and discard, or claim a legal set. Win with four sets (three matching or consecutive suited tiles; a kong also counts) and a pair. Chow from the preceding player only. Win > Pung/Kong > Chow. No fan minimum. Social play only. Keep the host app open.",connecting:"Connection interrupted. Reconnecting…",offline:"Host not reachable. Check same Wi-Fi.",practice:"Local address",east:"E",south:"S",west:"W",north:"N",guideHint:"Tap a tile, then Discard."},
 zh:{title:"香港麻雀",subtitle:"四人麻雀 · 區域網絡",host:"開枱",join:"入枱",create:"開枱",name:"你的名字",hint:"請連接同一無線網絡。",foot:"無需帳號 · 純娛樂",waiting:"你的牌枱",invite:"邀請同一無線網絡的朋友。",qr:"用手機相機掃描。",start:"開始",bots:"空位由電腦補上。",open:"空位",bot:"電腦",next:"下一局",replace:"換電腦",wall:"剩餘牌",self:"我",turn:"輪到你：揀牌",wait:"等待",claim:"可以上、碰、槓、食糊或過",claimWait:"等待其他玩家",draw:"流局",wins:"食糊！",win:"食糊",pass:"過",pung:"碰",kong:"槓",chow:"上",closedKong:"暗槓",upgradeKong:"加槓",discard:"打牌",round:"第幾局",won:"勝",flower:"花",guide:"玩法",close:"關閉",tileGuide:"萬子、索子、筒子、風牌、三元牌。花牌自動補牌。摸牌後打牌，或上、碰、槓。四組加一對即可食糊。上牌只可以上家打出的牌；食糊優先，其次碰、槓，再到上。無最低番數，純娛樂。主持人請保持程式開啟。",connecting:"連線中斷，正在重連…",offline:"無法連線，請檢查 Wi-Fi。",practice:"區域網絡地址",east:"東",south:"南",west:"西",north:"北",guideHint:"先揀牌，再打牌。"}
};
let lang=(localStorage.getItem("mjLang")==="zh"?"zh":"en"), muted=localStorage.getItem("mjMuted")==="1";
let device=localStorage.getItem("mjDevice")||"";if(!/^[a-f0-9]{32}$/.test(device)){let bytes=new Uint8Array(16);crypto.getRandomValues(bytes);device=Array.from(bytes,v=>v.toString(16).padStart(2,"0")).join("");localStorage.setItem("mjDevice",device);}
let nameLocked=localStorage.getItem("mjNameLocked")==="1";
let token="", current=null, selected=-1, busy=false, renderKey="", failures=0, previousRound=0;
let rankMode="rate", profile=null, aiLevel=localStorage.getItem("mjLevel")||"normal";
Object.assign(words.en,{chat:"Table chat",tapChat:"Tap to chat",message:"Message…",send:"Send",aiSeat:"AI player",settings:"Settings",language:"Language",sound:"Sound",difficulty:"AI difficulty",easy:"Easy",normal:"Normal",hard:"Hard",practiceOnly:"AI practice · not recorded",rankedGame:"Four humans · ranked",addAI:"Add AI",removeAI:"Remove AI",playAI:"Play with AI",startWithAI:"Start with AI",manageSeats:"Manage seats",leaderboard:"Leaderboard",rates:"Win rate",totalWins:"Total wins",losses:"Losses",draws:"Draws",played:"Played",rankingEmpty:"No completed rounds yet.",rankNote:"Only four-human rounds are saved on this host. Win rate includes draws.",guest:"Guest",you:"You"});
Object.assign(words.zh,{chat:"牌枱聊天",tapChat:"點擊聊天",message:"輸入訊息…",send:"傳送",aiSeat:"電腦",settings:"設定",language:"語言",sound:"音效",difficulty:"電腦難度",easy:"簡單",normal:"普通",hard:"困難",practiceOnly:"電腦練習 · 不記錄",rankedGame:"四位真人 · 排行榜紀錄",addAI:"加電腦",removeAI:"移除電腦",playAI:"與電腦玩",startWithAI:"開始（有電腦）",manageSeats:"管理座位",leaderboard:"排行榜",rates:"勝率",totalWins:"總勝場",losses:"負",draws:"流局",played:"總局數",rankingEmpty:"暫時未有完成的牌局。",rankNote:"只有四位真人的牌局才會儲存，勝率包括流局。",guest:"玩家",you:"我"});
const tr=k=>words[lang][k]||k, chinese=["一","二","三","四","五","六","七","八","九"];
function el(tag,cls,content){const e=document.createElement(tag);if(cls)e.className=cls;if(content!==undefined)e.textContent=content;return e;}
function label(t){if(t<9)return chinese[t]+"萬";if(t<18)return (t-8)+"索";if(t<27)return (t-17)+"筒";return ["東","南","西","北","中","發","白","梅","蘭","菊","竹","春","夏","秋","冬"][t-27]||"?";}
function ariaTile(t){if(t<9)return (t+1)+" Characters";if(t<18)return (t-8)+" Bamboo";if(t<27)return (t-17)+" Dots";return ["East","South","West","North","Red dragon","Green dragon","White dragon","Plum","Orchid","Chrysanthemum","Bamboo flower","Spring","Summer","Autumn","Winter"][t-27]||"?";}
function tile(t,small=false){
 const d=el("span","tile"+(small?" smallTile":""));d.setAttribute("aria-label",lang==="zh"?label(t):ariaTile(t));d.title=lang==="zh"?label(t):ariaTile(t);d.dataset.tile=t;
 if(t<9){d.append(el("b","",chinese[t]),el("b","red","萬"));d.lastChild.style.color="#ac2c27";if(lang==="en")d.append(el("span","num",String(t+1)));}
 else if(t<27){
  const n=t<18?t-8:t-17, bamboo=t<18;
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 40 50");
  function shape(name,attrs){let s=document.createElementNS("http://www.w3.org/2000/svg",name);for(const [k,v] of Object.entries(attrs))s.setAttribute(k,v);svg.append(s);}
  if(bamboo&&n===1){shape("path",{d:"M13 32Q4 18 20 12L26 5 27 14Q39 22 28 32L21 42 19 32Z",fill:"#28684c"});shape("circle",{cx:24,cy:13,r:2,fill:"#b42e27"});shape("path",{d:"M12 34L8 42M21 35L15 44",stroke:"#b42e27","stroke-width":"2"});}
  else{
   const coords=n===1?[[20,25]]:n===2?[[20,13],[20,37]]:n===3?[[10,10],[20,25],[30,40]]:n===4?[[10,12],[30,12],[10,37],[30,37]]:n===5?[[10,10],[30,10],[20,25],[10,40],[30,40]]:n===6?[[10,9],[30,9],[10,25],[30,25],[10,41],[30,41]]:n===7?[[10,8],[20,15],[30,8],[10,30],[30,30],[10,43],[30,43]]:n===8?[[9,7],[31,7],[9,19],[31,19],[9,31],[31,31],[9,43],[31,43]]:[[8,8],[20,8],[32,8],[8,25],[20,25],[32,25],[8,42],[20,42],[32,42]];
   coords.forEach(([x,y],i)=>{const color=n===1?"#b3342f":i%3===2?"#a62f29":i%2?"#254a64":"#28684c";if(bamboo){shape("rect",{x:x-2.3,y:y-5.5,width:4.6,height:11,rx:1.8,fill:color});shape("path",{d:"M"+(x-2)+" "+y+"h4",stroke:"#f7f0dd","stroke-width":"0.8"});}else{shape("circle",{cx:x,cy:y,r:n===1?12:4.5,fill:"none",stroke:color,"stroke-width":n===1?4:1.9});shape("circle",{cx:x,cy:y,r:n===1?4:1.4,fill:color});}});
  }d.append(svg);
 }else if(t===33){const frame=el("span");frame.style.cssText="width:68%;height:68%;border:2px solid #345277;border-radius:3px";d.append(frame);}
 else{d.append(el("b","",label(t)));if(t===31)d.classList.add("red");if(t===32)d.classList.add("jade");}
 return d;
}
function renderGuide(){let d=$("helpBody");d.replaceChildren();
 const zh=lang==="zh";
 const blocks=zh?[["牌種","萬子、索子、筒子、風牌、三元牌及花牌。"],["開始","主持人開枱，朋友加入；牌局自動洗牌、派牌。莊家十四張，其餘十三張，花牌自動補牌。"],["輪流摸打","選擇一張牌，再按打牌。上只可取上家打出的牌，碰、槓可取其他人的牌。"],["食糊","四組牌加一對便可食糊。槓後補牌，食糊優先，其次碰、槓，再到上。無最低番數。"],["排行榜","只有四位真人的完整牌局記錄。提早退出記錄敗局。電腦練習不記錄。"]]:
 [["Tiles","Characters, Bamboo, Dots, Winds, Dragons and bonus flowers."],["Getting started","Host a table, invite friends, and start. The dealer gets 14 tiles; other players get 13. Flowers are replaced."],["Draw and discard","Tap a tile, then Discard. Chow only from the preceding player; Pung or Kong from any discard."],["Win","Four sets and one pair. A Kong counts as a set and gets a replacement. Win beats Pung/Kong, then Chow. No minimum fan."],["Rankings","Only complete four-human games are recorded. Deliberately leaving a ranked game counts as a loss. AI practice is unranked."]];
 blocks.forEach(([title,desc],i)=>{let b=el("section","guideBlock");b.append(el("h3","",title),el("p","",desc));if(i===0||i===3){let row=el("div","guideTiles");(i===0?[0,9,18,27,31,34]:[0,1,2,12,12,12,33,33]).forEach(t=>row.append(tile(t,true)));b.append(row);}d.append(b);});
}
function show(id){document.body.dataset.screen=id;if(id==="home"||id==="entry"||id==="remoteJoin")$("exitGame").hidden=true;for(const x of ["home","remoteJoin","entry","waiting","game"])$(x).hidden=x!==id;}
function translate(){$("exitGame").textContent="←";$("exitGame").title=lang==="zh"?"返回":"Back";$("exitGame").setAttribute("aria-label",lang==="zh"?"離開牌局":"Exit game");document.documentElement.lang=lang==="zh"?"zh-Hant":"en";$("title").textContent=tr("title");$("subtitle").textContent=tr("subtitle");$("language").replaceChildren(el("span",lang==="en"?"activeLang":"","EN"),el("span",lang==="zh"?"activeLang":"","繁中"));$("sound").textContent=lang==="zh"?(muted?"音效 關":"音效 開"):(muted?"♪ Sound OFF":"♪ Sound ON");$("sound").classList.toggle("soundOn",!muted);$("entryTitle").textContent=tr(host?"host":"join");$("entryHint").textContent=tr("hint");$("nameLabel").textContent=tr("name");$("join").textContent=tr(host?"create":"join");$("entryFoot").textContent=tr("foot");$("waitingTitle").textContent=tr("waiting");$("waitingHint").textContent=tr("invite");$("start").textContent=tr("start");$("botNote").textContent=tr("bots");$("helpTitle").textContent=tr("guide");renderGuide();$("closeGuide").textContent=tr("close");
 $("homeTitle").textContent=lang==="en"?"Hong Kong Mahjong":"香港麻雀";$("homeSubtitle").textContent="香港麻雀";$("homeSubtitle").hidden=lang==="zh";$("roomLabel").textContent=lang==="en"?"Room code":"房間代碼";$("name").placeholder=lang==="en"?"Player":"玩家";$("lockNote").textContent=lang==="en"?"Your username cannot be changed after you confirm.":"確認後不能更改用戶名稱。";$("recoveryLabel").textContent=lang==="en"?"Recovery code (only if restoring)":"復原碼（只供復原紀錄）";$("recoveryTitle").textContent=lang==="en"?"Save your recovery code":"保存復原碼";$("recoveryInfo").textContent=lang==="en"?"Keep this private. It restores your username and record on this host if browser data is lost.":"請妥善保管。瀏覽器資料遺失後，可在同一主持裝置復原名稱及紀錄。";$("recoveryDone").textContent=lang==="en"?"Saved":"已保存";$("homeName").placeholder=lang==="en"?"Your username":"你的名字";
 $("homeHost").querySelector("strong").textContent=tr("host");$("homeJoin").querySelector("strong").textContent=tr("join");$("homeRank").querySelector("strong").textContent=tr("leaderboard");$("homeGuide").querySelector("strong").textContent=tr("guide");$("homeShare").querySelector("strong").textContent=lang==="en"?"Share Game":"分享遊戲";$("homeFoot").textContent=tr("subtitle");
 $("remoteTitle").textContent=lang==="en"?"Join another table":"加入其他牌枱";$("remoteHint").textContent=lang==="en"?"Scan the host's QR code with your camera, or enter their local table link.":"用相機掃描主持人的 QR 碼，或輸入區域網址。";$("remoteOpen").textContent=lang==="en"?"Open table":"入枱";$("remoteBack").textContent=lang==="en"?"Back":"返回";
 if(current)render(current,true);if($("rankDialog").open)renderRanks();}
$("language").onclick=()=>{lang=lang==="en"?"zh":"en";localStorage.setItem("mjLang",lang);translate();};
$("sound").onclick=()=>{muted=!muted;localStorage.setItem("mjMuted",muted?"1":"0");translate();};
$("guide").onclick=()=>{if($("help").showModal)$("help").showModal();else $("help").setAttribute("open","");};$("closeGuide").onclick=()=>{if($("help").close)$("help").close();else $("help").removeAttribute("open");};
function sound(kind){if(muted||kind==="pass")return;try{let clip=kind==="discard"?"tile-drop-1.mp3":kind==="win"?"tile-drop-2.mp3":"tile-pickup-1.mp3";let a=new Audio(clip);a.volume=.9;a.play().catch(()=>{});}catch(_){}}
async function call(op,extra={}){return PeerTransport.call(op,{token,...extra});}
function lockName(name){nameLocked=true;localStorage.setItem("mjName",name);localStorage.setItem("mjNameLocked","1");$("name").value=name;$("homeName").value=name;$("name").readOnly=true;$("homeName").readOnly=true;$("recoveryInput").hidden=true;$("recoveryLabel").hidden=true;}
async function join(){
 if(busy)return;let name=$("name").value.trim();
 if(!name){$("error").textContent=lang==="en"?"Enter a username":"請輸入用戶名稱";show("entry");return;}
 if(!nameLocked&&!confirm(lang==="en"?"Save “"+name+"”? You cannot change your username later.":"確認使用「"+name+"」？之後不能更改。"))return;
 busy=true;$("join").disabled=true;
 try{let r=await call("join",{name,host,device,recovery:$("recoveryInput").value});token=r.token;if(host)await call("level",{level:aiLevel});sessionStorage.setItem("mjToken:"+(host||room),token);lockName(name);if($("recoveryInput").value&&!r.recoveryCode)localStorage.setItem("mjRecovery",$("recoveryInput").value.trim().toUpperCase());render(await call("state"),true);$("error").textContent="";if(r.recoveryCode){localStorage.setItem("mjRecovery",r.recoveryCode);$("recoveryCode").textContent=r.recoveryCode;$("recoveryDialog").showModal();}}
 catch(e){$("error").textContent=e.message;show("entry");}finally{busy=false;$("join").disabled=false;}
}
$("recoveryDone").onclick=()=>$("recoveryDialog").close();
$("join").onclick=join;
$("homeName").value=localStorage.getItem("mjName")||"";if(nameLocked&&$("homeName").value)lockName($("homeName").value);
$("homeHost").onclick=()=>{host="browser-host";PeerTransport.setHost();$("name").value=$("homeName").value.trim();if($("name").value)join();else show("entry");};
$("homeJoin").onclick=()=>openPair("guest");$("remoteBack").onclick=()=>show("home");
$("homeGuide").onclick=()=>$("guide").click();$("homeShare").onclick=()=>{$("shareTitle").textContent=lang==="zh"?"分享遊戲":"Share Game";$("shareIosLabel").textContent=lang==="zh"?"蘋果手機 · 開啟遊戲":"iPhone · Play";$("shareAndroidLabel").textContent=lang==="zh"?"安卓手機 · 下載":"Android · Download";$("shareClose").textContent=tr("close");$("shareDialog").showModal();};$("shareClose").onclick=()=>$("shareDialog").close();$("homeRank").onclick=()=>{$("rankings").click();};
$("remoteOpen").onclick=()=>{try{let u=new URL($("remoteAddress").value.trim());if(u.protocol!=="http:"||!/^\d{1,3}(\.\d{1,3}){3}$/.test(u.hostname)||!u.port||!u.searchParams.get("room")||u.pathname!=="/")throw Error();const ip=u.hostname.split(".").map(Number);if(ip.some(x=>x>255)||!(ip[0]===10||(ip[0]===192&&ip[1]===168)||(ip[0]===172&&ip[1]>=16&&ip[1]<=31)))throw Error();window.location.href=u.href;}catch(e){$("error").textContent=lang==="en"?"Enter the host's private Wi-Fi link from the QR screen.":"請輸入主持人的區域 Wi-Fi 網址。";}};
$("name").value=localStorage.getItem("mjName")||"";$("roomInput").hidden=!!host||!!room;
async function action(op,data={},kind=""){if(busy)return;busy=true;try{let v=await call(op,data);render(v,true);$("error").textContent="";if(kind)sound(kind);}catch(e){$("error").textContent=e.message;}finally{busy=false;}}
$("start").onclick=()=>action("start");
function wind(i,s){return tr(["east","south","west","north"][(i-s.dealer+4)%4]);}
function aiLabel(s,p){return (lang==="zh"?"電腦：":"AI: ")+tr(p.aiLevel||s.level);}
function aiSummary(s){let levels=[...new Set(s.players.filter(p=>p.bot).map(p=>p.aiLevel||s.level))];return levels.length?(lang==="zh"?" · 電腦：":" · AI: ")+(levels.length>1?(lang==="zh"?"混合":"Mixed"):tr(levels[0])):"";}
function tableSeatName(i,s){return s.players[i].bot?(lang==="zh"?"電腦 ":"AI ")+(i+1):seatName(i,s);}
function turnLabel(s){if(s.phase==="claim")return lang==="zh"?"回應打牌":"Claim window";if(s.phase==="end")return lang==="zh"?"牌局結束":"Round complete";return s.turn===s.me?(lang==="zh"?"輪到你":"YOUR TURN"):(lang==="zh"?"輪到 ":"Turn: ")+tableSeatName(s.turn,s);}
function botDifficultySelect(s,i,p){let select=el("select","botLevelSelect");select.dataset.botLevel=String(i);select.setAttribute("aria-label",seatName(i,s)+" "+tr("difficulty"));let def=el("option","",(lang==="zh"?"預設：":"Default: ")+tr(s.level));def.value="";select.append(def);for(const l of ["easy","normal","hard"]){let o=el("option","",tr(l));o.value=l;select.append(o);}select.value=p.botLevel||"";select.onchange=()=>action("botLevel",{seat:i,level:select.value});return select;}
function seatName(i,s){let p=s.players[i];return p.bot?tr("bot")+" "+(i+1):(p.name||tr("open"));}
function claimStatus(s){if(s.paused)return lang==="en"?"Paused: waiting for player to reconnect":"暫停：等待玩家重新連線";if(!s.options.length)return tr("claimWait");if(Number.isFinite(s.claimMs)&&s.claimMs>=0){let seconds=Math.ceil(s.claimMs/1000);return lang==="zh"?"上、碰、槓、食糊或過 · "+seconds+"秒":"Claim or Pass · "+seconds+"s";}return lang==="zh"?"輪到你上、碰、槓、食糊或過（等你選擇）":"Claim or Pass · take your time";}
function render(s,force=false){
 if(current && s.round===current.round && s.seq<current.seq)return; current=s;$("rankings").hidden=false;$("exitGame").hidden=false;$("manage").classList.toggle("visible",s.me===0&&s.phase!=="lobby"&&s.players.some((p,i)=>i!==0&&p.occupied&&!p.bot));let k=s.seq+":"+lang+":"+s.phase+":"+!!s.paused;if(!force&&k===renderKey){if(s.phase==="claim"&&s.options.length)$("status").textContent=s.saveError||claimStatus(s);return;}renderKey=k;if($("rankDialog").open)renderRanks();
 if(s.phase==="lobby"){
  show("waiting");$("invite").hidden=s.me!==0;$("start").hidden=s.me!==0;$("lobbyLevel").hidden=s.me!==0;
 let humans=s.players.filter(p=>p.occupied&&!p.bot).length;
 $("start").textContent=tr(humans===1?"playAI":humans<4?"startWithAI":"start");$("levelLabel").textContent=lang==="zh"?"預設電腦難度":"Default AI difficulty";for(let b of $("levelButtons").children){b.textContent=tr(b.dataset.level);b.classList.toggle("primary",b.dataset.level===s.level);b.setAttribute("aria-pressed",String(b.dataset.level===s.level));}$("levelNote").textContent=tr(humans===4?"rankedGame":"practiceOnly");
  if(s.me===0){$("invitePeer").textContent=lang==="en"?"Invite player":"邀請玩家";$("pairHint").textContent=lang==="en"?"Invite with two-way QR pairing.":"雙向 QR 碼邀請。";}
  $("seats").replaceChildren();s.players.forEach((p,i)=>{let d=el("div","seat"+(p.occupied?" occupied":""));d.append(el("strong","",seatName(i,s)),el("span",p.bot?"aiLevelPill":"",i===0?(lang==="en"?"Host":"主持人"):i===s.me?tr("you"):p.bot?aiLabel(s,p):p.occupied?tr("guest"):tr("open")));if(s.me===0&&i>0){let b=el("button","",tr(p.bot?"removeAI":p.occupied?"replace":"addAI"));b.onclick=()=>p.occupied&&!p.bot?action("replace",{seat:i}):action("bot",{seat:i,enabled:p.bot?"0":"1"});d.append(b);if(p.bot)d.append(botDifficultySelect(s,i,p));}$("seats").append(d);});return;
 }
 show("game");if(previousRound!==s.round){selected=-1;previousRound=s.round;}
 const me=s.me,opps=[[(me+2)%4,"top","discardTop"],[(me+3)%4,"left","discardLeft"],[(me+1)%4,"right","discardRight"]];
 opps.forEach(([i,box,pile])=>{const p=s.players[i],d=$(box);d.replaceChildren();let ident=el("div","playerIdentity");ident.append(el("div","name "+(s.turn===i&&s.phase==="discard"?"active":""),wind(i,s)+" · "+tableSeatName(i,s)+" · "+p.wins));if(p.bot)ident.append(el("span","aiLevelPill",aiLabel(s,p)));d.append(ident);let backs=el("div","backs");for(let n=0;n<p.count;n++)backs.append(el("span","back"));d.append(backs);let ms=el("div","melds");for(let m of p.melds){let g=el("div","meld");m.forEach(t=>g.append(tile(t,true)));ms.append(g);}d.append(ms);if(p.flowers.length)d.append(el("span","flowers",tr("flower")+" "+p.flowers.length));renderPile(p.discards,pile);});
 renderPile(s.players[me].discards,"discardMe");
 let turnIndicator=el("strong","turnIndicator",turnLabel(s));turnIndicator.id="turnIndicator";$("roundLabel").replaceChildren(el("span","roundInfo",tr("round")+" "+s.round+" · "+wind(s.dealer,s)+aiSummary(s)),turnIndicator);
 $("wallLabel").textContent=tr("wall")+" "+s.wall;
 $("selfMeta").classList.toggle("activeSeat",s.phase==="discard"&&s.turn===me||s.phase==="claim"&&s.options.length>0);$("selfMeta").textContent=wind(me,s)+" · "+tr("self")+" · "+tr("won")+" "+s.players[me].wins+" · "+tr("flower")+" "+s.players[me].flowers.length+" · "+tr(s.ranked?"rankedGame":"practiceOnly");
 $("melds").replaceChildren();for(let m of s.players[me].melds){let g=el("div","meld");m.forEach(t=>g.append(tile(t,true)));$("melds").append(g);}for(let f of s.players[me].flowers)$("melds").append(tile(f,true));
 if(selected>=0&&!s.hand.includes(selected))selected=-1;
 $("hand").replaceChildren();s.hand.forEach(t=>{let x=tile(t);if(t===selected)x.classList.add("selected");x.onclick=()=>{if(s.phase==="discard"&&s.turn===me){selected=t;sound("select");render(s,true);}};$("hand").append(x);});
 $("actions").replaceChildren();
 let status="";
 if(s.phase==="end"){status=s.reason==="forfeit"?(s.forfeiter+(lang==="en"?" left the ranked game.":" 提早離場。")):s.reason==="abandoned"?(lang==="en"?"Table closed":"牌枱已關閉"):s.winner===-1?tr("draw"):seatName(s.winner,s)+" "+tr("wins");if(me===0&&s.reason!=="abandoned"){button(tr("next"),()=>action("start"),"win");if(!s.ranked){let sel=el("select","");for(let lvl of ["easy","normal","hard"]){let o=el("option","",tr(lvl));o.value=lvl;sel.append(o);}sel.value=s.level;sel.setAttribute("aria-label",tr("difficulty"));sel.onchange=()=>saveLevel(sel.value);$("actions").append(sel);}}}
 else if(s.phase==="claim"){status=claimStatus(s);}
 else if(s.turn===me){status=tr("turn")+" · "+tr("guideHint");button(tr("discard"),()=>move("discard",selected), "discard",selected===-1);}
 else status=tr("wait")+" "+seatName(s.turn,s);if(s.paused)status=lang==="en"?"Paused: waiting for player to reconnect":"暫停：等待玩家重新連線";
 $("status").textContent=s.saveError||status;
 for(let m of s.options){let title=tr(m.kind);if(m.kind==="chow")title+=" "+label(m.tile)+" "+label(m.tile+1)+" "+label(m.tile+2);if(m.kind==="closedKong"||m.kind==="upgradeKong")title+=" "+label(m.tile);button(title,()=>move(m.kind,m.tile),m.kind==="win"?"win":"");}
 
}
function setLevelOptions(select,value){for(const o of select.options)o.textContent=tr(o.value);select.value=value||"normal";}
function saveLevel(level){aiLevel=level;localStorage.setItem("mjLevel",level);if(current&&current.me===0&&(current.phase==="lobby"||current.phase==="end"))action("level",{level});}
for(let b of $("levelButtons").children)b.onclick=()=>saveLevel(b.dataset.level);
$("manage").onclick=()=>{if(!current||current.me!==0)return;let d=$("manageList");d.replaceChildren();$("manageTitle").textContent=tr("manageSeats");$("closeManage").textContent=tr("close");for(let i=1;i<4;i++){let p=current.players[i];if(!p.occupied||p.bot)continue;let row=el("p","",p.name+" ");let b=el("button","",tr("replace"));b.onclick=()=>{if(confirm(lang==="zh"?"換成電腦？此局不會記錄。":"Replace this player with a computer? This round won't be saved.")){action("replace",{seat:i});$("manageDialog").close();}};row.append(b);d.append(row);}if(!d.children.length)d.append(el("p","",lang==="zh"?"沒有其他真人玩家。":"No other human players."));$("manageDialog").showModal();};$("closeManage").onclick=()=>$("manageDialog").close();
function renderRanks(){
 const data=current||profile;if(!data)return;
 $("rankTitle").textContent=tr("leaderboard");$("rateTab").textContent=tr("rates");$("winsTab").textContent=tr("totalWins");$("rateTab").classList.toggle("primary",rankMode==="rate");$("winsTab").classList.toggle("primary",rankMode==="wins");$("rankingHeading").textContent=(lang==="en"?"Top 10 · ":"前十名 · ")+tr(rankMode==="rate"?"rates":"totalWins");$("rankNote").textContent=tr("rankNote");$("closeRank").textContent=tr("close");
 $("viewRecovery").hidden=!localStorage.getItem("mjRecovery");$("viewRecovery").textContent=lang==="en"?"Recovery code":"復原碼";$("backupScores").hidden=!host;$("restoreScores").hidden=!(host&&!current);$("backupScores").textContent=lang==="en"?"Back up scores":"備份紀錄";$("restoreScores").textContent=lang==="en"?"Restore backup":"復原備份";
 let m=data.myStats;$("myRecord").textContent=m&&m.name?m.name+" · "+m.wins+" "+tr("won")+" · "+m.losses+" "+tr("losses")+" · "+m.draws+" "+tr("draws")+" · "+Number(m.rate).toFixed(1)+"%":"";
 let list=$("rankingList");list.replaceChildren();let rows=rankMode==="rate"?data.topRate:data.topWins;
 if(!rows||!rows.length){list.append(el("div","emptyRank",tr("rankingEmpty")));return;}
 let head=el("div","rankRow rankHead");for(let x of ["# ",tr("name"),tr("totalWins"),tr("losses"),tr("draws"),tr("rates")])head.append(el("span","",x));list.append(head);
 rows.forEach((r,i)=>{let row=el("div","rankRow"+(i===0?" rankFirst":""));for(let x of [String(i+1),r.name,r.wins,r.losses,r.draws,Number(r.rate).toFixed(1)+"%"])row.append(el("span","",String(x)));list.append(row);});
}
$("rankings").onclick=()=>{if(!current&&!profile)return;renderRanks();$("rankDialog").showModal();};
$("viewRecovery").onclick=()=>{$("rankDialog").close();$("recoveryCode").textContent=localStorage.getItem("mjRecovery");$("recoveryDialog").showModal();};$("backupScores").onclick=()=>{if(!host)return;let blob=new Blob([PeerTransport.local().scores.backup()],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="Mahjong-Backup.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
$("restoreScores").onclick=()=>{if(!host||current)return;let i=document.createElement("input");i.type="file";i.accept=".json";i.onchange=async()=>{let f=i.files[0];if(f&&PeerTransport.local().scores.restore(await f.text())){await loadProfile();renderRanks();}else $("error").textContent="Restore refused: existing or invalid data.";};i.click();};
$("rateTab").onclick=()=>{rankMode="rate";renderRanks();};$("winsTab").onclick=()=>{rankMode="wins";renderRanks();};$("closeRank").onclick=()=>$("rankDialog").close();
async function loadProfile(){try{let p=await call("profile",{host,room,device});if(host){profile=p;$("rankings").hidden=false;}if(!current&&p.name)lockName(p.name);}catch(_){}}

function button(name,fn,cls="",disabled=false){let b=el("button",cls,name);b.onclick=fn;b.disabled=disabled;$("actions").append(b);}
function renderPile(a,id){$(id).replaceChildren();a.forEach(t=>$(id).append(tile(t,true)));}
function move(kind,t){if(!current||t===undefined||t===-1&&kind==="discard")return;let seq=current.phase==="claim"?current.claimSeq:current.seq;selected=-1;action("move",{kind,tile:t,seq},kind);}
$("exitGame").onclick=async()=>{
 if(!current)return;
 let ranked=current.ranked&&current.phase!=="lobby"&&current.phase!=="end";
 let msg=ranked?(lang==="en"?"Leave now? A loss will be saved.":"提早離場會記錄一次敗局，確定？"):(lang==="en"?"Leave the table?":"離開牌枱？");
 if(!confirm(msg))return;busy=true;try{await call("leave");token="";current=null;renderKey="";sessionStorage.removeItem("mjToken:"+(host||room));$("exitGame").hidden=true;$("rankings").hidden=!host;$("manage").classList.remove("visible");show(host?"home":"entry");if(host)loadProfile();}catch(e){$("error").textContent=e.message;}finally{busy=false;}
};
async function poll(){if(!token||busy||document.body.dataset.screen==="entry")return;try{let s=await call("state");if(failures)$("error").textContent="";failures=0;render(s);}catch(e){if(/Seat not found/.test(e.message)){token="";sessionStorage.removeItem("mjToken:"+(host||room));show(host?"home":"entry");}else if(++failures>2)$("error").textContent=tr("connecting");}}
translate();if(host&&!token)show("home");else if(!token)show("entry");loadProfile();if(token)poll();setInterval(poll,600);
let pairRole="", activePeer=null, qrParts=[], qrIndex=0, scanParts=[], stream=null, scanner=0, acceptedPair=false;
const pt=(en,zh)=>lang==="en"?en:zh;
function pairStatus(s){$("pairStatus").textContent=s;}
function stopCamera(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}$("pairVideo").hidden=true;cancelAnimationFrame(scanner);}
function showParts(envelope){qrParts=Pairing.split(envelope);qrIndex=0;showPart();}
function showPart(){$("pairQR").replaceChildren();if(!qrParts.length){$("pairPager").hidden=true;$("pairCopy").hidden=true;return;}$("pairQR").append(Pairing.qrCanvas(qrParts[qrIndex]));$("pairPager").hidden=qrParts.length<2;$("pairPart").textContent=(qrIndex+1)+" / "+qrParts.length;$("pairPrev").disabled=qrIndex===0;$("pairNext").disabled=qrIndex===qrParts.length-1;$("pairCopy").hidden=false;}
$("pairPrev").onclick=()=>{if(qrIndex>0){qrIndex--;showPart();}};$("pairNext").onclick=()=>{if(qrIndex+1<qrParts.length){qrIndex++;showPart();}};
$("pairCopy").onclick=async()=>{try{await navigator.clipboard.writeText(qrParts.join("\n"));pairStatus(pt("QR text copied.","已複製邀請碼。"));}catch(_){$("pairPaste").value=qrParts.join("\n");$("pairPaste").select();}};
async function openPair(role){
 pairRole=role;acceptedPair=false;scanParts=[];qrParts=[];showPart();$("pairPaste").value="";$("pairTitle").textContent=pt("Connect on Wi-Fi","區域網絡連線");$("pairUse").textContent=pt("Use QR text","使用邀請碼");$("pairScan").textContent=pt("Scan QR with camera","掃描 QR 碼");$("pairCopy").textContent=pt("Copy QR text","複製邀請碼");$("pairClose").textContent=pt("Close","關閉");
 $("pairDialog").showModal();activePeer=new Pairing.Peer();
 if(role==="host"){pairStatus(pt("Preparing a private invitation…","正在準備私人邀請…"));try{let offer=await activePeer.createOffer();offer.table=PeerTransport.local().room;showParts(offer);pairStatus(pt("Guest scans every offer QR. Then scan their answer QR below.","朋友掃描全部邀請碼，再掃描朋友的回應碼。"));}catch(e){pairStatus(pt("Local network pairing unavailable: ","區域網絡連線失敗：")+e.message);}}
 else pairStatus(pt("Scan your host's invitation QR, or paste its text.","掃描主持人的邀請碼，或貼上代碼。"));
}
async function useParts(parts){
 try{let env=Pairing.combine(parts);stopCamera();
 if(pairRole==="guest"){
  if(env.role!=="offer"||typeof env.table!=="string"||!(/^[a-f0-9]{32}$/.test(env.table)))throw Error("Not a table invitation");
  room=env.table;activePeer.onstate=s=>{if(s==="open"){acceptedPair=true;PeerTransport.attachGuest(activePeer);host="";token=sessionStorage.getItem("mjToken:"+room)||"";$("pairDialog").close();$("roomInput").hidden=true;show("entry");translate();if(token&&nameLocked&&$("name").value)join();else loadProfile();}else if(s==="failed")pairStatus(pt("Could not connect. Use the same private Wi-Fi.","無法連線，請使用同一私人網絡。"));};
  let a=await activePeer.answer(env);showParts(a);pairStatus(pt("Show answer QR(s) to the host. Waiting for connection.","向主持人出示回應碼，等待連線。"));
 }else{
  activePeer.onstate=s=>{if(s==="open"){acceptedPair=true;PeerTransport.local().addPeer(activePeer);$("pairDialog").close();pairStatus("");}else if(s==="failed")pairStatus(pt("Connection failed.","連線失敗。"));};
  await activePeer.accept(env);pairStatus(pt("Connecting your guest…","正在連接玩家…"));
 }
 }catch(e){pairStatus(pt("Could not use invitation: ","無法使用邀請碼：")+e.message);}
}
$("pairUse").onclick=()=>useParts($("pairPaste").value.trim().split(/\s*\n\s*/).filter(Boolean));
$("pairScan").onclick=async()=>{try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:false});let v=$("pairVideo");v.hidden=false;v.srcObject=stream;await v.play();let c=document.createElement("canvas");let ctx=c.getContext("2d",{willReadFrequently:true});let last=0;function frame(){if(!stream)return;scanner=requestAnimationFrame(frame);if(Date.now()-last<150||v.readyState<2)return;last=Date.now();c.width=v.videoWidth;c.height=v.videoHeight;ctx.drawImage(v,0,0);let d=ctx.getImageData(0,0,c.width,c.height),q=jsQR(d.data,d.width,d.height);if(q&&q.data.startsWith("MJ1|")&&!scanParts.includes(q.data)){scanParts.push(q.data);$("pairPaste").value=scanParts.join("\n");let m=q.data.match(/\|(\d+)\/(\d+)\|/);if(m)pairStatus(pt("Scanned ","已掃描 ")+scanParts.length+"/"+m[2]);if(m&&scanParts.length===Number(m[2])){stopCamera();useParts(scanParts);}}}frame();}catch(e){pairStatus(pt("Camera unavailable. Paste invitation text instead.","相機無法使用，請貼上邀請碼。"));}};
$("pairClose").onclick=()=>{stopCamera();if(activePeer&&!acceptedPair)activePeer.close();$("pairDialog").close();};
$("invitePeer").onclick=()=>openPair("host");
if("serviceWorker" in navigator){navigator.serviceWorker.register("./sw.js").then(()=>navigator.serviceWorker.ready).then(()=>{$("offlineStatus").textContent=pt("Ready offline · keep host visible","已準備離線使用 · 保持牌枱開啟");}).catch(()=>{$("offlineStatus").textContent=pt("Offline cache unavailable","無法離線使用");});}
