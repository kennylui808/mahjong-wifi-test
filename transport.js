"use strict";
(() => {
 let local=new LocalHost(), peer=null, pending=new Map(), role="host";
 setInterval(()=>{if(role==="host")local.tick();},350);
 function setHost(){role="host";return local;}
 function attachGuest(p){role="guest";peer=p;peer.onmessage=m=>{if(!m||typeof m.id!=="string"||!pending.has(m.id))return;let task=pending.get(m.id);pending.delete(m.id);clearTimeout(task.timer);m.error?task.reject(Error(m.error)):task.resolve(m.value);};peer.onstate=state=>{if(state==="closed"||state==="failed"){for(let [id,t] of pending){clearTimeout(t.timer);t.reject(Error("Host connection closed"));}pending.clear();}};}
 function call(op,p){if(role==="host")return local.request(op,p,null);if(!peer?.connected())return Promise.reject(Error("Host connection interrupted"));
  return new Promise((resolve,reject)=>{let id=MahjongEngine.randomId(),timer=setTimeout(()=>{pending.delete(id);reject(Error("Host did not answer"));},3500);pending.set(id,{resolve,reject,timer});try{peer.send({id,op,params:p});}catch(e){clearTimeout(timer);pending.delete(id);reject(e);}});
 }
 window.PeerTransport={setHost,attachGuest,call,local:()=>local,role:()=>role};
})();
