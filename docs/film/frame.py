import sys, numpy as np, hashlib, base64, json, io
from PIL import Image
W,H=720,1280; BG=(12,1,15)
def halo(color, cx, cy, r, strength=0.42):
    y,x=np.mgrid[0:H,0:W]; d=np.sqrt((x-cx)**2+(y-cy)**2)/r
    a=np.clip(1-d,0,1)**2*strength
    img=np.array(BG,float)[None,None,:]*(1-a[...,None])+np.array(color,float)[None,None,:]*a[...,None]
    return Image.fromarray(img.astype('uint8'))
def put(base, path, cx, bottom, h, maxw=660, flip=False):
    im=Image.open(path).convert('RGBA'); im=im.crop(im.getbbox())
    if flip: im=im.transpose(Image.FLIP_LEFT_RIGHT)
    s=min(h/im.height,maxw/im.width); h=im.height*s
    im=im.resize((round(im.width*s),round(h)),Image.LANCZOS); base.paste(im,(round(cx-im.width/2),round(bottom-h)),im)
P='/home/claude/work/gen/out-opaque/'; X='/home/claude/work/gen/out-extra/pets/'
def build(name):
    if name=='eveil':
        f=halo((200,243,29),360,640,560,0.30); put(f,P+'nino_corps_dodo.webp',360,900,430)
    elif name=='salut':
        f=halo((200,243,29),360,640,600); put(f,P+'nino_debout.webp',360,980,640)
    elif name=='croisement':
        f=halo((184,102,255),360,660,640,0.30); put(f,P+'suzie_debout.webp',150,820,280,220); put(f,P+'gaston_debout.webp',365,920,330,250); put(f,P+'pia_debout.webp',580,820,280,220)
    elif name=='rencontre':
        f=halo((255,79,184),360,680,640,0.30); put(f,P+'nino_cote.webp',150,900,340,240,True); put(f,P+'suzie_cote.webp',570,900,320,240)
    elif name=='bande':
        f=halo((255,184,0),360,680,660,0.30); put(f,X+'bande.webp',360,880,320,680)
    return f
for n in sys.argv[1:]:
    f=build(n); f.save(f"frames/{n}.png"); q=82
    while True:
        b=io.BytesIO(); f.save(b,'JPEG',quality=q,optimize=True)
        if len(b.getvalue())<44000 or q<40: break
        q-=4
    open(f'frames/{n}.jpg','wb').write(b.getvalue()); print(n,q,len(b.getvalue()))
