# musique de la version large : meme palette de sons, couplets calmes et refrains. python3 musique-paysage.py m.wav total ouverture,montage,vie,fin bruitages.json
import re,sys,json
src=open(__file__.replace('-paysage.py','.py')).read();D=float(sys.argv[2]);tp=[float(x) for x in sys.argv[3].split(',')]
tete=src[:src.index('# intro calme')].replace('int(39.5*sr)',f'int({D}*sr)');exec(tete)
for i,n in enumerate((72,67,64)): put(.1+i*.45,note(m(n),.9,.13))
put(1.6,pop(420,.4));put(1.6,cl(.3))
suites=[acc,[(65,69,72),(67,71,74),(64,67,71),(57,60,64)],[(57,60,64),(65,69,72),(60,64,67),(67,71,74)]]
mels=[mel,[72,None,76,None,79,None,76,74,None,72,None,74,76,None,None,None],[81,None,79,76,None,74,76,None,72,None,74,None,76,79,None,None]]
t=2.1;k=0
while t<D-.9:
    fort=t<tp[0] or t>=tp[2];sec=0 if fort else 1+(k//32)%2;c=suites[sec][(k//4)%4];n=mels[sec][k%16];g=1 if fort else .6
    if k%2==0: put(t,kick(.5*g))
    elif fort: put(t,cl(.17))
    else: put(t,cl(.07))
    for h in(0,.25): put(t+h,hat((.05 if h==0 else .085)*g))
    put(t,note(m(c[0]-24),.42,.3*g,'b'));put(t+.25,note(m(c[0]-12),.22,.16*g,'b'))
    for h in range(4): put(t+h*.125,note(m(c[h%3]+(12 if h==3 else 0)),.2,.05))
    if n: put(t,note(m(n),.42,.14 if fort else .085))
    k+=1;t+=.5
for s,genre in json.load(open(sys.argv[4])):
    put(s,{'pop':pop(520,.2),'clic':clic(.2),'fil':pop(680,.17),'gros':clic(.5)}.get(genre,pop()))
    if genre=='vie':
        for i,n in enumerate((72,76,79,84)): put(s+i*.07,note(m(n),.7,.15))
for n in(60,64,67,72,76): put(D-.8,note(m(n),.7,.1))
fin=src[src.index('o=o[:N]'):];exec(fin.replace('/.89','/.8'))
