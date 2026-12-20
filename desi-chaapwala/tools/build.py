#!/usr/bin/env python3
"""Desi Chaapwala site generator. Run from the desi-chaapwala/ folder: python3 tools/build.py"""
import json, re, time, html
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MENU = json.loads((ROOT / 'tools/menu.json').read_text())
VER = str(int(time.time()))

Z = 'https://assets.zyrosite.com/cdn-cgi/image/format=auto,{}/mxBrDNDVxVIKMRGb/'
def zimg(name, w=900, h=None):
    return Z.format(f'w={w}' + (f',h={h},fit=crop' if h else '')) + name

IMG = {
    'logo': zimg('desi-chaapwala-m6Lvn2rnNDiyaW8z.png', 300),
    'malai': zimg('malai-chaap-dJoNV32jXEsk8wOY.PNG', 900, 900),
    'tandoori': zimg('tandoori-chaap-AoPNlLoRL9i8X5oQ.PNG', 1600, 900),
    'tandoori_sq': zimg('tandoori-chaap-AoPNlLoRL9i8X5oQ.PNG', 900, 900),
    'steam': zimg('steam-momos-AR0V9jXrlJSZaxQJ.PNG', 900, 900),
    'noodles': zimg('veg-noodles-Yyv2nW1RX4uVp0x4.PNG', 900, 900),
    'tmomos': zimg('tandoori-momos-mv0lenZRw1C1kb6N.PNG', 900, 900),
    'dal': zimg('dal_mahknhi-mjEvayDGgjFojvDj.jpg', 900, 900),
    'samosa': zimg('veg-samosa-ALpbv1NRrlf4G2Ex.PNG', 900, 900),
    'shake1': zimg('cheesecake_blast_milkshake-2-dOq8GyB4rzhOWMzG.png', 500),
    'shake2': zimg('ice_cream_milkshake-copy-YleqRvweqzT9qjGQ.png', 500),
    'shake3': zimg('2_no_bg-YNqP0y68JkIWEQBd.png', 500),
    'burger': zimg('butter-chicken-burger-YX4yk59xQ3U1NzDk.png', 1400),
    'poster': zimg('rock-and-roll1_page-0001-AoPeQJ0XV6Ha9Evo.jpg', 1000),
    'store': zimg('storefront-2-YbNyGPa3oPINgNWY.png', 1200),
    'cover': zimg('cover-photo-AR0V9jVkRksjww1n.PNG', 1440),
}
PHONE = '(647) 847-5110'
TEL = 'tel:+16478475110'
EMAIL = 'info@desichaapwala.ca'
ADDR1, ADDR2 = '529 Evans Avenue', 'Etobicoke, ON M8W 2V7'
DOORDASH = 'https://www.doordash.com/store/desi-chaapwala-toronto-25983604/'
UBER = 'https://www.ubereats.com/ca/store/desi-chaapwala/cojuJFXwVpKnXJ_Nb0Bkew'
MAPS = 'https://www.google.com/maps/search/?api=1&query=Desi+Chaapwala+529+Evans+Avenue+Etobicoke+ON'
MAP_EMBED = 'https://maps.google.com/maps?q=529%20Evans%20Avenue%2C%20Etobicoke%2C%20ON%20M8W%202V7&z=15&output=embed'
SOC = [('Instagram', 'https://www.instagram.com/desichaapwala_etobicoke/'),
       ('Facebook', 'https://www.facebook.com/desichaapwala'),
       ('TikTok', 'https://www.tiktok.com/@desichaapwala')]
TICK = ['Chaap', 'Momos', 'Burgers', 'Rolls', 'Street food']

esc = html.escape
def slug(s): return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
def money(p): return f'${p:.2f}'
def find(name):
    for c in MENU:
        for i in c['items']:
            if i['n'] == name: return i
    raise KeyError(name)
def cat(name): return next(c for c in MENU if c['cat'] == name)
def kind(n):
    if re.search(r'chicken|non veg', n, re.I): return 'nv'
    if 'Momos' in n: return 'ch'
    return 'v'
MARK = {'v': '<i class="vm v" title="Vegetarian"></i>',
        'nv': '<i class="vm nv" title="Non-vegetarian"></i>',
        'ch': '<i class="vm v" title="Veg"></i><i class="vm nv" title="or chicken"></i>'}

def roll(t): return f'<span class="roll"><span data-t="{esc(t)}">{esc(t)}</span></span>'

SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7"/></svg>'
MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6Z"/></svg>'

PAGES = [('menu.html', 'Menu'), ('about.html', 'About'), ('contact.html', 'Contact')]

def head(title, desc, page):
    return f'''<!doctype html>
<html lang="en-CA" data-mode="day">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:image" content="{IMG['cover']}">
<meta name="theme-color" content="#170A1C">
<link rel="icon" href="{IMG['logo']}">
<script>(function(){{var m;try{{m=sessionStorage.getItem('dc-mode')}}catch(e){{}}if(!m){{var h=new Date().getHours();try{{h=+new Intl.DateTimeFormat('en-CA',{{timeZone:'America/Toronto',hour:'numeric',hourCycle:'h23'}}).format(new Date())}}catch(e){{}}m=(h>=7&&h<17)?'day':'night'}}document.documentElement.dataset.mode=m}})()</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@800;900&family=Instrument+Sans:wght@400;500;600;700&family=Noto+Sans+Gurmukhi:wght@600;800&display=swap">
<link rel="stylesheet" href="css/style.css?v={VER}">
<script type="application/ld+json">{json.dumps({"@context":"https://schema.org","@type":"Restaurant","name":"Desi Chaapwala","servesCuisine":["Indian","Punjabi","Indian street food"],"telephone":"+16478475110","email":EMAIL,"address":{"@type":"PostalAddress","streetAddress":ADDR1,"addressLocality":"Etobicoke","addressRegion":"ON","postalCode":"M8W 2V7","addressCountry":"CA"},"openingHours":"Mo-Su 10:00-03:00","url":"https://www.desichaapwala.ca/"})}</script>
</head>
<body data-page="{page}">
<a class="skip" href="#main">Skip to content</a>
<div class="progress" aria-hidden="true"></div>
'''

def header(page):
    links = ''.join(f'<a href="{h}"{" aria-current=page" if h.startswith(page) else ""}>{roll(t)}</a>' for h, t in PAGES)
    mlinks = ''.join(f'<a href="{h}">{t}</a>' for h, t in [('index.html', 'Home')] + PAGES)
    return f'''<header class="nav">
  <a class="brand" href="index.html" aria-label="Desi Chaapwala, home">
    <span class="brand-badge"><img src="{IMG['logo']}" alt="Desi Chaapwala logo" width="64" height="64"></span>
    <span class="brand-t">Desi Chaapwala<small>Etobicoke</small></span>
  </a>
  <nav class="nav-links" aria-label="Main">{links}</nav>
  <div class="nav-r">
    <span class="status" data-open-status>Open every day till 3 AM</span>
    <button class="mode" type="button" data-mode-toggle aria-label="Switch day or night look"><span class="m-sun">{SUN}</span><span class="m-moon">{MOON}</span></button>
    <a class="btn btn-line nav-call" href="{TEL}">{roll('Call')}</a>
    <a class="btn btn-hot" href="{DOORDASH}" target="_blank" rel="noopener">{roll('Order online')}</a>
    <button class="nav-menu" type="button" aria-expanded="false" aria-controls="menu" aria-label="Open menu"><span></span><span></span></button>
  </div>
</header>
<div class="mmenu" id="menu" hidden>
  <nav aria-label="Mobile">{mlinks}</nav>
  <div class="mmenu-foot">
    <p class="status" data-open-status>Open every day till 3 AM</p>
    <div class="btns"><a class="btn btn-hot" href="{DOORDASH}" target="_blank" rel="noopener">Order online</a><a class="btn btn-line" href="{TEL}">Call {PHONE}</a></div>
  </div>
</div>
'''

FRINGE = '<div class="fringe" aria-hidden="true"></div>'

def hours_card():
    days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    rows = ''.join(f'<li data-day="{(i + 1) % 7}"><span>{d}</span><span>10 AM to 3 AM</span></li>' for i, d in enumerate(days))
    return f'''<div class="hcard" data-hours>
  <div class="hc-top"><p class="status big" data-open-status>Open every day till 3 AM</p><p class="hc-today" data-today></p></div>
  <div class="hc-bar"><span class="hc-fill"></span><span class="hc-dot"></span><span class="hc-o">Opens 10 AM</span><span class="hc-c">Closes 3 AM</span></div>
  <ul class="hc-week">{rows}</ul>
  <p class="hc-note">Same hours all week, late nights included.</p>
</div>'''

def footer():
    soc = ''.join(f'<a href="{u}" target="_blank" rel="noopener">{roll(n)}</a>' for n, u in SOC)
    return f'''{FRINGE}
<footer class="foot">
  <div class="foot-top">
    <div class="foot-brand">
      <span class="brand-badge big"><img src="{IMG['logo']}" alt="" width="96" height="96" loading="lazy"></span>
      <p class="foot-stamp">Authentic <b>•</b> Fresh <b>•</b> Desi</p>
      <div class="btns"><a class="btn btn-hot" href="{DOORDASH}" target="_blank" rel="noopener">{roll('Order online')}</a><a class="btn btn-line" href="{TEL}">{roll('Call ' + PHONE)}</a></div>
    </div>
    <div class="foot-cols">
      <div><h3>Find us</h3><p>{ADDR1}<br>{ADDR2}<br>Canada</p><a href="{MAPS}" target="_blank" rel="noopener">{roll('Get directions')}</a></div>
      <div><h3>Hours</h3><p>Monday to Sunday<br>10 AM to 3 AM</p><p><a href="mailto:{EMAIL}">{EMAIL}</a></p></div>
      <div><h3>Explore</h3><a href="menu.html">{roll('Menu')}</a><a href="about.html">{roll('About')}</a><a href="contact.html">{roll('Contact')}</a><a href="{UBER}" target="_blank" rel="noopener">{roll('Uber Eats')}</a></div>
      <div><h3>Follow</h3>{soc}</div>
    </div>
  </div>
  <p class="foot-word" aria-hidden="true">Desi Chaapwala</p>
  <p class="foot-legal">Copyright © 2026 Desi Chaapwala Restaurant. All rights reserved.</p>
</footer>
<nav class="actbar" aria-label="Quick actions">
  <a href="{DOORDASH}" target="_blank" rel="noopener">Order</a><a href="{TEL}">Call</a><a href="{MAPS}" target="_blank" rel="noopener">Directions</a>
</nav>
'''

def scripts(*extra):
    return ''.join(f'<script src="js/{s}.js?v={VER}" defer></script>' for s in ('site',) + extra) + '\n</body>\n</html>\n'

def kicker(t, gur=''):
    g = f'<span class="gur" lang="pa">{gur}</span>' if gur else ''
    return f'<p class="kicker">{g}{t}</p>'

def price_tag(p): return f'<span class="tag">{money(p)}</span>'

# ------------------------------------------------------------------ HOME
PLATE = [('Malai Chaap', IMG['malai']), ('Tandoori Chaap', IMG['tandoori_sq']), ('Tandoori Momos', IMG['tmomos']),
         ('Steam Momos', IMG['steam']), ('Dal Makhni', IMG['dal']), ('Noodles', IMG['noodles'])]

def home():
    ring = ' • '.join(t.upper() for t in TICK) + ' • '
    plate_imgs = ''.join(f'<img class="pl-img{" on" if i == 0 else ""}" src="{u}" alt="{esc(n)}" data-i="{i}"{" fetchpriority=high" if i == 0 else " loading=lazy"}>' for i, (n, u) in enumerate(PLATE))
    plate_btns = ''.join(f'<button type="button" class="pl-b{" on" if i == 0 else ""}" data-i="{i}" data-name="{esc(n)}" data-price="{money(find(n)["p"])}" aria-label="Show {esc(n)}" aria-pressed="{"true" if i == 0 else "false"}"><img src="{u}" alt="" loading="lazy"></button>' for i, (n, u) in enumerate(PLATE))
    tick = ''.join(f'<span>{t}</span><i aria-hidden="true">✦</i>' for t in TICK) * 2

    lunch = cat('Lunch Specials (Till 5pm Everyday)')['items']
    lunch_cards = ''
    for it in lunch:
        inc = ''
        if it['d']:
            parts = re.sub(r'^Typically includes ', '', it['d']).rstrip('.')
            parts = [x.replace('a dessert like ', '') for x in re.split(r', (?:and )?| and ', parts)]
            inc = '<ul class="inc">' + ''.join(f'<li>{esc(p)}</li>' for p in parts) + '</ul>'
        else:
            inc = '<p class="inc-n">A bigger home-style spread. Ask the team what is cooking today.</p>'
        lunch_cards += f'<article class="ls-card">{MARK[kind(it["n"])]}<h3>{esc(it["n"])}</h3>{inc}<p class="ls-p">{money(it["p"])}</p></article>'
    night = ['Malai Chaap', 'Tandoori Momos', 'Chaapwala Special Maggi', 'Paneer Tikka Roll']
    night_cards = ''
    for n in night:
        it = find(n)
        img = f'<img src="{it["img"]}" alt="" loading="lazy">' if it['img'] else '<span class="ls-ph" aria-hidden="true">✦</span>'
        night_cards += f'<article class="ls-card nightc"><div class="ls-img">{img}</div>{MARK[kind(n)]}<h3>{esc(n)}</h3><p class="ls-p">{money(it["p"])}</p></article>'

    swaad = ''
    for it in cat('Tandoori Swaad')['items']:
        like = f'<span class="like">{esc(it["like"])}</span>' if it['like'] else ''
        swaad += f'''<article class="sw-card">
  <div class="sw-img">{f'<img src="{it["img"]}" alt="{esc(it["n"])}" loading="lazy" draggable="false">' if it['img'] else ''}{like}</div>
  <div class="sw-b">{MARK[kind(it["n"])]}<h3>{esc(it["n"])}</h3><p>{esc(it["d"]) if it["d"] else "Fresh off the tandoor, smoky and full of masala."}</p>{price_tag(it["p"])}</div>
</article>'''

    momos = cat("Chef's Special Momos")['items']
    fallback = IMG['tmomos']
    mo_imgs = ''.join(f'<img class="mo-img{" on" if i == 0 else ""}" src="{it["img"] or fallback}" alt="{esc(it["n"])}" data-i="{i}" loading="lazy">' for i, it in enumerate(momos))
    mo_list = ''.join(f'<li><button type="button" class="mo-b{" on" if i == 0 else ""}" data-i="{i}" aria-pressed="{"true" if i == 0 else "false"}"><span class="mo-n">{esc(it["n"].replace(" Momos", ""))}</span><span class="mo-dots" aria-hidden="true"></span><span class="mo-p">{money(it["p"])}</span></button></li>' for i, it in enumerate(momos))

    rolls = ''
    for it in cat('Rock & Rolls')['items']:
        img = f'<img src="{it["img"]}" alt="{esc(it["n"])}" loading="lazy" draggable="false">' if it['img'] else f'<span class="rl-ph" aria-hidden="true">{esc(it["n"].split()[0])}</span>'
        rolls += f'<article class="rl-card"><div class="rl-img">{img}</div>{MARK[kind(it["n"])]}<h3>{esc(it["n"])}</h3><p>{esc(it["d"]) if it["d"] else "Wrapped hot, loaded with house chutneys."}</p>{price_tag(it["p"])}</article>'

    street = ''
    for it in cat('Street Food')['items']:
        img = f'<img src="{it["img"]}" alt="" loading="lazy">' if it['img'] else ''
        street += f'<li class="st-i"><span class="st-img">{img}</span><span class="st-t"><b>{esc(it["n"])}</b>{f"<small>{esc(it["d"])}</small>" if it["d"] else ""}</span><span class="st-p">{money(it["p"])}</span></li>'

    drinks = ['Mango Lassi', 'Punjabi Sweet Lassi', 'Punjabi Masala Lassi', 'Karak Chai', 'Masala Shikanji (Glass bottle)', 'Mango Mojito']
    dr = ''.join(f'<li><span>{esc(n.replace(" (Glass bottle)", ""))}</span><span class="dr-dots" aria-hidden="true"></span><span>{money(find(n)["p"])}</span></li>' for n in drinks)

    return head('Desi Chaapwala | Authentic Indian street food in Etobicoke, open till 3 AM',
                'Enjoy the best soya chaap in Etobicoke at Desi Chaapwala. Authentic Punjabi street food: chaap, momos, rolls, burgers and thalis, open every day 10 AM to 3 AM.', 'home') + header('index') + f'''
<main id="main">
<section class="hero">
  <div class="hero-copy">
    {kicker('Directly from Punjab to Toronto', 'ਦੇਸੀ ਚਾਪਵਾਲਾ')}
    <h1 class="hero-title"><span class="ht"><span>Authentic</span></span><span class="ht"><span>Malai Chaap</span></span></h1>
    <p class="lede">Authentic Indian style chaap pieces marinated in curd and authentic spices with authentic creamy gravy.</p>
    <div class="btns hero-ctas"><a class="btn btn-hot" href="{DOORDASH}" target="_blank" rel="noopener">{roll('Order online')}</a><a class="btn btn-line" href="menu.html">{roll('See the menu')}</a></div>
    <p class="hero-sub"><span class="status" data-open-status>Open every day till 3 AM</span><span>{ADDR1}, Etobicoke</span></p>
  </div>
  <div class="plate-wrap">
    <div class="plate" data-plate>
      <div class="rays" aria-hidden="true"></div>
      <svg class="ring" viewBox="0 0 400 400" aria-hidden="true"><defs><path id="rp" d="M200,200 m-168,0 a168,168 0 1,1 336,0 a168,168 0 1,1 -336,0"/></defs><text><textPath href="#rp" textLength="1040" lengthAdjust="spacingAndGlyphs">{ring}</textPath></text></svg>
      <div class="pl-disc">{plate_imgs}</div>
      <div class="pl-tag" aria-live="polite"><b data-pl-name>{PLATE[0][0]}</b><span data-pl-price>{money(find(PLATE[0][0])["p"])}</span></div>
    </div>
    <div class="pl-pick" role="group" aria-label="Pick a dish">{plate_btns}</div>
  </div>
</section>

<div class="tk-wrap"><div class="ticker" aria-label="Chaap, momos, burgers, rolls, street food"><div class="tk-track">{tick}</div></div></div>

<section class="clock-sec" id="today">
  <div class="cs-head">
    <div>
      <p class="kicker"><span data-show="day">Till 5 pm, every day</span><span data-show="night">Kitchen open till 3 AM</span></p>
      <h2><span data-show="day">Lunch specials</span><span data-show="night">Late-night cravings</span></h2>
      <p class="lede"><span data-show="day">Thalis and tiffins with curries, rice, roti, raita and dessert, served till 5 pm every day.</span><span data-show="night">The shop runs till 3 AM, seven days a week. These are the plates the night crowd comes back for.</span></p>
    </div>
    <button class="flip" type="button" data-mode-toggle><span class="flip-k"><span class="m-sun">{SUN}</span><span class="m-moon">{MOON}</span></span><span data-show="day">Show the late-night menu</span><span data-show="night">Show the lunch specials</span></button>
  </div>
  <div class="ls-grid" data-show="day">{lunch_cards}</div>
  <div class="ls-grid" data-show="night">{night_cards}</div>
</section>

<section class="swaad" id="tandoor">
  <div class="sec-head">
    <div>{kicker('From the tandoor', 'ਤੰਦੂਰੀ ਸੁਆਦ')}<h2>Tandoori Swaad</h2></div>
    <p class="sec-note">Soya chaap and chicken tikka, marinated in curd and spices, then charred in the tandoor. Drag to browse.</p>
  </div>
  <div class="rail" data-rail><div class="rail-track">{swaad}</div></div>
</section>

<section class="momo" id="momos">
  <div class="mo-stage">
    <div class="steamer"><div class="steam" aria-hidden="true"><i></i><i></i><i></i></div><div class="mo-disc">{mo_imgs}</div></div>
  </div>
  <div class="mo-copy">
    {kicker('Hand made, eight ways')}
    <h2>Chef’s special momos</h2>
    <p class="lede">Hand made dumplings with veg, paneer or chicken. Pick a style to see it.</p>
    <ul class="mo-list" role="group" aria-label="Momo styles">{mo_list}</ul>
    <a class="btn btn-hot" href="{DOORDASH}" target="_blank" rel="noopener">{roll('Order momos')}</a>
  </div>
</section>

<section class="rolls" id="rolls">
  <div class="sec-head">
    <div>{kicker('Wrapped and ready')}<h2>Rock &amp; Rolls</h2></div>
    <p class="sec-note">Seven rolls, from tandoori chaap to crispy chicken. Give them a spin.</p>
  </div>
  <div class="rail roll-rail" data-rail data-roll><div class="rail-track">{rolls}</div></div>
</section>

<section class="burger-band">
  <figure class="bb-img"><img src="{IMG['burger']}" alt="Butter Chicken Burger" loading="lazy"></figure>
  <div class="bb-copy">
    {kicker('Desi twist on the classic')}
    <h2>Burgers with a Punjabi accent</h2>
    <ul class="bb-list">{''.join(f'<li>{MARK[kind(it["n"])]}<span>{esc(it["n"])}</span><b>{money(it["p"])}</b></li>' for it in cat('Burgers')['items'])}</ul>
    <p class="bb-note">{esc(find('Paneer Tikka Burger')['d'])}.</p>
  </div>
</section>

<section class="street" id="street">
  <div class="st-copy">
    {kicker('Chaat counter', 'ਚਾਟ')}
    <h2>Street food, the Delhi way</h2>
    <p class="lede">Samosas, papri, tikki and bhalla, topped with yogurt and tangy chutneys.</p>
    <figure class="st-hero"><img src="{IMG['samosa']}" alt="Veg samosa with chutney" loading="lazy"></figure>
  </div>
  <ul class="st-list">{street}</ul>
</section>

<section class="drinks">
  <div class="shelf" aria-hidden="true">
    <img src="{IMG['shake1']}" alt="" loading="lazy"><img src="{IMG['shake2']}" alt="" loading="lazy"><img src="{IMG['shake3']}" alt="" loading="lazy">
  </div>
  <div class="dr-copy">
    {kicker('Something cold, something chai')}
    <h2>Lassi, chai and shakes</h2>
    <ul class="dr-list">{dr}</ul>
    <a class="link-line" href="menu.html#drinks">{roll('All 23 drinks')}</a>
  </div>
</section>

<section class="story">
  <figure class="story-img"><img src="{IMG['tandoori']}" alt="Tandoori chaap fresh from the tandoor" loading="lazy"></figure>
  <div class="story-copy">
    {kicker('Authentic flavors from Punjab, India')}
    <h2>Cooking is an art that brings joy</h2>
    <p>At Desi Chaapwala Restaurant, we believe that cooking is an art that brings joy and happiness. Inspired by our grandmother and mother, we aim to share the love and taste of authentic Indian food with all communities that brings everyone together.</p>
    <a class="link-line" href="about.html">{roll('Our story')}</a>
  </div>
</section>

<section class="visit-home" id="visit">
  <div class="vh-copy">
    {kicker('Find us')}
    <h2>529 Evans Avenue, Etobicoke</h2>
    <p class="lede">Dine in, take out or order online. Open every single day from 10 AM to 3 AM.</p>
    <div class="btns"><a class="btn btn-hot" href="{MAPS}" target="_blank" rel="noopener">{roll('Get directions')}</a><a class="btn btn-line" href="{TEL}">{roll('Call ' + PHONE)}</a></div>
    <div class="map"><iframe src="{MAP_EMBED}" title="Map to Desi Chaapwala" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
  </div>
  {hours_card()}
</section>
</main>
''' + footer() + scripts('home')

# ------------------------------------------------------------------ MENU
def menu():
    chips = ''.join(f'<a href="#{slug(c["cat"]) if c["cat"] != "Drinks" else "drinks"}">{esc(c["cat"].replace(" (Till 5pm Everyday)", ""))}</a>' for c in MENU)
    secs = ''
    for c in MENU:
        cid = 'drinks' if c['cat'] == 'Drinks' else slug(c['cat'])
        rows = ''
        for it in c['items']:
            k = kind(it['n'])
            th = f'<span class="mi-th"><img src="{it["img"]}" alt="" loading="lazy"></span>' if it['img'] else ''
            like = f'<span class="like sm">{esc(it["like"])}</span>' if it['like'] else ''
            rows += f'''<li class="mi{" has-th" if th else ""}" data-k="{k}" data-q="{esc((it["n"] + " " + it["d"]).lower())}">{th}<div class="mi-b"><p class="mi-n">{MARK[k]}<span>{esc(it["n"])}</span>{like}</p>{f'<p class="mi-d">{esc(it["d"])}</p>' if it["d"] else ""}</div><span class="mi-p">{money(it["p"])}</span></li>'''
        note = '<p class="mcat-note">Served till 5 pm, every day.</p>' if 'Lunch' in c['cat'] else ''
        note = note or ('<p class="mcat-note">Choose veg, paneer or chicken filling.</p>' if 'Momos' in c['cat'] else '')
        secs += f'<section class="mcat" id="{cid}"><div class="mcat-h"><h2>{esc(c["cat"].replace(" (Till 5pm Everyday)", ""))}</h2><span>{len(c["items"])}</span></div>{note}<ul class="mlist">{rows}</ul></section>'
    total = sum(len(c['items']) for c in MENU)
    return head('Menu | Desi Chaapwala, Etobicoke', f'The full Desi Chaapwala menu: {total} dishes of soya chaap, momos, rolls, burgers, chaat, thalis, curries and drinks.', 'menu') + header('menu') + f'''
<main id="main">
<section class="pagehead ph-menu">
  <div>
    {kicker(f'{total} dishes, from tandoor to tiffin', 'ਮੀਨੂ')}
    <h1>The menu</h1>
    <p class="lede">Chaap, momos, rolls, burgers, chaat, thalis and curries. Green squares are vegetarian, red are non-veg.</p>
  </div>
  <div class="btns"><a class="btn btn-hot" href="{DOORDASH}" target="_blank" rel="noopener">{roll('Order on DoorDash')}</a><a class="btn btn-line" href="{UBER}" target="_blank" rel="noopener">{roll('Order on Uber Eats')}</a></div>
</section>
<div class="mbar">
  <label class="msearch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><input type="search" placeholder="Search chaap, momos, lassi" aria-label="Search the menu" data-search></label>
  <label class="vtog"><input type="checkbox" data-veg><span class="vt-k" aria-hidden="true"></span><span>Veg only</span></label>
  <nav class="mchips" aria-label="Menu sections">{chips}</nav>
</div>
<div class="menu-wrap">
{secs}
<p class="m-empty" hidden data-empty>No dishes match that. Try “chaap” or “lassi”.</p>
<aside class="mnote"><p>Prices are from our online ordering menu and may differ in the restaurant. Taxes extra.</p><div class="btns"><a class="btn btn-hot" href="{DOORDASH}" target="_blank" rel="noopener">{roll('Order online')}</a><a class="btn btn-line" href="{TEL}">{roll('Call ' + PHONE)}</a></div></aside>
</div>
</main>
''' + footer() + scripts('menu')

# ------------------------------------------------------------------ ABOUT
def about():
    return head('About Desi Chaapwala | Indian street food in Etobicoke', 'Learn about Desi Chaapwala, an Indian street food restaurant in Etobicoke serving delicious chaap, momos, rolls, bowls and authentic Indian flavors locally.', 'about') + header('about') + f'''
<main id="main">
<section class="pagehead ph-about">
  <div>
    {kicker('About', 'ਸਾਡੀ ਕਹਾਣੀ')}
    <h1>Desi Chaapwala Restaurant</h1>
    <p class="lede big">At Desi Chaapwala Restaurant, we believe that cooking is an art that brings joy and happiness. Inspired by our grandmother and mother, we aim to share the love and taste of authentic Indian food with all communities that brings everyone together. Join us in savoring the authentic flavors directly from Punjab, India to Toronto, Ontario.</p>
  </div>
  <figure class="ph-img"><img src="{IMG['malai']}" alt="Malai chaap in creamy gravy" fetchpriority="high"></figure>
</section>
<section class="pillars">
  <article><span class="pl-k" aria-hidden="true">✦</span><h3>Recipes from home</h3><p>The flavours start with our grandmother and mother, and the way they cooked for the family.</p></article>
  <article><span class="pl-k" aria-hidden="true">✦</span><h3>Punjab to Toronto</h3><p>Authentic flavors from Punjab, India, cooked fresh on Evans Avenue in Etobicoke.</p></article>
  <article><span class="pl-k" aria-hidden="true">✦</span><h3>For every community</h3><p>Good food brings everyone together, so the door stays open from 10 AM to 3 AM, every day.</p></article>
</section>
<section class="poster-sec">
  <figure class="poster"><img src="{IMG['poster']}" alt="Desi Chaapwala Rock and Roll menu poster" loading="lazy"></figure>
  <div class="poster-copy">
    {kicker('Independently run')}
    <h2>Owned and operated in Etobicoke</h2>
    <p>Desi Chaapwala Restaurant is solely owned by Desi Chaapwala Restaurant Inc. and independently operated by Desi Chaapwala Restaurant Inc.</p>
    <div class="btns"><a class="btn btn-hot" href="menu.html">{roll('See the menu')}</a><a class="btn btn-line" href="contact.html">{roll('Contact us')}</a></div>
  </div>
</section>
<section class="story wide">
  <figure class="story-img"><img src="{IMG['tandoori']}" alt="Tandoori chaap" loading="lazy"></figure>
  <div class="story-copy">
    {kicker('Directly from Punjab to Toronto')}
    <h2>Smoky, spicy, made fresh</h2>
    <p>Spicy, smoky and flavorful soya chaap dishes, alongside momos, rolls, bowls and home-style curries. Visit us today or order online.</p>
    <a class="link-line" href="{DOORDASH}" target="_blank" rel="noopener">{roll('Order online')}</a>
  </div>
</section>
</main>
''' + footer() + scripts()

# ------------------------------------------------------------------ CONTACT
def contact():
    dishes = ['Achari Chaap', 'Amritsari Chaap', 'Delhi Masala Momos', 'Honey Chilli Momos']
    cards = ''.join(f'<figure class="cd-card"><img src="{find(n)["img"]}" alt="{esc(n)}" loading="lazy"><figcaption>{esc(n)}</figcaption></figure>' for n in dishes)
    types = ['Party', 'Catering', 'Tiffin service', 'Dine-in', 'Takeout', 'Franchise', 'Something else']
    tchips = ''.join(f'<label class="chip"><input type="radio" name="type" value="{t}"{" checked" if i == 0 else ""}><span>{t}</span></label>' for i, t in enumerate(types))
    return head('Contact Desi Chaapwala | Authentic Indian street food in Toronto', 'Get in touch with Desi Chaapwala in Etobicoke. Location, hours and contact details for dine in, takeout, tiffin service, catering or franchise inquiries.', 'contact') + header('contact') + f'''
<main id="main">
<section class="pagehead ph-contact">
  <div>
    {kicker('Contact us', 'ਸੰਪਰਕ')}
    <h1>Let the food do the talking.</h1>
    <p class="lede">Planning a party, craving your favourite street food, or looking for catering? Call the Desi Chaapwala team and we’ll be happy to help.</p>
    <div class="btns"><a class="btn btn-hot" href="{TEL}">{roll('Call the restaurant')}</a><a class="btn btn-line" href="mailto:{EMAIL}">{roll('Email us')}</a></div>
    <p class="stamp" aria-label="Authentic, fresh, desi">Authentic <b>•</b> Fresh <b>•</b> Desi</p>
  </div>
  <figure class="ph-img store"><img src="{IMG['store']}" alt="Desi Chaapwala storefront on Evans Avenue" fetchpriority="high"></figure>
</section>
<section class="crave">
  <div class="sec-head"><div><h2>Craving chaap, momos &amp; street food?</h2></div><p class="sec-note">Dine-in, takeout, catering or general enquiries.</p></div>
  <div class="cd-grid">{cards}</div>
</section>
<section class="ct-main">
  <div class="ct-info">
    <dl>
      <div><dt>For orders</dt><dd><a href="{TEL}">{PHONE}</a></dd></div>
      <div><dt>Email</dt><dd><a href="mailto:{EMAIL}">{EMAIL}</a></dd></div>
      <div><dt>Address</dt><dd>{ADDR1}<br>{ADDR2}, Canada</dd></div>
      <div><dt>Order online</dt><dd><a href="{DOORDASH}" target="_blank" rel="noopener">DoorDash</a> or <a href="{UBER}" target="_blank" rel="noopener">Uber Eats</a></dd></div>
    </dl>
    {hours_card()}
  </div>
  <form class="enq" data-enq novalidate>
    <h2>Plan a party or catering order</h2>
    <p class="enq-sub">Pick the basics and your message opens ready to send. For same-day orders, calling is fastest.</p>
    <fieldset><legend>What is it for?</legend><div class="chips">{tchips}</div></fieldset>
    <div class="f-row">
      <label class="f"><span>Guests</span><input type="number" name="guests" min="1" max="500" inputmode="numeric" placeholder="e.g. 25"></label>
      <label class="f"><span>Date</span><input type="date" name="date"></label>
    </div>
    <div class="f-row">
      <label class="f"><span>Your name</span><input name="name" autocomplete="name" required></label>
      <label class="f"><span>Phone</span><input name="phone" type="tel" autocomplete="tel" inputmode="tel"></label>
    </div>
    <label class="f"><span>Message <em>Optional</em></span><textarea name="note" rows="3" placeholder="Dishes you would like, spice level, pickup or delivery"></textarea></label>
    <p class="f-err" role="alert" hidden data-err>Please add your name so we know who to reply to.</p>
    <div class="btns"><button class="btn btn-hot" type="submit">{roll('Send by email')}</button><a class="btn btn-line" href="{TEL}">{roll('Or call ' + PHONE)}</a></div>
  </form>
</section>
<section class="map-sec"><div class="map big"><iframe src="{MAP_EMBED}" title="Map to Desi Chaapwala" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div></section>
</main>
''' + footer() + scripts('contact')

for name, fn in [('index', home), ('menu', menu), ('about', about), ('contact', contact)]:
    (ROOT / f'{name}.html').write_text(fn())
print('built', VER, sum(len(c['items']) for c in MENU), 'dishes')
