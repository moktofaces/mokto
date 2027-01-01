import numpy as np,wave,sys
sr=44100;N=int(39.5*sr);o=np.zeros(N+sr);rng=np.random.default_rng(3);B=.5
def note(f,d,v,k='c'):
    t=np.arange(int(d*sr))/sr;e=np.minimum(1,t/.005)*np.exp(-t*(5 if k=='c' else 3.2))*np.minimum(1,(d-t)/.02)
    if k=='c': w=sum(np.sin(2*np.pi*f*h*t)/h**1.6 for h in(1,3,5,7))
    elif k=='b': w=np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t)
    return w*e*v
def put(t,x):
    i=int(t*sr);j=min(len(o),i+len(x));o[i:j]+=x[:j-i]
m=lambda n:440*2**((n-69)/12)
def kick(v=.55): t=np.arange(int(.22*sr))/sr;return np.sin(2*np.pi*(48*t+ 95*(1-np.exp(-t*32))/32))*np.exp(-t*16)*v
def cl(v=.2):
    t=np.arange(int(.14*sr))/sr;x=rng.normal(size=len(t));x=np.diff(x,prepend=0);return x*np.exp(-t*34)*v
def hat(v=.07):
    t=np.arange(int(.05*sr))/sr;x=rng.normal(size=len(t));return np.diff(np.diff(x,prepend=0),prepend=0)*np.exp(-t*90)*v*.5
def pop(f=520,v=.3): t=np.arange(int(.11*sr))/sr;return np.sin(2*np.pi*(f*t+f*3*t*t))*np.exp(-t*34)*v
def clic(v=.4): t=np.arange(int(.07*sr))/sr;return (rng.normal(size=len(t))*.5+np.sin(2*np.pi*1900*t))*np.exp(-t*90)*v
acc=[(60,64,67),(57,60,64),(65,69,72),(67,71,74)];mel=[76,79,84,79,76,74,72,74,76,79,81,84,83,81,79,74]
# intro calme, tout part au reveil (1,5 s)
for i,n in enumerate((72,67,64)): put(.1+i*.45,note(m(n),.9,.13))
put(1.5,pop(420,.4));put(1.5,cl(.3))
k=0
for b in range(4,79):
    t=b*B*1.0-.5
    if t>=38.9: break
    c=acc[((b-3)//4)%4];calme=20.5<=t<24.2
    if b%2==1 or not calme: put(t,kick(.3 if calme else .5)) if (b%2==1) else put(t,cl(.17))
    for h in(0,.25): put(t+h,hat(.05 if h==0 else .085))
    put(t,note(m(c[0]-24),.42,.3,'b'));put(t+.25,note(m(c[0]-12),.22,.16,'b'))
    for h in range(4): put(t+h*.125,note(m(c[h%3]+(12 if h==3 else 0)),.2,.045 if not calme else .06))
    if not calme: put(t,note(m(mel[k%16]),.4,.14));put(t+.375,note(m(mel[(k*3+1)%16]),.2,.07)) if b%2 else None
    k+=1
for a,d in((4.3,.42),(5.8,.42),(7.3,.42),(8.6,.38)):
    for i in range(3): put(3+a+i*d,pop(460+i*110,.24))
put(12.75,cl(.3))
for i,n in enumerate((72,76,79,84,88)): put(12.75+i*.06,note(m(n),.6,.13))
for i in range(12): put(32.6+i*.09,pop(430+i*38,.13))
for i in range(8): put(14.5+i*B,pop(430+i*60,.22))                # les yeux : un son par modele
put(18.5,clic(.4));put(18.6,pop(700,.22))
for i in range(5): put(20.5+i*.13,pop(330+i*45,.2))
put(22.35,pop(600,.22));put(23.4,clic(.25));put(24.1,clic(.25));put(25.05,clic(.55));put(25.55,pop(700,.25));put(25.6,clic(.3))
for i,n in enumerate((72,76,79,84)): put(25.95+i*.07,note(m(n),.7,.15))
for i in range(5): put(35.5+i*.14,pop(360+i*60,.2))
for n in(60,64,67,72,76): put(39,note(m(n),.5,.1))
def trait(d,v=.05):
    t=np.arange(int(d*sr))/sr;x=rng.normal(size=len(t));x=np.diff(x,prepend=0);return x*(.55+.45*np.sin(2*np.pi*9*t))*np.minimum(1,t/.02)*np.minimum(1,(d-t)/.03)*v
for a,d in((4.0,1.35),(5.5,.14),(5.75,.14),(6.0,.14),(6.22,.14)): put(a,trait(d))
o=o[:N];o=np.tanh(o*1.25);o/=abs(o).max()/.89;f=np.ones(N);f[-int(.35*sr):]=np.linspace(1,0,int(.35*sr));o*=f
w=wave.open(sys.argv[1],'w');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((o*32767).astype('<i2').tobytes());w.close()
