// Marco de madera oscura (Gemini, sobre verde croma) -> public/marcos/madera.webp con alfa + medicion del hueco.
import sharp from 'sharp';
const SRC='docs/img/madera/madera-gemini-original.jpeg';
const {data,info}=await sharp(SRC).removeAlpha().raw().toBuffer({resolveWithObject:true});
const W=info.width,H=info.height,N=W*H;
// alfa por distancia al verde croma: 0 = verde puro, 1 = madera
const a=new Float32Array(N);
for(let p=0;p<N;p++){ const r=data[p*3],g=data[p*3+1],b=data[p*3+2]; const d=g-Math.max(r,b); a[p]=d>70?0:d<25?1:1-(d-25)/45; }
// despill: el verde sobrante en bordes se recorta a max(r,b)
const rgba=Buffer.alloc(N*4);
for(let p=0;p<N;p++){ let r=data[p*3],g=data[p*3+1],b=data[p*3+2]; const m=Math.max(r,b); if(g>m) g=m; rgba[p*4]=r;rgba[p*4+1]=g;rgba[p*4+2]=b;rgba[p*4+3]=Math.round(a[p]*255); }
// exterior = transparente conectado al borde; hueco = transparente no conectado
const out=new Uint8Array(N), q=[];
const push=(p)=>{ if(!out[p]&&a[p]<0.5){out[p]=1;q.push(p);} };
for(let x=0;x<W;x++){push(x);push((H-1)*W+x);} for(let y=0;y<H;y++){push(y*W);push(y*W+W-1);}
while(q.length){ const p=q.pop(),x=p%W,y=(p/W)|0; if(x>0)push(p-1); if(x<W-1)push(p+1); if(y>0)push(p-W); if(y<H-1)push(p+W); }
let x0=W,y0=H,x1=0,y1=0,hx0=W,hy0=H,hx1=0,hy1=0;
for(let p=0;p<N;p++){ const x=p%W,y=(p/W)|0; if(!out[p]){ if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y; if(a[p]<0.5){ if(x<hx0)hx0=x;if(x>hx1)hx1=x;if(y<hy0)hy0=y;if(y>hy1)hy1=y; } } }
const cw=x1-x0+1,ch=y1-y0+1;
// el hueco queda transparente (ya lo esta); recorta y reduce a 900 de ancho
const outW=900, outH=Math.round(ch*outW/cw);
await sharp(rgba,{raw:{width:W,height:H,channels:4}}).extract({left:x0,top:y0,width:cw,height:ch}).resize(outW,outH).webp({quality:90}).toFile('public/marcos/madera.webp');
const f=(v,o,s)=>+((v-o)/s).toFixed(4);
console.log(JSON.stringify({w:outW,h:outH,hole:[f(hx0,x0,cw),f(hy0,y0,ch),f(hx1+1,x0,cw),f(hy1+1,y0,ch)]}));
