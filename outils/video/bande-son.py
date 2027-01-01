# la bande-son de Mokto, entierement calculee : aucun son enregistre, aucun morceau repris. python3 bande-son.py theme|sans-voix|court|boucle|jingle fichier.wav
import numpy as np,wave,sys
quoi,sortie=sys.argv[1:3];sr=44100;B=.5;M=4*B;VOIX=quoi!='sans-voix';rng=np.random.default_rng(11)
m=lambda n:440*2**((n-69)/12);T=lambda d:np.arange(int(d*sr))/sr;bruit=lambda d:rng.normal(size=int(d*sr))
env=lambda d,a,k:np.minimum(1,T(d)/a)*np.exp(-T(d)*k)*np.minimum(1,np.maximum(0,d-T(d))/.015)
def filtre(x,bas=0,haut=20000):
    n=2**int(np.ceil(np.log2(len(x)+2048)));X=np.fft.rfft(x,n);f=np.fft.rfftfreq(n,1/sr);g=1/np.sqrt(1+(f/haut)**4)
    if bas:g=g*(f/bas)**2/np.sqrt(1+(f/bas)**4)
    return np.fft.irfft(X*g,n)[:len(x)]
# les instruments
def marimba(n,d=.5,v=1):t=T(d);f=m(n);return (np.sin(2*np.pi*f*t)*np.exp(-t*7)+.5*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*22)+.13*np.sin(2*np.pi*f*9.2*t)*np.exp(-t*55))*env(d,.002,0)*v
def boite(n,d=1.6,v=1):t=T(d);f=m(n);return (np.sin(2*np.pi*f*t)+.35*np.sin(2*np.pi*f*2.005*t)*np.exp(-t*4)+.18*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*14))*env(d,.002,3)*v
def sifflet(n,d,v=1,de=None):
    t=T(d);f=m(n)+(m(de if de else n-1)-m(n))*np.exp(-t*38)+m(n)*.006*np.sin(2*np.pi*5.6*t)*np.minimum(1,t/.25);p=2*np.pi*np.cumsum(f)/sr
    return (np.sin(p)+.09*np.sin(2*p)+filtre(bruit(d),900,4200)*.035)*np.minimum(1,t/.035)*np.minimum(1,np.maximum(0,d-t)/.07)*v
def puce(n,d,v=1):t=T(d);return filtre(sum(np.sin(2*np.pi*m(n)*h*t)/h for h in(1,3,5,7)),0,5200)*env(d,.003,5)*v
def piano(n,d,v=1):t=T(d);f=m(n);return (np.sin(2*np.pi*f*t+1.2*np.exp(-t*5)*np.sin(4*np.pi*f*t))+.2*np.sin(8*np.pi*f*t)*np.exp(-t*9))*env(d,.008,1.6)*v
def nappe(n,d,v=1):t=T(d);f=m(n);x=sum(np.sin(2*np.pi*f*a*h*t+a*9)/h**1.5 for a in(.997,1,1.003)for h in(1,2,3));return x/3*np.minimum(1,t/.35)*np.minimum(1,np.maximum(0,d-t)/.35)*v
def basse(n,d,v=1):t=T(d);f=m(n);return np.tanh(1.5*(np.sin(2*np.pi*f*t)+.38*np.sin(4*np.pi*f*t)*np.exp(-t*5)+.14*np.sin(6*np.pi*f*t)*np.exp(-t*9)))*env(d,.005,2.6)*v
def kick(v=1):t=T(.3);return (np.sin(2*np.pi*(49*t+120*(1-np.exp(-t*34))/34))*np.exp(-t*12)+filtre(bruit(.3),1500,6000)*np.exp(-t*260)*.25)*env(.3,.001,0)*v
def clap(v=1):t=T(.24);e=sum(np.exp(-np.maximum(0,t-a)*150)*(t>=a)for a in(0,.011,.023))+np.exp(-np.maximum(0,t-.03)*22)*(t>=.03)*.7;return filtre(bruit(.24),900,6500)*e*.5*v
def shaker(v=1,d=.07):t=T(d);return filtre(bruit(d),5200,13000)*np.minimum(1,t/.008)*np.exp(-t*50)*v
def doigts(v=1):t=T(.13);return (filtre(bruit(.13),1500,5200)+.5*np.sin(2*np.pi*1700*t))*np.exp(-t*52)*v
def cymbale(v=1):t=T(1.9);return filtre(bruit(1.9),4000,14000)*np.exp(-t*2.6)*v
def goutte(f,v=1):t=T(.13);return np.sin(2*np.pi*(f*t+f*3.6*t*t))*np.exp(-t*30)*v          # un oeil qui s'ouvre
def montee(d,v=1):t=T(d);return (filtre(bruit(d),2500,11000)*.45+.3*np.sin(2*np.pi*(260*t+520*t*t/d)))*(t/d)**2.4*v
# sa petite voix : une source, deux resonances, et le bruit de la consonne. « mok » puis « to »
def voix(n,syl,d=.3,v=1):
    t=T(d);f=m(n)*(1+.05*np.exp(-t*26))*(1+.008*np.sin(2*np.pi*6*t));p=2*np.pi*np.cumsum(f)/sr;k=np.minimum(1,np.maximum(0,t-(.055 if syl=='mok' else .03))/.045);x=np.zeros(len(t))
    for h in range(1,22):
        fh=f*h;g=np.exp(-((fh-520)/190)**2)+.55*np.exp(-((fh-980)/210)**2)+.13*np.exp(-((fh-2700)/420)**2)+.1/h;n0=np.exp(-((fh-270)/150)**2)*.6;x+=np.sin(h*p)*np.where(fh<9000,n0*(1-k)*(syl=='mok')+g*k,0)
    x*=np.minimum(1,t/.012)*np.minimum(1,np.maximum(0,d-t)/.03)
    if syl=='to':b=filtre(bruit(.035),2800,9000)*np.exp(-T(.035)*110);x[:len(b)]+=b*.8
    else:
        b=filtre(bruit(.04),1300,3800)*np.exp(-T(.04)*120);y=np.zeros(len(x)+int(.075*sr));y[:len(x)]=x;i=len(x)+int(.03*sr);y[i:i+len(b)]+=b[:len(y)-i]*.8;x=y
    return x*v
# deux pistes : le son direct et ce qui part dans la piece
FORMES={'theme':[('intro',4,0),('couplet',8,0),('refrain',8,0),('ruse',8,0),('refrain',8,0,2),('pont',8,0),('elan',4,0),('refrain',8,2,3),('fin',4,2)],
 'court':[('elan',2,0),('refrain',8,0,2),('fin',4,0)],'boucle':[('couplet',8,0),('refrain',8,0,2)],'jingle':[('jingle',2,0)]};FORMES['sans-voix']=FORMES['theme'];forme=FORMES[quoi]
D=sum(s[1] for s in forme)*M;N=int(D*sr);Q=int(3*sr);sec=np.zeros((2,N+Q));piece=np.zeros((2,N+Q))
def put(t,x,p=0,r=.15,bas=False):
    i=int(round(t*sr))
    if i<0 or i>=N+Q:return
    x=x[:N+Q-i];g=np.array([np.cos((p+1)*np.pi/4),np.sin((p+1)*np.pi/4)])[:,None]*1.2;sec[:,i:i+len(x)]+=x*g;piece[:,i:i+len(x)]+=x*g*r
A=lambda *n:n;_=None
ACR=[A(60,64,67),A(59,62,67),A(57,60,64),A(57,60,65),A(60,64,67),A(59,62,67),A(57,60,65),A(60,64,67)];BAR=[36,43,45,41,36,43,41,36]
AIR=[[76,_,79,_,84,_,_,79],[83,_,79,_,74,_,79,_],[72,_,76,_,81,_,_,76],[81,_,77,_,72,74,76,77],[76,_,79,_,84,_,_,86],[86,_,83,_,79,_,83,_],[84,_,81,_,83,_,79,_],[84,_,_,_,_,_,_,_]]
def mokto(t,tr,v=.34):
    if VOIX:put(t,voix(67+tr-12,'mok',.17,v),-.12,.22);put(t+.25,voix(72+tr-12,'to',.36,v),.12,.22)
    put(t,marimba(79+tr,.3,.16),-.3,.3);put(t+.25,marimba(84+tr,.6,.16),.3,.3)
def batterie(t,f=1,temps=(0,2)):
    for b in range(4):
        x=t+b*B
        if b in temps:put(x,kick(.62*f),0,.02)
        if b%2:put(x,clap(.3*f),.05,.22)
        for h in range(4):put(x+h*B/4+(.016 if h%2 else 0),shaker([.1,.05,.14,.05][h]*f),.35 if h%2 else -.25,.05)
def refrain(t,i,tr,f):
    j=i%8;c=ACR[j];b=BAR[j]
    if i==0:put(t,cymbale(.16),.1,.3)
    batterie(t,1,(0,2) if f==1 else(0,1,2,3))
    for h in range(8):
        g=b if not(j==6 and h>=4) else 43;put(t+h*B/2+(.012 if h%2 else 0),basse(g+tr+(12 if h%2 else 0),.23,.25 if h%2==0 else .17),0,.02)
        n=(c if not(j==6 and h>=4) else A(59,62,67))[[0,2,1,2,0,2,1,2][h]];put(t+h*B/2+(.012 if h%2 else 0),marimba(n+12+tr,.35,.1),-.45 if h%2 else .4,.25)
    for q,n in enumerate(c if j!=6 else()):put(t,nappe(n+tr,M,.05),(-.6,0,.6)[q],.35)
    if j==6:
        for a,cc in((0,c),(1,A(59,62,67))):
            for q,n in enumerate(cc):put(t+a*M/2,nappe(n+tr,M/2,.05),(-.6,0,.6)[q],.35)
    l=AIR[j]
    for h,n in enumerate(l):
        if n is _:continue
        d=1
        while h+d<8 and l[h+d] is _:d+=1
        d=min(d,4);x=t+h*B/2;put(x,sifflet(n+tr,d*B/2*.94,.155),0,.32);put(x,marimba(n+tr,.5,.13),.15,.25)
        if f>=2:put(x,puce(n-12+tr,d*B/2*.8,.07),-.35,.15)
        if f>=3:
            z=max((q+k*12 for q in c for k in(0,1,2) if q+k*12<n-2),default=n-12);put(x,sifflet(z+tr,d*B/2*.9,.075),.45,.35)
    if j==3 and f>=2:
        for h in range(4):put(t+3*B+h*B/4,clap(.1+.05*h),.1,.15)
    if j==7:mokto(t+2*B,tr)
CC=[A(57,60,64),A(53,57,60),A(55,60,64),A(55,59,62)];CB=[45,41,48,43];CM=[[69,_,72,_,76,_,74,72],[69,_,_,_,65,_,67,69],[67,_,72,_,76,_,_,79],[74,_,_,_,71,_,74,_]]
def couplet(t,i,tr,f):
    c=CC[i%4];b=CB[i%4]
    for q in(0,2):put(t+q*B,kick(.5),0,.02)
    for q in(1,3):put(t+q*B,doigts(.34),.2 if q==1 else -.2,.25)
    for h in range(8):put(t+h*B/2+(.014 if h%2 else 0),shaker(.1 if h%2 else .05),.3,.05)
    for a,n,d in((0,b,.42),(1.5,b,.2),(2,b+7,.35),(3,b+12,.2),(3.5,b+7,.2)):put(t+a*B,basse(n+tr,d,.24),0,.02)
    for a in(1,3):
        for q,n in enumerate(c):put(t+a*B+B/2+.012+q*.006,marimba(n+12+tr,.22,.085),(-.5,0,.5)[q],.2)
    for h,n in enumerate(CM[i%4]):
        if n is not _:put(t+h*B/2,marimba(n+tr+(12 if i>=4 and h%4==0 else 0),.6,.2),-.1,.3);i>=4 and put(t+h*B/2,boite(n+12+tr,.9,.05),.4,.4)
    if i%4==3:put(t+3*B,goutte(420,.15),-.4,.3);put(t+3.5*B,goutte(560,.15),.4,.3)
RB=[45,44,43,42,41,40,38,43];RM=[[69,_,_,72,_,_,76,_],[68,_,_,71,_,_,76,_],[67,_,_,72,_,_,76,_],[66,_,_,69,_,_,74,_],[65,_,69,_,72,_,77,_],[76,_,72,_,67,_,72,_],[74,_,69,_,65,_,69,_],[71,_,74,_,79,_,_,_]]
def ruse(t,i,tr,f):
    b=RB[i%8]
    for q in range(4):put(t+q*B,basse(b+tr+(12 if q==2 else 0),.3,.26),0,.03)
    put(t+3.66*B,basse(b+tr,.1,.16),0,.03);put(t,kick(.42),0,.02)
    for q in(1,3):put(t+q*B,doigts(.42),.25 if q==1 else -.25,.3)
    if i>=4:
        for h in range(8):put(t+h*B/2+(.03 if h%2 else 0),shaker(.09 if h%2 else .05),-.3,.05)
    for h,n in enumerate(RM[i%8]):
        if n is not _:put(t+h*B/2,marimba(n+tr,.25,.2),.2 if h%2 else -.2,.35);put(t+h*B/2,marimba(n-12+tr,.2,.09),0,.2)
    if i%4==1:put(t+2.5*B,sifflet(83+tr,.5,.05,de=76+tr),.5,.5)
    if i%4==3:put(t+3*B,goutte(360,.17),-.5,.35);put(t+3.25*B,goutte(360,.17),.5,.35)
PA=[A(53,57,60,64),A(52,55,59,62),A(50,53,57,60),A(48,52,55,59)];PM=[[(0,81,3),(3,79,1)],[(0,79,2),(2,76,2)],[(0,77,3),(3,76,1)],[(0,76,2),(2,79,2)],[(0,81,2),(2,84,2)],[(0,83,2),(2,79,2)],[(0,77,2),(2,81,2)],[(0,79,4)]]
def pont(t,i,tr,f):
    c=PA[i%4]
    for q,n in enumerate(c):put(t+q*.03,piano(n+tr,M*.98,.12),(-.5,-.15,.2,.5)[q],.45);put(t,nappe(n+12+tr,M,.022),(.6,.2,-.2,-.6)[q],.5)
    put(t,basse(c[0]-12+tr,1.5,.2),0,.05)
    for b,n,d in PM[i%8]:put(t+b*B,sifflet(n+tr,d*B*.95,.1),0,.6)
    for h in range(8):put(t+h*B/2,boite(c[(h*3)%4]+24+tr,1.1,.035),(-.7,.7)[h%2],.5)
    if i>=4:
        for h in(1,3):put(t+h*B,doigts(.2),.2,.4)
    if i%8==3:put(t+3*B,goutte(500,.14),-.5,.4);put(t+3.2*B,goutte(500,.14),.5,.4)
def elan(t,i,tr,f,n=4):
    c,b=[(A(57,60,65),41),(A(59,62,67),43)][i%2];r=range(4)
    for h in range(8):put(t+h*B/2,basse(b+tr,.2,.2),0,.02);put(t+h*B/2,marimba(c[h%3]+12+tr+(12 if i>=n-2 else 0),.3,.13),(-.4,.4)[h%2],.25)
    for q,x in enumerate(c):put(t,nappe(x+tr,M,.05),(-.6,0,.6)[q],.35)
    der=i==n-1;pas=8 if not der else 16
    for h in range(pas):
        if der and h>=14:break
        put(t+h*M/pas,clap(.06+.16*(i*pas+h)/(n*pas)),.05,.15)
    for q in r:
        if not(der and q==3):put(t+q*B,kick(.45),0,.02)
    if i==n-2:put(t,montee(2*M-.12,.13),0,.3)
    if der:mokto(t+3*B,tr,.38)
def intro(t,i,tr,f):
    for h,n in enumerate([[76,_,79,_,84,_,_,_],[83,_,79,_,74,_,_,_],[72,_,76,_,81,_,_,_],[79,_,_,_,_,_,_,_]][i]):
        if n is not _:put(t+h*B/2,boite(n+tr,2,.16),(-.3,.3)[h//2%2],.55)
    for q,n in enumerate(ACR[i] if i<3 else A(55,59,62)):put(t,nappe(n+tr,M,.035),(-.6,0,.6)[q],.5)
    if i in(1,2):put(t+3*B,goutte(330+90*i,.24),-.5,.4);put(t+3.3*B,goutte(330+90*i,.24),.5,.4)
    if i>=2:
        for h in range(8):put(t+h*B/2,shaker(.03+.008*(h+8*(i-2))),.3,.1)
    if i==3:mokto(t+1*B,tr);[put(t+(2.5+h*.25)*B,doigts(.15+.05*h),(-.3,.3)[h%2],.25) for h in range(6)]
def final(t,tr):
    put(t,kick(.7),0,.05);put(t,cymbale(.17),0,.35)
    for q,n in enumerate((36,48,60,64,67,72,76,79,84)):put(t+q*.018,(basse if n<50 else piano)(n+tr,1.9,.2 if n<50 else .07),(q-4)/6,.35);n>=60 and put(t+q*.03,boite(n+12+tr,1.8,.05),(4-q)/5,.45)
def fin(t,i,tr,f):
    if i==0:refrain(t,4,tr,2)
    if i==1:refrain(t,6,tr,2)
    if i==2:
        for h,n in enumerate((76,79,84)):put(t+h*B,boite(n+tr,1.2,.16),(-.3,0,.3)[h],.45);put(t+h*B,marimba(n+tr,.5,.2),(-.3,0,.3)[h],.3);put(t+h*B,basse((36,43,48)[h]+tr,.35,.22),0,.03)
        put(t+3*B,goutte(420,.26),-.5,.35);put(t+3.35*B,goutte(560,.26),.5,.35)
    if i==3:mokto(t,tr,.42);final(t+.25,tr)
def jingle(t,i,tr,f):                        # trois notes, deux yeux qui s'ouvrent, son nom
    if i:return
    for h,n in enumerate((76,79,84)):put(t+.02+h*.17,marimba(n,.5,.24),(-.3,0,.3)[h],.3);put(t+.02+h*.17,boite(n,1,.1),(.3,0,-.3)[h],.4)
    put(t+.62,goutte(420,.3),-.5,.3);put(t+.77,goutte(560,.3),.5,.3);mokto(t+1,0,.44);final(t+1.25,0)
t=0
for s in forme:
    g={'intro':intro,'couplet':couplet,'refrain':refrain,'ruse':ruse,'pont':pont,'elan':elan,'fin':fin,'jingle':jingle}[s[0]]
    for i in range(s[1]):g(t+i*M,i,s[2],s[3] if len(s)>3 else 1) if s[0]!='elan' else elan(t+i*M,i,s[2],1,s[1])
    t+=s[1]*M
# la piece : un echo court, fait de bruit qui s'eteint
L=int(1.5*sr);tt=np.arange(L)/sr;n=2**int(np.ceil(np.log2(N+Q+L)))
for k in(0,1):
    ir=filtre(rng.normal(size=L),250,6000)*np.exp(-tt*4.6)*np.minimum(1,tt/.012);ir/=np.sqrt((ir**2).sum());sec[k]+=np.fft.irfft(np.fft.rfft(piece[k],n)*np.fft.rfft(ir,n),n)[:N+Q]*.95
# la couleur finale : moins de grave, plus d'aigus, plus de largeur
def couleur(x):
    X=np.fft.rfft(x,n);f=np.fft.rfftfreq(n,1/sr);return np.fft.irfft(X*(1+.95*f**2/(f**2+2600**2))*(1-.2/(1+(f/130)**4))*f**2/(f**2+28**2),n)[:N+Q]
mi,co=(sec[0]+sec[1])/2,(sec[0]-sec[1])/2*1.6;o=np.array([couleur(mi+co),couleur(mi-co)])
if quoi=='boucle':o[:,:Q]+=o[:,N:N+Q];o=o[:,:N]        # la fin resonne dans le debut : aucun raccord
elif quoi=='jingle':o=o[:,:int(3.6*sr)]
else:o=o[:,:N+int(1.2*sr)]
if quoi!='boucle':f=int(.5*sr);o[:,-f:]*=np.linspace(1,0,f)**1.5
o=np.tanh(o*1.15);o*=.84/abs(o).max()
w=wave.open(sortie,'w');w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes((o.T*32767).astype('<i2').tobytes());w.close();print(quoi,round(o.shape[1]/sr,2),'s')
