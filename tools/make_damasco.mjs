// Damasco (Gemini) -> dos teselas sin costuras (espejo 2x2; el dibujo es simetrico): noche (granate oscuro) y dia (tono papel).
import sharp from 'sharp';
const SRC='docs/img/marcos-gemini/damasco-original.jpeg', N=1024;
const base=await sharp(SRC).resize(N/2,N/2).removeAlpha().toBuffer();
const h=await sharp(base).flop().toBuffer(), v=await sharp(base).flip().toBuffer(), hv=await sharp(base).flip().flop().toBuffer();
const tile=await sharp({create:{width:N,height:N,channels:3,background:'#000'}}).composite([{input:base,left:0,top:0},{input:h,left:N/2,top:0},{input:v,left:0,top:N/2},{input:hv,left:N/2,top:N/2}]).png().toBuffer();
// noche: algo mas oscuro y sobrio
await sharp(tile).modulate({brightness:0.82,saturation:0.9}).webp({quality:78}).toFile('public/tex/damasco.webp');
// dia: luminancia -> mezcla entre papel y un rosa/tabaco palido
const {data,info}=await sharp(tile).greyscale().raw().toBuffer({resolveWithObject:true});
let lo=255,hi=0; for(const x of data){ if(x<lo)lo=x; if(x>hi)hi=x; }
const out=Buffer.alloc(info.width*info.height*3);
const paper=[232,221,198], ink=[196,170,160];
for(let i=0;i<data.length;i++){ const t=Math.pow((data[i]-lo)/(hi-lo||1),1.1)*0.85; for(let c=0;c<3;c++) out[i*3+c]=Math.round(paper[c]+(ink[c]-paper[c])*t); }
await sharp(out,{raw:{width:info.width,height:info.height,channels:3}}).webp({quality:78}).toFile('public/tex/damasco-claro.webp');
console.log('ok');
