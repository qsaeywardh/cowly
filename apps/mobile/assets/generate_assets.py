from PIL import Image, ImageDraw, ImageFont
import math, os
OUT=os.path.expanduser('~/workspace/cowly/apps/mobile/assets')
DEEP=(18,61,45); EMER=(29,118,82); SAGE=(167,196,175); IVORY=(247,248,243); GOLD=(198,170,114); DARK=(16,28,23)
S=4
def lerp(a,b,t): return tuple(int(a[i]+(b[i]-a[i])*t) for i in range(3))
def gradient(w,h,top,bottom):
    img=Image.new('RGB',(w,h))
    d=ImageDraw.Draw(img)
    for y in range(h): d.line([(0,y),(w,y)],fill=lerp(top,bottom,y/max(h-1,1)))
    return img
def draw_logo(size, mono=None):
    """Cow-head mark from logo.svg, supersampled. Returns RGBA size x size."""
    n=size*S; img=Image.new('RGBA',(n,n),(0,0,0,0)); d=ImageDraw.Draw(img)
    u=n/100.0
    face=mono or IVORY; horn=mono or GOLD; eye=mono or DEEP; mouth=mono or EMER
    # horns (gold crescents curving up/out)
    for flip in (1,-1):
        cx=50+flip*23
        box=[(cx-10)*u,16*u,(cx+10)*u,46*u]
        d.arc(box, start=200, end=340, fill=horn+(255,), width=int(6*u))
    # ears
    d.ellipse([14*u,40*u,34*u,54*u],fill=face+(255,))
    d.ellipse([66*u,40*u,86*u,54*u],fill=face+(255,))
    # head: rounded shape
    d.rounded_rectangle([26*u,28*u,74*u,80*u],radius=22*u,fill=face+(255,))
    # forehead patch emerald (only color version)
    if not mono:
        d.pieslice([34*u,24*u,66*u,52*u],180,360,fill=EMER+(255,))
        d.rectangle([34*u,38*u,66*u,40*u],fill=EMER+(255,))
    # eyes
    for cx in (40,60): d.ellipse([(cx-3.6)*u,48.4*u,(cx+3.6)*u,55.6*u],fill=eye+(255,))
    # muzzle
    if not mono: d.rounded_rectangle([36*u,60*u,64*u,78*u],radius=9*u,fill=SAGE+(255,))
    for cx in (44,56): d.ellipse([(cx-2.2)*u,66*u,(cx+2.2)*u,70.4*u],fill=eye+(255,))
    d.arc([40*u,62*u,60*u,78*u],20,160,fill=mouth+(255,),width=int(3*u))
    return img.resize((size,size),Image.LANCZOS)
# icon 1024 full bleed gradient + ring + logo
icon=gradient(1024,1024,(23,84,61),DEEP).convert('RGBA')
d=ImageDraw.Draw(icon); d.ellipse([72,72,952,952],outline=GOLD+(160,),width=6)
logo=draw_logo(760); icon.alpha_composite(logo,(132,132))
icon.convert('RGB').save(f'{OUT}/icon.png')
# adaptive foreground: transparent, logo in safe zone (~62%)
fg=Image.new('RGBA',(1024,1024),(0,0,0,0)); fg.alpha_composite(draw_logo(640),(192,192)); fg.save(f'{OUT}/adaptive-icon.png')
# splash 1284x2778
sp=gradient(1284,2778,(23,84,61),DARK).convert('RGBA')
sp.alpha_composite(draw_logo(620),(332,760))
d=ImageDraw.Draw(sp)
fb='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'; fr='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
f1=ImageFont.truetype(fb,150); f2=ImageFont.truetype(fr,52)
for text,font,y,fill in [('COWLY',f1,1460,IVORY),('The Operating System',f2,1660,SAGE),('for Cattle Farming',f2,1740,SAGE)]:
    w=d.textlength(text,font=font); d.text(((1284-w)/2,y),text,font=font,fill=fill+(255,))
d.line([(492,1900),(792,1900)],fill=GOLD+(255,),width=5)
sp.convert('RGB').save(f'{OUT}/splash.png')
# favicon 64 + notification icon 96 white mono transparent
fav=gradient(64,64,(23,84,61),DEEP).convert('RGBA'); fav.alpha_composite(draw_logo(52),(6,6)); fav.save(f'{OUT}/favicon.png')
draw_logo(96,mono=(255,255,255)).save(f'{OUT}/notification-icon.png')
for f in ['icon.png','adaptive-icon.png','splash.png','favicon.png','notification-icon.png']:
    im=Image.open(f'{OUT}/{f}'); print(f,im.size,im.mode,os.path.getsize(f'{OUT}/{f}'))
