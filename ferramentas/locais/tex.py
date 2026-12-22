from scenes import *
import cv2
os.makedirs(OUT+'t',exist_ok=True);done=set();T=0;info={}
for m,(f,_,ro,me,mu,ns) in MAT.items():
    info[m]=[f.lower(),ro,me,mu,ns]
    if f in done: continue
    done.add(f);d=A+f+'/';g=lambda k:next((d+x for x in os.listdir(d) if k in x),None);c=cv2.imread(g('Color')).astype(np.float32);a=g('AmbientOcclusion')
    if a and f!='Asphalt031': c*=(cv2.imread(a).astype(np.float32)/255)**.8
    if f=='Facade018A':
        c=cv2.resize(c,(1024,1024))
    big=(1024,1024) if c.shape[0]==c.shape[1] else (c.shape[1],c.shape[0]);n=cv2.imread(g('NormalGL'))
    cv2.imwrite(OUT+f't/{f.lower()}.jpg',np.clip(cv2.resize(c,big),0,255).astype(np.uint8),[1,80]);cv2.imwrite(OUT+f't/{f.lower()}-n.jpg',cv2.resize(n,(big[0]//2,big[1]//2),interpolation=cv2.INTER_AREA),[1,86])
# janelas acesas para a fachada
import glob
im=cv2.imread(OUT+'t/facade018a.jpg').astype(np.float32);print('fachada',im.shape)
json.dump(info,open('mat.json','w'));print(json.dumps(info,separators=(',',':')));print(sum(os.path.getsize(x) for x in glob.glob(OUT+'t/*'))//1024,'kb')
