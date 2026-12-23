# foreground masks for scenes where something must stand in front of the widget
import json,cv2,numpy as np,onnxruntime as o,sys
S={s['n']:s for s in json.load(open('scenes.json'))}
M={'g':o.InferenceSession('work/isnet.onnx'),'a':o.InferenceSession('work/isnet-anime.onnx')}
def run(n,m):
    im=cv2.cvtColor(cv2.imread(S[n]['src']),cv2.COLOR_BGR2RGB); x=cv2.resize(im,(1024,1024)).astype(np.float32)/255
    x=(x-.5) if m=='g' else (x-np.array([.485,.456,.406],np.float32))
    y=M[m].run(None,{M[m].get_inputs()[0].name:x.transpose(2,0,1)[None]})[0][0,0]
    y=(y-y.min())/(y.max()-y.min()+1e-6); return cv2.resize((y*255).astype(np.uint8),(1600,900),interpolation=cv2.INTER_CUBIC)
T={}
for n in '01 02 03 04 05 06 08 09 10 11 13 14 19 21 22 23 26 27 28 29 31 32 34 42 43 44 45 47 48 50'.split():
    for m in 'ga': T[n+m]=run(n,m); cv2.imwrite(f'work/{n}{m}.png',T[n+m])
rows=[]
ks=sorted({k[:2] for k in T})
for i in range(0,len(ks),3):
    r=[]
    for n in ks[i:i+3]:
        im=cv2.resize(cv2.imread(S[n]['src']),(320,180)); cv2.putText(im,n,(5,25),0,.8,(0,255,255),2)
        r+=[im]+[cv2.cvtColor(cv2.resize(T[n+m],(160,90)),cv2.COLOR_GRAY2BGR) for m in 'ga'][:0]
        two=np.vstack([cv2.cvtColor(cv2.resize(T[n+m],(320,90*2//2)),cv2.COLOR_GRAY2BGR) for m in 'ga']); r.append(two)
    while len(r)<6: r.append(np.zeros((180,320,3),np.uint8))
    rows.append(np.hstack(r))
cv2.imwrite('work/masks.jpg',np.vstack(rows))
