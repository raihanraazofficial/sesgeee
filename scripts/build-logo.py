"""Draws the SESG logo as SVG files in public/. All text is outlined, so no font is needed to view it.
Needs: pip install fonttools brotli uharfbuzz     Run: python scripts/build-logo.py [output folder]"""
import io,math,sys
from pathlib import Path
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
F=Path(__file__).resolve().parent.parent/'node_modules/@fontsource-variable/archivo/files/archivo-latin-wght-normal.woff2'
fonts={}
def font(w):
    if w not in fonts:
        f=instantiateVariableFont(TTFont(F),{'wght':w}); f.flavor=None
        b=io.BytesIO(); f.save(b); fonts[w]=(f,hb.Font(hb.Face(b.getvalue())))
    return fonts[w]
def text(s,x,y,size,w,track=0):
    f,h=font(w); k=size/f['head'].unitsPerEm; gs=f.getGlyphSet(); o=f.getGlyphOrder()
    b=hb.Buffer(); b.add_str(s); b.guess_segment_properties(); hb.shape(h,b,{'kern':True})
    p=SVGPathPen(gs,ntos=lambda v:f'{v:.2f}'.rstrip('0').rstrip('.'))
    for i,q in zip(b.glyph_infos,b.glyph_positions):
        gs[o[i.codepoint]].draw(TransformPen(p,(k,0,0,-k,x+q.x_offset*k,y))); x+=q.x_advance*k+track*size
    return p.getCommands(),x
def P(r,a,c=(256,256)): a=math.radians(a); return c[0]+r*math.cos(a),c[1]+r*math.sin(a)
DEFS='<defs>'+''.join(f'<linearGradient id="sesg-{i}" gradientUnits="userSpaceOnUse" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"><stop stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>' for i,a,b,x1,y1,x2,y2 in(('ring','#1be7f2','#00a9dc',120,0,392,512),('core','#1f74ff','#0838ac',200,150,312,362),('disc','#06294f','#00142b',0,-66,0,66)))+'</defs>'
N,CY,BL,TE,PB,Wh='#001a36','url(#sesg-ring)','url(#sesg-core)','#12cdb8','#1762e6','#fff'
def mid(s,x,y,size):
    _,e=text(s,0,0,size,700); return text(s,x-e/2,y,size,700)[0]
def arc(cx,cy,r,a,b):
    p,q=P(r,a-90,(cx,cy)),P(r,b-90,(cx,cy)); return f'M{p[0]:.1f} {p[1]:.1f}A{r} {r} 0 0 1 {q[0]:.1f} {q[1]:.1f}'
W=f'fill="{Wh}"'; K=f'fill="{N}"'; T=f'fill="{TE}"'
L=lambda w,cap='round':f'fill="none" stroke="{Wh}" stroke-width="{w}" stroke-linecap="{cap}" stroke-linejoin="round"'
R=lambda x,y,w,h,f,r=0:f'<rect x="{x}" y="{y}" width="{w}" height="{h}"'+(f' rx="{r}"' if r else '')+f' {f}/>'
# every icon is drawn on a 500 unit tile centred on 250,250
ev=f'<path {W} d="M70 316q-4-14 0-28l6-20q18-8 42-10l34-32q14-12 32-12h60q18 0 27 13l20 31 26 5q15 3 15 20v45H88q-14 0-18-12z"/><path {K} d="M140 259l27-24q6-5 14-5h20v29zM212 230h32q9 0 14 7l14 22h-60z"/>'
ev+=''.join(f'<circle cx="{x}" cy="324" r="31.500" {W} stroke="{N}" stroke-width="8"/><circle cx="{x}" cy="324" r="10" {K}/>' for x in(127,284))
ev+=R(346,128,64,206,W,8)+R(357,142,42,36,K,3)+R(368,153,20,14,W)+R(357,196,42,14,T)+f'<path {T} d="M385 226h-17l-11 44h15l-6 46 30-60h-15z"/>'+R(338,338,80,14,W,3)+f'<path {L(9)} d="M410 306q24-2 24-28V236"/>'+R(422,212,24,26,W,4)
fg=f'<path {W} d="M237 226h24l16 160h-56z"/><circle cx="249" cy="204" r="27" {W}/><path {L(17,"butt")} d="{arc(249,204,49,-47,47)}{arc(249,204,80,-47,47)}{arc(249,204,111,-47,47)}"/><circle cx="322" cy="346" r="16" {W}/><path {L(14,"butt")} d="{arc(322,346,36,-22,80)}{arc(322,346,62,-22,80)}{arc(322,346,88,-22,80)}"/><path {W} d="{mid("5G",139,356,108)}"/>'
pins=''.join(f'M{p} 111V146M{p} 364V399M106 {p+5}H141M359 {p+5}H394' for p in(186,218,250,282,314))
ai=f'<path {L(14,"butt")} d="{pins}"/>'+R(159,164,182,182,L(18),16)+f'<path {W} d="{mid("AI",250,299,126)}"/>'
def tower(x,w,top,a1,a2,arm):
    b=362; n=13; m=lambda s:f'M{x-s*w} {b}L{x-s*n} {a2}V{a1}M{x-s*w} {b}L{x+s*w*.72:.0f} {b-(b-a2)*.36:.0f}L{x-s*w*.55:.0f} {b-(b-a2)*.7:.0f}L{x+s*n} {a2}M{x-s*n} {a2}L{x+s*n} {a1}M{x-s*arm} {a1}L{x-s*n} {a1-17}M{x-s*arm} {a2}L{x-s*n} {a2-17}M{x-s*arm} {a1}v15M{x-s*arm} {a2}v15'
    return f'<path {L(9)} d="{m(1)}{m(-1)}M{x-arm} {a1}H{x+arm}M{x-arm} {a2}H{x+arm}{top}"/>'
gr=tower(127,29,'M114 190L127 140 140 190',190,242,62)+tower(357,35,'M344 164L312 115H402L370 164M344 164L382 117M370 164L332 117',164,214,66)
gr+=R(72,361,345,18,W,3)+R(178,290,94,74,W,3)+''.join(R(x,y,16,16,K) for x in(203,231) for y in(308,334))+f'<path {L(8)} d="M200 243Q250 240 288 216M200 272Q265 272 318 232"/>'
ba=R(184,128,98,22,W,7)+R(148,156,170,234,W,20)+R(178,190,110,36,T,3)+R(178,244,110,36,T,3)+f'<path {T} d="M228 298h27l-9 23h20l-39 49 9-34h-22z"/><path {L(13)} d="M318 324q46 0 46-46V180"/>'+R(351,112,26,32,W,3)+f'<path {W} d="M336 141h56v24l-14 18h-28l-14-18z"/>'
q=lambda u,v:f'{58+190*u+50*v:.1f} {214+117*v:.1f}'
cells=''
for i in range(4):
    for j in range(3):
        u0,v0=.055+i*.2275,.085+j*.285; cells+=f'M{q(u0,v0)}L{q(u0+.195,v0)}L{q(u0+.195,v0+.235)}L{q(u0,v0+.235)}z'
rn=f'<path {W} stroke="{Wh}" stroke-width="8" stroke-linejoin="round" d="M{q(.01,.03)}L{q(.99,.03)}L{q(.99,.97)}L{q(.01,.97)}z"/><path fill="{PB}" d="{cells}"/>'+R(180,329,22,35,W)
rn+=f'<path {W} d="M355 205h14l6 159h-26z"/>'+''.join(f'<path transform="translate(362 194) rotate({a})" {W} d="M-7 0Q-13-36 2-92 13-44 8 0z"/>' for a in(4,124,250))+f'<circle cx="362" cy="194" r="16" {W} stroke="{N}" stroke-width="6"/>'
icons=[ev,fg,ai,gr,ba,rn]
f1=lambda pts:'M'+'L'.join(f'{x:.2f} {y:.2f}' for x,y in pts)+'z'
def mark(detail=True):
    V=[P(180,-90+60*i) for i in range(6)]
    o=DEFS+f'<path fill="{N}" stroke="{CY}" stroke-width="8" d="{f1(V)}"/><path stroke="{CY}" stroke-width="10" d="'+''.join(f'M256 256L{x:.2f} {y:.2f}' for x,y in V)+'"/>'
    o+=f'<path fill="{BL}" stroke="{CY}" stroke-width="13" d="{f1([P(104,-90+60*i) for i in range(6)])}"/><path {W} d="M250 188h39l-25 50h41l-71 92 21-66h-44z"/>'
    for (x,y),ic in zip(V,icons):
        o+=f'<circle cx="{x:.2f}" cy="{y:.2f}" r="70" fill="{CY}"/>'+(f'<circle r="62" fill="url(#sesg-disc)" transform="translate({x:.2f} {y:.2f})"/>' if detail else '')
        if detail:o+=f'<g transform="translate({x:.2f} {y:.2f}) scale(.28) translate(-250 -250)">{ic}</g>'
    return o
# The mark on its navy square, for light pages. Dark pages use the mark without the square.
# rx=0 gives a full square for app icons, which phones round off themselves.
NAVY='#0b1233'
def tile(detail=True,rx=84,square=True):
    back=f'<rect width="512" height="512" rx="{rx}" fill="{NAVY}"/>' if square else ''
    return f'{back}<g transform="translate(256 256) scale({.9 if detail else .92}) translate(-256 -256)">{mark(detail)}</g>'
A='xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sustainable Energy &amp; Smart Grid Research Group"'
svg=lambda vb,b:f'<svg {A} viewBox="{vb}">{b}</svg>'
def lock(t,square=True):
    x=572;a,w=text('Sustainable Energy &',x,238,142,700,-.012);b,w2=text('Smart Grid Research Group',x,386,142,700,-.012)
    return svg(f'0 0 {max(w,w2)+8:.0f} 512',tile(square=square)+f'<path fill="{t}" d="{a}{b}"/>')
out=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parent.parent/'public'
for n,t in{'sesg-logo':lock(NAVY),'sesg-logo-white':lock('#fff',False),'sesg-mark':svg('0 0 512 512',tile()),'sesg-mark-transparent':svg('0 0 512 512',mark()),'app-icon':svg('0 0 512 512',tile(rx=0)),'favicon':svg('0 0 512 512',tile(False))}.items():
    (out/f'{n}.svg').write_text(t)
