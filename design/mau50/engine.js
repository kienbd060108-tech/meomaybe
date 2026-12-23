// Dựng một cảnh trong khung 1600x900: ảnh nền, lớp sau (widget), tiền cảnh che lên, lớp trước, taskbar.
const DAYS=['Chủ nhật','Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy'];
const fixed=new URLSearchParams(location.search).get('t');
function now(){const d=fixed?new Date(fixed):new Date(),p=n=>String(n).padStart(2,'0');
  return{h:d.getHours(),m:d.getMinutes(),s:d.getSeconds(),H:p(d.getHours()),M:p(d.getMinutes()),D:p(d.getDate()),Mo:p(d.getMonth()+1),Y:d.getFullYear(),thu:DAYS[d.getDay()],d:d.getDate(),mo:d.getMonth()+1}}
const fill=(s,t)=>s.replace(/\{(\w+)\}/g,(_,k)=>({H:t.H,M:t.M,H1:t.H[0],H2:t.H[1],M1:t.M[0],M2:t.M[1],thu:t.thu,THU:t.thu.toUpperCase(),d:t.d,mo:t.mo,D:t.D,Mo:t.Mo,Y:t.Y,s:String(t.s).padStart(2,'0')})[k]??'');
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
function layer(cls,els,t){const l=document.createElement('div');l.className='l '+cls;els.forEach(e=>l.append(node(e,t)));return l}
// ---- taskbar
const ICON=['<path d="M3 6h7l2 2h9v11H3z" fill="#f2c14e"/><path d="M3 10h18l-1 9H3z" fill="#ffd978"/>','<circle cx="12" cy="12" r="9" fill="#4f8df7"/><circle cx="12" cy="12" r="4" fill="#fff"/><path d="M12 3a9 9 0 0 1 8 5h-8z" fill="#ef6a5a"/>','<circle cx="12" cy="12" r="9" fill="#35c26a"/><path d="M7 10q5-2 10 1M8 13q4-1 8 1" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/>','<rect x="3" y="5" width="18" height="14" rx="5" fill="#7b84f5"/><circle cx="9" cy="12" r="1.7" fill="#fff"/><circle cx="15" cy="12" r="1.7" fill="#fff"/>','<rect x="4" y="3" width="16" height="18" rx="2" fill="#e8edf5"/><path d="M7 8h10M7 12h10M7 16h6" stroke="#6b7a90" stroke-width="1.6"/>','<path d="M4 15q0-8 8-8t8 8q0 4-3 4l-2-3H9l-2 3q-3 0-3-4z" fill="#f08a4b"/><circle cx="9" cy="12" r="1.4" fill="#fff"/><circle cx="15" cy="12" r="1.4" fill="#fff"/>'];
const TEX={none:'',wood:'repeating-linear-gradient(1deg,#0002 0 1px,transparent 1px 4px,#fff1 4px 5px,transparent 5px 9px)',concrete:'url(tex.png)',snow:'url(tex.png),linear-gradient(#fff5,transparent 60%)',water:'repeating-linear-gradient(0.6deg,transparent 0 5px,#fff2 5px 6px,transparent 6px 11px)',mist:'linear-gradient(#fff3,transparent)',paper:'url(tex.png)','brushed-metal':'repeating-linear-gradient(90deg,#fff1 0 1px,#0001 1px 3px),linear-gradient(#fff3,transparent 45%,#0003)',brick:'repeating-linear-gradient(0deg,transparent 0 11px,#0005 11px 12px),repeating-linear-gradient(90deg,transparent 0 31px,#0005 31px 32px)',asphalt:'url(tex.png)','glass-pane':'linear-gradient(105deg,transparent 30%,#fff2 31% 38%,transparent 39% 60%,#fff1 61% 63%,transparent 64%)',stone:'url(tex.png)'};
function rgba(h,a){const v=parseInt(h.slice(1),16);return`rgba(${v>>16},${v>>8&255},${v&255},${a})`}
let iconPx=null; // người xem đang kéo cỡ icon
function taskbar(sc,t){const b=sc.tb;if(!b)return document.createElement('div');const px=(iconPx??b.icon)*.8333,H=36;
  const m=b.material,bg=m.kind==='clear'?'transparent':m.kind==='gradient'?`linear-gradient(90deg,${rgba(m.color,m.opacity)},${rgba(m.color2,m.opacity)})`:rgba(m.color,m.opacity);
  const rim=b.rim.style==='none'?'':`box-shadow:inset 0 1px 0 ${rgba(b.rim.color,b.rim.opacity)}${b.rim.style==='glow'?`,0 0 14px ${rgba(b.rim.color,b.rim.opacity*.6)}`:b.rim.style==='brush'?`,inset 0 -1px 0 ${rgba(b.rim.color,b.rim.opacity*.4)}`:''}${b.rim.style==='notched'?`,inset 3px 0 0 ${rgba(b.rim.color,b.rim.opacity)},inset -3px 0 0 ${rgba(b.rim.color,b.rim.opacity)}`:''};`;
  const r=b.shape==='full'?0:Math.min(18,b.radius||12),fl=b.shape==='full'||b.shape==='rounded';
  const clip=b.shape==='bevel'?'clip-path:polygon(12px 0,calc(100% - 12px) 0,100% 100%,0 100%);border-radius:0;':'';
  const seg=(html,pad=8)=>`<div class="seg" style="padding:0 ${pad}px;background:${TEX[b.texture]?TEX[b.texture]+',':''}${bg};background-blend-mode:${TEX[b.texture]?'overlay':'normal'};border-radius:${b.shape==='rounded'?`${r}px ${r}px 0 0`:r+'px'};${m.kind==='glass'?'backdrop-filter:blur(10px);':''}${rim}${clip}">${html}</div>`;
  const cell=Math.max(px+14,28),ind=b.indicator,start=`<i class="ic" style="width:${cell}px"><svg viewBox="0 0 24 24" width="${px}" height="${px}"><path d="M3 5l8-1v7H3zM12 4l9-1v8h-9zM3 12h8v7l-8-1zM12 12h9v9l-9-1z" fill="${b.ink}"/></svg></i>`;
  const icons=ICON.map((p,i)=>`<i class="ic" style="width:${cell}px"><svg viewBox="0 0 24 24" width="${px}" height="${px}">${p}</svg>${i<4?`<b style="background:${ind.color};${ind.style==='dot'?'width:4px;height:4px;border-radius:4px':ind.style==='underline'?'width:14px;height:2px':ind.style==='bar'?'width:20px;height:3px':`width:16px;height:2px;box-shadow:0 0 8px 1px ${ind.color}`}"></b>`:''}</i>`).join('');
  const tray=`<span class="tray" style="color:${b.ink}"><svg viewBox="0 0 10 6" width="9"><path d="M1 5l4-4 4 4" stroke="currentColor" fill="none" stroke-width="1.4"/></svg><em>${t.H}:${t.M}<br>${t.D}/${t.Mo}/${t.Y}</em></span>`;
  const n=document.createElement('div');n.className='tb'+(fl?' fl':'');n.style.height=H+'px';
  n.innerHTML=b.shape==='islands'?seg(start+icons)+`<u></u>`+seg(tray):b.shape==='triple'?`<div class="lft">${seg(start)}</div>`+seg(icons)+`<u></u>`+seg(tray):fl||b.shape==='bevel'&&0?seg(`<div class="mid">${start+icons}</div>${tray}`,10):seg(start+icons+`<s style="background:${b.ink}"></s>`+tray,10);
  if(b.shape==='islands'||b.shape==='triple')n.classList.add('spl');
  return n}
function render(root,sc,{bare=false}={}){const t=now(),img=`url(img/${sc.n}.jpg)`;root.innerHTML='';
  const bg=document.createElement('div');bg.className='l';bg.style.background=`${img} 0 0/100% 100%`;root.append(bg);
  if(!bare){root.append(layer('back',sc.back||[],t));
    if(sc.fg){const f=document.createElement('div');f.className='l';const m=`url(fg/${sc.n}.webp) 0 0/100% 100%`;f.style.cssText=`background:${img} 0 0/100% 100%;-webkit-mask:${m};mask:${m}`;root.append(f)}
    if(sc.front)root.append(layer('front',sc.front,t));root.append(taskbar(sc,t))}
  return root}
