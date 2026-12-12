// Objetos de Gemini sobre verde croma -> public/pared/<nombre>.webp (alfa, recortados).
// Uso: node tools/cut_colgantes.mjs single <origen> <nombre> [ancho]      (un solo objeto)
//      node tools/cut_colgantes.mjs sheet  <origen> <n1,n2,...> [alto]    (hoja con varios objetos, en orden de lectura)
import sharp from 'sharp';
const [MODE,SRC,NAMES,SIZE]=process.argv.slice(2);
const {data,info}=await sharp(SRC).removeAlpha().raw().toBuffer({resolveWithObject:true});
const W=info.width,H=info.height,N=W*H;
const a=new Float32Array(N);
for(let p=0;p<N;p++){ const r=data[p*3],g=data[p*3+1],b=data[p*3+2]; const d=g-Math.max(r,b); a[p]=(g<115)?1:(d>70?0:d<25?1:1-(d-25)/45); }
const rgba=Buffer.alloc(N*4);
for(let p=0;p<N;p++){ let r=data[p*3],g=data[p*3+1],b=data[p*3+2]; const m=Math.max(r,b); if(g>m) g=m; rgba[p*4]=r;rgba[p*4+1]=g;rgba[p*4+2]=b;rgba[p*4+3]=Math.round(a[p]*255); }
const save=async(x0,y0,x1,y1,name,size,byHeight)=>{
  const w=x1-x0+1,h=y1-y0+1; const pad=4;
  let img=sharp(rgba,{raw:{width:W,height:H,channels:4}}).extract({left:Math.max(0,x0-pad),top:Math.max(0,y0-pad),width:Math.min(W-Math.max(0,x0-pad),w+2*pad),height:Math.min(H-Math.max(0,y0-pad),h+2*pad)});
  img=byHeight?img.resize({height:+size}):img.resize({width:+size});
  await img.webp({quality:90}).toFile(`public/pared/${name}.webp`);
  const m=await sharp(`public/pared/${name}.webp`).metadata(); console.log(name,m.width,m.height);
};
if(MODE==='single'){
  let x0=W,y0=H,x1=0,y1=0; for(let p=0;p<N;p++){ if(a[p]<0.5) continue; const x=p%W,y=(p/W)|0; if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y; }
  await save(x0,y0,x1,y1,NAMES,SIZE||700,false);
} else {
  // componentes del objeto: se une lo cercano (cuerdas, ramitas) dilatando la mascara en bloques de 8 px
  const R=8,gw=Math.ceil(W/R),gh=Math.ceil(H/R),cell=new Uint8Array(gw*gh);
  for(let p=0;p<N;p++){ if(a[p]>=0.5){ const x=p%W,y=(p/W)|0; cell[((y/R)|0)*gw+((x/R)|0)]=1; } }
  const lab=new Int32Array(gw*gh);let n=0;const comps=[];
  for(let s=0;s<gw*gh;s++){ if(!cell[s]||lab[s]) continue; n++; const st=[s];lab[s]=n;let c={x0:W,y0:H,x1:0,y1:0,cnt:0};
    while(st.length){const q=st.pop(),cx=q%gw,cy=(q/gw)|0;c.cnt++; c.x0=Math.min(c.x0,cx*R);c.y0=Math.min(c.y0,cy*R);c.x1=Math.max(c.x1,cx*R+R-1);c.y1=Math.max(c.y1,cy*R+R-1);
      for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const nx=cx+dx,ny=cy+dy; if(nx<0||ny<0||nx>=gw||ny>=gh)continue;const k=ny*gw+nx; if(cell[k]&&!lab[k]){lab[k]=n;st.push(k);}}}
    comps.push(c); }
  const big=comps.filter(c=>c.cnt>40).sort((p,q)=>p.y0-q.y0);
  const names=NAMES.split(',');
  // orden de lectura: por filas (tolerancia vertical) y luego por x
  const rowH=Math.max(...big.map(c=>c.y1-c.y0))*0.6; const sorted=big.sort((p,q)=>Math.round(p.y0/rowH)-Math.round(q.y0/rowH)||p.x0-q.x0);
  console.log('componentes',sorted.length);
  for(let i=0;i<Math.min(names.length,sorted.length);i++){const c=sorted[i]; await save(c.x0,c.y0,c.x1,c.y1,names[i],SIZE||600,true);}
}
