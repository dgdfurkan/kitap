// Video ve kapak, web uygulamasına bir çizim kütüphanesi yüklemeden önceden üretilir.
// Gerekli araçlar: Node 22, @napi-rs/canvas, FFmpeg ve ses dosyaları (okuma-sesi.py).
// node araclar/okuma-filmi.mjs /tmp/kitap-sesleri [onizle]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { createCanvas, Path2D, loadImage } = createRequire(import.meta.url)('@napi-rs/canvas');
const [klasor, islem] = process.argv.slice(2);
const medya = fileURLToPath(new URL('../kitaplar/esnaf-yapay-zeka/medya/', import.meta.url));
const cilt = await loadImage(fileURLToPath(new URL('../public/assets/kapak.svg', import.meta.url)));
const akisi = JSON.parse(readFileSync(new URL('okuma-filmi.json', import.meta.url), 'utf8'));
const W = 480, H = 600, fps = 30, kat = 2;
const kagit = '#fdf9ef', murekkep = '#222a27', vurgu = '#af3f23', yesil = '#105653', cizgi = '#d8d0bf';
const b = createCanvas(W*kat, H*kat);
const c = b.getContext('2d');
c.scale(kat,kat);
c.lineCap = 'round';
c.lineJoin = 'round';
const kes = t => Math.min(1, Math.max(0,t));
const yumusak = t => kes(t) ** 2 * (3-2*kes(t));
const yol = (t,ilk,son) => yumusak((t-ilk)/(son-ilk));
const arasi = (a,b,p) => a+(b-a)*p;
function icinde(fn) { c.save(); fn(); c.restore(); }
function soluk(op, fn) { if (op>0) icinde(() => { c.globalAlpha *= kes(op); fn(); }); }
function boya(p, dolgu, renk, en) {
  if (dolgu) { c.fillStyle=dolgu; c.fill(p); }
  if (renk) { c.strokeStyle=renk; c.lineWidth=en; c.stroke(p); }
}
function sekil(d, dolgu, renk, en=2) { boya(new Path2D(d),dolgu,renk,en); }
function kutu(x,y,w,h,r,dolgu,renk,en=1) {
  const p=new Path2D(); p.roundRect(x,y,w,h,r);
  boya(p,dolgu,renk,en);
}
function daire(x,y,r,dolgu,renk,en=1) {
  const p=new Path2D(); p.arc(x,y,r,0,Math.PI*2);
  boya(p,dolgu,renk,en);
}
function hat(x,y,u,v,renk=cizgi,en=1) {
  c.beginPath(); c.moveTo(x,y); c.lineTo(u,v); c.lineWidth=en; c.strokeStyle=renk; c.stroke();
}
function golge(blur,x,y,renk) {
  c.shadowBlur=blur*kat; c.shadowOffsetX=x*kat; c.shadowOffsetY=y*kat; c.shadowColor=renk;
}
function yazi(s,x,y,boy,renk=murekkep,koyu=600,ortala='center',serif=false) {
  c.fillStyle=renk;
  c.font=`${koyu} ${boy}px "${serif?'Georgia':'Avenir Next'}"`;
  c.textAlign=ortala;
  c.textBaseline='middle';
  c.fillText(s,x,y);
}
function ok(x,y,yon,renk=murekkep,boy=1) {
  icinde(()=>{c.translate(x,y); c.scale(yon*boy,boy);
    sekil('M-4 -9 L5 0 -4 9',null,renk,2.6);
  });
}
function ayrac(x,y,dolu=false,s=1) {
  icinde(()=>{c.translate(x,y); c.scale(s,s);
    sekil('M-10 14 V-11 Q-10 -14 -7 -14 H7 Q10 -14 10 -11 V14 L0 7 Z',dolu?vurgu:null,dolu?vurgu:murekkep,2.3);
  });
}
function fon() {
  const d=c.createLinearGradient(20,0,W,H);
  d.addColorStop(0,'#eef2e8');d.addColorStop(1,'#cedfd7');
  kutu(0,0,W,H,0,d);
  sekil('M0 415 Q110 493 480 391 V600 H0Z','#b6cfc340');
  sekil('M0 495 Q230 395 480 544 V600 H0Z','#91b5a51b');
}
function tepe(n,satirlar,t) {
  const bolum=['Sayfa çevirme','Ayraç koyma','Ayracı bulma','Kaldığın yere dönme','Sıra sende'][n-1];
  const w=[92,100,97,60,115][n-1];
  hat(22,32,w,32,'#a5b8ac',1.3);hat(W-w,32,W-22,32,'#a5b8ac',1.3);
  yazi(n+'  ·  '+bolum,240,32,19,yesil,650);
  const a=yol(t,0,.24);
  soluk(a,()=>satirlar.forEach((s,i)=>yazi(s,240,92+(i-(satirlar.length-1)/2)*38+7*(1-a),33,murekkep,'bold','center',true)));
}

function kitap(x,y,olcek) {
  icinde(()=>{
    c.translate(x,y); c.scale(olcek,olcek);
    sekil('M-99 -40 Q-49 -53 0 -36 Q49 -53 99 -40 V42 Q49 31 0 48 Q-49 31 -99 42Z',yesil,yesil,3);
    for(let i=2;i>=0;i--) icinde(()=>{
      c.translate(0,i*3);
      sekil('M-94 -47 Q-44 -60 0 -39 Q44 -60 94 -47 V30 Q44 21 0 40 Q-44 21 -94 30Z M0 -39 V40',i?'#e9dec4':'#fffcf1','#45574e',1.5);
    });
    sekil('M57 -52 V-18 L66 -25 75 -18 V-51Z',vurgu);
    for(let i=0;i<4;i++) {
      icinde(()=>{c.translate(0,i*12);
        sekil('M-78 -32 Q-55 -37 -22 -27 M18 -25 Q30 -30 44 -31',null,'#c9bfae',3);
      });
    }
    sekil('M100 -47 L94 31 56 29 Q99 7 100 -47Z','#dccca8','#46574b',1.5);
  });
}

// Köşeden kalkan yaprağın arka yüzünü ve gölgesini ayrı çiz.
function katla(p, ciz) {
  if (p>=1) return;
  if (p<=0) return ciz();
  const x=430-426*p, r=48*Math.sin(Math.PI*p);
  icinde(()=>{
    const sinir=new Path2D(`M40 195H${x+r} Q${x-r} 355 ${x-1.25*r} 519H40Z`);
    c.clip(sinir);
    ciz();
    const a=c.createLinearGradient(x-r*2,0,x,0);
    a.addColorStop(0,'#e2d3b000');a.addColorStop(1,'#87663752');
    kutu(x-r*2,194,3*r,330,0,a);
  });
  const v=c.createLinearGradient(x-2*r,0,x+r,0);
  v.addColorStop(0,'#dccfb7'); v.addColorStop(.57,'#fffdf2'); v.addColorStop(1,'#b1a58a');
  icinde(()=>{
    golge(8,6,0,'#291f1244');
    sekil(`M${x+r} 195 Q${x-r} 355 ${x-1.25*r} 519 L${x-2.1*r} 519 Q${x-1.2*r} 325 ${x+r} 195Z`,v);
  });
}
function yaprak(no) {
  kutu(59,195,362,324,0,kagit);
  yazi('Kitabın kullanımı',240,222,16,'#726958',500);
  hat(99,222,143,222);hat(337,222,381,222);
  if(no===4) {
    yazi('Sayfayı nasıl',90,265,26,murekkep,'bold','left',true);
    yazi('çevireceksin?',90,296,26,murekkep,'bold','left',true);
    kitap(240,378,1);
    for(const [i,a] of [291,268,193].entries()) kutu(90,451+i*18,a,6,3,'#dfd9c9');
  } else {
    yazi('Kaldığın yeri bul',90,265,27,murekkep,'bold','left',true);
    for(const [i,a] of ['Ayraç koy','Sayfayı bul','Kaldığın yerden devam et','Yazıyı büyüt'].entries()){
      const top=313+i*56;
      kutu(88,top-16,34,34,7,null,'#d7c8a9',1.3);
      if (!i) ayrac(105,top+1,true,.66);
      else if(i===2) sekil('M97 417v16h4v-16zM105 417v16M110 417l4 16',null,vurgu,2);
      else yazi(i===1?'30':'Aa',105,top+1,17,vurgu,'bold','center',true);
      yazi(a,134,top-3,18,murekkep,'bold','left',true);
      kutu(134,top+13,187-13*i,5,3,'#ded8c7');
    }
  }
}
function cerceve() {
  icinde(()=>{golge(16,3,8,'#19342943');kutu(54,143,372,432,30,'#243a38');});
  kutu(56,145,368,428,28,null,'#576965',1.5);
  c.beginPath(); c.roundRect(61,150,358,418,24); c.clip();
  kutu(61,150,358,418,0,kagit);
}
function sayfa(no,dolu,cevir=0,geri=false) {
  icinde(()=>{
    cerceve();
    ok(85,174,-1,murekkep,.83);
    yazi('Kitaplık',101,174,19,murekkep,600,'left');
    ayrac(282,174,dolu,.85);
    yazi('Aa',334,175,24,murekkep,'bold','center',true);
    for(let i=0;i<3;i++)hat(375,167+i*7,397-4*i,167+i*7,murekkep,2.8);
    hat(61,196,419,196);hat(61,196,86,196,vurgu,1.8);
    icinde(()=>{
      c.beginPath();c.rect(61,197,358,320);c.clip();
      yaprak(no);
      if(cevir>0 && cevir<1) {
        yaprak(5);
        katla(geri?1-cevir:cevir,()=>yaprak(4));
      }
    });
    hat(84,517,396,517);
    ok(101,543,-1); ok(379,543,1);
    yazi('Sayfa '+no+' / 118',232,543,20,murekkep,'normal','center',true);
    sekil('M300 546 l5 -5 5 5',null,'#686355',1.8);
  });
}


function kitaplik() {
  icinde(()=>{
    cerceve();
    yazi('Kitaplık',87,202,32,murekkep,'bold','left',true);
    for(let i=0;i<3;i++) {
      daire(363,196+7*i,1.6,yesil);
      hat(370,196+7*i,384,196+7*i,yesil,1.8);
    }
    hat(86,233,394,233);
    kapak(99,258,147);
    yazi('%4',100,506,17,murekkep,600,'left');
    yazi('Sayfa 5',143,506,17,'#514937',500,'left');
    ok(236,505,1,yesil,.8);
    kutu(99,529,147,5,2,cizgi); kutu(99,529,7,5,2,yesil);
  });
}
function kapak(x,y,w) {
  icinde(()=>{
    golge(8,3,6,'#31210c40');
    kutu(x+1,y+4,w,w*1.5,5,'#feeeca','#826847');
  });
  c.drawImage(cilt,x,y,w,w*1.5);
}
function menu(a) {
  soluk(a,()=>{
    icinde(()=>{
      c.beginPath(); c.roundRect(61,150,358,418,24); c.clip();
      kutu(61,150,358,418,0,'#0b21184c');
      c.translate(0,18*(1-a));
      kutu(74,201,332,312,19,'#fffdf7');
      yazi('Sayfaya git',94,236,25,murekkep,'bold','left',true);
      sekil('M368 229l14 14m0-14-14 14',null,murekkep,2.4);
      yazi('Sayfa numarası',94,278,17,murekkep,600,'left');
      yazi('1 – 118',382,278,16,'#635d50',500,'right');
      kutu(93,296,201,43,8,kagit,'#b4ad99');
      yazi('Ör. 30',110,318,18,'#6d685c',500,'left');
      kutu(303,296,80,43,8,yesil);
      yazi('Git',328,318,17,'#fff'); sekil('M349 318h18m-7-7 7 7-7 7',null,'white');
      yazi('Şu an 5. sayfadasın.',94,357,17,murekkep,'normal','left',true);
      hat(94,378,383,378);
      yazi('İçindekiler',96,399,18,murekkep,600,'left');
      yazi('1',353,399,18,vurgu); ok(376,399,1,yesil,.7);
      yazi('Ayraçlarım',95,437,20,murekkep,700,'left');
      hat(94,454,383,454);
      ayrac(108,480,false,.66);
      yazi('Sayfayı nasıl çevireceksin?',126,480,16,murekkep,600,'left');
      yazi('4',353,480,18,vurgu); ok(376,480,1,yesil,.7);
    });
  });
}

// Parmak önce hedefi gösterir, sonra basıp kalkar. Her hareketin odağı tek bir düğme.
function el(x,y,aci,boy) {
  icinde(()=>{
    c.translate(x,y); c.rotate(aci); c.scale(boy,boy);
    const kalem='#6c4431', ten='#ffd5a7';
    icinde(()=>{
      golge(5,2,5,'#46251329');
      sekil('M-2 148 Q-5 125 -21 109 L-45 78 C-54 65 -43 56 -31 63 L-13 78 L-13 13 C-13 -4 12 -4 12 13 L12 54 C15 43 33 42 36 54 C42 46 55 50 58 61 C67 56 80 64 80 74 L80 97 Q80 121 69 136 L69 150Z',ten,kalem,2.6);
    });
    sekil('M-12 76 Q3 83 7 98 M12 53V72 M36 54V74 M58 60V80',null,'#a56545',2.3);
    sekil('M-9 13 Q-3 4 5 11 L5 21 Q-2 24 -9 21Z','#ffe8d2');
    sekil('M-17 108 Q6 123 29 126 Q61 126 79 98 Q78 115 68 134 L67 148 -1 146 Q-4 125 -17 108','#efb57e');
    kutu(-9,140,87,22,6,'#fffcf3',kalem,2.2);
    sekil('M-8 156H78L85 236H-21Z',yesil,'#213d36',2.5);
    hat(5,166,2,214,'#4e8984',3);
    daire(65,171,4,'#f6d385');
  });
}
function vurguYap(x,y,w,h,a) {
  soluk(a,()=>{
    const r = Math.min(14,h/2,w/2);
    kutu(x-w/2,y-h/2,w,h,r,'#f3ba5c24',vurgu,3.5);
    kutu(x-w/2-4,y-h/2-4,w+8,h+8,r+4,null,'#fffcefdb',2);
  });
}
function dokun(t,an,x,y,w=48,h=46,aci=-.27,ucX=x,ucY=y) {
  const gir=yol(t,an-1.8,an-1.32);
  const cik=yol(t,an+.15,an+.7);
  const bas=yol(t,an-.5,an);
  const a=1-cik;
  vurguYap(x,y,w,h,gir*a);
  const isik=yol(t,an,an+.63);
  soluk((1-isik)*bas,()=>daire(ucX,ucY,7+28*isik,'#f2ad4544',vurgu,3));
  soluk(yol(t,an-1.27,an-.89)*a,()=>{
    const m=26*(1-bas+cik)+34*(1-gir);
    el(ucX-m*Math.sin(aci),ucY+m*Math.cos(aci),aci,.77-.1*bas+.1*cik);
  });
}
function surukle(t) {
  const q=yol(t,1.4,2.7);
  soluk(yol(t,.32,.78)*(1-yol(t,2.68,3.13)),()=>{
    icinde(()=>{
      c.setLineDash([6,8]);
      hat(134,379,334,379,'#fffdf0',10);
      hat(134,379,334,379,vurgu,4);
    });
    ok(137,379,-1,vurgu,1.7);
    const x=arasi(330,131,q);
    daire(x,379,22,'#ffebd399',vurgu,3);
    daire(x,379,6,vurgu);
    el(x,379+34*(1-yol(t,.68,1.34))+18*yol(t,2.7,3.1),-.28,.83);
  });
}
function ara(t,an,kaynak,hedef) {
  const oran=yol(t,an,an+.36);
  if (oran<1) kaynak();
  soluk(oran,hedef);
}
function sahne(i,t) {
  const {sure,adim,baslik}=akisi[i];
  fon();
  soluk(i===akisi.length-1?1:1-yol(t,sure-.19,sure),()=>tepe(adim,baslik,t));
  if(i===0) {
    const p=yol(t,1.67,2.92);
    sayfa(p<.55?4:5,false,p);
    surukle(t);
  } else if(i===1) {
    const p=yol(t,2.44,3.14);
    sayfa(p<.55?5:4,false,p,true);
    dokun(t,2.4,101,543,48,40,-1.85);
  } else if(i===2) {
    sayfa(4,t>=3.1);
    dokun(t,3.1,282,174,45,40);
  } else if(i===3) {
    const p=yol(t,3.65,4.49);
    sayfa(p<.55?4:5,p<.55,p);
    const a=yol(t,0,.55)*(1-yol(t,2.8,3.48));
    soluk(a,()=>{
      daire(282,174,23,null,vurgu,2.6);
      sekil('M282 206v32',null,vurgu,2);
      kutu(206,229,153,38,19,yesil);
      yazi('Ayraç eklendi',282,248,17,'white',650);
    });
  } else if(i===4) {
    sayfa(5,false);
    menu(yol(t,3.08,3.51));
    dokun(t,3.05,240,543,164,40,-1.84);
  } else if(i===5) {
    sayfa(t<3.22?5:4,t>=3.22);
    menu(1-yol(t,3.24,3.6));
    dokun(t,3.18,239,479,303,42,-1.97,336,479);
  } else if(i===6) {
    const p=yol(t,.14,.92);
    ara(t,2.9,()=>sayfa(p<.55?4:5,p<.55,p),kitaplik);
    dokun(t,2.82,125,174,107,39,-.45);
  } else if(i===7) {
    ara(t,2.51,kitaplik,()=>sayfa(5,false));
    dokun(t,2.48,172,368,160,237,-.95,193,385);
    vurguYap(240,543,158,39,yol(t,3.14,3.52)*(1-yol(t,4.8,5.3)));
  } else {
    sayfa(5,false);
    dokun(t,2.9,379,543,48,40,1.92);
    vurguYap(379,543,48,40,yol(t,3.18,3.58));
  }
}

function poster() {
  fon();
  icinde(()=>{
    c.translate(246,231);c.rotate(.1);
    kutu(-83,-153,226,321,5,'#fffdf1','#bbaf92');
    for(let i=0;i<10;i++)hat(70,-89+22*i,126,-89+22*i,cizgi,2);
    sekil('M73 -153v76l17-13 17 13v-76Z',vurgu);
  });
  icinde(()=>{c.translate(216,224);c.rotate(-.12);kapak(-111,-166,222);});
  icinde(()=>{
    c.translate(309,305);c.rotate(-.1);
    daire(0,0,23,'#fff1d1ad',vurgu,2.7);
    el(0,0,-.59,.95);
  });
  sekil('M368 159l17-18M377 176l22-6M359 143l5-21',null,yesil,4);
}
if(islem==='onizle') {
  for (const [i,t] of [1.31,2.28,2.88,1.4,2.94,2.55,2.55,1.63,2].entries()) {
    sahne(i,t); writeFileSync(join(klasor, 'kare'+i+'.jpg'),b.toBuffer('image/jpeg',91));
  }
  poster();writeFileSync(join(klasor,'afis.jpg'),b.toBuffer('image/jpeg',93));
  process.exit(0);
}

// Kısa dokunma ve sayfa sesleri konuşmanın altında kalır.
const sr=44100;
const sure=akisi.reduce((s,a)=>s+a.sure,0);
const ses=new Float32Array(Math.round(sure*sr));
let tohum=34271;
function efekt(basla,durum) {
  const cevir=durum==='yaprak';
  const sn=cevir?.56:.22;
  let yumusat=0;
  for(let i=0;i<sr*sn;i++) {
    const t=i/sr;
    tohum=(tohum*16807)%2147483647;
    const gurultu=(tohum/1073741824)-1;
    yumusat+=.29*(gurultu-yumusat);
    const omega=t*Math.PI*2;
    const f=durum==='ayrac'?659:durum==='don'?494:392;
    const sayfa=.034*(yumusat+.13*gurultu)*Math.sin(Math.PI*t/sn)**2*(.9+.14*Math.sin(omega*14));
    const dokunma=.081*(Math.sin(omega*f)+.37*Math.sin(1.5*omega*f))*Math.exp(-t*24)*kes(t*250);
    ses[Math.round(basla*sr)+i]+=cevir?sayfa:dokunma;
  }
}
const zaman=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23);
const saatler=[];
let gecen=0;
let altyazi='WEBVTT\n\n';
const olaylar=[[[1.88,'yaprak']],[[2.4,'tik'],[2.54,'yaprak']],[[3.1,'ayrac']],[[3.76,'yaprak']],
  [[3.05,'tik']],[[3.18,'don']],[[.22,'yaprak'],[2.82,'tik']],[[2.48,'don']],[[2.9,'tik']]];
for(const [i,a] of akisi.entries()) {
  saatler.push(gecen);
  for(const [t,k] of olaylar[i]) efekt(gecen+t,k);
  altyazi+=`${zaman(gecen+.1)} --> ${zaman(gecen+a.sure-.2)} line:53%\n${a.anlatim}\n\n`;
  gecen+=a.sure;
}
const dosya=uzanti=>join(medya,'kitabi-kullan.'+uzanti);
poster();
writeFileSync(dosya('jpg'),b.toBuffer('image/jpeg',94));
writeFileSync(dosya('vtt'),altyazi.trimEnd()+'\n');
writeFileSync(join(klasor,'efekt.f32'),Buffer.from(ses.buffer));
const anlatim=akisi.map((_,i)=>['-i',join(klasor,'ses'+i+'.wav')]).flat();
const filtre=saatler.map((t,i)=>`[${i+1}:a]aresample=44100,atempo=0.91,highpass=f=68,adelay=${Math.round(t*1000)+230}[a${i}]`);
const mix=saatler.map((_,i)=>`[a${i}]`).join('')+`[${akisi.length+1}:a]amix=inputs=${akisi.length+1}:normalize=0,volume=0.94,alimiter=limit=0.90:level=0[out]`;
const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',`${b.width}x${b.height}`,
  '-r',String(fps),'-i','pipe:0',...anlatim,'-f','f32le','-ar',String(sr),'-ac','1','-i',join(klasor,'efekt.f32'),
  '-filter_complex',[...filtre,mix].join(';'),'-map','0:v','-map','[out]','-c:v','libx264','-preset','fast',
  '-pix_fmt','yuv420p','-crf','17','-g',String(2*fps),'-c:a','aac','-b:a','112k','-movflags','+faststart',
  '-metadata','title=Kitabı nasıl kullanacaksın?', '-metadata:s:a:0','language=tur',dosya('mp4')],
  {stdio:['pipe','ignore','inherit']});
const kapandi=once(ff,'close');
for(const [i,a] of akisi.entries()){
  for(let k=0;k<Math.round(a.sure*fps);k++){
    sahne(i,k/fps);
    if(!ff.stdin.write(Buffer.from(b.data())))await once(ff.stdin,'drain');
  }
  console.log(i+1,a.baslik.join(' '));
}
ff.stdin.end();
if ((await kapandi)[0]) throw Error('Video yazılamadı.');
