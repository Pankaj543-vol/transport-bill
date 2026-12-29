"use strict";
/* সব কাজ এই ব্রাউজারের ভিতরেই হয়, কোনো ফাইল কোথাও যায় না */
const FILES={},URLS={},INP={},HANDLE=new WeakMap();
const lib=import("mediabunny");lib.catch(()=>{});
const VIDEO_EXT=["mp4","m4v","mov","webm","mkv","ts","mts"],SR=48000;

/* ---------- stored work (IndexedDB) ---------- */
const db=new Promise((ok,no)=>{const r=indexedDB.open("video-photo-editor",1);r.onupgradeneeded=()=>{r.result.createObjectStore("projects",{keyPath:"name"});r.result.createObjectStore("files")};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function idb(store,mode,f){const d=await db;return new Promise((ok,no)=>{const t=d.transaction(store,mode),q=f(t.objectStore(store));t.oncomplete=()=>ok(q?.result);t.onabort=t.onerror=()=>no(t.error||Error("জমা রাখার জায়গা নেই"))})}
const hash=s=>{let a=0xdeadbeef,b=0x41c6ce57;for(const c of s){const k=c.codePointAt(0);a=Math.imul(a^k,2654435761);b=Math.imul(b^k,1597334677)}return(a>>>0).toString(16).padStart(8,"0")+(b>>>0).toString(16).padStart(8,"0")};

async function input(id){if(!INP[id])INP[id]=(async()=>{const L=await lib,i=new L.Input({source:new L.BlobSource(FILES[id]),formats:L.ALL_FORMATS});return{i,v:await i.getPrimaryVideoTrack(),a:await i.getPrimaryAudioTrack()}})();return INP[id]}
async function addFile(f,handle){
 const id=hash(f.name+"|"+f.size+"|"+f.lastModified);if(M[id]&&FILES[id])return M[id];
 const m={id,name:f.name,w:0,h:0,dur:0,codec:"",hasAudio:false,kind:""};FILES[id]=f;URLS[id]??=URL.createObjectURL(f);
 try{
  if(f.type.startsWith("image/")||/\.(jpe?g|png|webp|gif|bmp)$/i.test(f.name)){const i=new Image();i.src=URLS[id];await i.decode();Object.assign(m,{kind:"image",w:i.naturalWidth,h:i.naturalHeight})}
  else{let t;try{t=await input(id)}catch(e){throw Error("এই ধরনের ফাইল এখানে খোলে না")}
   m.dur=await t.i.computeDuration();
   if(t.v&&!/\.(mp3|m4a|aac|wav|ogg|flac)$/i.test(f.name)){if(!await t.v.canDecode())throw Error((await t.v.getCodec()=="hevc"?"এটা HEVC (H.265) ভিডিও, এই কম্পিউটারের ব্রাউজার খুলতে পারছে না":"এই ভিডিও ব্রাউজার খুলতে পারছে না"));
    Object.assign(m,{kind:"video",w:await t.v.getDisplayWidth(),h:await t.v.getDisplayHeight(),codec:await t.v.getCodec()})}
   else if(t.a)m.kind="audio";else throw Error("এতে ছবি বা আওয়াজ পাওয়া গেল না");
   m.hasAudio=!!t.a&&await t.a.canDecode();if(m.kind=="audio"&&!m.hasAudio)throw Error("এই আওয়াজ ব্রাউজার খুলতে পারছে না")}
 }catch(e){delete FILES[id];delete INP[id];URL.revokeObjectURL(URLS[id]);delete URLS[id];throw e}
 handle??=HANDLE.get(f);
 try{if(handle)await idb("files","readwrite",s=>s.put(handle,id));else if(f.size<80e6)await idb("files","readwrite",s=>s.put(f,id))}catch(e){}
 return m}
const pickOpts={multiple:true,types:[{description:"ভিডিও, ছবি, গান",accept:{"video/*":[".mp4",".m4v",".mov",".webm",".mkv",".ts",".mts"],"image/*":[".jpg",".jpeg",".png",".webp",".gif",".bmp"],"audio/*":[".mp3",".wav",".m4a",".aac",".ogg",".flac"]}}]};
async function pickFiles(){let hs;try{hs=await showOpenFilePicker(pickOpts)}catch(e){if(e.name=="AbortError")return{media:[],bad:[]};throw e}
 const media=[],bad=[];for(const h of hs){const f=await h.getFile();msg("আনা হচ্ছে: "+f.name);try{media.push(await addFile(f,h))}catch(e){bad.push(f.name+" ("+e.message+")")}}msg("");return{media,bad}}
function wav(b){const n=b.length,c=Math.min(2,b.numberOfChannels),o=new DataView(new ArrayBuffer(44+n*c*2)),w=(p,s)=>[...s].forEach((x,i)=>o.setUint8(p+i,x.charCodeAt(0)));w(0,"RIFF");o.setUint32(4,36+n*c*2,true);w(8,"WAVEfmt ");o.setUint32(16,16,true);o.setUint16(20,1,true);o.setUint16(22,c,true);o.setUint32(24,b.sampleRate,true);o.setUint32(28,b.sampleRate*c*2,true);o.setUint16(32,c*2,true);o.setUint16(34,16,true);w(36,"data");o.setUint32(40,n*c*2,true);const ch=[...Array(c)].map((_,i)=>b.getChannelData(i));let p=44;for(let i=0;i<n;i++)for(let k=0;k<c;k++,p+=2)o.setInt16(p,Math.max(-1,Math.min(1,ch[k][i]))*32767,true);return new Blob([o],{type:"audio/wav"})}
function download(b,name){const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e5)}
const cleanName=s=>(s||"").replace(/[<>:"/\\|?*\x00-\x1f]/g,"").trim().slice(0,80)||"video";

async function computePeaks(id){const L=await lib,t=await input(id),out=[];if(!t.a)return out;const sink=new L.AudioBufferSink(t.a);
 for await(const{buffer:b,timestamp:ts}of sink.buffers()){const d=b.getChannelData(0),e=b.numberOfChannels>1?b.getChannelData(1):d,r=b.sampleRate;let i=0;while(i<d.length){const k=Math.max(0,Math.floor((ts+i/r)*20+1e-6)),n=Math.min(d.length,Math.max(i+1,Math.ceil(((k+1)/20-ts)*r)));let m=0;for(let j=i;j<n;j+=2){const v=Math.max(Math.abs(d[j]),Math.abs(e[j]));if(v>m)m=v}while(out.length<=k)out.push(0);out[k]=Math.max(out[k],Math.round(m*1000)/10);i=n}}
 return out}
const tsink={};
async function thumbCanvas(id,t){const m=M[id];const c=document.createElement("canvas");c.height=72;c.width=Math.max(1,Math.round(72*m.w/m.h));let s;
 if(m.kind=="image"){s=new Image();s.src=URLS[id];await s.decode()}
 else{const L=await lib,k=await input(id);tsink[id]??=new L.CanvasSink(k.v,{height:72});s=(await tsink[id].getCanvas(Math.max(t,await k.v.getFirstTimestamp())))?.canvas;if(!s)throw 0}
 c.getContext("2d").drawImage(s,0,0,c.width,c.height);return c}

/* same calls the screen always made, answered inside the browser */
async function api(u,b){const q=new URL(u,"http://x"),g=k=>q.searchParams.get(k);
 switch(q.pathname){
 case"/api/save":await idb("projects","readwrite",s=>s.put({...b,at:Date.now()}));return{name:b.name};
 case"/api/info":return{projects:(await idb("projects","readonly",s=>s.getAll())).sort((x,y)=>y.at-x.at).map(p=>p.name)};
 case"/api/project":{const p=await idb("projects","readonly",s=>s.get(g("name")));if(!p)throw Error("কাজটা পাওয়া গেল না");p.missing=[];for(const m of p.media){if(FILES[m.id])continue;let f=await idb("files","readonly",s=>s.get(m.id));try{if(f?.getFile){if(await f.queryPermission({mode:"read"})!="granted"&&await f.requestPermission({mode:"read"})!="granted")throw 0;f=await f.getFile()}if(!f||hash(f.name+"|"+f.size+"|"+f.lastModified)!=m.id)throw 0;FILES[m.id]=f;URLS[m.id]=URL.createObjectURL(f)}catch(e){p.missing.push(m.name)}}delete p.at;return p}
 case"/api/pick":return pickFiles();
 case"/api/peaks":return{peaks:await computePeaks(g("id"))};
 case"/api/upload":{let f=b instanceof File?b:new File([b],g("name"),{type:b.type});if(g("voice")){const a=new AudioContext(),d=await a.decodeAudioData(await b.arrayBuffer());a.close();f=new File([wav(d)],g("name").replace(/\.\w+$/,".wav"),{type:"audio/wav"})}return{media:[await addFile(f)]}}
 case"/api/savefile":{const n=cleanName(g("name"));download(b,n);return{path:n+" (ব্রাউজারের Downloads ফোল্ডারে)"}}}
 throw Error(u)}

/* ---------- sound for the saved video ---------- */
class Track48{ /* one file's sound as a continuous 48 kHz stereo stream, starting at t0 seconds */
 constructor(L,a,t0){this.it=new L.AudioBufferSink(a).buffers(Math.max(0,t0));this.t0=t0;this.s=[new Float32Array(1<<16),new Float32Array(1<<16)];this.b=0;this.e=0;this.sr=0;this.end=false}
 push(L,R,n,at){if(at<this.e){const k=this.e-at;if(k>=n)return;L=L.subarray(k);R=R.subarray(k);n-=k;at=this.e}
  const need=at+n-this.b;if(need>this.s[0].length)this.s=this.s.map(a=>{const x=new Float32Array(need*2);x.set(a.subarray(0,this.e-this.b));return x});this.s[0].fill(0,this.e-this.b,at-this.b);this.s[1].fill(0,this.e-this.b,at-this.b);this.s[0].set(L.subarray(0,n),at-this.b);this.s[1].set(R.subarray(0,n),at-this.b);this.e=at+n}
 async fill(e){while(!this.end&&(!this.sr||this.e<e*this.sr/SR+4)){const r=await this.it.next();if(r.done){this.end=true;break}const{buffer:B,timestamp:t}=r.value;this.sr||=B.sampleRate;let at=Math.round((t-this.t0)*this.sr);if(Math.abs(at-this.e)<this.sr*.01&&this.e)at=this.e;
   const c=B.numberOfChannels;let l=B.getChannelData(0),q=c>1?B.getChannelData(1):l;if(c>=6){const m=B.getChannelData(2);l=l.map((v,i)=>v*.7+m[i]*.5);q=q.map((v,i)=>v*.7+m[i]*.5)}this.push(l,q,B.length,at)}}
 async read(p,n){await this.fill(p+n);const o=[new Float32Array(n),new Float32Array(n)];if(!this.sr)return o;const k=this.sr/SR,b=this.b,m=this.e-b;for(let c=0;c<2;c++){const s=this.s[c],d=o[c];if(k==1){for(let i=0;i<n;i++){const j=p+i-b;if(j>=0&&j<m)d[i]=s[j]}}else for(let i=0;i<n;i++){const x=(p+i)*k-b,j=Math.floor(x),f=x-j;if(j<0||j>=m)continue;const y0=j?s[j-1]:s[j],y1=s[j],y2=j+1<m?s[j+1]:0,y3=j+2<m?s[j+2]:0;d[i]=y1+.5*f*(y2-y0+f*(2*y0-5*y1+4*y2-y3+f*(3*(y1-y2)+y3-y0)))}}return o}
 drop(p){const x=Math.floor(p*(this.sr||SR)/SR)-8-this.b;if(x>1<<17){for(const a of this.s)a.copyWithin(0,Math.min(x,this.e-this.b),this.e-this.b);const y=Math.min(x,this.e-this.b);this.b+=y}}
 close(){this.it.return?.()}}
class ClipSound{ /* read in order; keeps the pitch when the speed changes */
 constructor(L,a,t0,speed){this.t=new Track48(L,a,t0);this.v=speed;this.p=0;this.q=[new Float32Array(0),new Float32Array(0)];this.a=0;this.tail=null}
 async pull(n){if(this.v==1){const o=await this.t.read(this.p,n);this.p+=n;this.t.drop(this.p);return o}
  const N=1920,H=960,S=360;while(this.q[0].length<n){const want=Math.round(this.a),x=await this.t.read(want-S,N+2*S+H);let best=S;
    if(this.tail){let bv=-1e9;const sc=k=>{let c=0,e=1e-6;for(let i=0;i<H;i+=4){const v=x[0][k+i]+x[1][k+i];c+=v*(this.tail[0][i]+this.tail[1][i]);e+=v*v}return c/Math.sqrt(e)};for(let k=0;k<=2*S;k+=6){const v=sc(k);if(v>bv){bv=v;best=k}}for(let k=Math.max(0,best-5);k<=Math.min(2*S,best+5);k++){const v=sc(k);if(v>bv){bv=v;best=k}}}
    this.q=this.q.map((q,c)=>{const o=new Float32Array(q.length+H);o.set(q);for(let i=0;i<H;i++){const w=.5-.5*Math.cos(Math.PI*i/H);o[q.length+i]=this.tail?this.tail[c][i]*(1-w)+x[c][best+i]*w:x[c][best+i]}return o});
    this.tail=[0,1].map(c=>x[c].slice(best+H,best+2*H));this.a+=H*this.v;this.t.drop(this.a-S)}
  const o=this.q.map(q=>q.slice(0,n));this.q=this.q.map(q=>q.slice(n));return o}
 close(){this.t.close()}}
/* steady background noise (fan, hum): learn it from the quietest moments, then turn it down */
const FN=2048,FH=512,WIN=Float32Array.from({length:FN},(_,i)=>Math.sqrt(.5-.5*Math.cos(2*Math.PI*i/FN))),TC=Float32Array.from({length:FN/2},(_,i)=>Math.cos(2*Math.PI*i/FN)),TS=Float32Array.from({length:FN/2},(_,i)=>Math.sin(2*Math.PI*i/FN)),REV=(()=>{const r=new Uint16Array(FN);for(let i=0;i<FN;i++)r[i]=(r[i>>1]>>1)|(i&1?FN>>1:0);return r})();
function fft(a,b,inv){for(let i=0;i<FN;i++){const j=REV[i];if(j>i){let t=a[i];a[i]=a[j];a[j]=t;t=b[i];b[i]=b[j];b[j]=t}}for(let s=2;s<=FN;s<<=1){const h=s>>1,q=FN/s;for(let i=0;i<FN;i+=s)for(let k=0;k<h;k++){const c=TC[k*q],w=inv?TS[k*q]:-TS[k*q],u=i+k,v=u+h,x=a[v]*c-b[v]*w,y=a[v]*w+b[v]*c;a[v]=a[u]-x;b[v]=b[u]-y;a[u]+=x;b[u]+=y}}}
const power=(a,b,o)=>{for(let k=0;k<=FN/2;k++){const m=(FN-k)%FN;o[k]=(a[k]*a[k]+b[k]*b[k]+a[m]*a[m]+b[m]*b[m])/2}return o};
const NP=new Map();
async function noiseProfile(L,c){const key=[c.media,c.in.toFixed(1),c.out.toFixed(1)].join();if(NP.has(key))return NP.get(key);
 let p=PK[c.media];if(!p?.length)p=PK[c.media]=await computePeaks(c.media);const w=[],a0=Math.ceil(c.in*20),b0=Math.min(p.length,Math.floor(c.out*20))-10;for(let i=a0;i<=b0;i+=5){let m=0;for(let j=i;j<i+10;j++)m=Math.max(m,p[j]);if(m>=.1)w.push([m,i/20])}
 w.sort((x,y)=>x[0]-y[0]);const pick=[];for(const x of w){if(pick.every(y=>Math.abs(y-x[1])>=.5))pick.push(x[1]);if(pick.length==8)break}if(!pick.length)return null;
 const tr=(await input(c.media)).a,rows=[];for(const t of pick){const k=new Track48(L,tr,t),d=await k.read(0,24000);k.close();const sum=new Float64Array(FN/2+1),o=new Float64Array(FN/2+1);let n=0;for(let q=0;q+FN<=24000;q+=FH*2,n++){const a=new Float32Array(FN),b=new Float32Array(FN);for(let i=0;i<FN;i++){a[i]=d[0][q+i]*WIN[i];b[i]=d[1][q+i]*WIN[i]}fft(a,b);power(a,b,o);for(let i=0;i<o.length;i++)sum[i]+=o[i]}rows.push(sum.map(v=>v/n))}
 const N=new Float64Array(FN/2+1);for(let k=0;k<N.length;k++){const v=rows.map(r=>r[k]).sort((x,y)=>x-y),h=Math.ceil(v.length/2);N[k]=v.slice(0,h).reduce((x,y)=>x+y,0)/h+1e-12}const out=N.map((v,k)=>(N[Math.max(0,k-1)]+2*v+N[Math.min(FN/2,k+1)])/4);NP.set(key,out);if(NP.size>200)NP.delete(NP.keys().next().value);return out}
class Denoise{
 constructor(src,N,s){this.src=src;this.N=N;this.al=1.5+s*3;this.fl=10**(-(6+s*22)/20);this.x=[new Float32Array(FN),new Float32Array(FN)];this.o=[new Float32Array(FN),new Float32Array(FN)];this.g=new Float32Array(FN/2+1).fill(this.fl);this.P=new Float64Array(FN/2+1);this.r=new Float32Array(FN/2+1);this.q=[];this.have=0;this.skip=FN-FH}
 async hop(){const d=await this.src.pull(FH),a=new Float32Array(FN),b=new Float32Array(FN);for(let c=0;c<2;c++){this.x[c].copyWithin(0,FH);this.x[c].set(d[c],FN-FH)}for(let i=0;i<FN;i++){a[i]=this.x[0][i]*WIN[i];b[i]=this.x[1][i]*WIN[i]}
  fft(a,b);power(a,b,this.P);const r=this.r,M2=FN/2;for(let k=0;k<=M2;k++)r[k]=Math.sqrt(Math.max(0,1-this.al*this.N[k]/(this.P[k]+1e-12)));
  for(let k=0;k<=M2;k++){const v=Math.max(this.fl,(r[Math.max(0,k-1)]+r[k]*2+r[Math.min(M2,k+1)])/4),p=this.g[k];this.g[k]=v>p?p+(v-p)*.75:p+(v-p)*.3}
  for(let k=0;k<FN;k++){const v=this.g[k<=M2?k:FN-k];a[k]*=v;b[k]*=v}fft(a,b,true);for(let i=0;i<FN;i++){const w=WIN[i]/(FN*2);this.o[0][i]+=a[i]*w;this.o[1][i]+=b[i]*w}
  const out=[this.o[0].slice(0,FH),this.o[1].slice(0,FH)];for(const o of this.o){o.copyWithin(0,FH);o.fill(0,FN-FH)}if(this.skip){this.skip-=FH;return}this.q.push(out);this.have+=FH}
 async pull(n){while(this.have<n)await this.hop();const o=[new Float32Array(n),new Float32Array(n)];let p=0;while(p<n){const h=this.q[0],k=Math.min(n-p,h[0].length);for(let c=0;c<2;c++){o[c].set(h[c].subarray(0,k),p);h[c]=h[c].subarray(k)}if(!h[0].length)this.q.shift();p+=k}this.have-=n;return o}
 close(){this.src.close()}}
async function clipSound(L,c,t0){const s=new ClipSound(L,(await input(c.media)).a,t0,c.speed);if(!c.denoise)return s;const N=await noiseProfile(L,c);return N?new Denoise(s,N,(c.dn??70)/100):s}
let lis=null;
async function listen(c,t,sec=5){if(lis){lis.stop();lis=null;return false}const L=await lib,s=await clipSound(L,c,t),n=Math.round(sec*SR),d=await s.pull(n);s.close();const a=new AudioContext({sampleRate:SR}),b=a.createBuffer(2,n,SR);b.copyToChannel(d[0],0);b.copyToChannel(d[1],1);const k=a.createBufferSource(),g=a.createGain();g.gain.value=Math.min(3,c.vol||1);k.buffer=b;k.connect(g).connect(a.destination);k.onended=()=>{a.close();if(lis==k)lis=null;k.done?.()};k.start();lis=k;return k}

/* cut out the main subject of a photo; the model stays in this browser after the first time */
let cutW=null;
async function cutModel(say){let b=await idb("files","readonly",s=>s.get("model-isnet-1")).catch(()=>null);if(b)return b.arrayBuffer();const parts=[],total=90626341;let got=0;for(let i=0;i<3;i++){const r=await fetch(`ai/isnet-${i}.bin`);if(!r.ok)throw Error("ফাইল নামানো গেল না, ইন্টারনেট দেখে আবার টিপুন");const rd=r.body.getReader();for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;say("প্রথমবার নামছে: "+Math.floor(got/total*100)+"%")}}
 if(got!=total)throw Error("পুরোটা নামেনি, আবার টিপুন");b=new Blob(parts);await idb("files","readwrite",s=>s.put(b,"model-isnet-1")).catch(()=>{});return b.arrayBuffer()}
async function cutout(src,say){const ask=(m,t)=>new Promise((ok,no)=>{cutW.onmessage=e=>e.data.error?no(Error(e.data.error)):ok(e.data);cutW.onerror=e=>no(Error(e.message||"চালু হলো না"));cutW.postMessage(m,t)});
 try{if(!cutW){const model=await cutModel(say);say("তৈরি হচ্ছে…");cutW=new Worker("ai/worker.js",{type:"module"});await ask({model},[model])}
  say("ব্যাকগ্রাউন্ড চেনা হচ্ছে, একটু সময় লাগবে…");const c=document.createElement("canvas");c.width=c.height=1024;const g=c.getContext("2d",{willReadFrequently:true});g.imageSmoothingQuality="high";g.fillStyle="#fff";g.fillRect(0,0,1024,1024);g.drawImage(src,0,0,1024,1024);const px=g.getImageData(0,0,1024,1024).data,{mask}=await ask({px},[px.buffer]);g.putImageData(new ImageData(mask,1024,1024),0,0);return c}catch(e){cutW?.terminate();cutW=null;throw e}}

class Mixer{
 constructor(L){this.L=L;this.pos=0;this.total=Math.round(TOT*SR);this.env=0;this.lim=1;this.C=P.clips.map((c,i)=>({c,i,s:Math.round(c.s*SR),n:Math.round(c.d*SR)})).filter(x=>M[x.c.media].hasAudio&&x.c.vol>0);
  const f=o=>({o,s:Math.round(o.start*SR),n:Math.round(Math.min(o.dur,TOT-o.start)*SR)});this.X=[...P.audio.filter(a=>a.vol>0&&M[a.media].hasAudio).map(f),...P.overlays.filter(o=>o.type=="video"&&o.vol>0&&M[o.media].hasAudio).map(f)].filter(x=>x.n>0)}
 gains(x,t){const{c,i}=x,pr=P.clips[i-1],nx=P.clips[i+1];let g=c.vol*Math.max(0,gain(c,t));if(pr?.t&&t<pr.td)g*=t/pr.td;else if(!(pr&&pr.media==c.media&&Math.abs(pr.out-c.in)<.002&&pr.speed==c.speed))g*=Math.min(1,t/.008);const e=c.d-t;if(c.t&&e<c.td)g*=Math.max(0,e/c.td);else if(!(nx&&nx.media==c.media&&Math.abs(nx.in-c.out)<.002&&nx.speed==c.speed))g*=Math.min(1,Math.max(0,e/.008));return g}
 async add(x,out,n,open,g){const a=Math.max(this.pos,x.s),b=Math.min(this.pos+n,x.s+x.n);if(b<=a){if(x.r&&this.pos>=x.s+x.n){x.r.close();x.r=null}return}x.r??=await open();const d=await x.r.pull(b-a),o=a-this.pos;for(let i=0;i<b-a;i+=64){const m=Math.min(64,b-a-i),g0=g((a+i-x.s)/SR),g1=g((a+i+m-x.s)/SR);for(let j=0;j<m;j++){const v=g0+(g1-g0)*j/m;out[0][o+i+j]+=d[0][i+j]*v;out[1][o+i+j]+=d[1][i+j]*v}}}
 async next(){const n=Math.min(SR/2,this.total-this.pos);if(n<=0)return null;const out=[new Float32Array(n),new Float32Array(n)];
  for(const x of this.C)await this.add(x,out,n,()=>clipSound(this.L,x.c,x.c.in),t=>this.gains(x,t));
  let duck=null;if(this.X.some(x=>x.o.duck)){duck=new Float32Array(n);for(let i=0;i<n;i++){const v=Math.max(Math.abs(out[0][i]),Math.abs(out[1][i]));this.env=v>this.env?this.env+(v-this.env)*.002:this.env*.99995;duck[i]=1/(1+Math.max(0,this.env-.015)*22)}for(let i=0;i<n;i++)duck[i]=Math.max(.22,duck[i])}
  for(const x of this.X){const a=x.o,m=M[a.media],g=t=>a.vol*Math.max(0,Math.min(1,a.fi?t/a.fi:1,a.fo?(a.dur-t)/a.fo:1)),tmp=a.duck?[new Float32Array(n),new Float32Array(n)]:out;
   await this.add(x,tmp,n,async()=>a.loop?new Looper(this.L,(await input(a.media)).a,a.in,m.dur):new ClipSound(this.L,(await input(a.media)).a,a.in,1),g);if(a.duck)for(let i=0;i<n;i++){out[0][i]+=tmp[0][i]*duck[i];out[1][i]+=tmp[1][i]*duck[i]}}
  const o=new Float32Array(n*2);for(let i=0;i<n;i++){const v=Math.max(Math.abs(out[0][i]),Math.abs(out[1][i]));this.lim=Math.min(1,this.lim+.00004);if(v*this.lim>.97)this.lim=.97/v;o[i*2]=out[0][i]*this.lim;o[i*2+1]=out[1][i]*this.lim}
  const s=new this.L.AudioSample({data:o,format:"f32",numberOfChannels:2,sampleRate:SR,timestamp:this.pos/SR});this.pos+=n;return s}
 close(){for(const x of[...this.C,...this.X])x.r?.close()}}
class Looper{constructor(L,a,t0,dur){this.n=()=>new ClipSound(L,a,this.first?t0:0,1);this.first=true;this.r=this.n();this.left=Math.max(1,Math.round((dur-t0)*SR));this.full=Math.max(1,Math.round(dur*SR));this.first=false}
 async pull(n){const o=[new Float32Array(n),new Float32Array(n)];let p=0;while(p<n){if(!this.left){this.r.close();this.r=this.n();this.left=this.full}const k=Math.min(n-p,this.left),d=await this.r.pull(k);o[0].set(d[0],p);o[1].set(d[1],p);p+=k;this.left-=k}return o}close(){this.r.close()}}

/* ---------- picture frames for the saved video ---------- */
class Frames{constructor(L,v,times,need){this.f=(async()=>{const first=await v.getFirstTimestamp();const w=await v.getDisplayWidth(),h=await v.getDisplayHeight(),o={poolSize:3};if(need<h*.75)o.height=even(need);const s=new L.CanvasSink(v,o);this.it=s.canvasesAtTimestamps((function*(){for(const t of times)yield Math.max(t,first)})())})();this.c=null}
 async next(){await this.f;const r=await this.it.next();if(!r.done&&r.value)this.c=r.value.canvas;return this.c}async close(){try{await this.f;await this.it.return?.()}catch(e){}}}
let SRC=null,busy=null;

async function openTarget(L,name,ask){
 if(window.showSaveFilePicker&&ask){const h=await showSaveFilePicker({suggestedName:name+".mp4",types:[{description:"MP4 ভিডিও",accept:{"video/mp4":[".mp4"]}}]});return{kind:"file",name:h.name,open:async()=>{const w=await h.createWritable();return{t:new L.StreamTarget(w,{chunked:true}),drop:()=>w.abort().catch(()=>{}),done:async()=>(await h.getFile()).size}}}}
 return{kind:"dl",name:name+".mp4",open:async()=>{try{const d=await navigator.storage.getDirectory();for await(const k of d.keys())if(k.startsWith("out-"))await d.removeEntry(k).catch(()=>{});const h=await d.getFileHandle("out-"+Date.now()+".mp4",{create:true}),w=await h.createWritable();return{t:new L.StreamTarget(w,{chunked:true}),drop:()=>w.abort().catch(()=>{}),done:async()=>{const f=await h.getFile();download(f,name+".mp4");return f.size}}}catch(e){const t=new L.BufferTarget();return{t,drop:()=>{},done:async()=>{download(new Blob([t.buffer],{type:"video/mp4"}),name+".mp4");return t.buffer.byteLength}}}}}}

async function audioCodec(L){if(await L.canEncodeAudio("aac",{numberOfChannels:2,sampleRate:SR,bitrate:192000}))return"aac";try{(await import("./mediabunny-aac-encoder.min.mjs")).registerAacEncoder();if(await L.canEncodeAudio("aac",{numberOfChannels:2,sampleRate:SR,bitrate:192000}))return"aac"}catch(e){console.warn(e)}return"opus"}

async function exportVideo(target,X,job){
 const L=await lib,[a,b]=P.ratio.split(":").map(Number),W=a>=b?even(X.res*a/b):X.res,H=a>=b?X.res:even(X.res*b/a),fps=P.fps,old=slots.map(s=>s.v.pause());
 const total=Math.round(TOT*fps),cv2=document.createElement("canvas");cv2.width=W;cv2.height=H;const g=cv2.getContext("2d",{alpha:false});
 const bitrate=Math.round({high:.16,normal:.095,small:.045}[X.q]*W*H*(fps>30?45:fps));
 const cfg={codec:"avc",bitrate,keyFrameInterval:2,latencyMode:"quality"};if(!await L.canEncodeVideo("avc",{width:W,height:H,bitrate,frameRate:fps}))throw Error("এই ব্রাউজার এই মাপে ভিডিও বানাতে পারছে না। কম মাপ (720p) বাছুন, বা Chrome-এ খুলুন।");
 const T0=await target.open(),out=new L.Output({format:new L.Mp4OutputFormat({fastStart:false}),target:T0.t}),vs=new L.CanvasSource(cv2,cfg),as=new L.AudioSampleSource({codec:await audioCodec(L),bitrate:192000}),mix=new Mixer(L),cl=new Map(),pp=new Map();
 out.addVideoTrack(vs,{frameRate:fps});out.addAudioTrack(as);await Promise.all(P.overlays.filter(o=>o.type=="image").map(o=>mimg(o.media).decode()));await Promise.all(P.clips.filter(c=>M[c.media].kind=="image").map(c=>mimg(c.media).decode()));
 const F=P.clips.map(c=>Math.round(c.s*fps));let wl;try{wl=await navigator.wakeLock?.request("screen")}catch(e){}
 try{await out.start();let ap=0,last=performance.now();
  for(let f=0;f<total;f++){if(job.cancel)throw Error("CANCEL");const t=f/fps;while(ap<=t+.6){const s=await mix.next();if(!s){ap=1e9;break}ap=s.timestamp+s.duration;await as.add(s);s.close()}
   const frames={},pips={};
   for(let i=0;i<P.clips.length;i++){const c=P.clips[i],k=f-F[i];if(k<0||k>=c.n){if(cl.has(c.id)&&k>=c.n){await cl.get(c.id).close();cl.delete(c.id)}continue}if(M[c.media].kind!="video")continue;
    if(!cl.has(c.id)){const m=M[c.media],q=c.rot%180,mw=q?m.h:m.w,mh=q?m.w:m.h,z=(c.fit=="cover"?Math.max:Math.min)(W/mw,H/mh)*c.zoom,end=m.dur-.001,ke=c.kb&&c.kb!="none"?1+(c.kba??15)/100:1;cl.set(c.id,new Frames(L,(await input(c.media)).v,(function*(){for(let j=k;j<c.n;j++)yield Math.min(c.in+j/fps*c.speed,end)})(),m.h*z*ke))}
    frames[i]=await cl.get(c.id).next()}
   for(const o of P.overlays){if(o.type!="video")continue;const s=Math.ceil(o.start*fps-1e-6),n=Math.ceil((o.start+o.dur)*fps-1e-6)-s,k=f-s;if(k<0||k>=n){if(k>=n&&pp.has(o.id)){await pp.get(o.id).close();pp.delete(o.id)}continue}const m=M[o.media];if(!pp.has(o.id))pp.set(o.id,new Frames(L,(await input(o.media)).v,(function*(){for(let j=k;j<n;j++)yield Math.min(o.in+(s+j)/fps-o.start,m.dur-.001)})(),o.w*W*m.h/m.w));pips[o.id]=await pp.get(o.id).next()}
   SRC={clip:i=>frames[i],pip:o=>pips[o.id]};draw(g,W,H,t+1e-6,true);SRC=null;await vs.add(t,1/fps);
   job.p=(f+1)/total;const now=performance.now();if(now-last>200){last=now;await new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=r;c.port2.postMessage(0)})}}
  await out.finalize();return await T0.done()
 }catch(e){try{if(out.state!="finalized")await out.cancel()}catch(x){}await T0.drop();throw e}finally{SRC=null;mix.close();for(const s of[...cl.values(),...pp.values()])s.close();wl?.release?.()}}

/* no re-encoding: copies the original picture and sound between key pictures */
async function exportFast(target,job){const L=await lib,m=M[P.clips[0].media],{v,a}=await input(m.id),T0=await target.open(),out=new L.Output({format:new L.Mp4OutputFormat({fastStart:false}),target:T0.t}),vs=new L.EncodedVideoPacketSource(await v.getCodec()),as=a?new L.EncodedAudioPacketSource(await a.getCodec()):null,vm={decoderConfig:await v.getDecoderConfig()},am=a&&{decoderConfig:await a.getDecoderConfig()};
 out.addVideoTrack(vs,{rotation:await v.getRotation()});if(as)out.addAudioTrack(as);const S=new L.EncodedPacketSink(v),A=a&&new L.EncodedPacketSink(a),sum=P.clips.reduce((s,c)=>s+c.out-c.in,0);let off=0,did=0,lastA=-1;
 try{await out.start();for(const c of P.clips){const key=await S.getKeyPacket(Math.max(c.in,await v.getFirstTimestamp()),{verifyKeyPackets:true}),t0=key.timestamp;let ap=A?await A.getPacket(t0)||await A.getFirstPacket():null,vend=off;
   const sound=async lim=>{while(ap&&ap.timestamp<lim){const ts=ap.timestamp-t0+off;if(ts>=-1e-4&&ts>lastA+1e-4){await as.add(ap.clone({timestamp:Math.max(0,ts)}),am);lastA=ts+ap.duration*.5}ap=await A.getNextPacket(ap)}};
   for await(const p of S.packets(key)){if(job.cancel)throw Error("CANCEL");if(p.timestamp>=c.out-1e-4)break;const ts=p.timestamp-t0+off;await vs.add(p.clone({timestamp:ts}),vm);vend=Math.max(vend,ts+p.duration);await sound(Math.min(c.out,p.timestamp+.3));job.p=Math.min(.99,(did+Math.max(0,p.timestamp-c.in))/sum)}
   await sound(c.out);did+=c.out-c.in;off=Math.max(vend,c.out-t0+off)}
  await out.finalize();return await T0.done()}catch(e){try{await out.cancel()}catch(x){}await T0.drop();throw e}}
addEventListener("beforeunload",e=>{if(busy)e.preventDefault()});
