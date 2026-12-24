"use strict";
(() => {
const TTL=120000, max=18000, chunkSize=540;
const enc=new TextEncoder(), dec=new TextDecoder();
function token(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");}
function b64Encode(bytes){let s="";for(const x of bytes)s+=String.fromCharCode(x);return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
function b64Decode(s){let v=s.replace(/-/g,"+").replace(/_/g,"/");while(v.length%4)v+="=";return Uint8Array.from(atob(v),c=>c.charCodeAt(0));}
function check(x,type) {
 if(!x||x.version!==1||x.role!==type||typeof x.id!=="string"||!(/^[a-f0-9]{32}$/.test(x.id))||typeof x.expires!=="number"||Date.now()>x.expires||x.expires>Date.now()+TTL+1000||!x.sdp||x.sdp.type!==type||typeof x.sdp.sdp!=="string"||x.sdp.sdp.length>max)throw Error("Invalid or expired invitation");
 return x;
}
function split(x) {
 let s=b64Encode(enc.encode(JSON.stringify(x)));if(s.length>max)throw Error("Invitation too large");
 let n=Math.ceil(s.length/chunkSize),a=[];
 for(let i=0;i<n;i++)a.push("MJ1|"+x.id+"|"+(i+1)+"/"+n+"|"+s.slice(i*chunkSize,(i+1)*chunkSize));
 return a;
}
function combine(parts) {
 if(!Array.isArray(parts)||parts.length<1||parts.length>35)throw Error("Missing QR parts");
 let id="",count=0,data={};
 for(const p of parts){if(typeof p!=="string"||p.length>chunkSize+100)throw Error("Bad QR");let m=p.match(/^MJ1\|([a-f0-9]{32})\|(\d+)\/(\d+)\|([A-Za-z0-9_-]+)$/);if(!m)throw Error("Bad QR");
  let i=Number(m[2]),n=Number(m[3]);if(!id){id=m[1];count=n;}if(m[1]!==id||n!==count||i<1||i>count||count>35||i in data)throw Error("Mixed or repeated QR");
  data[i]=m[4];
 }
 if(Object.keys(data).length!==count)throw Error("Incomplete QR");
 let s="";for(let i=1;i<=count;i++)s+=data[i];if(s.length>max)throw Error("Invitation too large");
 let v=JSON.parse(dec.decode(b64Decode(s)));if(v.id!==id)throw Error("QR mismatch");return check(v,v.role);
}
function qrCanvas(text){
 let q=qrcode(0,"M");q.addData(text);q.make();let n=q.getModuleCount(),scale=5,pad=4,c=document.createElement("canvas");c.width=c.height=(n+pad*2)*scale;let ctx=c.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle="#000";
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))ctx.fillRect((x+pad)*scale,(y+pad)*scale,scale,scale);return c;
}
function qrRoundtrip(text){let c=qrCanvas(text),d=c.getContext("2d").getImageData(0,0,c.width,c.height);let out=jsQR(d.data,d.width,d.height);if(!out)throw Error("QR decode failed");return out.data;}
function waitIce(pc){
 if(pc.iceGatheringState==="complete")return Promise.resolve();
 return new Promise((resolve,reject)=>{const done=()=>{if(pc.iceGatheringState==="complete"){clearTimeout(timer);pc.removeEventListener("icegatheringstatechange",done);resolve();}};
 const timer=setTimeout(()=>{pc.removeEventListener("icegatheringstatechange",done);reject(Error("Timed out gathering local candidates"));},10000);pc.addEventListener("icegatheringstatechange",done);});
}
function localDescription(pc){let d=pc.localDescription;return {type:d.type,sdp:d.sdp};}
class Peer {
 constructor(){this.pc=null;this.dc=null;this.invite=null;this.accepted=false;this.messages=[];this.onmessage=null;this.onstate=null;}
 connectChannel(c){this.dc=c;c.onopen=()=>this.onstate&&this.onstate("open");c.onclose=()=>this.onstate&&this.onstate("closed");c.onmessage=e=>{if(typeof e.data!=="string"||e.data.length>16384)return;try{let v=JSON.parse(e.data);if(this.onmessage)this.onmessage(v);else this.messages.push(v);}catch(_){}};}
 openPeer(){if(this.pc)this.pc.close();this.pc=new RTCPeerConnection({iceServers:[]});this.accepted=false;this.messages.length=0;this.pc.onconnectionstatechange=()=>this.onstate&&this.onstate(this.pc.connectionState);return this.pc;}
 async createOffer(){this.openPeer();this.connectChannel(this.pc.createDataChannel("mahjong",{ordered:true}));await this.pc.setLocalDescription(await this.pc.createOffer());await waitIce(this.pc);this.invite={version:1,id:token(),role:"offer",expires:Date.now()+TTL,sdp:localDescription(this.pc)};return this.invite;}
 async answer(offer){check(offer,"offer");this.openPeer();this.invite=offer;this.pc.ondatachannel=e=>{if(e.channel.label==="mahjong")this.connectChannel(e.channel);else e.channel.close();};await this.pc.setRemoteDescription(offer.sdp);await this.pc.setLocalDescription(await this.pc.createAnswer());await waitIce(this.pc);return {version:1,id:offer.id,role:"answer",expires:offer.expires,sdp:localDescription(this.pc)};}
 async accept(a){check(a,"answer");if(!this.invite||this.invite.role!=="offer"||this.accepted||a.id!==this.invite.id||a.expires!==this.invite.expires)throw Error("Answer does not match a live unused invitation");this.accepted=true;await this.pc.setRemoteDescription(a.sdp);}
 connected(){return this.dc&&this.dc.readyState==="open";}
 send(x){if(!this.connected())throw Error("Not connected");let s=JSON.stringify(x);if(s.length>16384)throw Error("Message too large");this.dc.send(s);}
 close(){if(this.pc)this.pc.close();}
}
let defaultPeer=new Peer();
window.Pairing={Peer,createOffer:()=>defaultPeer.createOffer(),answer:o=>defaultPeer.answer(o),accept:a=>defaultPeer.accept(a),split,combine,qrCanvas,qrRoundtrip,connected:()=>defaultPeer.connected(),send:x=>defaultPeer.send(x),messages:defaultPeer.messages};
})();
