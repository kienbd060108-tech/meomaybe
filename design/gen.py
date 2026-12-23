# gen.py [kind…] : vẽ từng loại × 50 cảnh, đo tràn/đè/tương phản, cắt ảnh nhỏ -> work/t/<kind>.jpg (5x10 ô 360x203), work/kiem.json
import sys,http.server,threading,functools,cv2,json,os,numpy as np
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='/home/claude/mau50/out')); port=srv.server_address[1]; threading.Thread(target=srv.serve_forever,daemon=True).start()
os.makedirs('work/t',exist_ok=True); part=os.environ.get('P','0'); res={}
lum=lambda a:(np.where(a/255<=.04045,a/255/12.92,((a/255+.055)/1.055)**2.4)@np.array([.0722,.7152,.2126]))
JS="""async([n,k])=>{const sc=SC.find(s=>s.n===n);try{view(st,sc,k)}catch(e){return{err:e.stack.slice(0,300)}}
await Promise.all([...new Set([`img/${n}.jpg`,`fg/${n}.webp`])].map(x=>{window._c??={};return _c[x]??=new Promise(r=>{const i=new Image;i.onload=i.onerror=r;i.src=x})}));
const out=[],rects=[];document.querySelectorAll('.wg').forEach(e=>{const s=e.firstElementChild,v=s.viewBox.baseVal,W=v.width+2*v.x,H=v.height+2*v.y;if(/NaN|undefined|Infinity/.test(e.innerHTML))out.push(e.dataset.k+' NaN');
const T=[...s.querySelectorAll('text')].map(t=>{const cs=t,z=+t.getAttribute('font-size');cv.font=`${t.getAttribute('font-weight')} ${z}px ${t.getAttribute('font-family')}`;const m=cv.measureText(t.textContent),a=t.getAttribute('text-anchor'),bb=t.getBBox();const M=s.getCTM&&s.getScreenCTM().inverse().multiply(t.getScreenCTM());const y=+t.getAttribute('y');const p=new DOMPoint(bb.x,y-m.actualBoundingBoxAscent).matrixTransform(M),q=new DOMPoint(bb.x+bb.width,y+m.actualBoundingBoxDescent).matrixTransform(M);const r=t.getBoundingClientRect();rects.push([r.left,r.top,r.right,r.bottom,z,t.textContent,+(t.getAttribute('opacity')||1)]);return[p.x,p.y,q.x,q.y,t.textContent,z]});
const lim=5;for(const t of T){const o=[Math.min(0,t[0]),Math.min(0,t[1]),Math.max(0,t[2]-W),Math.max(0,t[3]-H)];if(o.some(x=>Math.abs(x)>lim))out.push(e.dataset.k+' tràn "'+t[4]+'" '+o.map(Math.round));if(t[5]<(e.dataset.k==='month'?9:11))out.push(e.dataset.k+' chữ nhỏ '+t[5].toFixed(0)+' "'+t[4]+'"')}
for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const a=T[i],b=T[j],w=Math.min(a[2],b[2])-Math.max(a[0],b[0]),h=Math.min(a[3],b[3])-Math.max(a[1],b[1]);if(w>3&&h>3)out.push(e.dataset.k+' đè "'+a[4]+'"/"'+b[4]+'" '+Math.round(w)+'x'+Math.round(h))}});
return{out,rects,m:PL[n].m}}"""
def main():
  with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport=dict(width=1600,height=900)); pg.goto(f'http://127.0.0.1:{port}/dev.html?t=2026-12-24T03:52:18')
    pg.evaluate("async()=>{const f=new Set();for(const p of Object.values(PL)){f.add(p.t.w+' 40px \"'+p.t.f+'\"');f.add(p.t.wt+' 40px \"'+p.t.ft+'\"')}for(const x of f)await document.fonts.load(x,'Thứ năm ắềộ 0123 abc')}")
    kinds=sys.argv[1:] or pg.evaluate('Object.keys(NAMES)'); ids=[f'{i:02d}' for i in range(1,51)]
    def snap():
        return cv2.imdecode(np.frombuffer(pg.screenshot(type='jpeg',quality=90),np.uint8),1)
    for k in kinds: res[k]={}
    sheets={k:np.zeros((2030,1800,3),np.uint8) for k in kinds}
    for i,n in enumerate(ids):
        pg.evaluate(JS,[n,'text']); pg.evaluate("document.querySelectorAll('.wg').forEach(e=>e.remove())"); bg=snap()
        for k in kinds:
            r=pg.evaluate(JS,[n,k])
            if 'err' in r: res[k][n]=[r['err']]; continue
            im=snap(); o=r['out']
            for x0,y0,x1,y1,z,s,op in r['rects']:
                x0,y0,x1,y1=[int(v) for v in(max(0,x0),max(0,y0),min(1600,x1),min(900,y1))]
                if x1-x0<4 or y1-y0<4: o.append('ngoài màn'); continue
                A=im[y0:y1,x0:x1].reshape(-1,3).astype(np.float32); B=bg[y0:y1,x0:x1].reshape(-1,3).astype(np.float32)
                d=np.abs(A-B).sum(1); q=d>=max(np.percentile(d,92),20)
                if q.sum()<4: o.append(f'chìm "{s}"'); continue
                a,c=np.median(lum(A[q])),np.median(lum(B)); cr=(max(a,c)+.05)/(min(a,c)+.05)
                if cr<(1.9 if op<1 else 2.6): o.append(f'mờ {cr:.1f} "{s}"')
            if o: res[k][n]=o
            m=r['m']; q=m.get('q'); 
            if q: X=[c[0] for c in q];Y=[c[1] for c in q];bx=(min(X),min(Y),max(X),max(Y))
            else: x,y,w,h=m['b'];bx=(x,y,x+w,y+h)
            if k in('clock','desk'): bx=(0,0,1600,900)
            w=min(1600,max((bx[2]-bx[0])*1.35,(bx[3]-bx[1])*1.35*16/9,380)); h=w*9/16; cx=min(max((bx[0]+bx[2])/2,w/2),1600-w/2); cy=min(max((bx[1]+bx[3])/2,h/2),900-h/2)
            c=im[max(0,round(cy-h/2)):round(cy+h/2),max(0,round(cx-w/2)):round(cx+w/2)]
            yy,xx=i//5*203,i%5*360; sheets[k][yy:yy+203,xx:xx+360]=cv2.resize(c,(360,203),interpolation=cv2.INTER_AREA)
    b.close()
  for k in kinds: cv2.imwrite(f'work/t/{k}.jpg',sheets[k],[1,84])
  json.dump(res,open(f'work/kiem{part}.json','w'),ensure_ascii=False)
main()
