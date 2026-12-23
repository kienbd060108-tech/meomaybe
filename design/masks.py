import json,cv2,numpy as np
S={s['n']:s for s in json.load(open('scenes.json'))}
W,H=1600,900
Y,X=np.mgrid[0:H,0:W].astype(np.float32)
I={}
for n,s in S.items():
    im=cv2.resize(cv2.imread(s['src']),(W,H),interpolation=cv2.INTER_AREA)
    if n=='39':
        m=np.zeros((H,W),np.uint8); b,g,r=[c.astype(int) for c in cv2.split(im)]
        m[(r-g>9)&(Y>510)&(Y<600)&(X>640)&(X<945)]=255; m=cv2.dilate(m,np.ones((13,13)))
        im=cv2.inpaint(im,m,7,cv2.INPAINT_TELEA)
    I[n]=im
    cv2.imwrite(f'out/img/{n}.jpg',cv2.resize(cv2.imread(s['src']),(1920,1080)) if n!='39' else im,[1,84])
def net(n,k='g'): return cv2.imread(f'work/{n}{k}.png',0).astype(np.float32)/255
def ch(n): b,g,r=[c.astype(np.float32) for c in cv2.split(I[n])]; return r,g,b,.3*r+.59*g+.11*b
def ss(v,a,b): t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
def box(x0,y0,x1,y1): return ((X>=x0)&(X<=x1)&(Y>=y0)&(Y<=y1)).astype(np.float32)
def big(m,k=5): # drop specks
    b=(m>.5).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(b); keep=np.isin(l,[i for i in range(1,n) if st[i,4]>k]); return m*cv2.dilate(keep.astype(np.uint8),np.ones((3,3)))
def gc(n,rect,it=6):
    m=np.zeros((H,W),np.uint8); cv2.grabCut(I[n],m,rect,np.zeros((1,65)),np.zeros((1,65)),it,cv2.GC_INIT_WITH_RECT)
    return cv2.GaussianBlur(((m==1)|(m==3)).astype(np.float32),(0,0),1)
def sky(n,tol,seeds,blur=1.0): # everything that is not connected sky
    im=cv2.GaussianBlur(I[n],(0,0),1.2); m=np.zeros((H+2,W+2),np.uint8)
    for s in seeds: cv2.floodFill(im,m,s,0,(tol,)*3,(tol,)*3,4|cv2.FLOODFILL_MASK_ONLY|(255<<8))
    m=cv2.morphologyEx(m[1:-1,1:-1],cv2.MORPH_CLOSE,np.ones((5,5))); return cv2.GaussianBlur(1-m/255.,(0,0),blur)
def sky_poly08(b,r):
    m=(ss(b-r,60,90)*(Y<430)>.5).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(m)
    top=[i for i in range(1,n) if st[i,1]<5]; return cv2.GaussianBlur(np.isin(l,top).astype(np.float32),(0,0),.9)
F={}
r,g,b,l=ch('01'); F['01']=np.maximum(net('01'),ss(40-l,0,20)*(Y>738))
F['02']=np.maximum(gc('02',(425,540,205,260))*box(400,530,640,800),ss(Y-(725+X*.09),0,4)*(X<620)); F['02']=np.maximum(F['02'],ss(Y-855,0,6))
F['03']=net('03'); F['04']=net('04','a')
r,g,b,l=ch('05'); F['05']=None
r,g,b,l=ch('06'); F['06']=np.maximum(cv2.GaussianBlur(ss(r-b,-6,12)*box(610,80,1420,640),(0,0),1.2),net('06'))
r,g,b,l=ch('08'); F['08']=1-sky_poly08(b,r)
F['09']=net('09')
r,g,b,l=ch('10'); F['10']=np.maximum(net('10')*(1-ss(r,55,85))*(Y>455),(Y>690)*1.)
F['13']=net('13'); F['14']=net('14')
r,g,b,l=ch('17'); F['17']=1-cv2.GaussianBlur(ss(l,62,92)*box(350,20,1130,450),(0,0),.8)
r,g,b,l=ch('19'); F['19']=big(ss(r-g,22,55)*ss(l,45,80)*box(880,80,1300,560),30)
r,g,b,l=ch('20'); F['20']=1-ss(l,112,142)
r,g,b,l=ch('21'); F['21']=np.maximum(net('21')*(1-ss(l,150,205)),0)
r,g,b,l=ch('22'); F['22']=1-ss(r,150,200)*ss(b,110,160)*box(330,40,1230,310)
r,g,b,l=ch('23'); F['23']=1-ss(b-r,20,45)*(Y<640); F['23']=np.maximum(F['23'],net('23'))
F['28']=net('28')
r,g,b,l=ch('29'); F['29']=np.maximum(ss(118-l,0,22),ss(r-b,-10,25)); F['29']=big(F['29'],250)*(1-box(690,190,1040,640))
r,g,b,l=ch('31'); F['31']=np.maximum(ss(Y-(505-(X-820)*.17),0,10)*(X<1390),ss(Y-520,0,20)*(X>=1390))
F['32']=net('32'); F['34']=net('34','a')
r,g,b,l=ch('38'); F['38']=None
r,g,b,l=ch('39'); F['39']=None
r,g,b,l=ch('42'); top=np.percentile(l,88,axis=1)[:,None]; F['42']=np.maximum(ss(top*.93-l,0,7)*(Y>215)*np.maximum((Y>300)*1.,np.maximum((X<470)*(Y>245)*1.,np.maximum(((X>490)&(X<690)&(Y>300-(100-abs(X-580))*.95))*1.,(X>1480)*(Y>270)*1.))),(Y>428)*1.); F['42']=cv2.GaussianBlur(F['42'],(0,0),.8)
F['44']=np.maximum(net('44'),0)
r,g,b,l=ch('44'); F['44']=np.maximum(F['44'],ss(r-b,20,60)*ss(Y,0,1)*box(0,0,640,280)*(1-ss(Y,230,280))); F['44']=np.maximum(F['44'],ss(r-b,20,60)*box(900,0,1600,330)*(l<235)*(1-ss(Y,230,320)))
F['45']=net('45'); F['48']=net('48'); 
r,g,b,l=ch('48'); F['48']=np.maximum(F['48'],ss(r-b,25,60)*box(0,200,1600,900))
F['47']=None; F['50']=None
r=[]
for n,m in F.items():
    if m is None: continue
    m=np.clip(m,0,1).astype(np.float32); a=(m*255).astype(np.uint8)
    cv2.imwrite(f'out/fg/{n}.webp',cv2.merge([a*0+255,a*0+255,a*0+255,a]),[cv2.IMWRITE_WEBP_QUALITY,70])
    v=I[n]*m[...,None]+np.array([255,0,255])*(1-m[...,None]); v=cv2.resize(v.astype(np.uint8),(480,270),interpolation=cv2.INTER_AREA); cv2.putText(v,n,(8,30),0,1,(0,255,255),2); r.append(v)
while len(r)%4: r.append(r[0]*0)
cv2.imwrite('work/fg.jpg',cv2.vconcat([cv2.hconcat(r[i:i+4]) for i in range(0,len(r),4)]))
