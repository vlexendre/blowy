import subprocess, os
from PIL import Image, ImageDraw, ImageFont
W,H=720,1280; NIGHT=(12,1,15); Y=(255,184,0); INK=(26,18,3); PINK=(255,79,184); WHITE=(255,255,255)
BR='/home/claude/blowy-main/apps/mobile/assets/fonts/bricolage/BricolageGrotesque_800ExtraBold.ttf'
IN='/usr/share/fonts/opentype/inter/Inter-SemiBold.otf'
ENC=['-c:v','libx264','-crf','18','-preset','veryfast','-pix_fmt','yuv420p','-r','24','-an']
def text_img(lines, font, size, color, bg=None, y=None, gap=0.95, maxw=640):
    im=Image.new('RGBA',(W,H),(bg+(255,)) if bg else (0,0,0,0)); d=ImageDraw.Draw(im)
    while True:
        f=ImageFont.truetype(font,size)
        if max(d.textlength(l,font=f) for l in lines)<=maxw or size<24: break
        size-=4
    lh=size*gap; total=lh*len(lines); y0=(H-total)/2 if y is None else y
    for i,l in enumerate(lines):
        w=d.textlength(l,font=f); d.text(((W-w)/2,y0+i*lh),l,font=f,fill=color)
    return im
def still(name, im, dur):
    im.convert('RGB').save(f'out/{name}.png'); t=f'out/{name}.tmp.mp4'
    subprocess.run(['ffmpeg','-v','error','-y','-framerate','24','-i',f'out/{name}.png','-vf',f'format=yuv420p,loop=-1:1,trim=duration={dur}',*ENC,t],check=True); os.rename(t,f'out/{name}.mp4')
def clip(name, src, ss, dur, overlays):
    # overlays: [(image, t0, t1)]
    ins=['-ss',str(ss),'-t',str(dur),'-i',f'clips/{src}.mp4']; fc='[0:v]fps=24,format=yuv420p[v0]'; last='v0'
    for i,(im,a,b) in enumerate(overlays):
        p=f'out/{name}_o{i}.png'; im.save(p); ins+=['-i',p]
        fc+=f";[{last}][{i+1}:v]overlay=enable='between(t,{a},{b})'[v{i+1}]"; last=f'v{i+1}'
    t=f'out/{name}.tmp.mp4'
    subprocess.run(['ffmpeg','-v','error','-y',*ins,'-filter_complex',fc,'-map',f'[{last}]','-t',str(dur),*ENC,t],check=True); os.rename(t,f'out/{name}.mp4')
# 1. Prêt ?
im=text_img(['Prêt ?'],IN,44,WHITE,NIGHT); d=ImageDraw.Draw(im); d.ellipse((348,760,372,784),fill=Y); still('s1',im,1.8)
# 2. mots
still('s2a',text_img(['SWIPER.'],BR,150,INK,Y),0.9)
still('s2b',text_img(['LIKER.'],BR,170,Y,NIGHT),0.9)
still('s2c',text_img(['SCROLLER.'],BR,130,NIGHT,PINK),0.9)
still('s2d',text_img(['ET','TOUJOURS','PERSONNE.'],BR,120,WHITE,NIGHT),1.8)
# 3. éveil
clip('s3','eveil',0,4.0,[(text_img(['Et si quelqu’un','cherchait pour toi ?'],IN,44,WHITE,None,y=980,gap=1.25),0.3,3.2)])
# 4. salut
clip('s4','salut',0,4.0,[(text_img(['VOICI NINO.'],BR,96,WHITE,None,y=150),0.2,1.8),(text_img(['Il apprend ce que','tu veux de la vie.'],IN,44,WHITE,None,y=1040,gap=1.25),1.9,4.0)])
# 5. croisement
clip('s5','croisement',1.0,3.0,[(text_img(['Il te présente ceux','qui veulent la même.'],IN,44,WHITE,None,y=1000,gap=1.25),0.2,3.0)])
# 6. rencontre
clip('s6','rencontre',1.2,2.8,[])
# 7. bande + slogan
clip('s7','bande',0.8,3.2,[(text_img(['TON','ENTREMETTEUR','SOCIAL'],BR,84,WHITE,None,y=180),0.3,3.2)])
names=['s1','s2a','s2b','s2c','s2d','s3','s4','s5','s6','s7']
open('out/list.txt','w').write(''.join(f"file '{n}.mp4'\n" for n in names))
subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i','out/list.txt','-c','copy','out/film.tmp.mp4'],check=True); os.rename('out/film.tmp.mp4','out/Minimoa-film-ouverture-v1.mp4')
