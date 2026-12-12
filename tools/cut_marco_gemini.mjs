// Marco de Gemini sobre verde croma -> public/marcos/<id>.webp con alfa + medicion del hueco.
// Uso: node tools/cut_marco_gemini.mjs <origen.jpeg> <id>   (el hueco = la mayor zona transparente encerrada por el marco)
import sharp from 'sharp';
const [SRC,ID]=process.argv.slice(2);
const {data,info}=await sharp(SRC).removeAlpha().raw().toBuffer({resolveWithObject:true});
const W=info.width,H=info.height,N=W*H;
const a=new Float32Array(N);
for(let p=0;p<N;p++){ const r=data[p*3],g=data[p*3+1],b=data[p*3+2]; const d=g-Math.max(r,b); a[p]=(g<115)?1:(d>70?0:d<25?1:1-(d-25)/45); }
const rgba=Buffer.alloc(N*4);
for(let p=0;p<N;p++){ let r=data[p*3],g=data[p*3+1],b=data[p*3+2]; const m=Math.max(r,b); if(g>m) g=m; rgba[p*4]=r;rgba[p*4+1]=g;rgba[p*4+2]=b;rgba[p*4+3]=Math.round(a[p]*255); }
// componentes transparentes: la que toca el borde es el exterior; de las encerradas, la mayor es el hueco
const lab=new Int32Array(N); let nl=0; const info2=[]; 
for(let s=0;s<N;s++){ if(lab[s]||a[s]>=0.5) continue; nl++; let cnt=0,tb=false,bx0=W,by0=H,bx1=0,by1=0; const st=[s]; lab[s]=nl;
  while(st.length){ const p=st.pop(),x=p%W,y=(p/W)|0; cnt++; if(x===0||y===0||x===W-1||y===H-1) tb=true; if(x<bx0)bx0=x;if(x>bx1)bx1=x;if(y<by0)by0=y;if(y>by1)by1=y;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+dx,ny=y+dy; if(nx<0||ny<0||nx>=W||ny>=H) continue; const q=ny*W+nx; if(!lab[q]&&a[q]<0.5){lab[q]=nl;st.push(q);} } }
  info2[nl]={cnt,tb,bx0,by0,bx1,by1}; }
let hole=null; for(let i=1;i<=nl;i++){ const c=info2[i]; if(!c.tb&&(!hole||c.cnt>hole.cnt)) hole=c; }
// caja del marco = todo lo no exterior
const ext=new Set(); for(let i=1;i<=nl;i++) if(info2[i].tb) ext.add(i);
let x0=W,y0=H,x1=0,y1=0; for(let p=0;p<N;p++){ if(lab[p]&&ext.has(lab[p])) continue; const x=p%W,y=(p/W)|0; if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y; }
const cw=x1-x0+1,ch=y1-y0+1;
const outW=900,outH=Math.round(ch*outW/cw);
await sharp(rgba,{raw:{width:W,height:H,channels:4}}).extract({left:x0,top:y0,width:cw,height:ch}).resize(outW,outH).webp({quality:90}).toFile(`public/marcos/${ID}.webp`);
const f=(v,o,s)=>+((v-o)/s).toFixed(4);
console.log(ID,JSON.stringify({w:outW,h:outH,hole:[f(hole.bx0,x0,cw),f(hole.by0,y0,ch),f(hole.bx1+1,x0,cw),f(hole.by1+1,y0,ch)]}));
