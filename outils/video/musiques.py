# trois musiques originales, entierement calculees. python3 musiques.py turbo|douce|arcade fichier.wav secondes [boucle]
import numpy as np,wave,sys
quoi,sortie,D=sys.argv[1],sys.argv[2],float(sys.argv[3]);boucle=len(sys.argv)>4
sr=44100;N=int(D*sr);o=np.zeros(N+3*sr);rng=np.random.default_rng(5);m=lambda n:440*2**((n-69)/12);T=lambda d:np.arange(int(d*sr))/sr
def put(t,x,v=1):
    i=int(t*sr)
    if 0<=i<N:j=min(len(o),i+len(x));o[i:j]+=x[:j-i]*v
def passe(x,fc): # filtre grave, par la transformee
    X=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/sr);return np.fft.irfft(X/(1+(f/fc)**4)**.5,len(x))
bruit=lambda d:rng.normal(size=int(d*sr));env=lambda d,a,k:np.minimum(1,T(d)/a)*np.exp(-T(d)*k)*np.minimum(1,(d-T(d))/.01)
def kick(a=50,b=130,k=12,d=.3):t=T(d);return np.sin(2*np.pi*(a*t+b*(1-np.exp(-t*28))/28))*np.exp(-t*k)
def caisse(d=.2,k=20):t=T(d);return (np.diff(bruit(d),prepend=0)*.5+np.sin(2*np.pi*190*t)*.5)*np.exp(-t*k)
def cym(d=.05,k=90):return np.diff(np.diff(bruit(d),prepend=0),prepend=0)*np.exp(-T(d)*k)*.4
def scie(f,d,k=3,fc=1800):
    t=T(d);x=sum(((f*a*t)%1)*2-1 for a in(1,1.006,.994))/3;return passe(x,fc)*env(d,.004,k)
carre=lambda f,d,r=.5,k=0:np.where((f*T(d))%1<r,1.,-1.)*env(d,.002,k)
def triangle(f,d,k=0):return (2*abs(2*((f*T(d))%1)-1)-1)*env(d,.002,k)
def montee(d):t=T(d);x=bruit(d);return np.diff(x,prepend=0)*(t/d)**2.5*.5+np.sin(2*np.pi*(200*t+600*t*t/d))*(t/d)**2*.12
def rhodes(f,d):t=T(d);return (np.sin(2*np.pi*f*t+1.1*np.exp(-t*5)*np.sin(2*np.pi*f*2*t))+.25*np.sin(2*np.pi*f*4*t)*np.exp(-t*9))*env(d,.012,1.3)
if quoi=='turbo':
    B=60/160;nb=int(D/B)+1;ba=[33,33,36,31]
    for b in range(nb):
        t=b*B;c=(b//4)%4;plein=b>=4 and not 30<=b%(43 if not boucle else 64)<32 or b>=32
        if not boucle and b>=41:break
        put(t,kick(48,150),.85 if b>=4 else .6)
        if b>=4 and b%2:put(t,caisse(),.5)
        for h in range(4):
            if b>=4:put(t+h*B/4,cym(.05,60 if h==2 else 130),.34 if h==2 else .14)
        for h,(n,v) in enumerate(((0,1),(0,.6),(12,.8),(0,.7))):
            if b>=4:put(t+h*B/4,scie(m(ba[c]+n),B/4*1.1,5,900),.42*v)
        if b>=4:
            for q,n in((.5,0),(1.25 if b%2 else .75,0)):
                for z in((0,3,7,12),(0,3,7,12),(0,4,7,12),(0,4,7,11))[c]:put(t+q*B/2,scie(m(ba[c]+24+z),.16,14,3600),.1)
        if b>=12:put(t,carre(m([69,72,76,74,72,76,79,76][(b*3)%8]),.11,.25,12),.1);put(t+B/2,carre(m([76,74,72,69,67,69,72,74][b%8]),.11,.25,12),.1)
        if b<4:put(t,caisse(.25,14),.6)
    for b in((2,18,30) if not boucle else range(14,nb,16)):put(b*B,montee(2*B),.32)
    for b in((4,20,26,32,36) if not boucle else range(0,nb,32)):put(b*B,cym(1.2,4),.6);put(b*B,kick(36,90,5,.7),.6)
    if not boucle:
        put(41*B,kick(36,90,5,.8),.9)
        for n in(45,57,64,69,72,76):put(41*B,scie(m(n),.75,4,2600),.16)
if quoi=='douce':
    B=60/72;ac=[(50,57,60,64,65),(43,53,59,62,64),(48,55,59,62,64),(45,55,60,62,64)];nb=int(D/B)+1;me=[76,None,74,72,None,69,None,None,71,None,72,74,None,67,None,None]
    x=passe(bruit(D),900)*.012;k=(rng.random(N)<7/sr)*rng.normal(size=N)*.5;k=passe(k,5000);put(0,x);put(0,k,.5)
    for b in range(nb):
        t=b*B;c=ac[(b//4)%4]
        if t>D-2.4 and not boucle:break
        if b%4==0:
            for i,n in enumerate(c):put(t+i*.028,rhodes(m(n),B*4.2),.13)
        if b%4==2:
            for i,n in enumerate(c[2:]):put(t+B*.64+i*.02,rhodes(m(n),B*1.3),.06)
        if b>=8:
            if b%4==0 or b%4==2:put(t,passe(kick(46,70,11),700),.62)
            if b%4==1:put(t+B*.66,passe(kick(46,70,13),700),.36)
            if b%2:put(t+.012,passe(caisse(.22,17),3200),.34)
            for h in(0,.64):put(t+h*B,passe(cym(.05,70),8000),.2 if h else .12)
            put(t,triangle(m(c[0]-12 if c[0]>47 else c[0]),B*.9,1.6),.2 if b%4 in(0,2) else .1)
        if me[b%16] and b>=4:put(t+(B*.64 if b%3==1 else 0),rhodes(m(me[b%16]),B*1.7),.085)
    if not boucle:
        for i,n in enumerate((48,55,59,64,67,71)):put(D-2.6+i*.07,rhodes(m(n),2.5),.13)
if quoi=='arcade':
    B=60/140;ac=[(60,64,67),(69,72,76),(65,69,72),(67,71,74)];nb=int(D/B)+1;me=[76,79,84,79,81,79,76,72,77,76,77,81,79,83,86,83,88,86,84,79,81,84,88,84,81,77,81,84,83,79,83,86]
    for b in range(nb):
        t=b*B;c=ac[(b//4)%4]
        if not boucle and t>D-.9:break
        if b<6 and not boucle:
            for h in range(4):put(t+h*B/4,carre(m([60,64,67,72][h]+12*(b//2)),B/4*.9,.25,9),.14)
            continue
        for h in range(4):put(t+h*B/4,carre(m(c[h%3]+(12 if h==3 else 0)),B/4*.85,.125,8),.075)
        put(t,triangle(m(c[0]-24),B*.45),.3);put(t+B/2,triangle(m(c[0]-12),B*.4),.24)
        put(t,carre(m(me[b%32]),B*.46,.5,4),.12);put(t+B/2,carre(m(me[(b*5+3)%32]),B*.42,.5,6),.085)
        g=np.repeat(rng.normal(size=int(.09*sr/12)),12)
        if b%2:put(t,g*np.exp(-np.arange(len(g))/sr*26),.16)
        else:put(t,kick(60,160,18,.16),.45)
        put(t+B/2,cym(.03,140),.25)
    def piece(t):put(t,carre(m(83),.07,.5),.13);put(t+.07,carre(m(88),.3,.5,7),.13)
    if not boucle:
        for i in range(6):put(2.57+i*B,carre(m(72+i*2),.06,.5,8),.15)
        put(2.57+6*B,carre(m(79),.3,.5,5),.15)
        for i in range(16):put(7.71+i*B,carre(m(64+[0,3,7,12][i%4]),.05,.5,10),.14)
        for i in range(1,6):piece(14.57+i*2*B+.35)
        for i,n in enumerate((72,76,79,84,79,84,88)):put(19.71+i*.085,carre(m(n),.12 if i<6 else .7,.5,2),.15)
        for n in(60,72,76,79,84):put(D-.85,carre(m(n),.7,.5,3),.08)
o=o[:N]
if boucle:f=int(1.5*sr);o[-f:]*=np.linspace(1,0,f)**1.5
else:f=int(.15*sr);o[-f:]*=np.linspace(1,0,f)
o=np.tanh(o*(1.6 if quoi=='turbo' else 1.15));o/=abs(o).max()/.84
w=wave.open(sortie,'w');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((o*32767).astype('<i2').tobytes());w.close()
