import numpy as np, struct, json, sys, subprocess, math, os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
AQUI=os.path.dirname(os.path.abspath(__file__)); T=os.path.join(AQUI,'../../locais/t/') if os.path.isdir(os.path.join(AQUI,'../../locais/t')) else '/home/claude/arena-ar/locais/t/'; OUT=os.environ.get('SAI','/tmp/locais')+'/'; os.makedirs(OUT,exist_ok=True)
FB='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
# Placas em inglês, para a versão do portal: python3 scenes.py placas-en grava sinais-en.png e neon-en.jpg, com as peças nos mesmos lugares
EN={'SETOR 04':'SECTOR 04','SAÍDA':'EXIT','CARGA PESADA':'HEAVY LOAD','PARE':'STOP','KARAOKÊ':'KARAOKE','LÁMEN 24H':'RAMEN 24H','CLUBE 9':'CLUB 9','FARMÁCIA':'PHARMACY','JOGOS':'GAMES','ABERTO':'OPEN','NOVA LUZ':'NEW DAY','FRÁGIL':'FRAGILE','SHOW NO CAIS':'LIVE AT THE DOCK','SÁBADO 21H':'SATURDAY 9 PM','FEIRA DA LUA':'MOON MARKET','TODA SEXTA':'EVERY FRIDAY','PROCURA-SE GATO':'LOST CAT','RECOMPENSA':'REWARD','PERIGO':'DANGER','NORTE 27':'NORTH 27','DOCA 3':'DOCK 3'}
LING=''
PORTAL=bool(os.environ.get('PORTAL')) # peças que só a versão do portal tem
def tt(t): return EN.get(t,t) if LING else t
def font(n,cond=False):
    return ImageFont.truetype(FB.replace('Sans-','SansCondensed-') if cond else FB,n)
# material: pasta, metros por repetição (largura, altura), rugosidade, metal, multiplicador de cor, força do relevo
MAT={
 'piso':('Concrete036',(3.2,3.2),.62,0,1,1),'pisog':('Concrete036',(4,4),.42,0,.62,.6),'tijolo':('Bricks097',(2.6,1.3),.9,0,.9,1.3),'tijolo2':('Bricks085',(2.6,1.3),.9,0,.7,1.2),
 'chapa':('CorrugatedSteel005',(2.4,2.4),.5,.35,.9,1),'ripa':('CorrugatedSteel009',(3,1.5),.5,.35,1.25,1.6),'ripav':('CorrugatedSteel009',(1.5,3),.5,.35,1.25,1.6),
 'metal':('MetalPlates008',(3,3),.45,.5,.8,1),'metale':('MetalPlates004',(2,2),.5,.5,1,1),'reboco':('Plaster007',(3,3),.92,0,.85,1),'reboco2':('PaintedPlaster006',(3,3),.92,0,.7,1),
 'concreto':('Concrete034',(3.6,1.8),.85,0,.85,1),'madeira':('Planks039',(1.3,.65),.85,0,.85,1.2),'liso':('PaintedPlaster017',(2.4,1.2),.6,0,1,.5),'tinta':('PaintedPlaster017',(2.4,1.2),.7,0,1,.6),'lona':('PaintedPlaster017',(2.4,1.2),.82,0,1,.9),
 'asfalto':('Asphalt031',(3,3),.55,0,.55,1),'pedra':('PavingStones150',(3.4,1.7),.7,0,.75,1.3),'fachada':('Facade018A',(9,9),.6,0,.75,1)}
_avg={}
def avg(m):
    if m not in _avg:
        im=Image.open(T+MAT[m][0].lower()+'.jpg').convert('RGB').resize((1,1),Image.BOX);_avg[m]=(np.array(im.getpixel((0,0)))/255.)**2.2*MAT[m][4]
    return _avg[m]
class Scene:
    def __init__(s,name,dens=11): s.n=name;s.p=[];s.d=dens;s.B=[];s.dec=[];s.rng=random.Random(7)
    def box(s,c,sz,m,ry=0,tint=(1,1,1),em=None,solid=False,nohit=False,skip='',uv=None,off=None):
        s.p.append(dict(t=0,c=c,h=[v/2 for v in sz],ry=ry,m=m,tint=tint,em=em,nohit=nohit,skip=skip,uv=uv,off=off or (s.rng.random()*3,0)))
        if solid:
            ca,sa=abs(math.cos(ry)),abs(math.sin(ry));w=(sz[0]*ca+sz[2]*sa)/2;d=(sz[0]*sa+sz[2]*ca)/2;s.B.append([round(v,3) for v in(c[0]-w,c[1]-sz[1]/2,c[2]-d,c[0]+w,c[1]+sz[1]/2,c[2]+d)])
    def on(s,x,z,y0,sz,m,**k): s.box([x,y0+sz[1]/2,z],sz,m,**k)
    def cyl(s,c,r,L,ax,m,tint=(1,1,1),em=None,solid=False,skip='',seg=16):
        h=[r,r,r];h['xyz'.index(ax)]=L/2;s.p.append(dict(t={'y':1,'x':2,'z':3}[ax],c=c,h=h,ry=0,m=m,tint=tint,em=em,nohit=False,skip=skip,uv=None,off=(s.rng.random(),0),seg=seg))
        if solid: s.B.append([round(v,3) for v in(c[0]-r*.9,c[1]-L/2,c[2]-r*.9,c[0]+r*.9,c[1]+L/2,c[2]+r*.9)])
    # peças prontas
    def caixote(s,x,z,y=0,a=1.0,ry=0,solid=True):
        b=s.rng.uniform(.8,1.1);t=(b*.82,b*.84,b*.95);s.on(x,z,y,(a*.94,a*.94,a*.94),'madeira',ry=ry,tint=(t[0]*.72,t[1]*.76,t[2]*.86),solid=solid)
        e=.09*a
        for i in(-1,1):
            for j in(-1,1):
                X,Z=i*(a-e)/2,j*(a-e)/2;c,q=math.cos(ry),math.sin(ry);s.on(x+X*c+Z*q,z-X*q+Z*c,y,(e,a,e),'madeira',ry=ry,tint=t)
            X,Z=0,i*(a-e*.8)/2;c,q=math.cos(ry),math.sin(ry)
            for yy in(y,y+a-e):
                s.on(x+Z*q,z+Z*c,yy,(a-2*e,e,e*.8),'madeira',ry=ry,tint=t);s.on(x+Z*c,z-Z*q,yy,(e*.8,e,a-2*e),'madeira',ry=ry,tint=t)
    def tambor(s,x,z,cor=(.16,.3,.5),y=0):
        s.cyl([x,y+.44,z],.29,.88,'y','liso',tint=cor,solid=True)
        for yy in(.02,.3,.59,.86): s.cyl([x,y+yy,z],.303,.03,'y','liso',tint=tuple(v*.8 for v in cor),skip='tb' if yy in(.3,.59) else '')
    def palete(s,x,z,y=0,ry=0):
        c,q=math.cos(ry),math.sin(ry)
        for i in range(5): X=(i-2)*.24;s.on(x+X*c,z-X*q,y+.1,(.19,.03,1.0),'madeira',ry=ry)
        for Z in(-.42,0,.42): s.on(x+Z*q,z+Z*c,y,(1.15,.1,.1),'madeira',ry=ry,tint=(.8,.8,.8))
    def container(s,x,z,ry=0,cor=(.5,.13,.09),L=6.0):
        W,H=2.4,2.55;rot=abs(math.sin(ry))>.5;sx,sz=(W,L) if rot else (L,W);s.on(x,z,.06,(sx-.12,H-.12,sz-.12),'ripav',tint=cor,solid=True)
        f=tuple(v*.75 for v in cor)
        for i in(-1,1):
            for j in(-1,1): s.on(x+i*(sx-.12)/2,z+j*(sz-.12)/2,0,(.16,H,.16),'liso',tint=f)
            for y in(0,H-.14): s.on(x,z+i*(sz-.1)/2,y,(sx-.2,.14,.13),'liso',tint=f);s.on(x+i*(sx-.1)/2,z,y,(.13,.14,sz-.2),'liso',tint=f)
            # portas: barras de trava
            for k in(-.75,-.3,.3,.75):
                if rot: s.cyl([x+k,H/2,z+i*(sz/2+.0)],.022,H-.35,'y','liso',tint=(.6,.6,.62),seg=8)
                else: s.cyl([x+i*(sx/2+.0),H/2,z+k],.022,H-.35,'y','liso',tint=(.6,.6,.62),seg=8)
    def barreira(s,x,z,ry=0,L=1.9):
        s.p.append(dict(t=0,c=[x,.44,z],h=[L/2,.44,.31],ry=ry,m='concreto',tint=(1,1,.96),em=None,nohit=True,skip='',uv=None,off=(s.rng.random()*3,0),perf=[(.31,0),(.31,.09),(.17,.34),(.09,.86),(.06,.88)]))
        for w,y0,y1 in((.29,0,.09),(.21,.09,.22),(.15,.22,.34),(.1,.34,.62),(.07,.62,.86)): s.p.append(dict(t=0,c=[x,(y0+y1)/2,z],h=[L/2-.02,(y1-y0)/2,w],ry=ry,m='somb',tint=(1,1,1),em=None,nohit=False,skip='',uv=None,off=(0,0)))
        ca,sa=abs(math.cos(ry)),abs(math.sin(ry));w=(L*ca+.5*sa)/2;d=(L*sa+.5*ca)/2;s.B.append([round(v,3) for v in(x-w,0,z-d,x+w,.88,z+d)])
    def decal(s,k,c,w,h,face='y',ry=0): s.dec.append(dict(k=k,c=c,w=w,h=h,f=face,ry=ry))
    # ---- peças altas do portal: sem elas, na rua ninguém chega escondido
    def quiosque(s,x,z,ry=0,cor=(.1,.3,.28),L=2.3,P=1.5,H=2.25):
        c,q=math.cos(ry),math.sin(ry);g=lambda a,b:(x+a*c+b*q,z-a*q+b*c)
        s.on(x,z,.1,(L,H-.1,P),'reboco2',ry=ry,tint=tuple(v*2.4 for v in cor),solid=True);s.on(x,z,0,(L+.1,.1,P+.1),'concreto',ry=ry);s.on(x,z,H,(L+.5,.09,P+.5),'liso',ry=ry,tint=tuple(v*.55 for v in cor));s.on(x,z,H+.09,(L+.3,.06,P+.3),'metal',ry=ry)
        X,Z=g(0,P/2+.02);s.on(X,Z,.95,(L*.82,1.1,.05),'ripa',ry=ry,tint=(.62,.64,.66));X,Z=g(0,P/2+.1);s.on(X,Z,.88,(L*.88,.06,.24),'liso',ry=ry,tint=(.5,.5,.52))
        X,Z=g(0,P/2+.06);s.on(X,Z,2.07,(L*.9,.16,.1),'liso',ry=ry,tint=(.78,.52,.05))
        X,Z=g(0,P/2+.16);s.on(X,Z,2.16,(L*.7,.03,.05),'luz',ry=ry,em=(34,22,11))
        for k in(-1,1): X,Z=g(k*(L/2-.03),P/2-.03);s.on(X,Z,0,(.1,H,.1),'liso',ry=ry,tint=tuple(v*.6 for v in cor))
    def planta(s,x,z,h=.6,k='erva'):
        for a,f in((0,'z'),(0,'n'),(0,'x'),(0,'w')): s.decal(k,[x,h/2,z],h*1.05,h,f)
    def cabos(s,x,y,z,L,f='z'):
        g={'z':'n','x':'w'}[f];[s.decal('cabos',[x,y,z],L,L*.16,q) for q in(f,g)]
    def vitrine(s,x,z,L,sem):
        # prateleiras e mercadoria em contraluz: sem elas, a vitrine era um retângulo de cor chapada
        r=random.Random(sem*7+3)
        for y in(.95,1.42,1.86): s.box([x,y,z],(.07,.035,L*.97),'liso',tint=(.09,.09,.1))
        for y,h in((.66,.26),(.97,.4),(1.44,.36)):
            a=-L*.46
            while a<L*.45:
                w=r.uniform(.07,.2);k=r.uniform(.35,1)*h
                if r.random()<.78: (s.cyl([x,y+k/2+.005,z+a+w/2],min(.05,w/2),k,'y','liso',tint=tuple(r.uniform(.05,.4) for _ in range(3)),seg=8) if r.random()<.5 else s.box([x,y+k/2+.005,z+a+w/2],(.07,k,w),'liso',tint=tuple(r.uniform(.05,.4) for _ in range(3))))
                a+=w+r.uniform(.01,.09)
        s.box([x,.64,z],(.07,.03,L*.97),'liso',tint=(.09,.09,.1))
    def fragil(s,x,z,a,ry=0,f='z',w=.5):
        # na face da caixa, acompanhando o giro dela
        n={'z':(0,1),'n':(0,-1),'x':(1,0),'w':(-1,0)}[f];c,q=math.cos(ry),math.sin(ry);d=a*.47+.004;s.decal('fragil',[x+(n[0]*c+n[1]*q)*d,a*.5,z+(-n[0]*q+n[1]*c)*d],w,w*.67,f,ry)
    def caixinha(s,x,z,a=.42,ry=0,y=0): s.on(x,z,y,(a,a*.7,a*.8),'madeira',ry=ry,tint=(.95,.78,.6))
    def lona(s,x,z,ry=0,L=2.0,H=2.05,cor=(.16,.26,.4)):
        # andaime coberto: canos e lona em gomos, para pegar luz em ângulos diferentes
        c,q=math.cos(ry),math.sin(ry);g=lambda a,b:(x+a*c+b*q,z-a*q+b*c);n=max(6,int(L/.13))
        for i in range(n):
            a=(i+.5)/n*L-L/2;X,Z=g(a,.05+.02*math.sin(i*.9));s.on(X,Z,.1+.05*math.sin(i*.8),(L/n*1.16,H-.18,.02),'lona',ry=ry+(.42 if i%2 else -.36)+.12*math.sin(i*1.3),tint=tuple(v*(.94+.05*(i%3)) for v in cor))
        for a in(-L/2,L/2):
            for b in(-.3,.0): X,Z=g(a,b);s.cyl([X,H/2,Z],.024,H+.1,'y','liso',tint=(.55,.5,.42),seg=8)
            X,Z=g(a,-.15);s.on(X,Z,.02,(.07,.05,.5),'liso',ry=ry,tint=(.4,.36,.3))
        X,Z=g(0,-.01);s.on(X,Z,H-.03,(L+.1,.05,.05),'liso',ry=ry,tint=(.55,.5,.42));s.on(X,Z,.5,(L,.04,.04),'liso',ry=ry,tint=(.55,.5,.42))
        ca,sa=abs(c),abs(q);w,d=(L*ca+.4*sa)/2,(L*sa+.4*ca)/2;s.B.append([round(v,3) for v in(x-w,0,z-d,x+w,H,z+d)])
# ----- atlas de sinalização
DK={}
# Pinturas e papéis que só o portal tem, na metade de baixo do atlas. Nomes e cartazes são inventados
def espalha(a):
    # cor sob a transparência: sem isto, a borda de folha e papel fica preta
    import cv2
    b=a[1024:];al=b[...,3:]/255.;c=b[...,:3]*al;w=al.copy()
    for r in(3,9,27):
        f=lambda m:cv2.blur(m.astype(np.float32),(2*r+1,2*r+1)).reshape(m.shape)
        cb,wb=f(c),f(w);v=w<.004;c=np.where(v,cb,c);w=np.where(v,wb,w)
    b[...,:3]=np.where(al>.9,b[...,:3],c/np.maximum(w,1e-5)).clip(0,255)
def atlas_portal(put0,S,tx):
    R=random.Random(11);CR=(238,232,216)
    def put(k,x,y,w,h,fn):
        # fn desenha; se devolver outra imagem, ela entra misturada por cima, só onde já há papel (ou sozinha, se não houver nada)
        def faz(g,W,H):
            o=fn(g,W,H)
            if isinstance(o,Image.Image):
                t=g._image;a=np.array(t);tem=a[...,3].max()>0;t.alpha_composite(o)
                if tem: b=np.array(t);b[...,3]=a[...,3];t.paste(Image.fromarray(b),(0,0))
        put0(k,x,y,w,h,faz)
    def soma(w,h,bolas,cor,forca):
        y,x=np.mgrid[0:int(h),0:int(w)];t=np.ones((int(h),int(w)))
        for cx,cy,rx,ry in bolas: t*=1-forca*np.clip(1.15-((x-cx)/rx)**2-((y-cy)/ry)**2,0,1)
        o=np.zeros((int(h),int(w),4),np.uint8);o[...,:3]=cor;o[...,3]=(1-t)*255;return Image.fromarray(o)
    def cabe(t,w,z):
        while z>8 and font(z,True).getlength(t)>w: z-=2
        return font(z,True)
    def rasga(g,w,h,cor,m=5):
        p=[]
        for i in range(24): p.append((i/24*w,R.uniform(0,m)))
        for i in range(24): p.append((w-R.uniform(0,m),i/24*h))
        for i in range(24): p.append((w-i/24*w,h-R.uniform(0,m*(3 if R.random()<.15 else 1))))
        for i in range(24): p.append((R.uniform(0,m),h-i/24*h))
        g.polygon(p,fill=cor)
    def velho(g,w,h):
        for _ in range(3): y=R.uniform(.1,.9)*h;g.line((4,y,w-4,y+R.uniform(-6,6)),fill=(228,222,206,255),width=1)
        return soma(w,h,[(R.uniform(0,w),R.choice((R.uniform(0,h),h)),r,r*R.uniform(.7,1.5)) for r in[R.uniform(8,46) for _ in range(16)]],(66,48,28),.2)
    def show(g,w,h):
        rasga(g,w,h,(22,58,74,255));g.ellipse((w*.2,h*.2,w*.8,h*.2+w*.6),fill=(240,120,44,255))
        for i in range(6): y=h*.5+i*13;g.line([(x,y+5*math.sin(x/15+i)) for x in range(8,int(w)-8,6)],fill=(22,58,74,255) if i<3 else (70,150,160,255),width=6)
        t=tt('SHOW NO CAIS').split();m=(len(t)+1)//2;ls=[' '.join(t[:m]),' '.join(t[m:])]
        for i,q in enumerate(ls): g.text((w/2,h*(.74+.105*i)),q,font=cabe(q,w*.88,46),fill=CR+(255,),anchor='mm')
        g.text((w/2,h*.945),tt('SÁBADO 21H'),font=font(19,True),fill=(240,160,60,255),anchor='mm');return velho(g,w,h)
    def feira(g,w,h):
        rasga(g,w,h,(226,196,120,255));g.ellipse((w*.24,h*.1,w*.76,h*.1+w*.52),fill=(120,26,62,255));g.ellipse((w*.36,h*.07,w*.84,h*.07+w*.48),fill=(226,196,120,255))
        t=tt('FEIRA DA LUA').split();m=(len(t)+1)//2
        for i,q in enumerate([' '.join(t[:m]),' '.join(t[m:])]): g.text((w/2,h*(.6+.14*i)),q,font=cabe(q,w*.86,58),fill=(120,26,62,255),anchor='mm')
        g.text((w/2,h*.9),tt('TODA SEXTA'),font=font(22,True),fill=(40,30,30,255),anchor='mm');return velho(g,w,h)
    def gato(g,w,h):
        rasga(g,w,h,(222,218,206,255));K=(34,32,32,255);g.text((w/2,h*.1),tt('PROCURA-SE GATO'),font=cabe(tt('PROCURA-SE GATO'),w*.86,30),fill=K,anchor='mm');g.rectangle((w*.16,h*.2,w*.84,h*.72),fill=(168,164,154,255))
        cx,cy=w/2,h*.46;g.ellipse((cx-34,cy-28,cx+34,cy+30),fill=K);g.polygon([(cx-33,cy-8),(cx-30,cy-48),(cx-6,cy-26)],fill=K);g.polygon([(cx+33,cy-8),(cx+30,cy-48),(cx+6,cy-26)],fill=K)
        for k in(-1,1): g.ellipse((cx+k*14-7,cy-8,cx+k*14+7,cy+4),fill=(214,190,70,255));g.ellipse((cx+k*14-2,cy-7,cx+k*14+2,cy+3),fill=K)
        g.text((w/2,h*.82),tt('RECOMPENSA'),font=font(23,True),fill=(150,30,24,255),anchor='mm');[g.line((w*(.1+.1*i),h*.89,w*(.1+.1*i),h*.99),fill=(90,90,90,255)) for i in range(9)];return velho(g,w,h)
    put('cartaz1',4,1030,230,330,show);put('cartaz2',240,1030,230,330,feira);put('cartaz3',476,1030,200,286,gato)
    def papel(g,w,h):
        c=R.uniform(0,6);p=[(w/2+math.cos(c+i/9*6.283)*w*R.uniform(.34,.47),h/2+math.sin(c+i/9*6.283)*h*R.uniform(.34,.47)) for i in range(9)];g.polygon(p,fill=(212,206,188,255))
        for i in range(0,9,2): g.polygon([p[i],p[i-1],(w/2+R.uniform(-9,9),h/2+R.uniform(-9,9))],fill=(182,176,160,255))
        for i in range(7): y=h*(.3+i*.06);g.line((w*.34,y,w*.64,y+3),fill=(120,116,108,200),width=2)
    put('papel1',684,1030,160,160,papel);put('papel2',850,1030,160,160,papel)
    def folhas(g,w,h):
        for _ in range(46): x,y,a,l=R.gauss(w/2,w*.2),R.gauss(h/2,h*.2),R.uniform(0,6.28),R.uniform(7,15);c,q=math.cos(a)*l,math.sin(a)*l;k=R.choice([(120,74,30),(146,98,40),(92,70,34),(104,46,24)]);g.polygon([(x-c,y-q),(x+q*.4,y-c*.4),(x+c,y+q),(x-q*.4,y+c*.4)],fill=k+(255,));g.line((x-c,y-q,x+c,y+q),fill=(60,40,20,255))
    put('folhas',684,1196,326,160,folhas)
    def estencil(t,z,c): return lambda g,w,h:[g.text((w/2,h/2),tt(t),font=cabe(tt(t),w*.96,z),fill=c,anchor='mm'),[g.rectangle((x,0,x+4,h),fill=(0,0,0,0)) for x in range(30,int(w),62)]]
    put('norte',4,1370,470,120,estencil('NORTE 27',118,CR+(235,)));put('doca',480,1370,290,120,estencil('DOCA 3',110,CR+(235,)))
    def frag(g,w,h):
        K=(30,24,18,225)
        for x in(w*.22,w*.5): g.polygon([(x,8),(x+24,42),(x+9,42),(x+9,86),(x-9,86),(x-9,42),(x-24,42)],fill=K)
        g.polygon([(w*.7,10),(w*.92,10),(w*.85,46),(w*.77,46)],fill=K);g.rectangle((w*.8,46,w*.82,76),fill=K);g.rectangle((w*.73,76,w*.89,84),fill=K);g.rectangle((8,92,w-8,95),fill=K);g.text((w/2,h*.79),tt('FRÁGIL'),font=font(50,True),fill=K,anchor='mm')
    put('fragil',776,1370,240,160,frag)
    def ferr(g,w,h): return soma(w,h,[(w*.5+R.gauss(0,w*.18),0,R.uniform(3,10),R.uniform(.25,.95)*h) for _ in range(26)],(74,50,30),.27)
    put('ferrugem',4,1500,200,300,ferr)
    def mofo(g,w,h): return soma(w,h,[(R.gauss(w/2,w*.16),R.gauss(h/2,h*.16),r,r) for r in[R.uniform(3,20) for _ in range(170)]],(24,30,22),.13)
    put('mofo',210,1500,240,240,mofo)
    def erva(g,w,h):
        for i in range(34):
            x0=w/2+R.gauss(0,w*.07);a=R.gauss(0,.55);l=R.uniform(.45,.97)*h;k=R.uniform(.55,1.15);c=(int(66*k),int(98*k),int(34*k),255);p=[(x0+math.sin(a*t)*l*t*.9,h-2-l*t*math.cos(a*t*.9)) for t in[j/9 for j in range(10)]]
            for j in range(9): g.line((p[j],p[j+1]),fill=c,width=max(1,int(7*(1-j/9))))
            if i%4==0:
                for j in range(3,9): x,y=p[j];g.ellipse((x-6,y-3,x+6,y+4),fill=(int(88*k),int(122*k),int(40*k),255))
    put('erva',456,1540,240,240,erva)
    def hera(g,w,h):
        for i in range(15):
            x=w*(.08+.84*i/14);l=R.uniform(.3,.98)*h*(1-.3*abs(i/7-1));y=0
            while y<l:
                x+=R.gauss(0,2.6);r=R.uniform(6,11)*(1-.35*y/h);k=R.uniform(.55,1.2);g.line((x,y,x+1,y+9),fill=(50,44,26,255),width=2);q=R.choice((-1,1))*r;g.polygon([(x,y-r*.5),(x+q*.9,y-r*.3),(x+q*1.3,y+r*.4),(x+q*.3,y+r)],fill=(int(48*k),int(86*k),int(36*k),255));y+=6.5
    put('hera',702,1536,310,300,hera)
    def graf(g,w,h):
        F=font(132,True);x=14
        for ch,dy in zip('ONÇA',(6,-4,5,-3)): g.text((x,h*.47+dy),ch,font=F,fill=(250,120,40,240),anchor='lm',stroke_width=11,stroke_fill=(20,20,26,240));g.text((x-3,h*.47+dy-4),ch,font=F,fill=(255,196,70,240),anchor='lm',stroke_width=1,stroke_fill=(255,220,120,240));x+=F.getlength(ch)+6
        for _ in range(7): X=R.uniform(.05,.85)*w;g.line((X,h*.72,X,h*R.uniform(.82,.99)),fill=(20,20,26,230),width=4)
    put('graf',4,1806,430,180,graf)
    def cabos(g,w,h):
        for k,(q,e) in enumerate(((.5,5),(.72,4),(.92,4))): g.line([(x,4+(h-10)*q*(1-(2*x/w-1)**2)) for x in range(0,int(w)+1,8)],fill=(16,16,18,255),width=e)
    put('cabos',440,1850,580,120,cabos)
    put('perigo',4,1992,330,50,lambda g,w,h:(g.rectangle((0,0,w,h),fill=(214,160,24,255)),g.text((w/2,h/2),tt('PERIGO'),font=font(40,True),fill=(22,22,22,255),anchor='mm')))
def atlas_dec():
    AH=2048 if PORTAL else 1024;im=Image.new('RGBA',(1024,AH),(0,0,0,0));d=ImageDraw.Draw(im);S=random.Random(3)
    def put(k,x,y,w,h,fn): t=Image.new('RGBA',(w,h),(0,0,0,0));fn(ImageDraw.Draw(t),w,h);im.paste(t,(x,y));DK[k]=(x/1024,1-(y+h)/AH,(x+w)/1024,1-y/AH)
    def haz(g,w,h):
        g.rectangle((0,0,w,h),fill=(214,160,24,255))
        for i in range(-h,w,64): g.polygon([(i,h),(i+32,h),(i+32+h,0),(i+h,0)],fill=(22,22,22,255))
    put('faixa',0,0,1024,64,haz);put('linha',0,72,512,40,lambda g,w,h:g.rectangle((0,0,w,h),fill=(225,222,210,255)));put('linhaa',520,72,504,40,lambda g,w,h:g.rectangle((0,0,w,h),fill=(222,170,40,255)))
    def tx(t,sz,c): return lambda g,w,h:g.text((w/2,h/2),tt(t),font=font(sz if len(tt(t))<9 else min(sz,104),True),fill=c,anchor='mm')
    W=(228,226,216,255)
    for i,(k,t) in enumerate([('A1','A1'),('B2','B2'),('C3','C3'),('n7','07')]): put(k,i*200,120,192,160,tx(t,130,W))
    put('setor',0,290,640,140,tx('SETOR 04',118,W));put('saida',648,290,376,140,lambda g,w,h:(g.rounded_rectangle((0,0,w-1,h-1),14,fill=(12,120,70,255)),g.text((w/2,h/2),tt('SAÍDA'),font=font(84,True),fill=(235,255,240,255),anchor='mm')))
    def seta(g,w,h): g.polygon([(w/2,0),(w,h*.4),(w*.64,h*.4),(w*.64,h),(w*.36,h),(w*.36,h*.4),(0,h*.4)],fill=W)
    put('seta',0,440,160,320,seta);put('carga',170,440,470,120,tx('CARGA PESADA',58,(20,20,20,235)));put('pare',650,440,300,120,tx('PARE',104,W))
    def oleo(g,w,h):
        for i in range(60): x,y,r=S.gauss(w/2,w*.13),S.gauss(h/2,h*.13),S.uniform(8,46);g.ellipse((x-r,y-r,x+r,y+r),fill=(18,16,14,46))
    put('oleo',170,570,300,300,oleo)
    def rach(g,w,h):
        for k in range(5):
            x,y=w/2,h/2;a=S.uniform(0,6.28)
            for i in range(26): X=x+math.cos(a)*10;Y=y+math.sin(a)*10;g.line((x,y,X,Y),fill=(22,21,20,210),width=3 if i<9 else 2);x,y=X,Y;a+=S.uniform(-.7,.7)
    put('racha',480,570,300,300,rach)
    if PORTAL: atlas_portal(put,S,tx)
    # desgaste: tinta velha
    a=np.array(im).astype(np.float32);rg=np.random.RandomState(5);n=np.array(Image.fromarray((rg.rand(256,256)*255).astype(np.uint8)).resize((1024,1024),Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.6))).astype(np.float32);m=np.clip((n-92)/26,0,1);m[430:,160:800]=1;m=np.concatenate([m,np.ones((AH-1024,1024),np.float32)]);a[...,3]*=.25+.75*m;a[...,3]*=.93
    if PORTAL: espalha(a)
    # cor espalhada sob a transparência, para não criar borda preta
    Image.fromarray(a.astype(np.uint8)).save(OUT+'sinais'+LING+('.webp' if PORTAL else '.png'),**(dict(quality=88,method=6,exact=True) if PORTAL else dict(optimize=False)))
NK={}
def atlas_neon():
    im=Image.new('RGB',(1024,1024),(0,0,0))
    items=[('hotel','HOTEL',(255,60,150),0,0,200,820,1),('bar','BAR',(255,120,30),210,0,200,520,1),('karaoke','KARAOKÊ',(60,230,255),420,0,600,170,0),('lamen','LÁMEN 24H',(255,70,60),420,180,600,160,0),('clube','CLUBE 9',(190,80,255),420,350,600,170,0),('farma','FARMÁCIA',(80,255,140),420,530,600,150,0),('jogos','JOGOS',(255,210,60),420,690,420,150,0),('aberto','ABERTO',(255,60,60),420,850,360,130,0),('seta','»»»',(255,90,170),800,850,220,130,0),('kvart','NOVA LUZ',(90,160,255),210,530,200,300,2)]
    for k,t,c,x,y,w,h,v in items:
        t=tt(t)
        big=Image.new('L',(w,h),0);g=ImageDraw.Draw(big)
        if v==1:
            n=len(t);fs=int(min(w*.62,h/n*.8));[g.text((w/2,(i+.5)*h/n),ch,font=font(fs,True),fill=255,anchor='mm',stroke_width=0) for i,ch in enumerate(t)]
        elif v==2: [g.text((w/2,h*(.3+.4*i)),q,font=font(52,True),fill=255,anchor='mm') for i,q in enumerate(t.split())]
        else:
            fs=h
            while font(fs,True).getlength(t)>w*.84 or fs>h*.62: fs-=2
            g.text((w/2,h/2),t,font=font(fs,True),fill=255,anchor='mm')
        core=big.filter(ImageFilter.MinFilter(5)) if v==0 and h>=150 else big;edge=np.clip(np.array(big,np.float32)-np.array(big.filter(ImageFilter.MinFilter(9)),np.float32),0,255)/255
        bx=Image.new('L',(w,h),0);ImageDraw.Draw(bx).rounded_rectangle((10,10,w-11,h-11),18,outline=255,width=6);e=np.maximum(edge,np.array(bx,np.float32)/255*.8)
        E=Image.fromarray((e*255).astype(np.uint8));gl=np.array(E.filter(ImageFilter.GaussianBlur(9)),np.float32)/255*1.5+np.array(E.filter(ImageFilter.GaussianBlur(3)),np.float32)/255*.7
        C=np.array(c,np.float32)/255;o=np.clip(gl[...,None]*C+e[...,None]*(C*.35+.65),0,1);im.paste(Image.fromarray((o*255).astype(np.uint8)),(x,y));NK[k]=(x/1024,1-(y+h)/1024,(x+w)/1024,1-y/1024,[v/255 for v in c],w/h)
    im.save(OUT+'neon'+LING+'.jpg',quality=88)
AX={'x':0,'y':1,'z':2}
def faces(q):
    # devolve (origem, du, dv, normal, largura, altura) por face
    hx,hy,hz=q['h'];c,s=math.cos(q['ry']),math.sin(q['ry']);R=np.array([[c,0,s],[0,1,0],[-s,0,c]]);C=np.array(q['c'],float);o=[]
    def f(k,O,U,V,N): 
        if k not in q['skip']: o.append((C+R@np.array(O,float),R@np.array(U,float),R@np.array(V,float),R@np.array(N,float),np.linalg.norm(U),np.linalg.norm(V),k))
    if q['t']==0:
        f('z',(-hx,-hy,hz),(2*hx,0,0),(0,2*hy,0),(0,0,1));f('n',(hx,-hy,-hz),(-2*hx,0,0),(0,2*hy,0),(0,0,-1));f('x',(hx,-hy,hz),(0,0,-2*hz),(0,2*hy,0),(1,0,0));f('w',(-hx,-hy,-hz),(0,0,2*hz),(0,2*hy,0),(-1,0,0))
        f('t',(-hx,hy,hz),(2*hx,0,0),(0,0,-2*hz),(0,1,0))
        if C[1]-hy>.02: f('b',(-hx,-hy,-hz),(2*hx,0,0),(0,0,2*hz),(0,-1,0))
    return o
class Pack:
    def __init__(s,W): s.W=W;s.x=s.y=s.h=0
    def add(s,w,h):
        if s.x+w>s.W: s.x=0;s.y+=s.h;s.h=0
        r=(s.x,s.y);s.x+=w;s.h=max(s.h,h);return r
def build(sc,sunc,sund,sky,hor,spp,probe,meta,W=1024):
    D=sc.d;PT=[];pl=[];geo={};PAD=2
    def patch(w,h,fn,big=1):
        nu,nv=max(2,int(math.ceil(w*D*big))),max(2,int(math.ceil(h*D*big)));u,v=np.meshgrid((np.arange(nu)+.5)/nu,(np.arange(nv)+.5)/nv);P,N=fn(u.ravel(),v.ravel());pl.append([nu,nv,sum(len(a) for a in PT)]);PT.append(np.concatenate([P,N],1).astype(np.float32));return len(pl)-1
    def emit(m,V,N,UV,pi,UL,tint,I,ed=None):
        g=geo.setdefault(m,dict(v=[],n=[],uv=[],l=[],c=[],i=[],e=[],k=0));g['e'].append(np.zeros((len(V),4),np.uint16) if ed is None else np.round(ed).astype(np.uint16));g['v'].append(V);g['n'].append(N);g['uv'].append(UV);g['l'].append((pi,UL));g['c'].append(np.tile(np.array(tint,np.float32),(len(V),1)));g['i'].append(np.array(I)+g['k']);g['k']+=len(V)
    Q=[0,1,2,0,2,3];SQ=np.array([[0,0],[1,0],[1,1],[0,1]],np.float32)
    for q in sc.p:
        if q['m'] in('oculto','somb'): continue
        lum=q['em'] is not None;tw,th=MAT[q['m']][1] if not lum else (1,1)
        if q.get('perf'):
            pf=q['perf'];hx=q['h'][0];c_,s_=math.cos(q['ry']),math.sin(q['ry']);R=np.array([[c_,0,s_],[0,1,0],[-s_,0,c_]]);C=np.array([q['c'][0],0,q['c'][2]],float);run=0
            for sg in(1,-1):
                for (a,y0),(b,y1) in zip(pf,pf[1:]):
                    O=C+R@np.array([-hx*sg,y0,a*sg]);U=R@np.array([2*hx*sg,0,0]);V=R@np.array([0,y1-y0,(b-a)*sg]);N=np.cross(U,V);N/=np.linalg.norm(N);hh=np.linalg.norm(V);Vx=np.array([O,O+U,O+U+V,O+V],np.float32)
                    pi=patch(2*hx,hh,lambda u,v:(O+u[:,None]*U+v[:,None]*V+N*.02,np.tile(N,(len(u),1))),1.4);emit(q['m'],Vx,np.tile(N,(4,1)),np.array([[0,y0/th],[2*hx/tw,y0/th],[2*hx/tw,y1/th],[0,y1/th]])+q['off'],pi,SQ,q['tint'],Q)
                N=R@np.array([sg,0,0.]);n_=len(pf);pts=[(a,y) for a,y in pf]+[(-a,y) for a,y in pf[::-1]];W_=.62;Hh=.88;U=R@np.array([0,0,-W_*sg]);V=np.array([0,Hh,0.]);O=C+R@np.array([hx*sg,0,W_/2*sg])
                pi=patch(W_,Hh,lambda u,v:(O+u[:,None]*U+v[:,None]*V+N*.03,np.tile(N,(len(u),1))));Vc=np.array([C+R@np.array([hx*sg,y,a]) for a,y in pts],np.float32);UL=np.array([[(.5-a*sg/W_),y/Hh] for a,y in pts],np.float32);I=[]
                for i in range(n_-1): L_=2*n_-1-i;q4=[i,i+1,L_-1,i,L_-1,L_];I+=q4 if sg<0 else [q4[k] for k in(0,2,1,3,5,4)]
                emit(q['m'],Vc,np.tile(N,(len(Vc),1)),UL*[W_/tw,Hh/th],pi,UL,q['tint'],I)
            y=.88;w_=pf[-1][0];O=C+R@np.array([-hx,y,w_]);U=R@np.array([2*hx,0,0]);V=R@np.array([0,0,-2*w_]);N=np.array([0,1.,0]);pi=patch(2*hx,2*w_,lambda u,v:(O+u[:,None]*U+v[:,None]*V+N*.01,np.tile(N,(len(u),1))));emit(q['m'],np.array([O,O+U,O+U+V,O+V],np.float32),np.tile(N,(4,1)),SQ*[2*hx/tw,2*w_/th],pi,SQ,q['tint'],Q);continue
        if q['t']==0:
            for O,U,V,N,w,h,k in faces(q):
                Vx=np.array([O,O+U,O+U+V,O+V],np.float32)
                if lum: emit('luz',Vx,np.tile(N,(4,1)),SQ,-1,SQ,np.array(q['em'])/max(q['em'])*(.42 if PORTAL and q['h'][1]>.8 else 1),Q);continue
                uv=SQ*[w/tw,h/th]+np.array(q['off'])*[1,1]
                if q['uv']=='mundo':
                    uv=np.array([[ (a[0] if abs(N[2])>.5 or k in 'tb' else a[2])/tw,(a[1] if k not in 'tb' else a[2])/th] for a in Vx],np.float32)
                pi=patch(w,h,lambda u,v:(O+u[:,None]*U+v[:,None]*V+N*.003,np.tile(N,(len(u),1))));emit(q['m'],Vx,np.tile(N,(4,1)),uv,pi,SQ,q['tint'],Q,None if max(w,h)>6.2 or min(w,h)<.03 or q['uv']=='mundo' or q['m'] in('lona','tinta') else np.concatenate([SQ*[w,h],np.tile([w,h],(4,1))],1)*1000)
        else:
            ax={1:1,2:0,3:2}[q['t']];b,c=(ax+1)%3,(ax+2)%3;r,L=q['h'][b],q['h'][ax]*2;C=np.array(q['c'],float);sg=q['seg'];E=np.eye(3);an=np.arange(sg+1)/sg*2*np.pi
            def side(u,v): a=u*2*np.pi;n=np.cos(a)[:,None]*E[b]+np.sin(a)[:,None]*E[c];return C+n*(r+.003)+((v-.5)*L)[:,None]*E[ax],n
            n=np.cos(an)[:,None]*E[b]+np.sin(an)[:,None]*E[c];Vx=np.concatenate([C+n*r-E[ax]*L/2,C+n*r+E[ax]*L/2]);u=an/2/np.pi;UL=np.concatenate([np.stack([u,u*0],1),np.stack([u,u*0+1],1)]).astype(np.float32);I=[]
            for i in range(sg): I+=[i,i+1,i+sg+2,i,i+sg+2,i+sg+1]
            if lum: emit('luz',Vx,np.concatenate([n,n]),UL,-1,UL,np.array(q['em'])/max(q['em']),I)
            else: pi=patch(2*np.pi*r,L,side,.7);emit(q['m'],Vx,np.concatenate([n,n]),UL*[2*np.pi*r/tw,L/th]+np.array(q['off']),pi,UL,q['tint'],I)
            for s_,k in((1,'t'),(-1,'b')):
                if k in q['skip'] or (k=='b' and ax==1 and C[1]-L/2<.05) or r<.08 or lum: continue
                O=C+E[ax]*L/2*s_;N=E[ax]*s_;d=n[:-1] if s_>0 else n[:-1][::-1];Vc=np.concatenate([[O],O+d*r]);UL2=np.concatenate([[[.5,.5]],np.stack([.5+(d@E[b])*.5,.5+(d@E[c])*.5],1)]).astype(np.float32);I=[]
                for i in range(sg): I+=[0,1+i,1+(i+1)%sg]
                pi=patch(2*r,2*r,lambda u,v:(O+((u-.5)*2*r)[:,None]*E[b]+((v-.5)*2*r)[:,None]*E[c]+N*.003,np.tile(N,(len(u),1))));emit(q['m'],Vc,np.tile(N,(len(Vc),1)),UL2*[2*r/tw,2*r/th],pi,UL2,q['tint'],I)
    for d in sc.dec:
        x,y,z=d['c'];w,h=d['w']/2,d['h']/2;c,s=math.cos(d['ry']),math.sin(d['ry']);f=d['f'];K=(NK if d['k'][0]=='@' else DK)[d['k'].lstrip('@')]
        if f=='y': U,V,N=np.array([c,0,-s]),np.array([-s,0,-c]),np.array([0,1.,0])
        else: N={'x':[1,0,0],'w':[-1,0,0],'z':[0,0,1],'n':[0,0,-1]}[f];N=np.array(N,float);N=np.array([N[0]*c+N[2]*s,0,-N[0]*s+N[2]*c]);V=np.array([0,1.,0]);U=np.cross(V,N)
        O=np.array([x,y,z])-U*w-V*h;Vx=np.array([O,O+2*w*U,O+2*w*U+2*h*V,O+2*h*V],np.float32);uv=np.array([[K[0],K[1]],[K[2],K[1]],[K[2],K[3]],[K[0],K[3]]],np.float32)
        if d['k'][0]=='@': emit('neon',Vx,np.tile(N,(4,1)),uv,-1,SQ,(1,1,1),Q);continue
        pi=patch(2*w,2*h,lambda u,v:(O+u[:,None]*2*w*U+v[:,None]*2*h*V+N*.004,np.tile(N,(len(u),1))));emit('sinais',Vx,np.tile(N,(4,1)),uv,pi,SQ,(1,1,1),Q)
    PR=np.array(probe,np.float32);npt=sum(len(a) for a in PT);X=np.concatenate(PT+[np.concatenate([PR,PR*0],1)]);X.astype(np.float32).tofile('/tmp/pts.bin')
    with open('/tmp/scn.bin','wb') as f:
        f.write(struct.pack('i',len(sc.p)))
        for q in sc.p:
            al=np.clip((avg(q['m'])*np.array(q['tint']) if q['em'] is None and q['m'] not in('oculto','somb') else np.full(3,.4)*(q['m']=='somb')),0,.9);em=q['em'] or (0,0,0);f.write(struct.pack('16f',*q['c'],*q['h'],q['ry'],*al,*em,q['t'],float(q['nohit']),0))
        l=np.array(sund,float);l/=np.linalg.norm(l);f.write(struct.pack('12f',*sunc,*l,*sky,*hor))
    subprocess.check_call(['./bake','/tmp/scn.bin','/tmp/pts.bin','/tmp/out.bin',str(spp)]);O=np.fromfile('/tmp/out.bin',np.float32).reshape(-1,6)
    # empacota as áreas em um atlas só
    order=sorted(range(len(pl)),key=lambda i:-pl[i][1]);pk=Pack(W);pos={}
    for i in order: pos[i]=pk.add(pl[i][0]+2*PAD,pl[i][1]+2*PAD)
    H=pk.y+pk.h;H2=int(math.ceil(H/64)*64);LM=np.zeros((H2,W,3),np.float32);DM=np.zeros((H2,W,3),np.float32);DM[...,1]=1
    import cv2
    for i,(nu,nv,k) in enumerate(pl):
        a=O[k:k+nu*nv].reshape(nv,nu,6);c=a[...,:3]
        # texel dentro de outra peça sai preto: puxa do vizinho claro
        m=(c.sum(2)>1e-4).astype(np.float32)[...,None]
        if m.min()==0 and m.max()>0: b=cv2.blur(np.concatenate([c*m,m],2),(5,5));c=np.where(m>0,c,b[...,:3]/np.maximum(b[...,3:],1e-4))
        if nu>4 and nv>4: c=cv2.bilateralFilter(np.log1p(c).astype(np.float32),7,.16,1.8);c=np.expm1(c);dd=cv2.GaussianBlur(a[...,3:],(5,5),1.2)
        else: dd=a[...,3:]
        x,y=pos[i];LM[y:y+nv+2*PAD,x:x+nu+2*PAD]=cv2.copyMakeBorder(c,PAD,PAD,PAD,PAD,cv2.BORDER_REPLICATE);DM[y:y+nv+2*PAD,x:x+nu+2*PAD]=cv2.copyMakeBorder(dd,PAD,PAD,PAD,PAD,cv2.BORDER_REPLICATE)
    rngv=float(np.percentile(LM[LM.sum(2)>0],99.6));e=np.clip(LM/rngv,0,1)**(1/2.2);cv2.imwrite(OUT+sc.n+'-luz.jpg',(e[...,::-1]*255+.5).astype(np.uint8),[1,93,3,1]);cv2.imwrite(OUT+sc.n+'-dir.jpg',cv2.resize(((DM[...,::-1]*.5+.5)*255).astype(np.uint8),None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA),[1,88])
    blob=b'';head=dict(meta,nome=sc.n,luzMax=rngv,B=sc.B,grupos=[])
    def put(a): 
        nonlocal blob
        while len(blob)%4: blob+=b'\0'
        o=len(blob);blob+=a.tobytes();return o
    for m,g in geo.items():
        v=np.concatenate(g['v']).astype(np.float32);nn=np.concatenate(g['n']);uv=np.concatenate(g['uv']).astype(np.float32);l=[]
        for pi,UL in g['l']:
            if pi<0: l.append(UL*0);continue
            nu,nv,_=pl[pi];x,y=pos[pi];l.append(np.stack([(x+PAD+UL[:,0]*nu)/W,1-(y+PAD+UL[:,1]*nv)/H2],1))
        l=np.concatenate(l).astype(np.float32);c=np.concatenate(g['c']);n4=np.concatenate([np.round(nn*127),np.zeros((len(nn),1))],1).astype(np.int8);c4=np.concatenate([np.clip(np.round(c*160),0,255),np.full((len(c),1),255)],1).astype(np.uint8);ix=np.concatenate(g['i']).astype(np.uint16);assert g['k']<65536
        head['grupos'].append(dict(m=m,n=len(v),i=len(ix),p=put(v),nm=put(n4),uv=put(uv),l=put(l),c=put(c4),ix=put(ix)))
        if PORTAL: ee=np.concatenate(g['e']);head['grupos'][-1].update(dict(e=put(ee)) if ee.any() else {})
    pv=O[npt:,:3];head['sonda']=[round(float(x),3) for x in pv.ravel()];j=json.dumps(head,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
    open(OUT+sc.n+'.bin','wb').write(struct.pack('I',len(j))+j+blob);print(sc.n,'peças',len(sc.p),'texels',npt,'atlas',W,H2,'max',round(rngv,2),'verts',sum(g['k'] for g in geo.values()),'kb',sum(os.path.getsize(OUT+sc.n+e) for e in('.bin','-luz.jpg','-dir.jpg'))//1024);return LM
def grid(x0,x1,z0,z1,y=1.2,st=1.0):
    X=np.arange(x0,x1+.01,st);Z=np.arange(z0,z1+.01,st);return [[x,y,z] for z in Z for x in X],dict(x0=x0,z0=z0,st=st,nx=len(X),nz=len(Z))

def galpao(spp):
    s=Scene('galpao',10.5);HX,HZ,H=10,8,6.4
    s.box([0,-.05,0],(HX*2,.1,HZ*2),'piso',skip='bzxnw',uv='mundo')
    for z,k in((-HZ-.1,'nxwtb'),(HZ+.1,'zxwtb')): s.box([0,1.1,z],(HX*2,2.2,.2),'tijolo',skip=k,uv='mundo');s.box([0,4.3,z],(HX*2,4.2,.2),'chapa',skip=k,uv='mundo',tint=(.8,.84,.88));s.box([0,2.22,z*.995],(HX*2,.12,.22),'liso',tint=(.18,.19,.2),skip='xw')
    for x,k in((-HX-.1,'wzntb'),(HX+.1,'xzntb')): s.box([x,1.1,0],(.2,2.2,HZ*2),'tijolo',skip=k,uv='mundo');s.box([x,4.3,0],(.2,4.2,HZ*2),'chapa',skip=k,uv='mundo',tint=(.8,.84,.88));s.box([x*.995,2.22,0],(.22,.12,HZ*2),'liso',tint=(.18,.19,.2),skip='zn')
    # telhado com três claraboias
    ed=[-HX,-7.2,-5.8,-.8,.8,5.8,7.2,HX]
    for a,b in((0,1),(2,3),(4,5),(6,7)): s.box([(ed[a]+ed[b])/2,H+.05,0],(ed[b]-ed[a],.1,HZ*2),'chapa',skip='tzn',tint=(.55,.57,.6),uv='mundo')
    for x in(-6.5,0,6.5):
        for z in(-5.4,-1.8,1.8,5.4): s.box([x,H+.04,z],(1.6,.05,.05),'liso',tint=(.2,.2,.2))
    aço=(.2,.23,.26)
    for z in(-7.7,-2.6,2.6,7.7): s.box([0,H-.22,z],(HX*2,.34,.16),'liso',tint=aço,skip='xw');s.box([0,H-.42,z],(HX*2,.05,.26),'liso',tint=aço,skip='xw')
    for x in(-9.85,9.85):
        for z in(-2.6,2.6): s.on(x,z,0,(.26,H-.4,.26),'liso',tint=aço)
    # portão de enrolar
    s.box([0,1.75,-HZ+.03],(4.4,3.5,.08),'ripa',tint=(.62,.64,.66),uv='mundo');s.box([0,3.66,-HZ+.16],(4.9,.36,.36),'metale');[s.box([x,1.75,-HZ+.06],(.16,3.5,.14),'liso',tint=(.7,.5,.08)) for x in(-2.28,2.28)]
    s.decal('faixa',[0,.24,-HZ+.075],4.3,.27,'z');s.decal('setor',[-5.6,3.2,-HZ+.02],2.9,.64,'z');s.decal('saida',[5.2,2.75,-HZ+.02],.95,.36,'z')
    # porta de serviço
    s.box([5.2,1.05,-HZ+.03],(1,2.1,.08),'metale',tint=(.55,.75,.6));s.box([5.58,1.05,-HZ+.1],(.05,.16,.07),'liso',tint=(.7,.7,.7))
    s.container(-6.6,-2.9,ry=math.pi/2,cor=(.46,.1,.07));s.container(6.9,1.8,ry=math.pi/2,cor=(.07,.2,.34));s.container(-5.2,5.9,cor=(.42,.3,.08),L=6)
    for a in[(-.9,-1.4,0,1.1,.12),(.25,-1.3,0,1.1,-.06),(-.35,-1.35,1.1,1.0,.3),(2.9,4.3,0,1.2,.2),(3.9,5.1,0,1.0,-.35),(2.9,4.35,1.2,.9,.5),(-2.4,2.6,0,1.0,.4),(3.6,-4.6,0,1.15,.1),(2.3,-5.2,0,.95,-.2),(-9.2,3.0,0,1.1,0),(9.2,-6.4,0,1.2,.1),(8.0,-6.7,0,1.0,-.15)]: s.caixote(a[0],a[1],a[2],a[3],a[4],solid=a[2]==0)
    for x,z,c in[(-3.2,-6.9,(.12,.26,.42)),(-2.5,-7.1,(.12,.26,.42)),(-2.85,-6.3,(.45,.1,.06)),(.9,3.0,(.5,.36,.06)),(1.55,3.3,(.5,.36,.06)),(9.3,-3.4,(.1,.28,.16)),(9.2,-2.6,(.45,.1,.06)),(4.6,.2,(.12,.26,.42))]: s.tambor(x,z,c)
    for i,(x,z,r) in enumerate([(6.3,-6.6,.1),(6.3,-6.6,.14),(6.3,-6.6,.08),(.4,6.6,.7)]): s.palete(x,z,.13*i if i<3 else 0,r)
    s.barreira(-.2,.95,.05);s.barreira(1.75,.8,-.12)
    # estante
    for x in(-1.4,.6,2.6): 
        for z in(7.05,7.75): s.on(x,z,0,(.08,3.2,.08),'liso',tint=(.08,.16,.4))
    for y in(.25,1.35,2.45): s.on(.6,7.4,y,(4.1,.07,.8),'metal');[s.on(x+s.rng.uniform(-.1,.1),7.4,y+.07,(s.rng.uniform(.45,.72),s.rng.uniform(.35,.75),.6),'madeira',ry=s.rng.uniform(-.1,.1),tint=(.75,.62,.5)) for x in(-.95,-.1,1.05,2.05) if s.rng.random()<.85]
    s.B.append([-1.5,0,7,2.7,3.2,8])
    for z,y in((-HZ+.14,5.2),(HZ-.14,4.9)): s.cyl([0,y,z],.09,HX*2,'x','liso',tint=(.5,.14,.1),seg=10);s.cyl([0,y-.25,z],.05,HX*2,'x','liso',tint=(.5,.5,.5),seg=8)
    s.box([-4,5.55,2.2],(.55,.5,HZ*1.4),'metal')
    for x in(-3.6,3.6):
        for z in(-4.6,0,4.6): s.cyl([x,H-.7,z],.012,.9,'y','liso',tint=(.1,.1,.1),seg=6);s.cyl([x,H-1.18,z],.26,.14,'y','liso',tint=(.15,.2,.17),seg=16);s.cyl([x,H-1.27,z],.2,.03,'y','luz',em=(70,50,28),seg=16)
    for k,x,z,w,h,r in[('oleo',-3.4,-3.6,1.7,1.7,0),('oleo',4.9,3.0,1.5,1.5,1),('racha',1.7,-3.0,1.9,1.9,.5),('racha',-3.6,4.0,2.2,2.2,2),('linhaa',0,-6.2,5.2,.13,0),('seta',-4.0,-.4,.8,1.6,0)]: s.decal(k,[x,.005,z],w,h,'y',r)
    if PORTAL:
        LA=(.95,.36,.05)
        s.box([0,2.05,-HZ+.02],(HX*2,.2,.05),'tinta',tint=LA,skip='xwn');s.box([0,2.05,HZ-.02],(HX*2,.2,.05),'tinta',tint=LA,skip='xwz');s.box([-HX+.02,2.05,0],(.05,.2,HZ*2),'tinta',tint=LA,skip='znw');s.box([HX-.02,2.05,0],(.05,.2,HZ*2),'tinta',tint=LA,skip='znx')
        s.decal('norte',[-5.38,1.5,-2.9],2.6,.66,'x');s.decal('norte',[-7.82,1.5,-2.9],2.6,.66,'w');s.decal('doca',[5.68,1.55,1.8],1.9,.78,'w');s.decal('doca',[-5.2,1.55,4.68],1.9,.78,'n');s.decal('norte',[-5.2,1.55,7.12],2.6,.66,'z')
        for a in((-.9,-1.4,1.1,.12),(2.9,4.3,1.2,.2),(2.9,4.3,1.2,.2,'n'),(-2.4,2.6,1.0,.4),(3.6,-4.6,1.15,.1),(-9.2,3.0,1.1,0,'x'),(9.2,-6.4,1.2,.1),(.25,-1.3,1.1,-.06)): s.fragil(*a)
        for x,y,w,z,f in((-8.0,4.4,1.3,-HZ+.03,'z'),(3.9,4.5,1.2,-HZ+.03,'z'),(8.2,4.3,1.4,-HZ+.03,'z'),(-3,4.6,1.3,HZ-.03,'n'),(4.5,4.4,1.5,HZ-.03,'n')): s.decal('ferrugem',[x,y,z],w,w*1.5,f)
        for z,w,f,x in((-5.6,1.4,'x',-HX+.03),(5.2,1.3,'x',-HX+.03),(-1.5,1.4,'w',HX-.03),(5.8,1.2,'w',HX-.03)): s.decal('ferrugem',[x,4.4,z],w,w*1.5,f)
        s.decal('cartaz1',[-4.0,1.15,-HZ+.03],.62,.89,'z',0);s.decal('cartaz2',[7.3,1.2,-HZ+.03],.6,.86,'z');s.decal('cartaz3',[HX-.03,1.2,4.6],.5,.72,'w');s.decal('graf',[-HX+.03,1.2,-6.4],2.2,.92,'x');s.decal('perigo',[5.2,1.5,-HZ+.08],.7,.11,'z')
        for x,z,w,k,r in((-1.9,3.4,.34,'papel1',.4),(1.1,1.7,.3,'papel2',2),(4.3,-1.4,.34,'papel1',3.3),(-3.3,-1.9,.3,'papel2',1),(-6.5,1.3,.32,'papel1',5),(6.2,5.6,.34,'papel2',.2),(.4,-4.8,.32,'papel1',2.4),(-1.0,5.4,1.5,'folhas',.3),(7.9,-4.9,1.7,'folhas',2),(-8.6,-.4,1.5,'folhas',1.1),(-.5,-7.2,1.6,'folhas',.1)): s.decal(k,[x,.008,z],w,w*(.5 if k=='folhas' else 1),'y',r)
        for x,z,h in((-9.6,-7.5,.62),(-9.5,-4.6,.4),(9.6,.2,.5),(-9.65,7.5,.55),(9.5,7.4,.6),(3.0,-7.75,.34),(-7.4,-7.75,.42),(5.2,7.8,.36)): s.planta(x,z,h)
        for x,z,f,w in((-9.9,-.6,'x',1.5),(9.9,-4.9,'w',1.5)): s.decal('hera',[x+(.06 if x<0 else -.06),1.25,z],w,1.5,f)
        s.cabos(-3.2,5.1,-3.2,5.2);s.cabos(4.4,5.15,2.0,5.6);s.cabos(-7.5,4.9,.8,4.6,'x');s.cabos(7.3,5.0,-3.0,4.8,'x')
        for a in((-9.3,4.5,.46,.2),(-8.8,4.3,.36,.7),(9.4,3.4,.5,.1),(9.3,4.0,.38,-.3,0),(-3.6,7.3,.5,.1),(-3.5,6.7,.4,.5)): s.caixinha(*a)
        s.caixinha(9.35,3.45,.36,.5,.35)
        s.box([-9.93,1.6,1.4],(.16,.9,.6),'metal',tint=(.9,.95,1));s.cyl([-9.9,3.4,1.4],.03,2.7,'y','liso',tint=(.3,.3,.32),seg=6)
    pr,g=grid(-9.5,9.5,-7.5,7.5)
    SL=((10.5,7.7,4.3),(-.42,1,.3),(2.5,3.3,4.7),(1.8,2.3,3.1)) if PORTAL else((8.5,7,4.9),(-.42,1,.3),(1.9,2.3,2.9),(1.4,1.5,1.7))
    return build(s,*SL,spp,pr,dict(L=[-HX+.1,HX-.1,-HZ+.1,HZ-.1,H],ini=[0,6.2,0],sonda_=g,nevoa=[.34,.33,.31,.013],exp=1.0,sol=[-.42,1,.3,1.5],raios=[[x,z] for x in(-6.5,0,6.5) for z in(-5.4,-1.8,1.8,5.4)]))

def garagem(spp):
    s=Scene('garagem',10.5);HX,HZ,H=11,8.5,3
    s.box([0,-.05,0],(HX*2,.1,HZ*2),'pisog',skip='bzxnw',uv='mundo');s.box([0,H+.05,0],(HX*2,.1,HZ*2),'concreto',skip='tzxnw',uv='mundo',tint=(.72,.72,.72))
    for z,k in((-HZ-.1,'nxwtb'),(HZ+.1,'zxwtb')): s.box([0,H/2,z],(HX*2,H,.2),'concreto',skip=k,uv='mundo');s.box([0,.55,z*.997],(HX*2,1.1,.17),'tinta' if PORTAL else 'liso',skip='xwb',tint=(.1,.24,.3))
    for x,k in((-HX-.1,'wzntb'),(HX+.1,'xzntb')): s.box([x,H/2,0],(.2,H,HZ*2),'concreto',skip=k,uv='mundo');s.box([x*.997,.55,0],(.17,1.1,HZ*2),'tinta' if PORTAL else 'liso',skip='znb',tint=(.1,.24,.3))
    for x in(-5.6,0,5.6): s.box([x,H-.2,0],(.5,.4,HZ*2),'concreto',skip='tzn',uv='mundo')
    n=0
    for x in(-5.6,0,5.6):
        for z in(-3.4,3.4):
            s.on(x,z,0,(.62,H-.4,.62),'concreto',solid=True);s.on(x,z,.55,(.65,.22,.65),'tinta' if PORTAL else 'liso',tint=(.78,.52,.05));s.on(x,z,.9,(.65,.1,.65),'tinta' if PORTAL else 'liso',tint=(.05,.05,.05));k=['A1','B2','C3','n7','A1','B2'][n];n+=1
            for f,dx,dz in(('z',0,.316),('n',0,-.316)): s.decal(k,[x+dx,1.75,z+dz],.46,.39,f)
    for x in(-9.2,-7.2,-3.8,-1.8,1.8,3.8,7.2,9.2): 
        for z in(-6.4,6.4): s.decal('linha',[x,.005,z],4,.12,'y',math.pi/2)
    for z in(-1.2,1.2): s.decal('linhaa',[-8,.005,z],5,.12);s.decal('linhaa',[8,.005,z],5,.12)
    for x,r in((-3,-math.pi/2),(3,-math.pi/2)): s.decal('seta',[x,.005,0],.9,2,'y',r)
    for k,x,z,w,r in[('oleo',-8.2,-6,1.9,0),('oleo',2.8,6,1.7,1),('oleo',.9,-5.7,1.2,2),('racha',-2.6,3.0,2.2,0),('racha',6.6,-1.6,2,1)]: s.decal(k,[x,.005,z],w,w,'y',r)
    # lâmpadas: algumas queimadas, para criar zonas de sombra
    for x in(-8.4,-2.8,2.8,8.4):
        for z in(-5.2,0,5.2):
            on=(x,z) not in((2.8,5.2),(-8.4,-5.2),(8.4,0));s.box([x,H-.09,z],(1.5,.07,.2),'liso',tint=(.75,.76,.78));s.box([x,H-.14,z],(1.42,.045,.08),'luz' if on else 'liso',em=(120,135,130) if on else None,tint=(.35,.36,.36))
    s.box([HX-.12,2.35,-5.2],(.12,.12,.3),'luz',em=(120,9,5));s.box([-HX+.12,2.35,5.4],(.12,.12,.3),'luz',em=(120,9,5))
    for z,c in((-7.6,(.55,.12,.08)),(-7.2,(.55,.55,.56)),(7.5,(.55,.55,.56))): s.cyl([0,H-.5,z],.09 if c[0]==c[1] else .07,HX*2,'x','liso',tint=c,seg=10)
    s.box([-8.6,H-.42,0],(.8,.45,HZ*2),'metal',skip='zn');[s.box([-8.17,H-.42,z],(.03,.28,.5),'liso',tint=(.12,.12,.12)) for z in(-5,-1,3)]
    for a in((-2.8,-1.9,.0),(-1.0,-1.8,.1),(3.4,1.9,-.08),(8.3,-3.0,math.pi/2),(-8.2,2.4,1.45),(5.7,.1,math.pi/2)): s.barreira(*a)
    for a in[(-9.9,-7.4,0,1.1,.1),(-8.8,-7.5,0,1.0,-.1),(-9.4,-7.45,1.1,.9,.3),(9.9,7.3,0,1.2,0),(8.7,7.5,0,1,.2),(2.2,-6.9,0,1.05,.3),(-2.9,6.8,0,1.1,-.2),(-1.8,7.2,0,.95,.15)]: s.caixote(a[0],a[1],a[2],a[3],a[4],solid=a[2]==0)
    for x,z,c in[(10.2,-7.6,(.45,.1,.06)),(9.5,-7.7,(.12,.26,.42)),(3.3,-7.3,(.5,.36,.06)),(-5.7,7.7,(.12,.26,.42)),(6.4,3.4,(.45,.1,.06))]: s.tambor(x,z,c)
    # elevador e saída
    s.box([0,1.15,-HZ+.05],(2.5,2.3,.12),'metale',tint=(.8,.8,.8));[s.box([x,1.08,-HZ+.12],(.93,2.1,.05),'metal',tint=(1.3,1.3,1.3)) for x in(-.48,.48)];s.box([1.5,1.2,-HZ+.05],(.14,.24,.06),'luz',em=(5,3,1))
    s.decal('saida',[0,2.62,-HZ+.02],.9,.34,'z');s.decal('pare',[-HX+.02,1.75,0],1.9,.76,'x');s.box([HX-.05,1.3,2.6],(.12,2.4,3.4),'ripa',tint=(.55,.57,.6),uv='mundo');s.decal('setor',[HX-.02,2.72,2.6],1.5,.33,'w')
    if PORTAL:
        s.decal('graf',[-2.9,1.9,HZ-.02],2.6,1.09,'n');s.decal('graf',[HX-.02,1.9,-3.2],2.2,.92,'w')
        for x,z,f,k,w in((-4.4,-HZ+.02,'z','cartaz2',.56),(-3.7,-HZ+.02,'z','cartaz1',.58),(4.6,-HZ+.02,'z','cartaz3',.5),(5.3,HZ-.02,'n','cartaz1',.58),(-7.8,HZ-.02,'n','cartaz3',.5)): s.decal(k,[x,1.85,z],w,w*1.435,f)
        for x,z,f,w in((-9.4,-HZ+.02,'z',.9),(2.9,-HZ+.02,'z',.8),(8.0,-HZ+.02,'z',1),(-5.8,HZ-.02,'n',.9),(2.0,HZ-.02,'n',1),(8.6,HZ-.02,'n',.8)): s.decal('ferrugem',[x,2.2,z],w,1.5,f)
        for z,f,x in((-5.0,'x',-HX+.02),(4.2,'x',-HX+.02),(-7.0,'w',HX-.02),(6.4,'w',HX-.02)): s.decal('ferrugem',[x,2.2,z],.9,1.5,f)
        for x,z,w,r in((-6.8,-2.6,2.2,0),(4.4,-4.4,2.4,1),(-1.2,4.4,2,2),(8.8,5.2,2.2,.5),(1.2,1.2,1.8,3)): s.decal('mofo',[x,.006,z],w,w,'y',r)
        for x,z,w,k,r in((-4.2,1.2,.34,'papel1',.4),(1.6,-3.0,.3,'papel2',2),(4.3,4.4,.34,'papel1',3.3),(-7.3,5.0,.3,'papel2',1),(7.2,-.6,.32,'papel1',5),(-.9,-5.4,.34,'papel2',.2),(9.8,-4.2,1.4,'folhas',.3),(-10,7.3,1.5,'folhas',2)): s.decal(k,[x,.009,z],w,w*(.5 if k=='folhas' else 1),'y',r)
        for x,z in((-5.6,-3.4),(0,3.4),(5.6,3.4)): s.decal('perigo',[x,1.12,z+.33],.56,.085,'z');s.decal('perigo',[x,1.12,z-.33],.56,.085,'n')
        s.cabos(-3.2,2.62,-1.2,4.4);s.cabos(3.0,2.62,5.4,4.6);s.cabos(7.6,2.62,-1.6,4.2,'x');s.cabos(-7.0,2.6,4.2,3.8,'x')
        for a in((10.3,-1.4,.5,.2),(10.35,-.8,.4,.6),(-10.4,-4.2,.46,.1),(-10.3,-3.6,.36,.5),(-4.4,8.0,.48,.2),(-3.9,8.1,.36,-.3)): s.caixinha(*a)
        s.box([-HX+.1,1.75,-2.4],(.16,.9,.62),'metal',tint=(.9,.95,1));s.cyl([-HX+.09,2.6,-2.4],.03,.8,'y','liso',tint=(.3,.3,.32),seg=6);s.cyl([0,H-.34,-7.9],.05,HX*2,'x','liso',tint=(.06,.5,.42),seg=8);s.cyl([0,H-.34,7.85],.05,HX*2,'x','liso',tint=(.06,.5,.42),seg=8)
        for q in s.p:
            if q['em'] and q['em'][1]==135: q['em']=(160,140,106)  # lâmpada mais quente: o canto fica frio por contraste
            if q['m']=='tinta' and q['tint']==(.1,.24,.3): q['tint']=(.07,.36,.34)
    pr,g=grid(-10.5,10.5,-8,8)
    return build(s,(0,0,0),(0,1,0),(0,0,0),(0,0,0),spp,pr,dict(L=[-HX+.1,HX-.1,-HZ+.1,HZ-.1,H],ini=[0,6.6,0],sonda_=g,nevoa=[.075,.085,.085,.035],exp=1.15,sol=[0,1,.2,.4],espelho=.16))

def rua(spp):
    s=Scene('rua',8.5);HX,HZ=7,13
    s.box([0,-.05,0],(8.4,.1,HZ*2+16),'asfalto',skip='bzxnw',uv='mundo')
    for g in(-1,1): s.box([g*5.75,-.04,0],(3.1,.1,HZ*2+16),'pedra',skip='bzn',uv='mundo');s.box([g*4.22,-.02,0],(.16,.1,HZ*2+16),'concreto',skip='bzn')
    neon=[];S=s.rng
    def placa(k,x,y,z,h,f,forca=16):
        K=NK[k];w=h*K[5];n={'x':(1,0,0),'w':(-1,0,0),'z':(0,0,1),'n':(0,0,-1)}[f];s.decal('@'+k,[x+n[0]*.06,y,z+n[2]*.06],w,h,f);sz=(.05,h*.8,w*.8) if n[0] else (w*.8,h*.8,.05);s.box([x+n[0]*.1,y,z+n[2]*.1],sz,'oculto',em=[max(.02,v**1.6)*forca for v in K[4]]);bk=(.07,h+.1,w+.1) if n[0] else (w+.1,h+.1,.07);s.box([x,y,z],bk,'liso',tint=(.03,.03,.04));neon.append([round(x+n[0]*.3,2),y,round(z+n[2]*.3,2),*[round(v,2) for v in K[4]],round(max(w,h),2)])
    # prédios dos dois lados, com térreo de comércio
    for g in(-1,1):
        f='w' if g>0 else 'x';z=-HZ-6;i=0
        while z<HZ+6:
            L=S.choice([4.2,5,5.8]);cz=z+L/2;m=S.choice(['tijolo2','reboco','tijolo','reboco2','concreto']);dx=S.choice([0,.12,.25]);X=g*(HX+.3+dx);s.box([X+g*1,1.7,cz],(2.6,3.4,L-.04),m,skip='b',tint=(.8,.8,.82),uv='mundo');s.box([X+g*1.05,3.5,cz],(2.75,.28,L),'concreto',tint=(.6,.6,.6))
            s.box([X+g*1.1,8.2,cz],(2.6,9.2,L-.02),'fachada',skip='tb',uv='mundo',tint=(.8,.8,.85));fx=X-g*.3
            k=i%4;i+=1
            if k in(0,2): s.box([fx,1.35,cz],(.1,2.6,L*.62),'ripa',tint=S.choice([(.5,.5,.52),(.35,.42,.5),(.5,.36,.3)]),uv='mundo');s.box([fx,2.76,cz],(.28,.26,L*.68),'metale')
            elif k==1:
                c=S.choice([(5,3.4,1.7),(1.6,3.6,4.2),(4.6,1.6,3)]);s.box([fx+g*.02,1.45,cz],(.06,1.7,L*.55),'luz',em=c);[s.box([fx-g*.03,1.45,cz+t*L*.55/2],(.09,1.8,.07),'liso',tint=(.06,.06,.06)) for t in(-1,-.33,.33,1)];PORTAL and s.vitrine(fx-g*.05,cz,L*.55,i);s.box([fx-g*.35,2.6,cz],(.9,.07,L*.7),'liso',tint=S.choice([(.4,.06,.08),(.06,.2,.22)]))
            else: s.box([fx,1.08,cz],(.1,2.15,1.0),'metale',tint=(.6,.5,.45));s.box([fx-g*.1,2.5,cz],(.16,.1,.3),'luz',em=(15,9,4));s.box([fx-g*.1,1.6,cz+1.3],(.4,.7,.6),'metal')
            z+=L
        for z0 in(-9.5,-1.5,7.2): s.cyl([g*6.85,3.2,z0],.05,6.4,'y','liso',tint=(.25,.25,.27),seg=8);s.box([g*6.75,4.3,z0+1.2],(.5,.55,.8),'metal')
    for a in[('hotel',-6.35,5.0,-4.6,3.6,'z'),('bar',6.3,4.7,-2.6,2.3,'z'),('karaoke',6.62,4.2,3.6,.8,'w'),('lamen',-6.62,3.95,1.3,.8,'x'),('clube',-6.62,4.4,7.6,.85,'x'),('farma',6.62,3.95,-8.2,.65,'w'),('jogos',-6.62,3.95,-9.2,.8,'x'),('aberto',6.62,2.95,8.6,.45,'w'),('kvart',6.3,5.3,9.6,1.6,'n'),('hotel',6.3,6.2,-10.5,3.0,'z'),('bar',-6.35,4.8,10.4,2.0,'n')]: placa(*a)
    # fecho das pontas: muro, tapume e prédios ao fundo
    for g in(-1,1):
        z=g*(HZ+.4);s.box([0,1.3,z],(9.0,2.6,.3),'ripa',tint=(.5,.52,.55),skip='b',uv='mundo');s.decal('faixa',[0,2.3,z-g*.16],8.6,.3,'n' if g>0 else 'z');s.box([0,7,g*(HZ+9)],(16,14,2),'fachada',skip='b',uv='mundo',tint=(.7,.7,.8));s.decal('pare',[0,1.4,z-g*.16],1.8,.72,'n' if g>0 else 'z')
        s.barreira(-2.6,g*(HZ-.6),.05);s.barreira(-.5,g*(HZ-.7),-.04);s.barreira(1.7,g*(HZ-.6),.03)
    placa('clube',0,4.2,-HZ-7.8,1.6,'z',14);placa('karaoke',0,4.6,HZ+7.8,1.5,'n',14)
    # cobertura no meio da rua
    for a in((-2.2,-6.2,.12),(2.0,-3.0,-.1),(-1.6,.4,.06),(1.9,3.6,.15),(-2.4,6.8,-.1),(3.1,9.0,1.4)): s.barreira(*a)
    def lixeira(x,z,ry,c):
        s.on(x,z,.12,(1.9,1.0,1.05),'liso',ry=ry,tint=c,solid=False);s.on(x,z,1.12,(1.98,.08,1.12),'liso',ry=ry,tint=(.05,.05,.06));ca,sa=abs(math.cos(ry)),abs(math.sin(ry));w,d=(1.9*ca+1.05*sa)/2,(1.9*sa+1.05*ca)/2;s.B.append([x-w,0,z-d,x+w,1.2,z+d]);[s.on(x+math.cos(ry)*t+math.sin(ry)*.54,z-math.sin(ry)*t+math.cos(ry)*.54,.12,(.07,1.0,.05),'liso',ry=ry,tint=tuple(v*.8 for v in c)) for t in(-.8,-.27,.27,.8)]
    lixeira(-5.9,-1.2,math.pi/2,(.05,.17,.1));lixeira(5.9,.6,-math.pi/2,(.06,.12,.2));lixeira(5.8,-6.6,-math.pi/2,(.05,.17,.1))
    for a in[(-5.8,3.9,0,1.0,.2),(-5.7,4.95,0,.9,-.1),(-5.75,4.0,1.0,.8,.5),(5.8,6.0,0,1.1,0),(.3,-9.3,0,1.1,.3),(1.4,-9.5,0,1.0,-.1),(-.6,10.2,0,1.05,.2)]: s.caixote(a[0],a[1],a[2],a[3],a[4],solid=a[2]==0)
    for x,z,c in[(-6.1,-7.2,(.12,.26,.42)),(-6.1,-7.9,(.45,.1,.06)),(6.1,4.5,(.45,.1,.06)),(3.6,-6.0,(.5,.36,.06))]: s.tambor(x,z,c)
    if PORTAL:
        s.container(-2.75,-9.7,cor=(.85,.34,.18),L=3.0);s.quiosque(5.95,-10.6,-math.pi/2,cor=(.2,.34,.32));s.lona(3.3,-.5,.05,L=2.1);s.quiosque(-5.95,1.5,math.pi/2,cor=(.38,.22,.18))
        s.quiosque(5.95,8.9,-math.pi/2,cor=(.22,.28,.38));s.lona(-5.6,6.6,-.08,L=1.9,cor=(.5,.29,.13));s.lona(-2.9,10.6,.06,L=2.0,cor=(.2,.32,.24));s.lona(-3.5,-2.6,.1,L=2.1,cor=(.42,.38,.24))
    # postes
    for x,z in((-4.55,-8.6),(4.55,-.6),(-4.55,8.4)):
        g=-1 if x<0 else 1;s.cyl([x,2.7,z],.06,5.4,'y','liso',tint=(.1,.1,.11),seg=10,solid=True);s.box([x-g*.6,5.42,z],(1.4,.07,.09),'liso',tint=(.1,.1,.11));s.box([x-g*1.15,5.37,z],(.5,.05,.18),'luz',em=(190,122,62))
    for z in(-9,-4.4,2.2,6.4): s.box([0,6.2+.3*math.sin(z),z],(13.6,.02,.02),'liso',tint=(.02,.02,.02))
    for k,x,z,w,r in[('oleo',1.2,.8,2,0),('racha',-1.4,-3.6,2.2,1),('racha',1.5,6.6,2.4,.4),('oleo',-2.6,3.2,1.6,2)]: s.decal(k,[x,.005,z],w,w,'y',r)
    for z in range(-12,13,3): s.decal('linha',[0,.005,z],1.5,.13,'y',math.pi/2)
    if PORTAL:
        MA=(.62,.05,.3)
        for g in(-1,1):
            f='n' if g>0 else 'z';z=g*(HZ+.24)
            for x,k,w in((-3.7,'cartaz1',.62),(-3.0,'cartaz2',.62),(2.5,'cartaz2',.62),(3.2,'cartaz1',.62),(3.85,'cartaz3',.5)): s.decal(k,[x,1.3,z],w,w*1.435,f)
        s.decal('norte',[-2.75,1.55,-8.46],2.0,.51,'z');s.decal('doca',[-2.75,1.5,-10.94],1.7,.7,'n');s.decal('graf',[-1.22,1.25,-9.7],1.9,.8,'x')
        for x,z,f,k,w in((5.95,-11.8,'n','cartaz2',.6),(5.95,7.72,'n','cartaz1',.6),(-5.95,2.68,'z','cartaz3',.5),(-5.95,.32,'n','cartaz2',.58)): s.decal(k,[x,1.25,z],w,w*1.435,f)
        for a in((-5.8,3.9,1.0,.2,'x'),(.3,-9.3,1.1,.3),(1.4,-9.5,1.0,-.1),(5.8,6.0,1.1,0,'w'),(-.6,10.2,1.05,.2,'n')): s.fragil(*a)
        for x,z,w,k,r in((-1.0,5.2,.36,'papel1',.4),(2.6,1.9,.32,'papel2',2),(-3.1,-5.0,.36,'papel1',3.3),(1.0,-6.4,.32,'papel2',1),(-4.9,9.3,.36,'papel1',5),(4.9,2.6,.36,'papel2',.2),(5.0,-8.6,1.6,'folhas',.3),(-5.2,-5.6,1.7,'folhas',1.2),(-4.9,11.6,1.6,'folhas',2),(4.7,11.0,1.5,'folhas',.7)): s.decal(k,[x,.014 if abs(x)>4.2 else .008,z],w,w*(.5 if k=='folhas' else 1),'y',r)
        for x,z,h in((-6.75,-10.4,.6),(-6.7,-3.0,.5),(6.7,-4.6,.55),(6.7,3.0,.45),(-6.75,9.8,.62),(6.75,11.9,.6),(-6.7,6.0,.4),(4.35,-11.9,.45)): s.planta(x,z,h)
        for x,z,y in((-6.9,-6.0,2.7),(6.9,-1.9,2.7),(-6.9,10.0,2.7),(6.9,10.9,2.7)): s.decal('hera',[x+(.16 if x<0 else -.16),y,z],1.9,1.5,'x' if x<0 else 'w')
        s.cabos(0,5.3,-6.6,13.2);s.cabos(0,5.5,4.3,13.2);s.cabos(0,5.2,10.2,13.2)
        for a in((-6.5,-4.1,.5,.2),(-6.45,-3.6,.38,.6),(6.5,2.1,.5,.1),(6.45,1.75,.36,-.3),(6.5,-8.9,.46,.4)): s.caixinha(*a)
        # vasos com planta nas portas
        for x,z in((-6.5,-8.9),(6.5,4.1),(-6.5,11.3),(6.5,-2.6)): s.cyl([x,.2,z],.19,.4,'y','tijolo',tint=(1.1,.8,.7),seg=12);[s.decal('erva',[x,.72,z],.75,.72,f) for f in('z','n','x','w')]
        # toldos e uma fileira de lanternas na cor de destaque
        for z in(-6.6,4.3):
            for x in(-4.6,-2.3,0,2.3,4.6): y=4.35-.75*(1-(x/6.6)**2);s.cyl([x,y+.5,z],.13,.26,'y','luz',em=(15,2.4,7),seg=10)
        for q in s.p:
            if q['em'] and q['em'][0]==190: q['em']=(300,188,92)
            if q['m']=='liso' and q['tint'] in((.4,.06,.08),(.06,.2,.22)): q['tint']=MA;q['m']='lona'
    pr,g=grid(-6.5,6.5,-12.5,12.5)
    SL=((.07,.1,.2),(.3,1,.2),(.095,.12,.24),(.16,.14,.26)) if PORTAL else((.05,.07,.13),(.3,1,.2),(.05,.06,.12),(.1,.08,.14))
    return build(s,*SL,spp,pr,dict(L=[-HX+.1,HX-.1,-HZ+.1,HZ-.1,14],ini=[0,11.4,0],sonda_=g,nevoa=[.045,.04,.075,.032],exp=1.35,sol=[.3,1,.2,.25],espelho=.5,chuva=1,neon=neon,ceu=[.03,.028,.055]))
if __name__=='__main__':
    if sys.argv[1]=='placas-en': LING='-en';atlas_dec();atlas_neon();sys.exit()
    atlas_dec();atlas_neon();spp=int(sys.argv[2]) if len(sys.argv)>2 else 32
    for n in(sys.argv[1].split(',')): globals()[n](spp)
