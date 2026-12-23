// @ts-nocheck
// Made by tools/canh-port.py. Change design/mau50 instead.
const fill=(s,t)=>s.replace(/\{(\w+)\}/g,(_,k)=>({H:t.H,M:t.M,H1:t.H[0],H2:t.H[1],M1:t.M[0],M2:t.M[1],thu:t.thu,THU:t.thu.toUpperCase(),d:t.d,mo:t.mo,D:t.D,Mo:t.Mo,Y:t.Y,s:String(t.s).padStart(2,'0'),...t.live})[k]??'').replace(/^[\s,·]+(?=\S)|[\s,·]+$/g,'');
// ma trận đưa hộp w×h vào bốn góc TL,TR,BR,BL
function quad(w,h,q){const[[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=q,dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3,
  den=dx1*dy2-dx2*dy1,g=(dx3*dy2-dx2*dy3)/den,k=(dx1*dy3-dx3*dy1)/den,a=x1-x0+g*x1,b=x3-x0+k*x3,d=y1-y0+g*y1,e=y3-y0+k*y3;
  return`matrix3d(${a/w},${d/w},0,${g/w},${b/h},${e/h},0,${k/h},0,0,1,0,${x0},${y0},0,1)`}
// T: chữ. x,y là tâm (hoặc mép theo a). Q: hộp phối cảnh. S: SVG phủ cả khung.
const T=(t,x,y,s,f,c,o={})=>({k:'t',t,x,y,s,f,c,...o}),Q=(q,w,h,html,css='',o={})=>({k:'q',q,w,h,html,css,...o}),S=(svg,css='',o={})=>({k:'s',svg,css,...o});
const inv=(c)=>`background:${c};-webkit-background-clip:text;background-clip:text;color:transparent;`;
function node(e,t){const n=document.createElement('div');n.className='e';
  const sv=v=>fill(typeof v==='function'?v(t):v,t);
  if(e.k==='t'){const a=e.a==='l'?'0':e.a==='r'?'-100%':'-50%';
    n.style.cssText=`left:${e.x}px;top:${e.y}px;font:${e.w||500} ${e.s}px/${e.lh||1} '${e.f}',sans-serif;letter-spacing:${e.ls||0}em;white-space:pre;text-align:${e.a==='l'?'left':e.a==='r'?'right':'center'};transform:translate(${a},-50%) ${e.r?`rotate(${e.r}deg)`:''} ${e.tf||''};${e.c.includes('gradient')||e.c.includes('url')?inv(e.c):`color:${e.c};`}${e.o!=null?`opacity:${e.o};`:''}${e.b?`mix-blend-mode:${e.b};`:''}${e.css||''}`;
    n.textContent=sv(e.t)}
  if(e.k==='q'){n.style.cssText=`left:0;top:0;width:${e.w}px;height:${e.h}px;transform-origin:0 0;transform:${quad(e.w,e.h,e.q)};${e.css}`;n.innerHTML=sv(e.html)}
  if(e.k==='s'){n.style.cssText=`left:0;top:0;width:1600px;height:900px;${e.css}`;n.innerHTML=`<svg viewBox="0 0 1600 900" width="1600" height="900">${sv(e.svg)}</svg>`}
  return n}

// 50 cảnh. Toạ độ trong khung 1600x900.
const ang=(h,m)=>[(h%12+m/60)*30,m*6];
const ticks=(cx,cy,r1,r2,n,c,w=2,maj=5)=>Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n,big=i%maj===0,R=big?r2:r1+(r2-r1)*.45;return`<path d="M${cx+Math.sin(a)*r1} ${cy-Math.cos(a)*r1}L${cx+Math.sin(a)*R} ${cy-Math.cos(a)*R}" stroke="${c}" stroke-width="${big?w*1.6:w}" opacity="${big?1:.55}"/>`}).join('');
const hand=(cx,cy,a,l,w,c,b=0)=>`<path d="M${cx-Math.sin(a*Math.PI/180)*b} ${cy+Math.cos(a*Math.PI/180)*b}L${cx+Math.sin(a*Math.PI/180)*l} ${cy-Math.cos(a*Math.PI/180)*l}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const arc=(cx,cy,r,p,c,w,o=1)=>`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}" stroke-dasharray="${2*Math.PI*r*p} 9999" transform="rotate(-90 ${cx} ${cy})" stroke-linecap="round"/>`;
const word=(id,d,txt,f,s,c,ex='',off='50%',an='middle')=>`<path id="${id}" d="${d}" fill="none"/><text font-family="${f}" font-size="${s}" fill="${c}" ${ex}><textPath href="#${id}" startOffset="${off}" text-anchor="${an}">${txt}</textPath></text>`;
const wave=(x,y,w,n,h,c,o=.8)=>Array.from({length:n},(_,i)=>{const v=h*(.25+.75*Math.abs(Math.sin(i*1.7)*Math.cos(i*.53+1)));return`<rect x="${x+i*w/n}" y="${y-v}" width="${w/n*.5}" height="${v}" fill="${c}" opacity="${o}"/>`}).join('');
// chữ số bằng chòm sao: điểm trên lưới 2x4
const SEG={0:[[0,0],[2,0],[2,4],[0,4],[0,0]],1:[[.4,.8],[1.3,0],[1.3,4]],2:[[0,.6],[1,0],[2,.8],[1.4,2.2],[0,4],[2,4]],3:[[0,0],[2,.2],[1,1.8],[2,2.8],[1.4,4],[0,3.7]],4:[[1.4,4],[1.5,0],[0,2.6],[2,2.7]],5:[[2,0],[.2,0],[0,1.7],[1.6,1.6],[2,3],[1,4],[0,3.6]],6:[[1.7,0],[.3,1.7],[0,3.2],[1,4],[2,3],[1,2],[.2,2.4]],7:[[0,0],[2,0],[.8,4]],8:[[1,1.9],[.1,1],[1,0],[1.9,.9],[1,1.9],[0,3],[1,4],[2,3],[1,1.9]],9:[[1.8,1.6],[.9,2],[0,1],[1,0],[2,.8],[1.7,2.6],[.5,4]]};
const star=(ch,x,y,s,c)=>{const P=SEG[ch].map(([a,b])=>[x+a*s,y+b*s*.92]);return`<path d="M${P.map(p=>p.join(' ')).join('L')}" fill="none" stroke="${c}" stroke-width="1.6" opacity=".55"/>`+P.map(([a,b],i)=>`<circle cx="${a}" cy="${b}" r="${i%2?3.4:5.6}" fill="#fff"/><circle cx="${a}" cy="${b}" r="${i%2?9:16}" fill="${c}" opacity=".28"/>`).join('')};
const lantern=(x,y,ch,s=1)=>`<div style="position:absolute;left:${x}px;top:${y}px;width:${104*s}px;height:${132*s}px;border-radius:${44*s}px/${30*s}px;background:repeating-linear-gradient(transparent 0 ${15*s}px,#7a2a0c55 ${15*s}px ${16*s}px),radial-gradient(at 50% 62%,#ffe9a8,#ffb347 45%,#c8501c 100%);box-shadow:0 0 ${50*s}px 8px #ff9a3c88;font:700 ${86*s}px/${128*s}px Cormorant;text-align:center;color:#4a1606">${ch}</div>`;
const SC=[
{n:'01',fg:1,back:[T('{H}:{M}',1010,672,190,'Imbue','linear-gradient(#e8f3ff 25%,#ffffff 48%,#24509c 84%)',{w:300,ls:.02}),T('{thu}, {d} tháng {mo}',1010,528,22,'Hanken Grotesk','#a9cdf7',{w:300,ls:.12})],front:[T('{nd}   {tr}',150,818,19,'Hanken Grotesk','#7fa7d6',{a:'l',w:300,ls:.08})]},
{n:'02',fg:1,back:[T('{H}{M}',900,640,430,'Big Shoulders','linear-gradient(#ff5a5a22 5%,#ff4a50 60%,#ffb4a6 98%)',{w:800,b:'screen',o:.85,css:'filter:blur(1.2px);'}),T('{H}{M}',900,640,430,'Big Shoulders','#ff3340',{w:800,b:'screen',o:.35,css:'filter:blur(26px);'})],front:[T('{thu}\nngày {d} tháng {mo}',1430,250,24,'Hanken Grotesk','#e8b3b0',{w:300,a:'r',lh:1.5})]},
{n:'03',fg:1,back:[S(t=>{const[a,b]=ang(t.h,t.m);const g=(cy,o)=>`<g opacity="${o}">${ticks(1144,cy,128,152,60,'#fff4dc',1.4)}${hand(1144,cy,a,70,4,'#fff4dc')}${hand(1144,cy,b,112,2,'#fff4dc')}</g>`;return g(384,.95)}),S(t=>{const[a,b]=ang(t.h,t.m);return`<g transform="matrix(1 0 0 -.92 0 1141)" opacity=".34" style="filter:blur(1.6px)">${ticks(1144,384,128,152,60,'#ffe7c9',1.6)}${hand(1144,384,a,70,4,'#ffe7c9')}${hand(1144,384,b,112,2,'#ffe7c9')}</g>`}),T('{H}:{M}',590,452,92,'Cormorant','#eaf1ff',{w:300,ls:.06}),T('{H}:{M}',590,735,92,'Cormorant','#ffe3cf',{w:300,ls:.06,o:.3,tf:'scaleY(-.9)',css:'filter:blur(1.5px);'}),T('{thu} {d} tháng {mo}',590,372,20,'Hanken Grotesk','#dbe6fa',{w:400,ls:.12})]},
{n:'04',fg:1,back:[T('{H}:{M}',560,232,300,'Smooch Sans','linear-gradient(#9ff7f022,#b6fff8 38%,#7fd9ff 62%,#a78bff33 96%)',{w:300,b:'screen',ls:.03}),T('{H}:{M}',560,205,300,'Smooch Sans','linear-gradient(#7ff5e6,#8b7bff00)',{w:300,b:'screen',ls:.03,o:.6,css:'filter:blur(14px);',tf:'scaleY(1.45)'}),T('{thu} {d}.{mo}   {nd}',1270,300,30,'Smooch Sans','#d9fbff',{w:400,ls:.1})]},
{n:'05',back:[Q([[1186,150],[1286,150],[1286,430],[1186,430]],200,560,'<div style="font:800 268px/250px Big Shoulders;color:#12316f;text-align:center;letter-spacing:-.02em">{H1}<br>{H2}</div>','mix-blend-mode:multiply;opacity:.82;'),Q([[258,226],[328,226],[328,438],[258,438]],140,424,'<div style="font:800 200px/196px Big Shoulders;color:#12316f;text-align:center">{M1}<br>{M2}</div>','mix-blend-mode:multiply;opacity:.8;'),T('{THU}',944,366,17,'Big Shoulders','#153a7d',{w:800,ls:.05,b:'multiply',tf:'rotate(-90deg)'})],front:[T('{d} tháng {mo}, {tr}, {nd}',800,690,24,'Big Shoulders','#bfe6dc',{w:500,ls:.06,b:'screen',o:.85})]},
{n:'06',fg:1,back:[T('{H}',500,300,430,'Yeseva One','linear-gradient(#ffd9c2,#ffa09a)',{o:.95}),T('{M}',1185,215,300,'Yeseva One','linear-gradient(#ffd0c8,#c98be8)',{o:.9})],front:[T('{thu},\n{d} tháng {mo}',330,610,27,'Fraunces','#ffd6cf',{w:400,a:'l',lh:1.35}),]},
{n:'07',back:[T('{H}{M}',330,690,250,'Cormorant','repeating-linear-gradient(112deg,#fff 0 2px,#0000 2px 5px)',{w:700,r:26,ls:-.02,css:'-webkit-text-stroke:2px #fff;'}),T('{thu}, {d} tháng {mo}',470,622,25,'Cormorant','#e9e9e9',{w:600,r:26,ls:.1})]},
{n:'08',fg:1,back:[T('{H}',455,205,330,'Dela Gothic One','#fff3d6'),T('{M}',1165,215,330,'Dela Gothic One','#fff3d6')],front:[T('{thu}, ngày {d} tháng {mo}',300,832,24,'Dela Gothic One','#ffe9b8',{css:'text-shadow:0 1px 6px #3a2a1a88;'})]},
{n:'09',fg:1,back:[T('{H}:{M}',1330,170,178,'Saira','#fff2ec',{w:200,css:'text-shadow:0 0 4px #ff6a3d,0 0 18px #ff3a12,0 0 60px #ff2600,0 0 120px #ff2600;'}),T('{H}:{M}',1250,735,178,'Saira','#ff3a12',{w:400,tf:'scaleY(-1.2)',o:.75,b:'screen',css:'filter:blur(9px);-webkit-mask:linear-gradient(#000,transparent 85%);'}),T('{THU} {D}.{Mo}',1330,284,20,'Saira','#ff9b80',{w:400,ls:.34,css:'text-shadow:0 0 14px #ff3a12;'})]},
{n:'10',fg:1,back:[T('{H}:{M}',803,292,178,'Big Shoulders','#3a0015',{w:800,b:'multiply',o:.92}),T('{thu}, {d} tháng {mo}',803,178,24,'Big Shoulders','#4a0018',{w:700,b:'multiply',ls:.08})],front:[T('{H}:{M}',803,795,150,'Big Shoulders','#ff2a55',{w:800,tf:'scaleY(-.62)',o:.32,b:'screen',css:'filter:blur(5px);'})]},
{n:'11',back:[S(t=>[[463,433,60,t.cpu],[563,443,47,t.ram],[1038,438,47,t.pin],[1138,428,60,0]].map(([x,y,r,p])=>arc(x,y,r,1,'#ff7a3d',1.5,.25)+arc(x,y,r,p,'#ff9a5c',4)).join(''),'filter:drop-shadow(0 0 7px #ff5a1f);'),...[[463,'{cpu}'],[563,'{ram}'],[1038,'{pin}'],[1138,'{mang}']].map(([x,s],i)=>T(s,x+[-14,14,-14,14][i],[352,372,372,350][i],17,'Saira','#ffb08a',{w:500})),Q([[728,583],[878,583],[878,642],[728,642]],300,118,'<div style="height:100%;border-radius:10px;background:linear-gradient(#c98a5c,#a86a40);font:600 112px/116px Barlow Condensed;color:#1c0f08;text-align:center;letter-spacing:.06em">{H}·{M}</div>'),T('{thu}, {d} tháng {mo}',800,196,26,'Saira','#c9cfcf',{w:300,ls:.08})]},
{n:'12',back:[Q([[602,12],[812,-8],[655,250],[545,262]],420,300,'<div style="font:700 190px/150px Saira;font-stretch:75%;color:#fff6e6;text-align:center;letter-spacing:.01em">{H}<br>{M}</div>','text-shadow:0 0 26px #ffdca0;opacity:.96;'),S(()=>word('p12','M1010 40Q1230 170 1290 470','{THU}  {D}.{Mo}','Saira',34,'#e9d3b0','font-weight="500" letter-spacing="8" opacity=".75"'))]},
{n:'13',fg:1,back:[T('{H}:{M}',1310,440,232,'Big Shoulders','#2f4756',{w:800,b:'multiply',o:.66,css:'filter:blur(1.2px);-webkit-mask:linear-gradient(#000 45%,#0005 90%);'})],front:[T('{THU}  {D}.{Mo}',90,205,30,'Anybody','#3b515e',{w:700,a:'l',ls:.06,b:'multiply'}),T('{nd}  {tr}',90,812,22,'Anybody','#cfe0e8',{w:400,a:'l',r:-.5})]},
{n:'14',fg:1,back:[Q([[590,655],[1080,640],[1190,848],[470,868]],700,260,'<div style="font:800 300px/250px Big Shoulders;color:#dcd2ff;text-align:center;letter-spacing:.02em">{H}:{M}</div>','mix-blend-mode:overlay;opacity:.95;-webkit-mask:url(tex-mask.png);'),Q([[590,655],[1080,640],[1190,848],[470,868]],700,260,'<div style="font:800 300px/250px Big Shoulders;color:#cfc0ff;text-align:center;letter-spacing:.02em">{H}:{M}</div>','opacity:.42;-webkit-mask:url(tex-mask.png);')],front:[T('{thu}, {d} tháng {mo}',250,110,26,'Big Shoulders','#ffd3dc',{w:500,ls:.08})]},
{n:'15',back:[Q([[588,164],[719,152],[700,290],[555,279]],280,250,'<div style="height:100%;background:linear-gradient(#ffd0f0,#f3a6dc);color:#3a0b35;text-align:center;font:900 104px/96px Unbounded;letter-spacing:-.06em;padding-top:14px">{H}<br>{M}</div>','box-shadow:0 0 60px #ff7ad088;border:5px solid #5b1a52;'),Q([[1303,562],[1337,557],[1397,703],[1366,712]],70,290,'<div style="height:100%;background:#fbe9b0;color:#4b1550;font:700 44px/70px Unbounded;writing-mode:vertical-rl;text-align:center">{nd} {tr}</div>','box-shadow:0 0 30px #ffd97a99;'),Q([[668,378],[706,378],[700,474],[664,474]],60,170,'<div style="height:100%;background:#1a0d22;color:#ff7fd8;font:700 38px/60px Unbounded;writing-mode:vertical-rl;text-align:center;text-shadow:0 0 10px #ff4fc8">{D}.{Mo}</div>')]},
{n:'16',back:[Q([[14,120],[172,120],[172,560],[14,560]],316,880,'<div style="font:900 330px/330px Big Shoulders Stencil;color:#c9ced2;text-align:center;letter-spacing:-.03em;padding-top:30px">{H}<br>{M}</div>','mix-blend-mode:overlay;opacity:1;-webkit-mask:url(tex-mask.png);'),Q([[14,120],[172,120],[172,560],[14,560]],316,880,'<div style="font:900 330px/330px Big Shoulders Stencil;color:#cfd4d8;text-align:center;letter-spacing:-.03em;padding-top:30px">{H}<br>{M}</div>','opacity:.5;-webkit-mask:url(tex-mask.png);'),T('{thu}, {D}.{Mo}\n{nd} {tr}',1400,150,26,'Big Shoulders','#dfe5ea',{w:500,a:'r',lh:1.4,ls:.04})]},
{n:'17',fg:1,back:[T('{H}:{M}',735,285,300,'Anybody','linear-gradient(#e9d6e4,#f0a48c)',{w:300,o:.9,b:'screen',css:'font-stretch:75%;'})],front:[Q([[505,560],[1010,520],[1010,575],[505,620]],760,86,'<div style="font:400 48px/86px Shantell Sans;color:#4fb6d8;text-align:center">{thu}, {d} tháng {mo}, trời {nd}</div>','opacity:.8;mix-blend-mode:screen;')]},
{n:'18',back:[Q([[1119,402],[1518,370],[1526,553],[1112,546]],800,360,'<div style="height:100%;background:linear-gradient(100deg,#f6f4ea 62%,#f5b32b 62.3%);position:relative;overflow:hidden"><div style="position:absolute;left:30px;top:18px;font:800 222px/320px Tektur;letter-spacing:-.05em;color:#118c9a">{H}{M}</div><div style="position:absolute;right:16px;top:70px;font:700 58px/72px Tektur;color:#1b2a2c;text-align:right">{D}.{Mo}<br>{nd}</div></div>','box-shadow:0 0 40px #dffcff55;'),Q([[912,476],[1026,440],[1022,574],[905,596]],220,270,'<div style="height:100%;background:#d8126c;color:#fff;font:700 62px/78px Tektur;text-align:center;padding-top:50px">{thu}</div>')]},
{n:'19',fg:1,back:[T('{H}:{M}',760,232,250,'Smooch Sans','#ffe3f6',{w:300,css:'text-shadow:0 0 6px #ff7ad9,0 0 24px #ff3fc0,0 0 80px #ff3fc0;'}),T('{H}:{M}',760,742,250,'Smooch Sans','#ff7ad9',{w:300,tf:'scaleY(-.72)',o:.42,b:'screen',css:'filter:blur(3.5px);'}),T('{thu} {d} tháng {mo}',760,92,34,'Smooch Sans','#8ff5ee',{w:400,ls:.14,css:'text-shadow:0 0 14px #18cfc4;'})]},
{n:'20',fg:1,back:[T('{H}:{M}',690,300,430,'Hanken Grotesk','linear-gradient(#eef1fb 8%,#e4e8f6cc 48%,#dfe4f400 88%)',{w:200,ls:-.04}),T('{thu}, {d} tháng {mo}',690,120,26,'Hanken Grotesk','#f3f5fc',{w:400,ls:.1})]},
{n:'21',fg:1,back:[S(t=>{const[a,b]=ang(t.h,t.m);return ticks(800,253,200,232,60,'#f3e6d6',1.6)+hand(800,253,a,232,9,'#c9302a',-196)+hand(800,253,b,246,4,'#f3e6d6',-196)+word('p21','M800 -1A254 254 0 1 1 799 -1','{thu}, {d} tháng {mo}','Cormorant',26,'#e7c9ae','font-weight="600" letter-spacing="3"','13%')}),T('{H}\n{M}',1290,300,210,'Cormorant','#f0e4d6',{w:500,lh:.82}),T('{nd} {tr}',1290,520,24,'Cormorant','#c98f7c',{w:600,ls:.08})]},
{n:'22',fg:1,back:[T('{H}:{M}',800,205,190,'Unbounded','#3d0057',{w:800,ls:-.03,b:'multiply',o:.9})],front:[Q([[745,722],[975,722],[1090,846],[630,846]],620,200,'<div style="white-space:nowrap;font:700 88px/98px Unbounded;color:#ffc4fb;text-align:center;letter-spacing:-.02em">{thu}<br>{D}.{Mo}</div>','mix-blend-mode:screen;opacity:.8;text-shadow:0 0 30px #ff3df2;')]},
{n:'23',fg:1,back:[T('{H}:{M}',1255,225,236,'Fraunces','#fffde8',{w:700,ls:-.03})],front:[T('{thu}, {d} tháng {mo}',1330,755,30,'Fraunces','#e9f3c0',{w:400,o:.95})]},
{n:'24',back:[Q([[742,520],[985,398],[985,700],[700,770]],400,460,'<div style="font:900 300px/222px Barlow Condensed;color:#3f5f8f;text-align:center;letter-spacing:.01em">{H}<br>{M}</div>','mix-blend-mode:multiply;opacity:.8;-webkit-mask:url(tex-mask.png);'),Q([[688,778],[985,712],[985,752],[680,822]],420,56,'<div style="font:600 46px/56px Barlow Condensed;color:#48689a;text-align:center;letter-spacing:.06em">{thu} {d} tháng {mo}</div>','mix-blend-mode:multiply;opacity:.85;')],front:[T('{nd}',130,130,64,'Barlow Condensed','#e6edff',{w:600,a:'l'})]},
{n:'25',back:[Q([[0,0],[1600,0],[1600,900],[0,900]],1600,900,t=>[...t.H+t.M].map((c,i)=>lantern([470,610,800,940][i],[150,205,120,190][i],c,[1,.92,1.06,.9][i])).join('')),Q([[0,900],[1600,900],[1600,680],[0,680]],1600,900,t=>[...t.H+t.M].map((c,i)=>lantern([470,610,800,940][i],[150,205,120,190][i],c,1)).join(''),'opacity:.3;filter:blur(7px);mix-blend-mode:screen;')],front:[T('{thu}, {d} tháng {mo}',330,842,28,'Cormorant','#ffd9a0',{w:600,ls:.05})]},
{n:'26',back:[Q([[752,150],[1047,150],[1060,470],[728,470]],520,560,'<div style="font:900 300px/274px Big Shoulders Stencil;color:#d9d6c4;text-align:center;letter-spacing:.02em"><span style="display:block">{H}</span>{M}</div>','opacity:.46;mix-blend-mode:screen;-webkit-mask:url(tex-mask.png);'),Q([[1190,262],[1435,262],[1428,330],[1196,330]],360,100,'<div style="font:800 96px/100px Big Shoulders Stencil;color:#d9d6c4;text-align:center">{D}.{Mo}</div>','opacity:.36;mix-blend-mode:screen;'),T('{thu}\n{tr}, {nd}',150,250,27,'Big Shoulders','#cfcbb8',{w:500,a:'l',lh:1.4,ls:.05})]},
{n:'27',fg:1,back:[Q([[768,120],[868,112],[880,470],[748,480]],220,760,'<div style="font:700 190px/182px Grenze Gotisch;color:#f4ffff;text-align:center;text-shadow:0 0 12px #6ff3ff,0 0 40px #35d6ff,0 0 4px #0b6a86">{H1}<br>{H2}<br>{M1}<br>{M2}</div>','opacity:.96;'),T('{thu}\n{d} tháng {mo}',1250,300,40,'Grenze Gotisch','#2c6fae',{w:500,lh:1.2,b:'multiply'}),T('{nd}, {tr}',380,300,32,'Grenze Gotisch','#2c6fae',{w:500,b:'multiply'})]},
{n:'28',fg:1,back:[S(t=>[...t.H+t.M].map((c,i)=>star(c,[430,600,850,1020][i],135,54,'#8fd0ff')).join(''),'filter:drop-shadow(0 0 6px #5fb4ff);'),T('{thu}, {d} tháng {mo}',800,385,24,'Jura','#cfe8ff',{w:400,ls:.14})]},
{n:'29',fg:1,back:[T('{H}:{M}',800,420,560,'Smooch Sans','linear-gradient(#ffffff,#eafcff 60%,#d3f6fb66)',{w:800,o:.86,ls:-.02}),],front:[T('{thu}, {d} tháng {mo}   {nd}',800,172,34,'Smooch Sans','#0b4552',{w:700,ls:.06})]},
{n:'30',back:[T('{H}',395,500,360,'Grenze Gotisch','linear-gradient(90deg,#8d8d8d22,#f2f2f2)',{w:500}),T('{M}',1205,500,360,'Grenze Gotisch','linear-gradient(270deg,#8d8d8d22,#f2f2f2)',{w:500}),Q([[640,762],[960,762],[1130,862],[470,862]],660,100,'<div style="height:100%;background:linear-gradient(90deg,transparent 6%,#fff5 10% 22%,transparent 27% 38%,#fff7 42% 58%,transparent 62% 73%,#fff5 78% 90%,transparent 94%)"></div>','filter:blur(6px);opacity:.55;'),T('{thu}, {d} tháng {mo}',800,192,34,'Grenze Gotisch','#cfcfcf',{w:400,ls:.05})]},
{n:'31',fg:1,back:[S(t=>{const[a,b]=ang(t.h,t.m),cx=1208,cy=432;return`<g>${ticks(cx,cy,262,302,60,'#f0f8ff',2.6)}${hand(cx,cy,a,170,6,'#f4fbff')}${hand(cx,cy,b,255,3,'#f4fbff')}<circle cx="${cx}" cy="${cy}" r="8" fill="#fff"/></g>`},'filter:drop-shadow(0 0 9px #bfe0f5);'),T('{H}:{M}',470,150,150,'Cormorant','#e3edf4',{w:400,ls:.04,b:'screen'}),T('{thu}, {d} tháng {mo}',470,246,27,'Cormorant','#c3d3de',{w:500,ls:.08})]},
{n:'32',fg:1,back:[T('{H}{M}',800,330,700,'Imbue','#1b1b1c',{w:500,ls:-.03}),],front:[T('{thu},\nngày {d} tháng {mo}',1270,690,34,'Imbue','#202021',{w:400,a:'l',lh:1.3}),T('{nd}, {tr}',90,820,24,'Imbue','#2a2a2b',{w:400,a:'l'})]},
{n:'33',back:[Q([[560,318],[668,330],[668,676],[560,690]],160,520,'<div style="height:100%;border:7px solid #2a130a;background:linear-gradient(90deg,#3b1c0e,#a85a26 75%,#e08a3c);font:700 118px/112px Shippori,Cormorant;color:#1a0a04;text-align:center;padding-top:22px;text-shadow:0 1px 0 #ffb46a66">{H1}<br>{H2}<br>{M1}<br>{M2}</div>','box-shadow:-14px 12px 26px #000a;'),S(()=>'<path d="M585 300V324M645 300V330" stroke="#1a0d08" stroke-width="4"/>'),T('{thu}, {d} tháng {mo}',800,812,28,'Cormorant','#ffd0a0',{w:600,ls:.06})]},
{n:'34',front:[T('{H}:{M}',1478,170,120,'Handjet','#f4ece2',{w:500,a:'r',css:'text-shadow:3px 0 #ff3b3b88,-3px 0 #37d6ff88,0 0 14px #fff6;'}),T('{D}.{Mo}.{Y}',1478,250,44,'Handjet','#f4ece2',{w:500,a:'r',css:'text-shadow:2px 0 #ff3b3b88,-2px 0 #37d6ff88;'}),T('● GHI   {thu}',262,755,40,'Handjet','#f4ece2',{w:500,a:'l',css:'text-shadow:2px 0 #ff3b3b88,-2px 0 #37d6ff88;'}),Q([[0,0],[1600,0],[1600,900],[0,900]],1600,900,'<div style="height:100%;background:repeating-linear-gradient(#0000 0 3px,#0002 3px 4px),linear-gradient(transparent 61%,#fff2 61.3% 61.8%,transparent 62%)"></div>')]},
{n:'35',back:[Q([[884,205],[1440,30],[1440,330],[884,425]],820,340,'<div style="color:#f1dcb4;text-align:center;white-space:nowrap;font:400 74px/100px Yeseva One"><span style="font:400 250px/220px Yeseva One;letter-spacing:-.01em;display:block">{H}:{M}</span>{thu} {d} tháng {mo}</div>','mix-blend-mode:overlay;opacity:.95;-webkit-mask:url(tex-mask.png);'),Q([[884,205],[1440,30],[1440,330],[884,425]],820,340,'<div style="color:#e9cfa0;text-align:center;white-space:nowrap;font:400 74px/100px Yeseva One"><span style="font:400 250px/220px Yeseva One;letter-spacing:-.01em;display:block">{H}:{M}</span>{thu} {d} tháng {mo}</div>','opacity:.36;-webkit-mask:url(tex-mask.png);')]},
{n:'36',back:[Q([[625,398],[862,376],[862,452],[628,472]],620,200,'<div style="height:100%;background:linear-gradient(#8d2427,#6e1a1e);color:#f3e9dc;font:800 190px/196px Barlow Condensed;letter-spacing:.06em;text-align:center">{H}:{M}</div>'),Q([[867,376],[1073,406],[1073,479],[867,451]],560,200,'<div style="height:100%;background:linear-gradient(#a4282c,#7c1d20);color:#f3e9dc;font:700 104px/190px Barlow Condensed;letter-spacing:.02em;text-align:center">{thu} {D}.{Mo}</div>'),Q([[1190,232],[1247,222],[1247,356],[1194,366]],110,270,'<div style="height:100%;background:linear-gradient(#ff7a2a,#ff4a12);color:#2a0900;font:700 82px/100px Barlow Condensed;text-align:center;padding-top:30px">{nd}<br>{tr}</div>','box-shadow:0 0 50px #ff5a1f99;')]},
{n:'37',back:[Q([[700,602],[1062,602],[1232,782],[492,782]],560,300,'<div style="font:900 236px/300px Barlow Condensed;color:#fff4ec;text-align:center;letter-spacing:.02em">{H}:{M}</div>','opacity:.86;-webkit-mask:url(tex-mask.png);'),T('{thu}\n{d} tháng {mo}',905,176,40,'Shantell Sans','#fff1ea',{w:600,lh:1.2,css:'text-shadow:0 2px 14px #b0506a;'})]},
{n:'38',back:[S(t=>{const g=[...t.H+t.M];return'<path d="M430 0L1105 170" stroke="#1c4f86" stroke-width="3"/>'+g.map((c,i)=>{const x=[520,640,800,920][i],y=(x-430)*170/675;return`<g transform="translate(${x} ${y}) rotate(${[3,-2,4,-3][i]})"><path d="M-12 -4v16M12 -4v16" stroke="#1c4f86" stroke-width="3"/><text y="160" text-anchor="middle" font-family="Bungee" font-size="170" fill="#fff" stroke="#1d5fa3" stroke-width="7" paint-order="stroke">${c}</text></g>`}).join('')},'filter:drop-shadow(5px 9px 0 #1d5fa344);')],front:[T('{thu}, {d} tháng {mo}',905,812,30,'Bungee','#f2f8ff',{r:4,css:'text-shadow:0 2px 0 #5a7fb8;'})]},
{n:'39',back:[Q([[648,518],[938,518],[938,592],[648,592]],640,164,'<div style="font:400 176px/160px Potta One;color:#d8412f;text-align:center;letter-spacing:.02em">{H}:{M}</div>','mix-blend-mode:multiply;opacity:.95;'),T('{thu}, {d} tháng {mo}',800,352,34,'Potta One','#ffe9c9',{r:-.6}),T('{nd}',1330,200,150,'Potta One','#ffffff',{o:.95})]},
{n:'40',back:[T('{H}:{M}',800,585,290,'Jura','linear-gradient(#ffffff00 12%,#ffd9c4aa 50%,#fff 90%)',{w:300,css:'filter:drop-shadow(0 0 18px #bcd0ff88);'}),T('{thu}, {d} tháng {mo}',800,250,26,'Jura','#b9c4ea',{w:400,ls:.16})]},
{n:'41',back:[S(()=>`<defs><linearGradient id="g41" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".42" stop-color="#8d9298"/><stop offset=".5" stop-color="#15171a"/><stop offset=".58" stop-color="#e9edf0"/><stop offset=".85" stop-color="#6e747a"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>`+word('p41','M250 640Q640 420 900 500T1560 330','{H}:{M}','Unbounded',230,'url(#g41)','font-weight="300" letter-spacing="6"'),'filter:drop-shadow(0 0 22px #ffffff30);'),T('{thu}, {d} tháng {mo}',1210,720,24,'Unbounded','#c9ced4',{w:300})]},
{n:'42',fg:1,back:[T('{H}{M}',860,248,520,'Big Shoulders','linear-gradient(#e7ddcf 10%,#c9bdac 80%)',{w:900,ls:.01,o:.92})],front:[T('{thu}, {d} tháng {mo}',800,640,30,'Big Shoulders','#b3a898',{w:500,ls:.22}),S(()=>wave(560,740,480,60,58,'#8f8474',.7))]},
{n:'43',back:[T('{H}:{M}',800,232,320,'Fraunces','linear-gradient(#ffe9b0 10%,#ffb84a 45%,#7a3a0a88 66%,transparent 78%)',{w:300,ls:-.02,css:'filter:drop-shadow(0 0 30px #ffb24a55);'}),T('{thu}, {d} tháng {mo}',800,470,28,'Fraunces','#d9a15c',{w:400})]},
{n:'44',fg:1,back:[T('{H}  {M}',800,318,300,'Imbue','linear-gradient(#fff,#ffe6cf 80%)',{w:300}),T('{H}  {M}',800,745,300,'Imbue','linear-gradient(#ffe6cf,#ffffff)',{w:300,tf:'scaleY(-.92)',o:.42,css:'filter:blur(2px) url(#rip);'}),T('{thu}, {d} tháng {mo}',800,120,27,'Hanken Grotesk','#fff',{w:400,ls:.1,css:'text-shadow:0 1px 10px #3a5a7a88;'})]},
{n:'45',back:[S(()=>word('p45','M232 588Q420 720 660 795T1180 900','{H}:{M}','Smooch Sans',205,'#f6d7e8','font-weight="600" letter-spacing="4"','52%'),'filter:drop-shadow(0 6px 0 #1b2f7a66);'),T('{thu}\n{d} tháng {mo}',1330,180,46,'Smooch Sans','#dfe4ff',{w:400,lh:1.15,a:'l'}),T('{nd}, {tr}',1330,268,30,'Smooch Sans','#f3b9cf',{w:400,a:'l'})]},
{n:'46',back:[T('{H}:{M}',800,742,250,'Big Shoulders','radial-gradient(circle at 50% 50%,#ffdf9a 0 1.9px,#ff9a3c 2.4px,transparent 3.2px) 0 0/8px 8px',{w:800,ls:.02,css:'filter:drop-shadow(0 0 5px #ffab4acc);'}),T('{thu}, {d} tháng {mo}',1250,150,30,'Big Shoulders','#f2d4bd',{w:400,ls:.12})]},
{n:'47',back:[Q([[150,618],[800,712],[720,872],[20,812]],900,300,'<div style="font:900 330px/290px Barlow Condensed;color:#8f9290;text-align:center;letter-spacing:.02em;text-shadow:4px 5px 1px #f4f4f2,-3px -4px 5px #5d605f">{H}:{M}</div>','mix-blend-mode:multiply;opacity:.95;'),Q([[150,618],[800,712],[720,872],[20,812]],900,300,'<div style="font:900 330px/290px Barlow Condensed;color:transparent;text-align:center;letter-spacing:.02em;text-shadow:5px 7px 2px #fffc">{H}:{M}</div>','opacity:.35;'),T('{thu}\n{d} tháng {mo}',250,205,44,'Barlow Condensed','#5a5c5a',{w:600,a:'l',lh:1.1}),]},
{n:'48',fg:1,back:[T('{H}',500,395,470,'Big Shoulders','#fcd59a',{w:900}),T('{M}',1110,395,470,'Big Shoulders','#ff7a5c',{w:900})],front:[T('{THU} {d} THÁNG {mo}',800,830,30,'Big Shoulders','#4a2330',{w:900,ls:.24})]},
{n:'49',back:[T('{H}:{M}',830,640,210,'Jura','#e9f7ff',{w:300,ls:.02,css:'text-shadow:0 0 40px #38b6ff,0 0 8px #0a4a8a;'}),...[[470,381,'{gio}'],[563,330,'{pin}'],[692,276,'{nd}'],[835,240,'{cpu}'],[992,231,'{d}.{mo}'],[1140,264,'{ram}'],[1257,324,'nhạc'],[1363,376,'mạng']].map(([x,y,s],i)=>T(s,x,y+[34,46,52,56,66,58,58,44][i],21,'Jura','#f1e9ff',{w:600,css:'text-shadow:0 0 8px #0a1030;'})),T('{thu}',830,528,28,'Jura','#a9dcff',{w:500,ls:.14})]},
{n:'50',back:[S(()=>`<g transform="translate(800 455) rotate(-29)">${word('p50','M-560 0A560 212 0 0 0 560 0','{thu}, {d} tháng {mo}   ·   {nd} {tr}','Unbounded',25,'#f6e27a','font-weight="400" letter-spacing="5"').replace('   ·   ','     ')}</g>`,'filter:drop-shadow(0 0 8px #ffb84a88);'),T('{H}\n{M}',1300,640,190,'Unbounded','linear-gradient(120deg,#ff8aa5,#f6e27a)',{w:200,lh:.92,ls:-.04})]},
];

const ST=[
{
"n": "01",
"ten": "Vệt bình minh",
"ink": "#e8f1ff",
"acc": "#ffb27a",
"dim": "#8fb0dc",
"chat": "sợi sáng mảnh nằm ngang như chân trời, đầu sợi có chấm bình minh cam"
},
{
"n": "02",
"ten": "Bụi đỏ",
"ink": "#ffb4a6",
"acc": "#ff3f4a",
"dim": "#b0696c",
"chat": "tàn lửa và khói đỏ, nét nhòe, hạt than bay"
},
{
"n": "03",
"ten": "Gương trời",
"ink": "#eaf1ff",
"acc": "#ffe1b0",
"dim": "#a9bbdc",
"chat": "nét khắc đồng hồ mảnh, có bản soi mờ phía dưới"
},
{
"n": "04",
"ten": "Cực quang",
"ink": "#d9fff9",
"acc": "#8b9bff",
"dim": "#8fd0d8",
"chat": "màn cực quang: các dải dọc cao thấp phai dần lên trên"
},
{
"n": "05",
"ten": "Ba tháp",
"ink": "#cfe9ff",
"acc": "#ff6fa8",
"dim": "#7fa6cf",
"chat": "tháp trụ trắng có đai đèn hồng ở đỉnh"
},
{
"n": "06",
"ten": "Mây hồng",
"ink": "#ffe3d6",
"acc": "#ff9a86",
"dim": "#d7a6cf",
"chat": "cụm mây tròn chồng lên nhau, bông xốp"
},
{
"n": "07",
"ten": "Khắc thép",
"ink": "#ffffff",
"acc": "#ffffff",
"dim": "#a8a8a8",
"chat": "khắc gỗ đen trắng: gạch chéo song song, viền đậm"
},
{
"n": "08",
"ten": "Trời Phú Sĩ",
"ink": "#fff3d6",
"acc": "#e8622c",
"dim": "#d9e6ea",
"chat": "in lưới poster du lịch: mảng phẳng, tam giác núi, cánh hoa"
},
{
"n": "09",
"ten": "Vệt đèn đỏ",
"ink": "#fff2ec",
"acc": "#ff4a1c",
"dim": "#d98a72",
"chat": "ống neon đỏ có đầu bịt và khoảng hở"
},
{
"n": "10",
"ten": "Mặt trời đỏ",
"ink": "#4a0018",
"acc": "#2a000c",
"dim": "#7a0828",
"chat": "mảng khoét trong mặt trời: các vạch ngang dày dần kiểu hoàng hôn retro"
},
{
"n": "11",
"ten": "Bốn đèn hậu",
"ink": "#ffd9c2",
"acc": "#ff6a2a",
"dim": "#b8765a",
"chat": "đèn hậu LED tròn và vạch LED nhiều đốt"
},
{
"n": "12",
"ten": "Trần hầm",
"ink": "#fff6e6",
"acc": "#ff8a4a",
"dim": "#c7b294",
"chat": "ô đèn trần hầm hình chữ nhật bo góc, nhỏ dần theo phối cảnh"
},
{
"n": "13",
"ten": "Khói lốp",
"ink": "#2f4756",
"acc": "#e0336f",
"dim": "#5e7886",
"chat": "vệt lốp cao su: nét kép đứt gãy, khói loang"
},
{
"n": "14",
"ten": "Sơn mặt đường",
"ink": "#e6dcff",
"acc": "#ff9ac0",
"dim": "#a898d8",
"chat": "vạch sơn đường: khối chữ nhật xiên, mép bong"
},
{
"n": "15",
"ten": "Hộp đèn cao tầng",
"ink": "#3a0b35",
"acc": "#b0187e",
"dim": "#8a4a80",
"chat": "biển hộp đèn: khối phẳng trên nền hồng sáng, đinh vít bốn góc"
},
{
"n": "16",
"ten": "Khắc bê tông",
"ink": "#d8dde1",
"acc": "#e8b04a",
"dim": "#9aa3aa",
"chat": "phun sơn stencil: hình bị ngắt bởi cầu nối, ô vuông cứng"
},
{
"n": "17",
"ten": "Qua ô cửa vỡ",
"ink": "#f3d9e0",
"acc": "#ff9a78",
"dim": "#c09aa6",
"chat": "nét phấn mảnh nhìn qua bụi, có tia đèn pha hình nón"
},
{
"n": "18",
"ten": "Bảng quảng cáo",
"ink": "#118c9a",
"acc": "#e88a00",
"dim": "#5b7375",
"chat": "đồ họa thể thao: hình bình hành xiên, góc cắt"
},
{
"n": "19",
"ten": "Đào neon",
"ink": "#ffe3f6",
"acc": "#4ff0e4",
"dim": "#e08cc8",
"chat": "neon mảnh hồng, cánh hoa đào năm cánh"
},
{
"n": "20",
"ten": "Trong sương",
"ink": "#f4f6fd",
"acc": "#ffc24a",
"dim": "#d3d8e8",
"chat": "nét trắng tan dần xuống dưới như sương"
},
{
"n": "21",
"ten": "Trăng quỷ tướng",
"ink": "#f3e6d6",
"acc": "#d5342c",
"dim": "#b89a86",
"chat": "nét mực khắc quanh trăng, lưỡi kiếm cong, dấu triện vuông đỏ"
},
{
"n": "22",
"ten": "Mặt trời tím",
"ink": "#46005f",
"acc": "#2a0040",
"dim": "#7a108f",
"chat": "mặt trời synthwave cắt vạch ngang, lưới phối cảnh"
},
{
"n": "23",
"ten": "Mây hạ",
"ink": "#fffde8",
"acc": "#ffe08a",
"dim": "#dfeccb",
"chat": "cụm mây kem và ngọn cỏ cong"
},
{
"n": "24",
"ten": "Tường nắng",
"ink": "#3f5f8f",
"acc": "#2f4a78",
"dim": "#6d88b0",
"chat": "sơn tường bạc màu qua khuôn, khối ban công xếp tầng"
},
{
"n": "25",
"ten": "Đèn trên hồ",
"ink": "#ffe2a6",
"acc": "#ff8a2e",
"dim": "#d9a86a",
"chat": "đèn lồng giấy: cái sáng, cái tắt, có gân ngang"
},
{
"n": "26",
"ten": "Tháp nguội",
"ink": "#dcd9c8",
"acc": "#c9c08a",
"dim": "#a09d8c",
"chat": "số sơn công nghiệp trên bê tông cong, vạch chia mức nước"
},
{
"n": "27",
"ten": "Cột trời",
"ink": "#f4ffff",
"acc": "#35d6ff",
"dim": "#a8e4f0",
"chat": "mạch cổ ngữ phát sáng: nét gãy khúc, nút tròn"
},
{
"n": "28",
"ten": "Chòm sao",
"ink": "#eaf5ff",
"acc": "#7cc8ff",
"dim": "#9cc4ea",
"chat": "chòm sao: chấm sáng to nhỏ nối bằng đường mảnh"
},
{
"n": "29",
"ten": "Rừng bạch dương",
"ink": "#ffffff",
"acc": "#b8401c",
"dim": "#dff6fa",
"chat": "thân bạch dương có vằn ngang, lá đỏ rơi"
},
{
"n": "30",
"ten": "Ô kính",
"ink": "#f0f0f0",
"acc": "#ffffff",
"dim": "#9a9a9a",
"chat": "kính ghép chì nhà thờ: ô cửa vòm, mảnh kính tam giác"
},
{
"n": "31",
"ten": "Vòng quay gãy",
"ink": "#eef7ff",
"acc": "#a8d8ff",
"dim": "#9fb4c4",
"chat": "khung sắt vòng quay: nan hoa, cabin tròn"
},
{
"n": "32",
"ten": "Tượng trên mây",
"ink": "#1b1b1c",
"acc": "#1b1b1c",
"dim": "#6a6a6c",
"chat": "chữ in báo mảnh đậm tương phản, kẻ dòng mảnh, không trang trí thừa"
},
{
"n": "33",
"ten": "Biển gỗ Gion",
"ink": "#1f0d05",
"acc": "#a8240f",
"dim": "#6a3418",
"chat": "đóng dấu và viết mực trên thẻ gỗ, lỗ dây treo"
},
{
"n": "34",
"ten": "Băng VHS",
"ink": "#f4ece2",
"acc": "#ff5a4a",
"dim": "#cbb9a6",
"chat": "điểm ảnh OSD của đầu băng: khối vuông, răng cưa"
},
{
"n": "35",
"ten": "Quảng cáo phai",
"ink": "#f1dcb4",
"acc": "#d9622e",
"dim": "#b39a72",
"chat": "quảng cáo vẽ tay phai trên gạch, bong theo mạch gạch"
},
{
"n": "36",
"ten": "Tiệm góc phố",
"ink": "#f3e9dc",
"acc": "#ffd23f",
"dim": "#d9b5a8",
"chat": "chữ biển hiệu cửa tiệm Nhật, ống đèn viền"
},
{
"n": "37",
"ten": "Vạch qua đường",
"ink": "#fff4ec",
"acc": "#ffd08a",
"dim": "#ffd9c4",
"chat": "vạch sơn trắng qua đường, mép mòn"
},
{
"n": "38",
"ten": "Trên dây điện",
"ink": "#ffffff",
"acc": "#ff5d5d",
"dim": "#cfe6fb",
"chat": "đồ vật kẹp lủng lẳng trên dây điện: kẹp gỗ, chim đậu"
},
{
"n": "39",
"ten": "Quán ven biển",
"ink": "#d8412f",
"acc": "#1f7a8c",
"dim": "#b0705f",
"chat": "sơn cọ tròn tay kiểu quán biển: sóng, lá dừa, ván lướt"
},
{
"n": "40",
"ten": "Nửa vầng",
"ink": "#ffffff",
"acc": "#ff9a80",
"dim": "#c3cdf0",
"chat": "cung sáng khí quyển, sáng ở đáy và tắt dần lên trên"
},
{
"n": "41",
"ten": "Bạc lỏng",
"ink": "#f2f5f7",
"acc": "#ffffff",
"dim": "#8f969c",
"chat": "giọt kim loại lỏng: viên thuốc bóng có dải phản chiếu"
},
{
"n": "42",
"ten": "Sau dãy núi",
"ink": "#e7ddcf",
"acc": "#c79a5a",
"dim": "#a3978a",
"chat": "bóng dãy núi xếp lớp và hàng thông"
},
{
"n": "43",
"ten": "Chìm trong mây",
"ink": "#ffe0a0",
"acc": "#ffa83a",
"dim": "#c98f4a",
"chat": "mép mây bắt nắng: nét lượn sóng, phía dưới chìm mất"
},
{
"n": "44",
"ten": "Núi soi hồ",
"ink": "#ffffff",
"acc": "#ff9f8a",
"dim": "#ffe9da",
"chat": "nét mảnh có gợn nước, bản soi rung bên dưới"
},
{
"n": "45",
"ten": "Cột điện tuyết",
"ink": "#fbe3ef",
"acc": "#ff9fc4",
"dim": "#b9c4f2",
"chat": "nốt nhạc và chim trên năm sợi dây điện"
},
{
"n": "46",
"ten": "Thành phố số",
"ink": "#ffdf9a",
"acc": "#ff9a3c",
"dim": "#d8a868",
"chat": "chấm đèn thành phố: lưới chấm sáng tối"
},
{
"n": "47",
"ten": "Vết trên tuyết",
"ink": "#6d716f",
"acc": "#c8502a",
"dim": "#8b8f8c",
"chat": "vết lõm trên tuyết và dấu giày, bóng trong"
},
{
"n": "48",
"ten": "Poster tên lửa",
"ink": "#fcd59a",
"acc": "#ff7a5c",
"dim": "#8fc7a6",
"chat": "poster vũ trụ thập niên 60: tên lửa, vòng tròn phẳng, tia sao"
},
{
"n": "49",
"ten": "Tám hành tinh",
"ink": "#f1e9ff",
"acc": "#ffcf6a",
"dim": "#b49be0",
"chat": "hành tinh nhỏ có vành và quỹ đạo"
},
{
"n": "50",
"ten": "Vành đai",
"ink": "#ffe9ea",
"acc": "#f6e27a",
"dim": "#d98a9c",
"chat": "vành đai elip nghiêng, bụi hạt"
}
];

// Chỗ gắn widget trong từng cảnh, khung 1600x900.
// k: số phần tử đồng hồ giữ lại [back, front]. m: chỗ chính. s: các chỗ phụ khi xem cả bàn làm việc.
// Chỗ = [x,y,w,h] hoặc {q:[4 góc],w,h}. Tuỳ chọn: z:'f' nằm trước tiền cảnh, c:[ink,acc,dim] đổi màu, css, bg nền vật thể, rf trục soi bóng, r độ xoay.
const paint='-webkit-mask:url(tex-mask.png);mask:url(tex-mask.png);',mul='mix-blend-mode:multiply;',scr='mix-blend-mode:screen;',glow=(c,r=8)=>`filter:drop-shadow(0 0 ${r}px ${c}) drop-shadow(0 0 ${r*3}px ${c}88);`,sh=(c='#0008',r=8)=>`filter:drop-shadow(0 1px ${r}px ${c});`;
const L=(b,o={})=>Array.isArray(b)?{b,...o}:{...b,...o};
const F=(f,w,ft,wt,e,al,lw=1.6,o={})=>({f,w,ft,wt,e,al,lw,...o});
const PL={
'01':{t:F('Imbue',300,'Hanken Grotesk',300,'bar','l',1),k:[1,0],m:L([900,230,560,330]),s:[L([90,170,400,190],{n:'weather'}),L([90,430,430,170],{n:'media'}),L([980,190,470,240],{n:'habit'})]},
'02':{t:F('Big Shoulders',800,'Big Shoulders',500,'bar','l',2),k:[2,0],m:L([700,360,640,420],{css:scr+sh('#ff304a88',14)}),s:[L([90,90,400,210],{n:'system'}),L([1160,80,360,190],{n:'weather'}),L([640,110,400,190],{n:'countdown'})]},
'03':{t:F('Cormorant',500,'Hanken Grotesk',400,'ring','c',1),k:[4,0],m:L([480,50,600,215]),s:[L([1240,50,310,190],{n:'weather'}),L([60,650,290,170],{n:'media'}),L([870,660,230,170],{n:'lunar'})]},
'04':{t:F('Smooch Sans',400,'Smooch Sans',600,'num','l',1.2),k:[2,0],m:L([300,100,560,220],{css:'filter:drop-shadow(0 0 2px #0c0a48) drop-shadow(0 0 12px #0c0a48);'}),s:[L([1030,40,480,170],{n:'forecast',css:sh('#1b1a6aaa')}),L([250,515,430,110],{n:'lyrics'}),L([70,675,470,150],{n:'habit',css:sh('#0a1040cc')})]},
'05':{t:F('Big Shoulders',800,'Big Shoulders',500,'num','l',2),k:[2,0],m:L([390,80,470,250]),s:[L([420,90,440,150],{n:'media'}),L([110,590,420,220],{n:'todo'}),L([640,620,390,170],{n:'network'}),L([1130,590,380,220],{n:'forecast'})]},
'06':{t:F('Yeseva One',400,'Fraunces',400,'say','l',1.8,{solid:1}),k:[2,0],m:L([380,150,270,320]),s:[L([740,285,420,175],{z:'f',n:'lyrics',c:['#6a2f63','#8a2f5a','#94507a']}),L([1160,690,380,140],{n:'media'}),L([385,505,230,150],{n:'date'})]},
'07':{t:F('Cormorant',700,'Cormorant',600,'say','l',1.4),k:[1,0],m:L([1000,40,540,215]),s:[L([1000,50,540,180],{n:'media'}),L([1220,250,320,110],{n:'battery'}),L([40,440,260,130],{n:'weather'})]},
'08':{t:F('Dela Gothic One',400,'Hanken Grotesk',600,'say','c',2.2,{solid:1}),k:[2,0],m:L([1090,40,450,230],{c:['#1d3557','#c23b12','#4d7391']}),s:[L([570,400,460,150],{n:'quote',z:'f',css:sh('#3a4763',4)}),L([990,645,540,160],{n:'media',z:'f',c:['#4a2a0c','#c23b12','#8a5a20']}),L([60,665,360,130],{n:'status',z:'f',c:['#4a2a0c','#c23b12','#8a5a20']})]},
'09':{t:F('Saira',300,'Saira',400,'ring','c',1.2),k:[2,0],m:L([1090,60,450,250],{css:glow('#ff3a12',5),rf:470}),s:[L([1270,350,280,220],{n:'system',css:glow('#ff3a12',4)}),L([40,50,280,220],{n:'vinyl',css:glow('#ff3a12',4)}),L([590,690,400,110],{n:'lyrics',css:sh('#000')})]},
'10':{t:F('Big Shoulders',800,'Big Shoulders',700,'bar','c',2.2),k:[1,1],m:L([665,135,280,210],{css:mul}),c2:['#ffd9df','#ff2a55','#a8b9cc'],s:[L([90,90,400,190],{n:'media'}),L([1130,90,380,190],{n:'forecast'}),L([90,360,320,190],{n:'disks'}),L([1270,350,260,150],{n:'weather'})]},
'11':{t:F('Saira',600,'Saira',400,'bar','l',1.5),k:[6,0],m:L([470,40,640,180]),s:[L([110,120,310,180],{n:'weather'}),L([1290,330,270,260],{n:'peripherals'}),L([430,705,740,115],{n:'media'}),L([610,50,390,150],{n:'worldclock'})]},
'12':{t:F('Saira',600,'Saira',400,'num','l',1.6),k:[1,0],m:L([1050,40,490,230]),s:[L([1060,50,470,190],{n:'system'}),L([40,30,330,150],{n:'weather'}),L([110,600,520,200],{n:'media'})]},
'13':{t:F('Big Shoulders',800,'Anybody',600,'num','l',2.4),k:[1,0],m:L([300,45,640,195],{css:mul}),c2:['#dbe8ef','#ff5a9a','#8fa6b4'],s:[L([80,60,430,150],{n:'date',c:['#2f4756','#e0336f','#5e7886'],css:mul}),L([640,45,520,170],{n:'forecast',c:['#2f4756','#e0336f','#5e7886'],css:mul}),L([80,650,400,160],{n:'media'}),L([720,700,480,120],{n:'network'})]},
'14':{t:F('Big Shoulders',800,'Big Shoulders',600,'bar','c',2),k:[2,0],m:{q:[[590,655],[1080,640],[1190,848],[470,868]],w:700,h:270,css:'opacity:.9;'+paint},s:[L([90,50,420,170],{n:'media'}),L([1270,430,290,240],{n:'disks'}),L([1190,50,360,150],{n:'weather'})]},
'15':{t:F('Unbounded',700,'Unbounded',500,'num','c',2.2,{solid:1}),k:[1,0],m:{q:[[588,164],[719,152],[700,290],[555,279]],w:280,h:250,bg:'linear-gradient(#ffd0f0,#f3a6dc)',pad:22,css:'box-shadow:0 0 60px #ff7ad088;border:5px solid #5b1a52;'},c2:['#ffc9ee','#ff6fd0','#c088b4'],s:[L([1190,90,360,210],{n:'system'}),L([40,570,270,200],{n:'note'}),L({q:[[1303,562],[1337,557],[1397,703],[1366,712]],w:80,h:290,bg:'#fbe9b0',pad:10},{n:'text',c:['#3a0b35','#b0187e','#8a4a80'],css:'box-shadow:0 0 30px #ffd97a99;'}),L([1040,420,250,130],{n:'battery'})]},
'16':{t:F('Big Shoulders Stencil',800,'Big Shoulders',600,'num','l',2.2),k:[2,0],m:L([430,40,430,185],{css:paint}),s:[L([420,45,450,170],{n:'media'}),L([1080,55,370,170],{n:'weather'}),L([1330,560,240,190],{n:'disks',c:['#e9edf0','#e8b04a','#b9c1c7'],css:sh('#000c')})]},
'17':{t:F('Anybody',300,'Shantell Sans',400,'say','c',1.2),k:[1,0],m:L([410,150,600,230],{c:['#fff1ea','#ffb79c','#d9b3b0'],css:sh('#1c1430',6)}),c2:['#6fd0ee','#ff9a78','#3f93b3'],s:[L([450,530,600,170],{n:'todo',z:'f'}),L([1260,150,260,300],{n:'lunar',z:'f'}),L([40,130,280,240],{n:'system',z:'f'})]},
'18':{t:F('Tektur',800,'Tektur',600,'bar','l',2.2),k:[1,0],m:{q:[[1119,402],[1518,370],[1526,553],[1112,546]],w:800,h:360,bg:'linear-gradient(0deg,#f5b32b 26px,#f6f4ea 26.5px)',pad:40,c:['#0a5a68','#e08600','#6f9aa0'],css:'box-shadow:0 0 40px #dffcff55;'},c2:['#eafcff','#ffb52e','#8fb3b0'],s:[L({q:[[912,476],[1026,440],[1022,574],[905,596]],w:220,h:270,bg:'#d8126c',pad:24},{n:'date',c:['#ffffff','#ffd23f','#ffc0da']}),L([1180,620,330,180],{n:'system'}),L([690,60,300,150],{n:'weather',css:sh('#000c')}),L([60,80,250,170],{n:'vinyl',css:sh('#000c')})]},
'19':{t:F('Smooch Sans',300,'Smooch Sans',400,'ring','c',1.2),k:[2,0],m:L([390,90,480,250],{css:glow('#ff3fc0',4),rf:590}),s:[L([1270,230,290,210],{n:'system',css:glow('#ff3fc0',3)}),L([40,610,300,200],{n:'pomodoro'}),L([950,620,420,150],{n:'media',css:glow('#ff3fc0',3)})]},
'20':{t:F('Hanken Grotesk',300,'Hanken Grotesk',500,'say','c',1),k:[1,0],c2:['#2b2f45','#b8740c','#6a6e88'],m:L([330,90,740,290],{c:['#2b2f45','#b8740c','#6a6e88']}),s:[L([1200,60,340,170],{n:'weather'}),L([1200,280,340,150],{n:'media'}),L([330,470,470,120],{n:'year'})]},
'21':{t:F('Cormorant',600,'Cormorant',600,'ring','l',1.3),k:[2,0],m:L([1110,170,400,380]),s:[L([90,110,390,190],{n:'weather'}),L([90,390,390,190],{n:'media'}),L([1130,600,370,200],{n:'quote'})]},
'22':{t:F('Unbounded',800,'Unbounded',500,'bar','c',2.4,{solid:1}),k:[1,0],m:L([590,110,440,160],{css:mul}),c2:['#ffd3fb','#ff5df0','#b78be0'],s:[L([60,360,360,180],{z:'f',n:'peripherals'}),L([1270,260,290,240],{z:'f',n:'compass'}),L([60,30,330,130],{z:'f',n:'weather'}),L([1130,660,400,160],{z:'f',n:'media'})]},
'23':{t:F('Fraunces',700,'Fraunces',500,'say','l',2,{solid:1}),k:[1,0],m:L([990,60,560,240]),s:[L([330,120,500,220],{z:'f',n:'lyrics',c:['#5f7048','#b0702a','#93a37a']}),L([1000,680,540,150],{n:'media',z:'f'}),L([660,690,280,140],{n:'countdown',z:'f'})]},
'24':{t:F('Barlow Condensed',800,'Barlow Condensed',600,'num','c',2.4),k:[1,0],m:{c:['#1f3563','#b04a1e','#5c79a8'],q:[[742,520],[985,398],[985,700],[700,770]],w:420,h:400,css:mul+''},c2:['#f3f7ff','#ffd97a','#a9bdf0'],s:[L([90,60,480,170],{n:'media'}),L([1210,60,330,170],{n:'weather'}),L([680,60,420,150],{n:'worldclock'})]},
'25':{t:F('Cormorant',700,'Cormorant',600,'bar','c',1.5),k:[2,0],m:L([520,60,520,240],{css:sh('#ff8a2e99',10)}),s:[L([80,60,340,180],{n:'weather'}),L([1190,40,360,190],{n:'note'}),L([90,770,330,75],{n:'lyrics'}),L([1010,765,420,80],{n:'visualizer'})]},
'26':{t:F('Big Shoulders Stencil',800,'Big Shoulders',500,'num','c',2),k:[1,0],m:{q:[[752,170],[1047,170],[1058,450],[732,450]],w:520,h:480,css:'opacity:.62;'+scr+paint},s:[L([80,80,420,180],{n:'weather'}),L([80,330,420,170],{n:'media'}),L([1130,40,400,150],{n:'system'})]},
'27':{t:F('Grenze Gotisch',600,'Grenze Gotisch',500,'num','c',1.6),k:[1,0],m:L([1000,240,520,260],{c:['#174a7c','#0b86b8','#5f8fb8'],css:glow('#ffffff',5)}),c2:['#1d5a94','#0b86b8','#5f8fb8'],s:[L([60,330,340,180],{n:'weather'}),L([1040,300,440,180],{n:'media'}),L([190,40,380,150],{n:'quote',c:['#ffffff','#e8fbff','#d3efff'],css:sh('#0a5a9a99')})]},
'28':{t:F('Jura',400,'Jura',500,'ring','c',1.1),k:[1,0],m:L([430,80,740,280]),s:[L([70,270,280,190],{n:'weather'}),L([1250,280,290,200],{n:'compass'}),L([540,735,520,115],{n:'media',z:'f'})]},
'29':{t:F('Smooch Sans',800,'Smooch Sans',600,'num','c',2.2,{solid:1}),k:[1,0],m:L([450,210,640,380],{c:['#083642','#b8401c','#2f7480']}),s:[L([540,40,480,140],{z:'f',n:'lyrics',c:['#0b4552','#b8401c','#2f7480']}),L([590,650,540,150],{z:'f',n:'media',css:sh('#062e38',5)})]},
'30':{t:F('Grenze Gotisch',500,'Grenze Gotisch',400,'ring','c',1.4),k:[3,0],m:L([120,300,430,330]),s:[L([110,80,380,190],{n:'system'}),L([1110,80,380,190],{n:'forecast'}),L([560,60,480,150],{n:'quote'}),L([110,690,340,130],{n:'weather'}),L([1150,690,340,130],{n:'media'})]},
'31':{t:F('Cormorant',500,'Cormorant',500,'ring','l',1.2),k:[2,0],m:L([240,60,520,220],{css:sh('#0a1420',5)}),s:[L([90,610,400,200],{n:'pomodoro',z:'f'}),L([600,600,520,180],{n:'media',z:'f'}),L([60,320,230,170],{n:'lunar'})]},
'32':{t:F('Imbue',500,'Imbue',400,'say','l',1.3),k:[1,0],m:L([940,80,560,360]),s:[L([1290,560,280,220],{n:'year'}),L([50,400,260,250],{n:'weather'}),L([1340,90,220,300],{n:'lunar'})]},
'33':{t:F('Cormorant',700,'Cormorant',700,'num','c',1.6),k:[2,0],m:{q:[[1262,430],[1562,440],[1562,720],[1262,672]],w:420,h:360,bg:'linear-gradient(90deg,#a9632a,#d08a42 60%,#e9ab60)',pad:20,css:'border:7px solid #2a130a;box-shadow:-14px 12px 26px #000a;'},c2:['#ffe0bd','#ff8a3c','#c99a72'],s:[L([400,50,240,170],{n:'weather'}),L([1300,440,260,270],{n:'month'}),L([930,50,190,160],{n:'lunar'}),L([500,755,560,75],{n:'visualizer'})]},
'34':{t:F('Handjet',500,'Handjet',500,'bar','l',1.8),k:[0,1],m:L([1150,110,360,270],{z:'f',css:'filter:drop-shadow(3px 0 0 #ff3b3b66) drop-shadow(-3px 0 0 #37d6ff66);'}),xf:3,s:[L([1160,270,350,190],{n:'media',z:'f'}),L([250,180,290,210],{n:'weather',z:'f'}),L([250,560,290,170],{n:'network',z:'f'})]},
'35':{t:F('Yeseva One',400,'Yeseva One',400,'say','c',1.8,{solid:1}),k:[2,0],m:{q:[[884,205],[1440,30],[1440,330],[884,425]],w:820,h:360,css:'opacity:.66;'+paint},s:[L([80,80,380,190],{n:'weather'}),L([80,330,300,190],{n:'media'}),L([1030,470,330,130],{n:'quote',css:'opacity:.7;'})]},
'36':{t:F('Barlow Condensed',700,'Barlow Condensed',600,'bar','l',2),k:[1,0],m:L([60,50,470,220],{bg:'linear-gradient(#8d2427,#6e1a1e)',pad:22,css:'box-shadow:0 0 0 4px #2b0c0e,0 0 60px #ff4a3a55;'}),s:[L({q:[[867,376],[1073,406],[1073,479],[867,451]],w:560,h:200,bg:'linear-gradient(#a4282c,#7c1d20)',pad:22},{n:'date'}),L({q:[[1190,232],[1247,222],[1247,356],[1194,366]],w:120,h:270,bg:'linear-gradient(#ff7a2a,#ff4a12)',pad:10},{n:'weather',c:['#2a0900','#ffe2a0','#5a1a00'],css:'box-shadow:0 0 50px #ff5a1f99;'}),L([60,60,440,180],{n:'media'}),L([1300,50,260,170],{n:'system'}),L([40,610,280,170],{n:'disks'})]},
'37':{t:F('Barlow Condensed',800,'Shantell Sans',600,'num','c',2.4),k:[1,0],m:{q:[[660,586],[1082,586],[1262,800],[442,800]],w:620,h:330,c:['#5e1e10','#b23a12','#a0553a']},s:[L([650,40,420,150],{n:'media',css:sh('#7a2440cc')}),L({q:[[222,326],[430,366],[430,414],[222,386]],w:420,h:116,bg:'#f3e2d0',pad:10},{n:'date',c:['#a8401f','#e0662a','#c98a6a']}),L([1210,140,230,190],{n:'weather',c:['#7a2c1c','#c23b12','#a05a48']})]},
'38':{t:F('Bungee',400,'Onest',600,'bar','l',2.2,{solid:1}),k:[1,0],m:L([420,50,560,230],{c:['#0d2f5e','#d8322f','#4f7fb8'],css:'filter:drop-shadow(0 0 2px #fff) drop-shadow(0 0 6px #ffffffcc);'}),s:[L({q:[[104,560],[285,560],[285,700],[104,700]],w:360,h:280,bg:'#6b77a6',pad:26},{n:'habit'}),L([700,690,440,130],{n:'media',css:'filter:drop-shadow(2px 3px 0 #4a6fa8);'})]},
'39':{t:F('Potta One',400,'Potta One',400,'say','l',2.4,{solid:1}),k:[1,0],m:L([1010,50,530,220],{c:['#ffffff','#ffb23f','#bcd8f5']}),c2:['#ffffff','#ffb23f','#bcd8f5'],s:[L([560,50,400,190],{n:'media'}),L([1290,60,270,150],{n:'weather'}),L([1290,330,270,170],{n:'countdown'}),L([690,322,330,52],{n:'text',c:['#ffe9c9','#fff','#ffd0a0']})]},
'40':{t:F('Jura',400,'Jura',500,'ring','c',1),k:[1,0],m:L([530,430,540,290],{css:sh('#bcd0ff88',12)}),s:[L([90,80,370,190],{n:'weather'}),L([1140,80,370,190],{n:'media'}),L([60,610,250,190],{n:'habit'}),L([1290,610,250,190],{n:'pomodoro'})]},
'41':{t:F('Unbounded',300,'Unbounded',300,'ring','l',1.2),k:[1,0],m:L([80,50,560,220]),s:[L([80,50,500,170],{n:'media'}),L([1120,500,420,210],{n:'system'}),L([500,720,440,110],{n:'lyrics'})]},
'42':{t:F('Big Shoulders',800,'Big Shoulders',500,'num','c',1.6),k:[1,0],m:L([420,580,760,230],{z:'f'}),s:[L([140,590,370,190],{z:'f',n:'weather'}),L([610,590,390,190],{z:'f',n:'media'}),L([1100,590,370,190],{z:'f',n:'visualizer'})]},
'43':{t:F('Fraunces',300,'Fraunces',400,'say','c',1.2),k:[1,0],m:L([460,20,680,200],{css:'filter:drop-shadow(0 0 20px #ffb24a66);'}),s:[L([130,520,380,190],{n:'weather'}),L([610,520,390,190],{n:'media'}),L([1090,520,380,190],{n:'habit'})]},
'44':{t:F('Imbue',400,'Hanken Grotesk',400,'ring','c',1.2),k:[2,0],m:L([560,30,480,200],{css:sh('#3a5a7a99'),rf:543}),c2:['#12304a','#b5402c','#3f6a86'],s:[L([80,690,330,140],{n:'media'}),L([1190,680,340,150],{n:'weather'}),L([650,40,300,110],{n:'lyrics',c:['#ffffff','#ff9f8a','#ffe9da'],css:sh('#3a5a7a99')})]},
'45':{t:F('Smooch Sans',600,'Smooch Sans',500,'bar','l',1.8),k:[1,0],m:L([930,60,590,240]),s:[L([900,60,280,180],{n:'weather'}),L([1260,60,280,210],{n:'month'}),L([1040,570,480,160],{n:'media'})]},
'46':{t:F('Big Shoulders',800,'Big Shoulders',500,'bar','l',1.8),k:[1,0],m:L([900,50,620,210]),s:[L([60,45,330,160],{n:'weather'}),L([1080,45,460,170],{n:'media'}),L([60,690,380,140],{n:'battery'})]},
'47':{t:F('Barlow Condensed',800,'Barlow Condensed',600,'num','l',2.4),k:[2,0],m:{q:[[150,618],[800,712],[720,872],[20,812]],w:900,h:330,css:mul+'filter:drop-shadow(3px 4px 1px #fff) drop-shadow(-1px -2px 2px #55585699);'},c2:['#4c4f4d','#b8441f','#7d817e'],s:[L([90,70,420,190],{n:'weather'}),L([590,60,430,160],{n:'media'}),L([1270,60,270,190],{n:'vinyl'})]},
'48':{t:F('Big Shoulders',900,'Big Shoulders',700,'bar','c',2.4,{solid:1}),k:[2,0],m:L([150,110,540,310]),s:[L([80,40,340,130],{n:'weather'}),L([560,40,480,130],{n:'media'}),L([1110,40,420,130],{n:'worldclock'})]},
'49':{t:F('Jura',400,'Jura',500,'ring','c',1.1),k:[1,8],kb:9,m:L([530,470,600,270],{css:sh('#0a1a4acc',10)}),s:[L([1230,540,310,220],{n:'image'}),L([60,640,340,120],{n:'lyrics'}),L([60,50,330,180],{n:'media'})]},
'50':{t:F('Unbounded',300,'Unbounded',300,'num','l',1.2),k:[2,0],m:L([1060,560,470,250]),s:[L([420,50,360,180],{n:'weather'}),L([60,715,330,115],{n:'media'}),L([60,500,250,170],{n:'peripherals'})]}
};
PL['49'].k=[9,0];

ST.push(...[{"n": "51", "ten": "Thành cổ tuyết", "ink": "#1d3040", "acc": "#2f7f8f", "dim": "#5f7a8c", "chat": "tuyết đọng trên mái ngói âm dương: các viên ngói cong xếp lớp, viền tuyết trắng dày phía trên"}, {"n": "52", "ten": "Cánh đồng kiếm", "ink": "#3a2a4e", "acc": "#0fa3b8", "dim": "#8a6f9c", "chat": "kiếm cắm nghiêng xuống đất (chuôi, chắn tay tròn dẹt, lưỡi) và cánh bướm đơn giản hai cánh, bướm là điểm sáng"}, {"n": "53", "ten": "Bỉ ngạn", "ink": "#ffe9e0", "acc": "#ff2a22", "dim": "#9c5a52", "chat": "nhụy hoa bỉ ngạn: sợi cong mảnh vươn dài, đầu sợi có hạt phấn bầu dục, cánh hoa cong ngược"}, {"n": "54", "ten": "Cổng đền", "ink": "#ffd9cf", "acc": "#ff3346", "dim": "#8f5560", "chat": "cổng đền gỗ: xà ngang cong hai đầu, hai cột hơi nghiêng, thanh ngang thứ hai; bậc đá xếp"}, {"n": "55", "ten": "Tia chớp", "ink": "#fff8d8", "acc": "#ffd84a", "dim": "#8d9aa8", "chat": "tia sét gãy khúc nhiều đoạn, nét chính dày kèm nét nhánh mảnh rẽ ra"}, {"n": "56", "ten": "Trăng tròn", "ink": "#231d2e", "acc": "#a8641e", "dim": "#7d7684", "chat": "mặt trăng tròn có hố lõm to nhỏ, mảnh tam giác nhỏ bay rải rác"}, {"n": "57", "ten": "Mây chiều cam", "ink": "#ffe3d2", "acc": "#ff8a66", "dim": "#b98f8f", "chat": "nhát cọ dày dẹt của mây chiều: mảng cọ ngắn đầu xơ, xếp so le; cành cây khô chẻ nhánh"}, {"n": "58", "ten": "Lông quạ", "ink": "#f6e3cf", "acc": "#ff8c1a", "dim": "#86756b", "chat": "lông vũ quạ: sống lông cong, tơ lông xiên hai bên; các vòng tròn đồng tâm mảnh"}, {"n": "59", "ten": "Lưới neon", "ink": "#ffd9ff", "acc": "#ff4fe0", "dim": "#7a5cc8", "chat": "lưới phối cảnh neon chạy về đường chân trời sáng, các vạch hội tụ"}, {"n": "60", "ten": "Lưỡi cưa", "ink": "#d9ebe6", "acc": "#ff3b3b", "dim": "#6f8f8c", "chat": "lưỡi cưa xích: thanh dài có hàng răng nhọn xiên đều một phía, mắt xích và đinh tán"}, {"n": "61", "ten": "Toa tàu chiều", "ink": "#dff0ee", "acc": "#ff6a3c", "dim": "#6f9196", "chat": "cửa sổ toa tàu: khung chữ nhật bo góc, tay vịn đứng, đường dây điện chạy ngang võng nhẹ, nhà cao tầng khối hộp"}, {"n": "62", "ten": "Ô kính vòm", "ink": "#1a0406", "acc": "#ffd9c8", "dim": "#5c0c14", "chat": "cửa sổ vòm khắc gỗ: khung vòm nét đen sần, nan chia ô, các vạch ngang xước ngắn dài"}, {"n": "63", "ten": "Bóng mực", "ink": "#e6e6e6", "acc": "#ffffff", "dim": "#6a6a6a", "chat": "nét gạch chéo bút sắt trên giấy than: các vạch xiên song song dày mỏng, mép không đều"}, {"n": "64", "ten": "Bánh xe tám nan", "ink": "#f2f7f5", "acc": "#a9d6cc", "dim": "#7d8a88", "chat": "bánh xe tám nan có tám quả cầu ở đầu nan; lông trắng quét thành vệt cọ khô"}, {"n": "65", "ten": "Kính tròn", "ink": "#e3f4f7", "acc": "#3fd0dc", "dim": "#6d8a96", "chat": "tròng kính tròn gọng mảnh, vệt phản chiếu chéo, tinh thể băng; nét viền lệch ba lớp như tán sắc"}, {"n": "66", "ten": "Tàn lửa", "ink": "#ffe2cc", "acc": "#35c8e8", "dim": "#b0683f", "chat": "tàn lửa bay rải theo gió, mỗi hạt là vệt ngắn nhọn đầu; vòng mống mắt có tia tỏa"}, {"n": "67", "ten": "Đồng hoa xanh", "ink": "#0c2f5e", "acc": "#1f6fe0", "dim": "#4d86b0", "chat": "hoa năm cánh tròn nhìn nghiêng, cuống mảnh, nhị chấm ở giữa; cỏ"}, {"n": "68", "ten": "Đường làng", "ink": "#fff4d6", "acc": "#ffc861", "dim": "#b9ab86", "chat": "vũng nước phản chiếu trên đường đất, cọc rào gỗ đứng nối dây, lá cây lốm đốm nắng"}, {"n": "69", "ten": "Sao chổi", "ink": "#e9f3ff", "acc": "#5fd6ff", "dim": "#a486c8", "chat": "sao chổi: đầu sáng nhọn, đuôi hai dải cong xòe dần, bụi sao bốn cánh"}, {"n": "70", "ten": "Buồm ra khơi", "ink": "#ffedd2", "acc": "#ffb04a", "dim": "#8ba3b5", "chat": "sóng biển nghiêng nhiều lớp, cánh buồm phồng có nẹp dọc, chim hải âu chữ V"}, {"n": "71", "ten": "Dải khăn đỏ", "ink": "#141414", "acc": "#d3121f", "dim": "#7c7c7c", "chat": "vệt mực cọ: dải khăn uốn có mép tơi, vết mực bắn, lưỡi kiếm mảnh"}, {"n": "72", "ten": "Trăng lưỡi liềm đen", "ink": "#0d0d10", "acc": "#ff4a22", "dim": "#6d8588", "chat": "trăng lưỡi liềm mực đen mép tơi tả, tàn lửa cam cuộn quanh"}, {"n": "73", "ten": "Trăng máu", "ink": "#ffd9d4", "acc": "#ff1d1d", "dim": "#8f4a4a", "chat": "đàn quạ dang cánh dạng bóng đen đơn giản, lông vũ rơi, vành trăng"}, {"n": "74", "ten": "Đạo quân bóng", "ink": "#eef1ff", "acc": "#a98bff", "dim": "#8399bd", "chat": "ngọn lửa tím liếm lên từ bóng đen, ngọn giáo dựng thẳng hàng"}, {"n": "75", "ten": "Bầy cánh tím", "ink": "#2d0f3a", "acc": "#8a3fc0", "dim": "#8f78a6", "chat": "bóng có cánh dang rộng nhìn từ xa, chấm sáng bốn cánh"}]);
// 25 cảnh anime (51-75): mặt đồng hồ và chỗ gắn widget.
{const two=(x1,y1,x2,y2,s,f,c,o={})=>[T('{H}',x1,y1,s,f,c,o),T('{M}',x2,y2,s,f,c,o)],one=(x,y,s,f,c,o={})=>[T('{H}:{M}',x,y,s,f,c,o)];
const A=(n,back,m,t,s,o={})=>{SC.push({n,fg:o.fg??1,back,front:o.front});PL[n]={t,k:[back.length,(o.front||[]).length],m,s,...(o.c2?{c2:o.c2}:{})}};
const dk=css=>({css});
A('51',two(482,92,474,238,170,'Cormorant','#28495e',{w:700,ls:-.02,b:'multiply',o:.9}),L([880,320,430,220],{z:'f',c:['#f2f9fd','#7fd3e0','#a9bcc9'],css:sh('#0b1822',6)}),F('Cormorant',700,'Cormorant',700,'num','l',1.6),[L([885,330,370,155],{z:'f',n:'media',c:['#f2f9fd','#7fd3e0','#a9bcc9'],css:sh('#0b1822',6)}),L([1335,455,100,210],{n:'lunar',z:'f',c:['#e6eff5','#7fd3e0','#9fb2c0']})]);
A('52',two(385,250,1225,250,370,'Cormorant','linear-gradient(#6a4a92,#8f5f9c 55%,#c98bb0)',{w:700,ls:-.03,o:.92}),L([90,90,520,240],{css:sh('#ffe6f2',5)}),F('Cormorant',700,'Cormorant',700,'ring','l',1.5),[L([1165,470,370,150],{n:'media',css:sh('#ffe6f2',5)}),L([250,450,190,120],{n:'date',css:sh('#ffe6f2',5)})]);
A('53',one(500,215,290,'Cormorant','#ffeae2',{w:500,ls:-.01}),L([80,90,520,250]),F('Cormorant',600,'Cormorant',600,'bar','l',1.4),[L([90,395,360,135],{n:'media'}),L([1405,40,165,200],{n:'lunar'})]);
A('54',two(270,360,1335,360,340,'Grenze Gotisch','linear-gradient(#ffb0a0,#ff3346 60%,#7a1030)',{w:500}),L([70,220,400,260]),F('Grenze Gotisch',600,'Grenze Gotisch',500,'num','l',1.8),[L([60,640,330,150],{n:'weather'}),L([1215,560,340,150],{n:'media'}),L([1215,60,340,110],{n:'lyrics'})]);
A('55',[T('{H}:{M}',352,250,200,'Smooch Sans','#fffbe0',{w:800,css:'text-shadow:0 0 6px #ffe98a,0 0 26px #ffc928,0 0 70px #ffb300;'})],L([165,150,390,185],{css:glow('#ffc928',7)}),F('Smooch Sans',800,'Smooch Sans',600,'num','l',2),[L([1245,95,320,140],{n:'media'})]);
A('56',two(338,440,1182,440,300,'Imbue','#2b2338',{w:500,b:'multiply',o:.86}),L([875,560,300,190]),F('Imbue',500,'Hanken Grotesk',500,'ring','l',1.6),[L([1345,60,220,130],{n:'weather'}),L([25,690,330,140],{n:'media'}),L([1300,700,270,130],{n:'countdown'})],{c2:['#f4ecd9','#ffb052','#a9a2b4']});
A('57',one(430,260,320,'Fraunces','linear-gradient(#fff1e4,#ffc9ac)',{w:300,ls:-.02}),L([70,90,560,250],{css:sh('#5a3a4acc',6)}),F('Fraunces',400,'Fraunces',400,'say','l',1.8),[L([60,695,400,150],{z:'f',n:'media'}),L([1050,700,300,130],{z:'f',n:'visualizer'}),L([1130,60,250,120],{n:'date',css:sh('#33455a',6)})]);
A('58',two(215,140,215,345,250,'Cormorant','linear-gradient(#ffe0b0,#ff8c1a 85%)',{w:600,css:'filter:drop-shadow(0 0 16px #ff6a0066);'}),L([45,50,380,230],{css:sh('#000',8)}),F('Cormorant',700,'Cormorant',600,'ring','l',1.5),[L([1270,40,290,140],{n:'weather',css:sh('#000',8)}),L([1330,600,240,140],{n:'pomodoro',z:'f',css:sh('#000',8)})]);
A('59',two(205,440,1385,440,390,'Big Shoulders','linear-gradient(#ff9cf4,#ff4fe0 50%,#5a2cff)',{w:800,css:'filter:drop-shadow(0 0 18px #ff2ee088);'}),L([35,270,390,300],{css:glow('#ff2ee0',5)}),F('Big Shoulders',800,'Big Shoulders',600,'bar','l',2),[L({q:[[1180,715],[1560,715],[1595,865],[1215,865]],w:400,h:160},{n:'media'}),L([60,40,260,115],{n:'weather'}),L([60,730,330,120],{n:'network'})]);
A('60',one(800,120,250,'Big Shoulders','linear-gradient(#f2fffb,#9fc9c2)',{w:800,o:.92}),L([60,50,440,230],{css:sh('#04100f',8)}),F('Big Shoulders',800,'Big Shoulders',600,'num','l',2.2),[L([70,60,330,150],{n:'weather',css:sh('#04100f',8)}),L([1210,60,330,150],{n:'system',css:sh('#04100f',8)}),L([1190,700,360,140],{n:'media',css:sh('#04100f',8)})]);
A('61',two(400,235,1165,235,300,'Barlow Condensed','linear-gradient(#f0fbfa,#8fc3c9)',{w:600,o:.9}),L([140,500,340,240]),F('Barlow Condensed',600,'Barlow Condensed',500,'num','l',1.8),[L([140,510,350,150],{n:'media'}),L([1125,510,260,130],{n:'weather'}),L([140,720,260,110],{n:'network'})]);
A('62',two(1240,300,1240,560,330,'Cormorant','#130203',{w:700}),L([1010,170,480,260]),F('Cormorant',700,'Cormorant',700,'say','l',1.8),[L([70,110,400,200],{n:'weather'}),L([70,400,300,170],{n:'todo'}),L([70,680,400,150],{n:'media'})],{fg:0});
A('63',one(1130,300,340,'Big Shoulders','repeating-linear-gradient(115deg,#f2f2f2 0 5px,#9a9a9a 5px 7px)',{w:800}),L([850,170,600,280]),F('Big Shoulders',800,'Big Shoulders',500,'bar','l',1.8),[L([870,510,260,140],{n:'weather'}),L([1200,510,340,150],{n:'media'}),L([870,715,670,100],{n:'visualizer'})]);
A('64',one(1330,130,190,'Cormorant','#f4faf8',{w:600}),L([60,45,390,200],{css:sh('#000',6)}),F('Cormorant',700,'Cormorant',600,'ring','l',1.4),[L([50,50,380,150],{n:'media',css:sh('#000',6)}),L([1290,450,260,130],{n:'compass',css:sh('#000',8)}),L([20,560,250,120],{n:'date',css:sh('#000',8)})],{fg:0});
A('65',two(200,190,200,420,280,'Saira','linear-gradient(#f2fdff,#6fc7d6)',{w:200}),L([50,90,310,250]),F('Saira',300,'Saira',400,'ring','l',1.4),[L([50,600,300,140],{n:'weather'}),L([420,700,360,140],{n:'media'})]);
A('66',one(790,120,210,'Imbue','linear-gradient(#fff3e2,#ff9a5a)',{w:500}),L([560,30,460,180],{css:sh('#000',6)}),F('Imbue',500,'Hanken Grotesk',500,'ring','c',1.6),[L([70,630,380,150],{n:'media',css:sh('#000',8)}),L([1150,630,330,150],{n:'weather',css:sh('#000',8)})]);
A('67',one(1010,170,225,'Fraunces','#0f3a78',{w:600,ls:-.02,o:.92}),L([730,40,540,220],{css:sh('#e6fbff',5)}),F('Fraunces',700,'Fraunces',600,'say','l',2.2,{solid:1}),[L([560,690,390,150],{n:'media',c:['#f2fbff','#9fd0ff','#8fb7e6'],css:sh('#04203a',6)}),L([1255,700,300,130],{n:'weather',c:['#f2fbff','#9fd0ff','#8fb7e6'],css:sh('#04203a',6)})],{fg:0});
A('68',one(880,100,190,'Yeseva One','linear-gradient(#fffaf0,#ffe2a0)',{}),L([650,20,480,180],{css:sh('#2a2f3a',6)}),F('Yeseva One',400,'Hanken Grotesk',600,'say','l',1.8),[L([40,690,380,150],{n:'media',css:sh('#0c1a2a',7)}),L([1270,40,290,130],{n:'weather',c:['#2f3a48','#a8621a','#6d7a86']})]);
A('69',one(1190,400,280,'Cormorant','linear-gradient(#ffffff,#8fdcff 55%,#c79bf0)',{w:500}),L([900,330,560,230]),F('Cormorant',600,'Cormorant',600,'num','l',1.4),[L([70,150,330,160],{n:'weather'}),L([1010,555,400,140],{n:'media'}),L([70,730,300,120],{n:'date',css:sh('#2a1030',7)})],{fg:0});
A('70',one(385,205,235,'Yeseva One','linear-gradient(#fff6e4,#ffc67a)',{}),L([80,90,540,240],{css:sh('#04121f',6)}),F('Yeseva One',400,'Hanken Grotesk',600,'num','l',2),[L([80,440,340,160],{n:'weather',css:sh('#04121f',6)}),L([1190,715,370,140],{n:'media',css:sh('#04121f',7)}),L([80,660,370,110],{n:'lyrics',css:sh('#04121f',6)})]);
A('71',[T('{H}',335,250,430,'Imbue','#141414',{w:600}),T('{M}',735,250,430,'Imbue','#c8101c',{w:600})],L([90,90,680,290]),F('Imbue',600,'Hanken Grotesk',600,'num','l',2),[L([90,510,280,150],{n:'weather'}),L([1330,60,230,130],{n:'date'}),L([90,705,240,120],{n:'habit'})]);
A('72',two(560,300,1010,330,270,'Imbue','#0d0d10',{w:600}),L([330,150,330,280]),F('Imbue',600,'Hanken Grotesk',700,'ring','l',2),[L([50,50,300,150],{n:'weather',css:glow('#ffffff',4)}),L([40,520,240,150],{n:'quote',css:glow('#ffffff',4)}),L([1260,700,310,140],{n:'media',css:glow('#ffffff',4)})]);
A('73',one(800,215,330,'Grenze Gotisch','linear-gradient(#ffe4df,#ff8a7a)',{w:600,o:.95}),L([40,90,360,270]),F('Grenze Gotisch',600,'Grenze Gotisch',500,'ring','l',1.8),[L([45,90,330,160],{n:'weather'}),L([45,650,350,150],{n:'media'}),L([1270,640,290,180],{n:'todo'})]);
A('74',one(800,225,365,'Big Shoulders','linear-gradient(#ffffff,#cdbcff 60%,#7a5cff)',{w:800,o:.95}),L([470,60,660,250]),F('Big Shoulders',800,'Big Shoulders',600,'bar','l',2),[L([80,60,300,140],{n:'weather'}),L([1230,60,320,145],{n:'media'}),L([1230,260,320,130],{n:'system'})]);
A('75',two(330,250,1075,250,320,'Bungee','linear-gradient(#5a1f78,#3a1050)',{o:.9}),L([70,90,480,240],{css:glow('#ffffff',4)}),F('Smooch Sans',800,'Smooch Sans',700,'bar','l',2.4,{solid:1}),[L([70,440,330,150],{n:'weather',css:glow('#ffffff',4)}),L([690,520,240,270],{z:'f',n:'media',c:['#f3e6ff','#c98bff','#8d6fae']})]);
}

export{SC,ST,PL,fill,quad,node,paint};
