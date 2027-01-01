# python3 monter.py [yeux]
# assemble le tuto large : scenes 3D, ecrans filmes et leurs legendes, puis la musique
import json,os,shutil,subprocess,sys
from multiprocessing import Pool
from PIL import Image
ICI=os.path.dirname(os.path.abspath(__file__));F=ICI+'/travail';J={u:json.load(open(f'{F}/ui-{u}.json')) for u in(('regard','duo') if sys.argv[1:]==['yeux'] else('galerie','editeur','atelier'))}
YX='regard' in J;co=next(round(l['t']*30) for l in J['regard' if YX else 'editeur']['leg'] if l.get('coupe'))
S=[('p7',0,150),('regard',0,co),('p8',0,210),('p9',0,420),('regard',co,J['regard']['n']),('duo',0,J['duo']['n']),('p10',0,510),('p11',0,210),('p12',0,180)] if YX else [('p0',0,150),('galerie',0,J['galerie']['n']),('editeur',0,co),('p1',0,210),('p2',0,390),('editeur',co,J['editeur']['n']),('atelier',0,J['atelier']['n']),('p3',0,510),('p4',0,180),('p5',0,150),('p6',0,180)]
T=[];deb=[];br=[]
BR={'p7':[(1.6,'x')],'p8':[(.45+i*.6,'pop') for i in range(5)],'p9':[(1.4+i*.75,'fil') for i in range(6)]+[(7,'gros'),(7.5,'fil'),(10.6,'gros')],'p10':[(.1+i*.2,'pop') for i in range(6)]+[(2.7,'pop'),(4.15,'clic'),(4.4,'clic'),(6.4,'clic'),(6.65,'clic'),(7.5,'pop'),(8.95,'clic'),(10.35,'pop'),(12.85,'gros'),(13.55,'gros'),(14.1,'vie')],'p11':[(.1+i*1.35,'pop') for i in range(5)],'p12':[(.1,'pop'),(.6,'pop'),(1.1,'pop')],'p0':[(1.6,'x')],'p1':[(.45+i*.6,'pop') for i in range(5)],'p2':[(1.6+i*.9,'fil') for i in range(8)]+[(9.35,'gros')],'p3':[(.1+i*.2,'pop') for i in range(5)]+[(2.7,'pop'),(4.15,'clic'),(6.4,'clic'),(7.5,'pop'),(8.95,'clic'),(10.35,'pop'),(12.85,'gros'),(13.55,'gros'),(14.1,'vie')],'p4':[(1.2+i*1.1,'pop') for i in range(4)],'p5':[(.2,'pop')],'p6':[(i*.14,'pop') for i in range(5)]+[(1.1,'pop')]}
for nom,a,b in S:
    s=len(T)/30;deb.append(s);br+=[(s+x,g) for x,g in BR.get(nom,[]) if g!='x']
    if nom in J:
        l=[x for x in J[nom]['leg'] if not x.get('coupe')];br+=[(s+x['t']-a/30,'pop') for x in l if a<=round(x['t']*30)<b]
    for i in range(a,b):
        if nom in J: T.append((f'{F}/ui-{nom}/{i:04d}.jpg',f'{F}/b-{nom}-{max([k for k,x in enumerate(l) if round(x["t"]*30)<=i] or [0])}.png',len(T)))
        else: T.append((f'{F}/{nom}/{i:04d}.jpg',None,len(T)))
def f(x):
    a,b,i=x;o=f'{F}/fin/{i:05d}.jpg'
    if b:
        im=Image.new('RGB',(1920,1080));im.paste(Image.open(a).convert('RGB'),(0,0));im.paste(Image.open(b).convert('RGB'),(0,930));im.save(o,quality=95,subsampling=0)
    else: os.link(a,o)
if __name__=='__main__':
    shutil.rmtree(f'{F}/fin',ignore_errors=True);os.mkdir(f'{F}/fin')
    with Pool(4) as p: p.map(f,T,chunksize=40)
    d=len(T)/30;json.dump(br,open(f'{F}/br.json','w'));subprocess.run(['python3',f'{ICI}/musique-paysage.py',f'{F}/mp.wav',str(d),f'{5},{deb[2 if YX else 3]},{deb[6 if YX else 7]+14.1},{d}',f'{F}/br.json'],check=True)
    n=['Et si tes objets avaient un visage ?','La galerie','Crée le tien, de zéro',"Ce qu'il te faut","Relie l'écran à la carte",'Envoie-le sur ta carte',"L'atelier 3D",'Monte sa coque','Depuis ton téléphone','Il parle aussi','moktofaces.com']
    if YX:n=['Et si chaque œil avait son écran ?','Choisis et dessine son regard',"Ce qu'il te faut",'Relie les deux écrans','Règle et envoie','La coque Mokto Yeux','Monte sa coque','Depuis ton téléphone','moktofaces.com']
    for s,x in zip(deb,n): print(f'{int(s)//60}:{int(s)%60:02d} {x}')
    print(d,'s')
