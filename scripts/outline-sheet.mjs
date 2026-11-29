import sharp from 'sharp';
const D='docs/img/candidatas-linea/';
const P='public/objetos/';
const names=['key-a','key-b','key-ring'];
const rowH=520;
async function row(bgc,ink,y,comp){ // keys: a, b variants + tarot
  let x=10;
  for(const v of ['a','b']) for(const n of names){const b=await sharp(D+`${n}-${v}${ink?'-ink':''}.png`).resize({height:rowH-20}).png().toBuffer();const m=await sharp(b).metadata();comp.push({input:b,left:x,top:y+10});x+=m.width+14}
  const t=await sharp(P+(ink?'ink/':'')+'tarot.webp').flatten({background:bgc}).resize({height:rowH-20}).png().toBuffer();comp.push({input:t,left:x,top:y+10});
}
const comp=[];
await row('#0e0d0b',false,0,comp);await row('#e6dcc4',true,rowH,comp);
await sharp({create:{width:2300,height:rowH*2,channels:3,background:'#0e0d0b'}}).composite([{input:{create:{width:2300,height:rowH,channels:3,background:'#e6dcc4'}},left:0,top:rowH},...comp]).png().toFile(D+'hoja-llaves.png');
// daga
const dc=[];let y=0;
for(const [bgc,ink] of [['#0e0d0b',false],['#e6dcc4',true]]){for(const v of ['a','b']){dc.push({input:await sharp(D+`dagger-h-${v}${ink?'-ink':''}.png`).resize({width:1000}).png().toBuffer(),left:10,top:y+8});y+=210}}
await sharp({create:{width:1020,height:840,channels:3,background:'#0e0d0b'}}).composite([{input:{create:{width:1020,height:420,channels:3,background:'#e6dcc4'}},left:0,top:420},...dc]).png().toFile(D+'hoja-daga.png');
