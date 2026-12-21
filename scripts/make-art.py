"""Generates the self-hosted illustrations in public/img/*.svg (original artwork, brand palette).
Run:  python3 scripts/make-art.py"""
import random, math
BLUE,ORANGE,GREEN,PURPLE,DARK='#0056b3','#f97316','#059669','#7c3aed','#0f172a'

def code_lines(x,y,w,rows,seed,cols=(ORANGE,'#38bdf8',GREEN,'#a78bfa','#e2e8f0'),lh=22,h=9):
    r=random.Random(seed); out=[]
    for i in range(rows):
        ind=r.choice([0,0,24,24,48]); cx=x+ind
        for _ in range(r.randint(1,3)):
            lw=r.randint(30,110)
            if cx+lw>x+w: break
            out.append(f'<rect x="{cx}" y="{y+i*lh}" width="{lw}" height="{h}" rx="{h/2}" fill="{r.choice(cols)}" opacity=".9"/>')
            cx+=lw+10
    return '\n'.join(out)

def laptop(cx,cy,w,screen_inner,lid='#1e293b'):
    h=w*0.62; x=cx-w/2; y=cy-h/2
    return f'''<g>
 <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="14" fill="{lid}" stroke="#334155" stroke-width="3"/>
 <rect x="{x+12}" y="{y+12}" width="{w-24}" height="{h-24}" rx="6" fill="#0b1220"/>
 {screen_inner(x+12,y+12,w-24,h-24)}
 <path d="M{x-w*0.07} {y+h+6} h{w*1.14} a10 10 0 0 1 -10 12 h-{w*1.14-20} a10 10 0 0 1 -10 -12z" fill="#cbd5e1"/>
 <rect x="{cx-w*0.09}" y="{y+h+6}" width="{w*0.18}" height="5" rx="2.5" fill="#94a3b8"/>
</g>'''

def defs(extra=''):
    return f'''<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#071a3a"/><stop offset=".55" stop-color="#0a3d7a"/><stop offset="1" stop-color="{BLUE}"/></linearGradient>
<linearGradient id="brand" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="{BLUE}"/><stop offset="1" stop-color="{ORANGE}"/></linearGradient>
<radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#60a5fa" stop-opacity=".55"/><stop offset="1" stop-color="#60a5fa" stop-opacity="0"/></radialGradient>
<pattern id="dots" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.6" fill="#fff" opacity=".12"/></pattern>
<filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#000" flood-opacity=".35"/></filter>
{extra}</defs>'''

def svg(w,h,title,body,extra_defs=''):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="{title}" preserveAspectRatio="xMidYMid slice">\n{defs(extra_defs)}\n{body}\n</svg>\n'

def gear(cx,cy,r,color,teeth=8,op=1):
    pts=[]
    for i in range(teeth*2):
        a=math.pi*i/teeth; rr=r if i%2==0 else r*0.8
        for da in (-0.12,0.12):
            pts.append(f'{cx+rr*math.cos(a+da):.1f},{cy+rr*math.sin(a+da):.1f}')
    return f'<g opacity="{op}"><polygon points="{" ".join(pts)}" fill="{color}"/><circle cx="{cx}" cy="{cy}" r="{r*0.38}" fill="#0a3d7a"/></g>'

# ---------- 1. HOME HERO: innovation hub ----------
def hero():
    scr=lambda x,y,w,h: f'<rect x="{x+16}" y="{y+14}" width="{w-32}" height="22" rx="4" fill="#1e293b"/><circle cx="{x+30}" cy="{y+25}" r="4" fill="#ef4444"/><circle cx="{x+44}" cy="{y+25}" r="4" fill="#fbbf24"/><circle cx="{x+58}" cy="{y+25}" r="4" fill="#22c55e"/>'+code_lines(x+24,y+58,w-48,10,7)
    b=f'''<rect width="1200" height="1000" fill="url(#bg)"/><rect width="1200" height="1000" fill="url(#dots)"/>
<circle cx="600" cy="520" r="430" fill="url(#glow)"/>
{gear(150,170,90,ORANGE,9,.18)}{gear(1080,860,120,GREEN,10,.16)}{gear(1010,140,60,'#38bdf8',8,.2)}
<g stroke="#38bdf8" stroke-width="2.5" fill="none" opacity=".35"><path d="M0 760 H220 V690 H380"/><path d="M1200 320 H980 V400 H860"/><path d="M0 300 H140 V380"/><path d="M1200 640 H1060 V560"/></g>
<g fill="#38bdf8" opacity=".6"><circle cx="380" cy="690" r="6"/><circle cx="860" cy="400" r="6"/><circle cx="140" cy="380" r="6"/><circle cx="1060" cy="560" r="6"/></g>
<g filter="url(#sh)">{laptop(600,560,640,scr)}</g>
<g filter="url(#sh)" transform="translate(120 150)"><rect width="250" height="170" rx="22" fill="#fff"/><text x="24" y="42" font-family="system-ui,sans-serif" font-size="17" font-weight="700" fill="{DARK}">Course progress</text>
<rect x="24" y="64" width="202" height="12" rx="6" fill="#e2e8f0"/><rect x="24" y="64" width="150" height="12" rx="6" fill="{GREEN}"/>
<g fill="{BLUE}"><rect x="24" y="100" width="26" height="46" rx="5" opacity=".5"/><rect x="62" y="84" width="26" height="62" rx="5" opacity=".7"/><rect x="100" y="110" width="26" height="36" rx="5" opacity=".5"/><rect x="138" y="76" width="26" height="70" rx="5"/><rect x="176" y="92" width="26" height="54" rx="5" opacity=".8"/></g></g>
<g filter="url(#sh)" transform="translate(850 190)"><rect width="230" height="110" rx="22" fill="#fff"/><circle cx="56" cy="55" r="28" fill="{ORANGE}"/><path d="M56 38 l5 12 13 1 -10 9 3 13 -11 -7 -11 7 3 -13 -10 -9 13 -1z" fill="#fff"/>
<text x="100" y="50" font-family="system-ui,sans-serif" font-size="16" font-weight="800" fill="{DARK}">Certified</text><text x="100" y="74" font-family="system-ui,sans-serif" font-size="14" fill="#64748b">Job-ready skills</text></g>
<g filter="url(#sh)" transform="translate(870 720)"><rect width="200" height="96" rx="20" fill="#fff"/><path d="M44 24 l-14 28 h18 l-6 26 22 -34 h-17z" fill="{ORANGE}"/><text x="82" y="46" font-family="system-ui,sans-serif" font-size="16" font-weight="800" fill="{DARK}">Solar</text><text x="82" y="68" font-family="system-ui,sans-serif" font-size="13" fill="#64748b">Clean power</text></g>
<g filter="url(#sh)" transform="translate(110 740)"><rect width="190" height="96" rx="20" fill="#fff"/><rect x="26" y="26" width="42" height="44" rx="8" fill="{PURPLE}"/><path d="M36 38 v-4 a11 11 0 0 1 22 0 v4" stroke="#fff" stroke-width="4" fill="none"/><text x="82" y="46" font-family="system-ui,sans-serif" font-size="16" font-weight="800" fill="{DARK}">Store</text><text x="82" y="68" font-family="system-ui,sans-serif" font-size="13" fill="#64748b">Top gadgets</text></g>
<rect x="0" y="900" width="1200" height="100" fill="url(#brand)" opacity=".18"/>'''
    return svg(1200,1000,'Illustration of a laptop with code surrounded by learning, certification, solar and store cards',b)

# ---------- 2. ACADEMY: students ----------
def person(x,y,skin,shirt,hair,s=1.0):
    return f'''<g transform="translate({x} {y}) scale({s})"><path d="M-62 140 q0 -70 62 -70 q62 0 62 70z" fill="{shirt}"/><rect x="-12" y="52" width="24" height="26" rx="8" fill="{skin}"/>
<circle cx="0" cy="22" r="40" fill="{skin}"/><path d="M-42 18 q2 -46 44 -44 q40 2 40 40 q-14 -22 -42 -22 q-24 0 -42 26z" fill="{hair}"/><circle cx="-14" cy="26" r="3.4" fill="{DARK}"/><circle cx="16" cy="26" r="3.4" fill="{DARK}"/><path d="M-8 42 q8 7 16 0" stroke="{DARK}" stroke-width="3" fill="none" stroke-linecap="round"/></g>'''
def students():
    scr=lambda x,y,w,h: code_lines(x+10,y+12,w-20,3,3,lh=16,h=6)
    b=f'''<rect width="560" height="384" fill="url(#bg)"/><rect width="560" height="384" fill="url(#dots)"/>
<g filter="url(#sh)"><rect x="24" y="24" width="250" height="132" rx="14" fill="#0b1220" stroke="#334155" stroke-width="3"/>{code_lines(46,50,206,5,11,lh=22)}</g>
<g filter="url(#sh)"><rect x="298" y="34" width="238" height="112" rx="14" fill="#fff"/><text x="320" y="68" font-family="system-ui,sans-serif" font-size="17" font-weight="800" fill="{DARK}">Live class</text>
<rect x="320" y="84" width="194" height="10" rx="5" fill="#e2e8f0"/><rect x="320" y="84" width="140" height="10" rx="5" fill="{ORANGE}"/><rect x="320" y="108" width="194" height="10" rx="5" fill="#e2e8f0"/><rect x="320" y="108" width="100" height="10" rx="5" fill="{BLUE}"/><circle cx="508" cy="54" r="7" fill="#ef4444"/></g>
{person(150,170,'#c68642',ORANGE,'#1f1308')}{person(410,166,'#8d5524',GREEN,'#0b0b0b',1.05)}
<g filter="url(#sh)">{laptop(150,300,200,scr)}</g><g filter="url(#sh)">{laptop(410,300,200,scr)}</g>
<rect x="0" y="346" width="560" height="38" fill="#0b1220" opacity=".7"/>'''
    return svg(560,384,'Two students learning to code on laptops in a live class',b)

# ---------- 3. ACADEMY: solar practical ----------
def solar():
    panels=''
    for r in range(3):
        for c in range(5):
            x=150+c*104+r*-16; y=190+r*64
            panels+=f'<g transform="translate({x} {y})"><polygon points="12,0 112,0 100,56 0,56" fill="#12356b" stroke="#9fb8d9" stroke-width="3"/><path d="M45 0 L33 56 M79 0 L67 56 M6 28 H106" stroke="#5b8cc9" stroke-width="2" opacity=".8"/></g>'
    b=f'''<defs2/><rect width="800" height="448" fill="url(#sky)"/>
<circle cx="640" cy="110" r="150" fill="url(#sun)"/><circle cx="640" cy="110" r="52" fill="#fde68a"/>
<g stroke="#fde68a" stroke-width="6" stroke-linecap="round" opacity=".8">{''.join(f'<line x1="{640+78*math.cos(a):.0f}" y1="{110+78*math.sin(a):.0f}" x2="{640+104*math.cos(a):.0f}" y2="{110+104*math.sin(a):.0f}"/>' for a in [i*math.pi/6 for i in range(12)])}</g>
<path d="M0 330 Q200 290 400 320 T800 300 V448 H0z" fill="#0f2f2a"/><path d="M0 380 Q250 350 500 372 T800 360 V448 H0z" fill="#134e4a"/>
<g filter="url(#sh)">{panels}</g>
<g filter="url(#sh)"><rect x="40" y="250" width="86" height="120" rx="12" fill="#e2e8f0" stroke="#94a3b8" stroke-width="3"/><rect x="54" y="266" width="58" height="34" rx="5" fill="#0b1220"/><path d="M62 284 h10 l6 -10 8 18 6 -8 h10" stroke="{GREEN}" stroke-width="3" fill="none"/><circle cx="62" cy="328" r="6" fill="{GREEN}"/><circle cx="84" cy="328" r="6" fill="{ORANGE}"/><circle cx="106" cy="328" r="6" fill="#94a3b8"/></g>
<g filter="url(#sh)"><rect x="660" y="300" width="96" height="70" rx="10" fill="#e2e8f0" stroke="#94a3b8" stroke-width="3"/><rect x="672" y="312" width="72" height="14" rx="4" fill="{GREEN}"/><rect x="672" y="332" width="48" height="14" rx="4" fill="{GREEN}" opacity=".7"/><rect x="740" y="322" width="10" height="22" rx="3" fill="#94a3b8"/></g>
<path d="M126 330 C150 330 150 372 190 372 H650" stroke="{ORANGE}" stroke-width="5" fill="none" stroke-dasharray="2 12" stroke-linecap="round"/>'''
    ex='''<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e3a8a"/><stop offset=".6" stop-color="#f97316"/><stop offset="1" stop-color="#fbbf24"/></linearGradient>
<radialGradient id="sun"><stop offset="0" stop-color="#fef3c7" stop-opacity=".9"/><stop offset="1" stop-color="#fef3c7" stop-opacity="0"/></radialGradient>'''
    return svg(800,448,'Solar panels and inverter on a hillside at sunrise',b.replace('<defs2/>',''),ex)

# ---------- 4. SHOWCASE: devices ----------
def showcase():
    scr=lambda x,y,w,h: f'<rect x="{x}" y="{y}" width="{w}" height="{h*0.34}" fill="url(#brand)" opacity=".9"/><text x="{x+18}" y="{y+h*0.2}" font-family="system-ui,sans-serif" font-size="22" font-weight="800" fill="#fff">MBTECH Store</text>'+''.join(f'<rect x="{x+18+i*(w-36)/3}" y="{y+h*0.42}" width="{(w-36)/3-10}" height="{h*0.4}" rx="8" fill="#1e293b"/><circle cx="{x+18+i*(w-36)/3+((w-36)/3-10)/2}" cy="{y+h*0.56}" r="14" fill="{[ORANGE,GREEN,PURPLE][i]}" opacity=".9"/>' for i in range(3))
    b=f'''<rect width="800" height="600" fill="url(#bg)"/><rect width="800" height="600" fill="url(#dots)"/><circle cx="400" cy="320" r="300" fill="url(#glow)"/>
<g filter="url(#sh)">{laptop(400,300,460,scr)}</g>
<g filter="url(#sh)" transform="translate(600 250) rotate(6)"><rect width="130" height="250" rx="22" fill="#0b1220" stroke="#475569" stroke-width="4"/><rect x="9" y="20" width="112" height="210" rx="10" fill="#fff"/><rect x="9" y="20" width="112" height="70" rx="10" fill="{ORANGE}"/><rect x="22" y="104" width="86" height="40" rx="8" fill="#e2e8f0"/><rect x="22" y="154" width="86" height="40" rx="8" fill="#e2e8f0"/><rect x="40" y="205" width="50" height="14" rx="7" fill="{GREEN}"/><rect x="44" y="8" width="42" height="7" rx="3.5" fill="#334155"/></g>
<g filter="url(#sh)" transform="translate(70 290) rotate(-7)"><rect width="190" height="250" rx="20" fill="#0b1220" stroke="#475569" stroke-width="4"/><rect x="11" y="13" width="168" height="224" rx="10" fill="#fff"/><circle cx="95" cy="82" r="34" fill="{PURPLE}" opacity=".9"/><path d="M80 82 l11 11 20 -24" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="34" y="136" width="122" height="12" rx="6" fill="#e2e8f0"/><rect x="50" y="160" width="90" height="12" rx="6" fill="#e2e8f0"/><rect x="48" y="190" width="94" height="28" rx="14" fill="{BLUE}"/></g>
<g fill="#fde68a"><path d="M150 90 l6 14 15 2 -11 10 3 15 -13 -8 -13 8 3 -15 -11 -10 15 -2z" opacity=".9"/><path d="M690 100 l4 10 10 1 -8 7 2 10 -8 -6 -8 6 2 -10 -8 -7 10 -1z" opacity=".8"/></g>
<rect x="0" y="545" width="800" height="55" fill="url(#brand)" opacity=".2"/>'''
    return svg(800,600,'Laptop, phone and tablet showing an online tech store',b)

for name,fn in [('hero-hub',hero),('academy-students',students),('academy-solar',solar),('store-showcase',showcase)]:
    open(f'public/img/{name}.svg','w').write(fn())
    print(name)
