import * as ort from "./ort.wasm.bundle.min.mjs";
ort.env.wasm.wasmPaths={wasm:new URL("./ort-wasm-simd-threaded.wasm",import.meta.url).href};ort.env.wasm.numThreads=1;
let S;
onmessage=async e=>{try{if(e.data.model)S=await ort.InferenceSession.create(new Uint8Array(e.data.model),{executionProviders:["wasm"]});
 if(!e.data.px)return postMessage({ready:1});const d=e.data.px,n=1024*1024,x=new Float32Array(n*3);let mx=1;for(let i=0;i<n*4;i++)if(i%4!=3&&d[i]>mx)mx=d[i];for(let i=0;i<n;i++)for(let c=0;c<3;c++)x[c*n+i]=d[i*4+c]/mx-.5;
 const r=await S.run({[S.inputNames[0]]:new ort.Tensor("float32",x,[1,3,1024,1024])}),y=r[S.outputNames[0]].data;let a=1e9,b=-1e9;for(const v of y){if(v<a)a=v;if(v>b)b=v}
 const m=new Uint8ClampedArray(n*4);for(let i=0;i<n;i++)m[i*4+3]=(((y[i]-a)/(b-a||1))-.06)/.88*255;postMessage({mask:m},[m.buffer])}catch(x){postMessage({error:x.message||String(x)})}};
