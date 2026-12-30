"""Draws the pixel art of watch.html into src/watch/art: penguin, icons, frames. Needs Pillow."""
from PIL import Image,ImageDraw
import os
O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../src/watch/art/');os.makedirs(O,exist_ok=True)
C=dict(k='#1b1a33',b='#2c2b4a',w='#f6f3ff',s='#cfc9e6',o='#ff9a3c',O='#cc5f2a',y='#ffb81f',Y='#c97a12',r='#e8573f',n='#6b3d2a',N='#4b291d',f='#ffcf9f',F='#e8a877',g='#2f7a68',G='#1f5a4e',c='#f4a14a',l='#a9b4ff',L='#6f78d6',p='#ffa3bd',P='#e2708f',d='#dff1ff',e='#59c3ff')
rgb=lambda h:tuple(int(h[i:i+2],16) for i in (1,3,5))+(255,)
def sprite(rows):
    w=max(map(len,rows));im=Image.new('RGBA',(w,len(rows)))
    for y,r in enumerate(rows):
        for x,ch in enumerate(r):
            if ch in C: im.putpixel((x,y),rgb(C[ch]))
    return im
BASE='''
......oooooooo......
.....oOkkkkkkOo.....
....okkkbbkkkkko....
...okkkbkkkkkkkko...
...kkwwwkkkkwwwkk...
..ookwwwwkkwwwwkoo..
.ooOkwwwwwwwwwwkOoo.
.ooOkwkkkwwkkkwkOoo.
.ooOkwwwwyywwwwkOoo.
..ookwwwyyyywwwkoo..
...kkkwwwYYwwwkkk...
...kkkkwwwwwwkkkk...
..kbkkwwwwwwwwkkkk..
..kbkwwwwwwwwwwkkk..
..kbkwwwwwwwwwwkkk..
..kk.wwwwwwwwws.kk..
.....kwwwwwwwsk.....
......kkssssskk.....
.....yyyy..yyyy.....
'''.strip().split('\n')
def var(**ch):
    r=list(BASE)
    for k,v in ch.items(): r[int(k[1:])]=v
    return r
P={
 'listen':BASE,
 'step':var(_15='..kk.wwwwwwwwws.kk..',_17='......kkssssskk.....',_18='....yyyy....yyyy....'),
 'happy':var(_6='.ooOkwwkwwwwkwwkOoo.',_7='.ooOkwkwkwwkwkwkOoo.',_10='kk.kkkwwwYYwwwkkk.kk',_11='kbkkkkkwwwwwwkkkkkbk',_12='.kkkkkwwwwwwwwkkkkk.',_13='...kkwwwwwwwwwwkk...',_14='....kwwwwwwwwwwk....',_15='....kwwwwwwwwwsk....'),
 'ask':var(_6='.ooOkwwkkwwkkwwkOoo.',_7='.ooOkwwkkwwkkwwkOoo.'),
}
for n,r in P.items(): sprite(r).save(O+f'penguin-{n}.png')
# icons: drawn small without smoothing, then outlined
def icon(name,draw,n=26):
    im=Image.new('RGBA',(n,n));d=ImageDraw.Draw(im);d.fontmode='1';draw(d,lambda c:rgb(C[c]))
    out=im.copy();a=im.load()
    for y in range(n):
        for x in range(n):
            if a[x,y][3]==0 and any(0<=x+i<n and 0<=y+j<n and a[x+i,y+j][3] for i,j in ((1,0),(-1,0),(0,1),(0,-1))): out.putpixel((x,y),rgb(C['k']))
    out.save(O+f'icon-{name}.png')
def head(d,c,x,hair,dark,shirt,shirt2,long,face):
    if long: d.rectangle((x,6,x+10,21),fill=c(hair))
    d.rectangle((x+1,3,x+9,6),fill=c(hair));d.rectangle((x,5,x+10,9),fill=c(hair));d.rectangle((x+2,4,x+4,4),fill=c(dark))
    fx=x+2 if face>0 else x+1
    d.rectangle((fx,8,fx+7,15),fill=c('f'));d.rectangle((fx,15,fx+7,15),fill=c('F'));d.rectangle((fx+2,16,fx+5,17),fill=c('F'))
    d.rectangle((fx,7,fx+7,8),fill=c(hair))
    for ex in (2,6) if face>0 else (1,5): d.rectangle((fx+ex-0,10,fx+ex,11),fill=c('k'))
    d.line((fx+3,14,fx+5,14),fill=c('r'));d.rectangle((x,18,x+10,24),fill=c(shirt));d.rectangle((x,23,x+10,24),fill=c(shirt2))
icon('friends',lambda d,c:(head(d,c,1,'n','N','g','G',False,1),head(d,c,14,'N','n','r','O',True,-1)))
def tv(d,c):
    d.line((9,1,13,6),fill=c('L'));d.line((18,1,13,6),fill=c('L'));d.rectangle((2,6,23,21),fill=c('L'));d.rectangle((2,6,23,7),fill=c('l'))
    d.rectangle((4,9,17,18),fill=c('l'));d.polygon([(9,11),(9,16),(13,13.5)],fill=c('w'));d.rectangle((20,10,21,11),fill=c('y'));d.rectangle((20,14,21,15),fill=c('w'));d.rectangle((5,22,7,23),fill=c('k'));d.rectangle((18,22,20,23),fill=c('k'))
icon('drama',tv)
def pig(d,c):
    d.polygon([(4,3),(9,5),(5,10)],fill=c('P'));d.polygon([(21,3),(16,5),(20,10)],fill=c('P'))
    d.rectangle((5,5,20,21),fill=c('p'));d.rectangle((3,8,22,19),fill=c('p'));d.rectangle((6,21,19,21),fill=c('P'))
    d.rectangle((7,10,8,12),fill=c('k'));d.rectangle((17,10,18,12),fill=c('k'));d.rectangle((9,14,16,18),fill=c('P'));d.rectangle((11,15,11,17),fill=c('k'));d.rectangle((14,15,14,17),fill=c('k'));d.rectangle((4,15,5,16),fill=c('r'));d.rectangle((20,15,21,16),fill=c('r'))
icon('peppa',pig)
def mic(d,c):
    d.polygon([(4,20),(6,23),(15,14),(12,11)],fill=c('L'));d.line((5,20,12,13),fill=c('l'))
    d.ellipse((10,2,23,15),fill=c('s'));d.ellipse((12,3,19,9),fill=c('w'))
    for x in range(12,23,3):
        for y in range(4,15,3): d.point((x,y),fill=c('L'))
    d.line((10,10,15,15),fill=c('y'),width=2);d.point((3,23),fill=c('k'))
icon('interviews',mic)
def fish(d,c):
    d.ellipse((2,7,18,20),fill=c('c'));d.polygon([(16,13),(23,7),(23,20)],fill=c('O'));d.polygon([(8,7),(14,7),(13,3),(9,4)],fill=c('O'))
    d.rectangle((8,8,9,19),fill=c('w'));d.rectangle((14,9,15,18),fill=c('w'));d.rectangle((4,11,5,13),fill=c('k'));d.point((4,11),fill=c('w'));d.rectangle((20,2,22,4),fill=c('e'));d.point((20,2),fill=c('w'))
icon('spongebob',fish)
# frames: nine pieces, 5 pixels at each corner
def frame(name,fill,light,dark,depth=0,deep=None,ring=None,inset=False):
    n=16;h=n+depth;im=Image.new('RGBA',(n,h));k=rgb(C['k']);p=im.putpixel
    cut=lambda x,y,hh:min(x,n-1-x)+min(y,hh-1-y)<2 
    for y in range(h):
        for x in range(n):
            if cut(x,y,h): continue
            edge=x in(0,n-1) or y in(0,h-1) or min(x,n-1-x)+min(y,h-1-y)==2
            if edge: p((x,y),k);continue
            col=fill
            if depth and y>=n-1: col=deep
            elif ring and (min(x,n-1-x)<3 or min(y,n-1-y)<3): col=ring
            elif min(x,n-1-x)==1 or min(y,n-1-y)==1 or min(x,n-1-x)+min(y,n-1-y)==3:
                top=(y<x) if False else (y<=n-1-x if x>y else y<n-1-x)
                col=(light if top else dark)
            p((x,y),rgb(col) if isinstance(col,str) else col)
    if depth:
        for x in range(1,n-1):
            if im.getpixel((x,n-1))[3]: p((x,n-1),rgb(deep))
    im.save(O+f'frame-{name}.png')
frame('body','#5d64a6','#7f88cf','#474c86')
frame('paper','#efecf8','#ffffff','#c9c3df')
frame('screen','#2b2a4d','#1b1a33','#4a4980')
frame('key','#d9d5ee','#fbfaff','#b3add0',3,'#8d87b3')
frame('gold','#ffc93d','#fff0ad','#e89b1c',3,'#a86410')
frame('pick','#ffe29a','#fff5cf','#f0c25a',3,'#a86410',ring='#ffb81f')
frame('keydown','#cbc6e4','#b3add0','#e6e2f5');frame('golddown','#f5b92a','#c97a12','#ffe08a')
s=Image.new('RGBA',(7,7))
for y in range(7):
    for x in range(7):
        m=min(x,6-x)+min(y,6-y)
        if m>=2: s.putpixel((x,y),rgb(C['k'] if (m==2 or x in(0,6) or y in(0,6)) else '#8f97dc'))
for i in range(2,5): s.putpixel((i,6-i),rgb('#474c86'))
s.save(O+'screw.png')
# app icon
i=Image.new('RGBA',(32,32),rgb('#5d64a6'));d=ImageDraw.Draw(i);d.rectangle((0,24,31,31),fill=rgb('#474c86'));d.rectangle((0,24,31,24),fill=rgb(C['k']))
q=sprite(BASE);i.alpha_composite(q,(6,6));i.resize((512,512),Image.NEAREST).convert('RGB').save(O+'app.png')

def teatime(d,c):
    d.rectangle((3,10,17,21),fill=c('g'));d.rectangle((3,18,17,21),fill=c('G'));d.rectangle((5,22,15,23),fill=c('G'))
    d.rectangle((18,12,22,13),fill=c('g'));d.rectangle((21,13,22,17),fill=c('g'));d.rectangle((18,17,22,18),fill=c('g'))
    d.rectangle((4,10,16,11),fill=c('F'))
    for x in (6,11):
        for y,dx in ((7,0),(6,1),(5,1),(4,0),(3,0),(2,1)): d.point((x+dx,y),fill=c('w'))
icon('teatime',teatime)
def own(d,c):
    d.rectangle((2,5,23,20),fill=c('r'));d.polygon([(10,9),(10,16),(16,12.5)],fill=c('w'))
icon('own',own)
def add(d,c):
    d.rectangle((10,3,15,22),fill=c('g'));d.rectangle((3,10,22,15),fill=c('g'))
icon('add',add)
