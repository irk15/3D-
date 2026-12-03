#!/usr/bin/env python3
"""Generates the Carusi multi-page site into ../3d-/carusi/"""
import os
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = 'https://images.squarespace-cdn.com/content/v1/663e2b4ff955b05ff117e027/'
TEL = 'tel:+19055845950'
import time as _t
VER = _t.strftime('%Y%m%d%H%M')
MAP = 'https://maps.google.com/?q=16035+Airport+Rd,+Caledon+East,+ON+L7C+1E7'

def im(path, w=1000):
    return f'{B}{path}?format={w}w'

I = {
 'hero1': 'b927145e-6368-46d2-bd2a-f30ea4928acb/Snapinsta.app_354096427_1203938441007391_1356875795259522640_n_1080.jpg',
 'hero2': 'f9a59b06-db85-4f95-bb78-eef65fa26608/Snapinsta.app_464272062_18427058629079802_1438720076747083235_n_1080.jpg',
 'salon': '5924bd2a-6cad-4fc6-b076-7f10f7f11308/IMG_6672.jpg',
 'hero3': 'bad6fc52-8aed-4fd8-89ff-adeb0e16211f/Snapinsta.app_469032349_18434600437079802_6422075502298167501_n_1080.jpg',
 'cut': 'dfe9218a-ea06-421d-ad71-69cb8bef0676/IMG_0462.jpg',
 'colour': 'bfe70991-31cf-4dfb-a163-13bd53a2bb02/IMG_0461.JPG',
 'men': '8dea7a75-2c7c-42ac-98d9-1d29b6d6d85f/IMG_0466.jpg',
 'treat': 'abf6516c-3d41-4414-b13a-04585f11102f/IMG_0297.JPG',
 'event': 'f6c3d66f-657d-48d1-aa9f-ba767e32f906/hairstyle-15.jpg',
 'perm': '2e5d0d88-5b25-468d-b90a-a312bad0b460/D739761A-2DCF-4939-9733-71DDDD628059.JPG',
 'keratin': '14b051dd-ae90-4f67-b947-d4bf018f4cbf/IMG_0460.JPG',
 'albina': '09d0d887-0b01-4480-b5aa-75a9caaf19e9/Albina+image.jpg',
 'perm_j': 'ab00bf7e-96c4-4cd1-8686-6c89d7cba7a8/IMG_0678.jpg',
 'bgbb1': '66833488-0829-4aff-b234-cd134b6b4de3/IMG_2889.jpg',
 'g520': 'd194bef5-4362-4162-8173-2202caf2ffcd/IMG_0520.jpg',
 'g524': 'cf7b785a-153a-48db-8c6b-58889af5bc09/IMG_0524.jpg',
}

GALLERY = [
 'b927145e-6368-46d2-bd2a-f30ea4928acb/Snapinsta.app_354096427_1203938441007391_1356875795259522640_n_1080.jpg',
 'd194bef5-4362-4162-8173-2202caf2ffcd/IMG_0520.jpg',
 'f7bb7a42-aca3-47c9-ba26-c4ed52eabd7e/Snapinsta.app_462879021_18426187411079802_730439468505863349_n_1080.jpg',
 'fca3acf2-9361-4670-a23c-c26c1b080b88/IMG_0522.jpg',
 'b5e94ea2-4d10-440b-a742-881110ab870d/Snapinsta.app_469047548_18434765416079802_8891563939150727606_n_1080.jpg',
 'cf7b785a-153a-48db-8c6b-58889af5bc09/IMG_0524.jpg',
 '999dcc56-2ed7-4bd5-99b2-30b22d12216e/Snapinsta.app_463993559_18427050202079802_2918859680779361035_n_1080.jpg',
 'aa185ffb-d529-460f-b5e3-3ed65ac0be1d/IMG_0517.jpg',
 '58638cc0-5369-43df-8738-42a40f18da01/Snapinsta.app_369884595_343650638245021_5240197523473131001_n_1080.jpg',
 'fec2e0dc-3c09-4583-957b-0386bcd6db1c/Screenshot+2025-01-24+at+11.13.14%E2%80%AFAM.jpg',
 '54b02f8a-bf5f-46d4-a424-5874cf2d2c69/Snapinsta.app_461713019_18423312694079802_5388779610610995974_n_1080.jpg',
 '96968ae3-05c2-4ca1-a32f-7535ebb8717f/Screenshot+2025-01-24+at+11.11.24%E2%80%AFAM.jpg',
 '1fa3cdc6-9c74-46ee-bcb0-a6225eda2af0/Snapinsta.app_344853370_766047851572182_7778056226285560148_n_1080.jpg',
 '0c378358-b767-4dee-9b70-9f5041140d06/IMG_0540.jpg',
 '6d898ab4-078c-4c08-9f00-a4f672c2787a/Screenshot+2025-01-24+at+11.11.51%E2%80%AFAM.jpg',
 '3eae9da7-5e83-4097-a474-449f3e5e04c3/IMG_0457+2.jpg',
 '93b9ea9d-f8e6-4f65-816c-d93b7daae6da/IMG_0521.jpg',
 '2df4fdad-75d8-40d6-afc7-0dae68c64fe5/IMG_0458.jpg',
 'f9a59b06-db85-4f95-bb78-eef65fa26608/Snapinsta.app_464272062_18427058629079802_1438720076747083235_n_1080.jpg',
 'bad6fc52-8aed-4fd8-89ff-adeb0e16211f/Snapinsta.app_469032349_18434600437079802_6422075502298167501_n_1080.jpg',
 'f300e663-8009-4ae7-996c-c1f472cc09f6/Snapinsta.app_466859558_18431296318079802_5297756285845532747_n_1080.jpg',
 '14b051dd-ae90-4f67-b947-d4bf018f4cbf/IMG_0460.JPG',
]

BGBB = [
 '66833488-0829-4aff-b234-cd134b6b4de3/IMG_2889.jpg', 'a4505977-a507-439a-918a-b7d689ec7de8/IMG_0711.jpg',
 '0b9df04e-c46a-47ea-bd11-280f708008ec/IMG_2807.JPEG', '2612ea8e-9de8-4fb5-ad26-d51f20f4c3a4/IMG_2885.jpg',
 'b00701cb-576a-4c13-86b7-65350019ee7c/IMG_0682.jpg', 'bfef353e-2d45-472e-8798-e12e903147c9/IMG_0685.jpg',
 '65d27768-0054-40db-9c99-4047ec4a8866/IMG_2987+2.jpg', '581f8553-aae4-4991-855d-9e1e9bbac67a/IMG_2990.jpg',
 '5ca6cd33-fe3e-4f91-bf36-5056a0b7b379/IMG_0690.jpg', '9f89637e-fcb8-4960-9618-8e0387fa7d2e/IMG_0709.jpg',
 '94c23013-9f8e-430e-8ec6-c17f443056d3/IMG_2901.jpg', '47a72c26-3370-41ee-b2c4-957c0a004e50/IMG_2887.jpg',
]
PERMJ = ['ab00bf7e-96c4-4cd1-8686-6c89d7cba7a8/IMG_0678.jpg', 'a30a1fb5-c197-4d5f-be0b-eceda2e11f78/IMG_0689.jpg',
         '44713c12-19e1-465e-af0e-bbf6da4fe557/IMG_0680.jpg', 'e2dcfe32-1380-4b07-96fd-ebb9599088a0/IMG_0681.jpg']

STYLISTS = [
 ('Albina', 'Albina Racco Carusi', '09d0d887-0b01-4480-b5aa-75a9caaf19e9/Albina+image.jpg'),
 ('Nancy', 'Nancy', '552d6a8c-5626-4a02-ad5b-7c674418de73/Nancy.jpg'),
 ('Charlene', 'Charlene', 'efccd8f4-ff95-401b-85d1-1514f9004b1f/Charlene.jpg'),
 ('Gurminder', 'Gurminder', '0a782862-2963-4e42-a54e-49280f68d8c7/Gurminder.jpg'),
 ('Farah', 'Farah', '2e76686d-0fe2-4305-8b5b-2501bdd76ada/Farah.jpg'),
 ('Ashley', 'Ashley', 'ef5487f1-784c-4f6e-926d-15643cc7722e/Ashley+image.png'),
 ('David or Joseph', 'David &amp; Joseph', '19b7ed30-cc1e-412b-a5c9-bb111c2211f5/D%26J.jpg'),
]
BOOK_SVCS = [('consult','Free consultation'),('cut','Cut &amp; Style'),('colour','Colour &amp; Blonding'),('mens','Men’s Cut'),('treatments','Hair Treatment'),('keratin','Keratin'),('occasions','Special Occasion'),('perms','Perm'),('extensions','Hair Extensions'),('jewellery','Permanent Jewellery'),('jewellery-event','Jewellery Event or Pop-up')]

NAV = [('services.html', 'Services'), ('find-your-look.html', 'Find your look'), ('about.html', 'About'),
       ('gallery.html', 'Gallery'), ('jewellery.html', 'Jewellery'), ('visit.html', 'Visit')]

SERVICES = [
 ('cut', 'Cut &amp; Style', 'cut', 'Tailored cuts that bring out your natural features, finished with styling that suits your lifestyle and personality.', 'Gurminder, for cuts and styling. Nancy, for long hair.'),
 ('colour', 'Colour &amp; Blonding', 'colour', 'Long-lasting colour, from rich all-over shades to highlights and hand-painted balayage.', 'Nancy, Farah and Ashley, our colour and balayage specialists.'),
 ('mens', 'Men’s Cut', 'men', 'Grooming that blends classic and contemporary styles, with real attention to precision and detail.', 'David and Joseph, trained in hairstyling and barbering.'),
 ('treatments', 'Hair Treatments', 'treat', 'Nourishing treatments that restore moisture and shine, with custom options for what your hair needs.', ''),
 ('occasions', 'Special Occasions', 'event', 'Weddings, proms and parties. Styling designed to make an entrance and last all night.', ''),
 ('perms', 'Perm Services', 'perm', 'Volume, texture and lasting curl, customized to your hair type and the look you want.', ''),
 ('extensions', 'Hair Extensions', 'g520', 'Added length and fullness, matched to your colour and texture. Ask about options at your free consultation.', ''),
]

def head(title, desc, extra=''):
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#14201a">
<link rel="preconnect" href="https://api.fontshare.com" crossorigin>
<link rel="preconnect" href="https://images.squarespace-cdn.com">
<link href="https://api.fontshare.com/v2/css?f[]=zodiak@400,500,400i&f[]=switzer@400,500,600&display=swap" rel="stylesheet">
<link rel="icon" href="img/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="img/apple-touch-icon.png">
<link rel="stylesheet" href="css/style.css?v={VER}">
{extra}</head>
'''

def header(active, overlay=False):
    links = '\n'.join(f'      <a href="{h}"{" aria-current=\"page\"" if h == active else ""}>{t}</a>' for h, t in NAV)
    mlinks = '\n'.join(f'    <a href="{h}"{" aria-current=\"page\"" if h == active else ""}><span>{t}</span></a>' for h, t in [('index.html', 'Home')] + NAV)
    return f'''<a class="skip" href="#main">Skip to content</a>
<div class="curtain" aria-hidden="true"></div>
<div class="progress" aria-hidden="true"></div>
<div class="cur" aria-hidden="true"><span></span></div>
<header class="nav{" nav-over" if overlay else ""}">
  <a class="brand" href="index.html" aria-label="Carusi Hair Salon, home"><img src="img/logo-mark-cream.png" alt="Carusi Hair Salon, est. 2002" width="470" height="424"></a>
  <nav class="nav-links" aria-label="Main">
{links}
  </nav>
  <button class="btn btn-gold btn-sm nav-book" type="button" data-book>Request an appointment</button>
  <button class="nav-menu" aria-expanded="false" aria-controls="menu" aria-label="Open menu"><i></i><i></i></button>
</header>
<div class="menu" id="menu" hidden>
  <nav class="menu-links" aria-label="Mobile">
{mlinks}
  </nav>
  <div class="menu-foot">
    <button class="btn btn-gold" type="button" data-book>Request an appointment</button>
    <a class="btn btn-ghost" href="{TEL}">Call 905-584-5950</a>
    <p data-open-status></p>
  </div>
</div>
'''

def _svc_chips():
    return ''.join(f'<label class="chip"><input type="checkbox" name="svc" value="{k}"><span>{t}</span></label>' for k, t in BOOK_SVCS)
def _sty_cards():
    out = '<label class="sty"><input type="radio" name="sty" value="No preference" checked><span class="sty-av sty-any">Any</span><span class="sty-n">No preference</span></label>'
    for k, n, ph in STYLISTS:
        out += f'<label class="sty"><input type="radio" name="sty" value="{k}"><img class="sty-av" src="{B}{ph}?format=200w" alt="" loading="lazy"><span class="sty-n">{n.split(" ")[0] if k != "David or Joseph" else "David or Joseph"}</span></label>'
    return out
BOOK = f'''<div class="book" id="book" hidden>
  <div class="book-scrim" data-close></div>
  <aside class="book-panel" role="dialog" aria-modal="true" aria-labelledby="book-title">
    <header class="book-head">
      <div><h2 id="book-title">Request an appointment</h2><p class="book-status" data-open-status></p></div>
      <button class="book-x" type="button" data-close aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </header>
    <form class="book-form" novalidate>
      <fieldset><legend>What would you like?</legend><div class="chips">{_svc_chips()}</div></fieldset>
      <fieldset><legend>Who with?</legend><div class="stys">{_sty_cards()}</div></fieldset>
      <fieldset><legend>Which days suit you?</legend>
        <div class="chips days">{''.join(f'<label class="chip"><input type="checkbox" name="day" value="{d}"><span>{d}</span></label>' for d in ['Tuesday','Wednesday','Thursday','Friday','Saturday'])}</div>
        <div class="chips times">{''.join(f'<label class="chip"><input type="checkbox" name="time" value="{t}"><span>{t}</span></label>' for t in ['Morning','Afternoon','After 5 pm (Thursday)'])}</div>
      </fieldset>
      <fieldset><legend>Your details</legend>
        <label class="fld"><span>Name</span><input name="name" autocomplete="name" required></label>
        <label class="fld"><span>Phone</span><input name="phone" type="tel" autocomplete="tel" inputmode="tel" required></label>
        <label class="fld"><span>Anything we should know? <em>Optional</em></span><textarea name="note" rows="3"></textarea></label>
      </fieldset>
      <p class="book-err" role="alert"></p>
      <div class="book-foot">
        <button class="btn btn-gold" type="submit">Send request</button>
        <a class="btn btn-line-ink" href="{TEL}">Or call 905-584-5950</a>
      </div>
      <p class="book-fine">This sends your request by email. The salon calls you back to confirm a time. Requests sent after hours are answered when we open.</p>
    </form>
    <div class="book-done" hidden>
      <h2>Your request is ready to send</h2>
      <p>Your email app should have opened with everything filled in. Press send there and we’ll call you back to confirm.</p>
      <p>Nothing opened? Call us at <a href="{TEL}">905-584-5950</a> or email <a class="book-mail" href="mailto:Carusihair@hotmail.com">Carusihair@hotmail.com</a>.</p>
      <button class="btn btn-ink" type="button" data-close>Done</button>
    </div>
  </aside>
</div>
'''

FOOT = f'''<footer class="foot">
  <div class="foot-top">
    <div class="foot-cta">
      <img class="foot-logo" src="img/logo-full-cream.png" alt="Carusi Hair Salon, est. 2002. Hair creations for the whole family" width="738" height="474" loading="lazy">
      <h2>Ready when you are.</h2>
      <div class="foot-btns"><button class="btn btn-gold magnetic" type="button" data-book>Request an appointment</button><a class="btn btn-ghost" href="{TEL}">Call 905-584-5950</a></div>
      <p class="foot-status" data-open-status></p>
    </div>
    <div class="foot-cols">
      <div><h3>Visit</h3><p>16035 Airport Rd<br>Caledon East, ON L7C 1E7</p><a href="{MAP}" target="_blank" rel="noopener">Get directions</a><a href="mailto:Carusihair@hotmail.com">Email us</a></div>
      <div><h3>Hours</h3><p>Tue, Wed, Fri 9:30–6<br>Thu 9:30–7<br>Sat 9–5<br>Sun, Mon closed</p></div>
      <div><h3>Explore</h3>{''.join(f'<a href="{h}">{t}</a>' for h, t in NAV)}</div>
      <div><h3>Follow</h3><a href="https://www.instagram.com/hairbycarusi/" target="_blank" rel="noopener">Instagram</a><a href="https://www.facebook.com/profile.php?id=61571636798730" target="_blank" rel="noopener">Facebook</a></div>
    </div>
  </div>
  <p class="foot-word" aria-hidden="true">Carusi</p>
  <p class="foot-small">Carusi Hair Salon, Caledon East. Established in 2002. Free Wi‑Fi, wheelchair accessible, Apple Pay, Visa and Mastercard.</p>
</footer>
<div class="callbar"><button type="button" data-book>Request</button><a href="{TEL}">Call now</a></div>
{BOOK}
'''

def page(fname, title, desc, active, body, scripts='', overlay=False, extra_head=''):
    html = head(title, desc, extra_head) + f'<body class="pg-{fname.split(".")[0]}">\n' + header(active, overlay) + '<main id="main">\n' + body + '\n</main>\n' + FOOT + '<script src="js/site.js?v={VER}"></script>\n<script src="js/book.js?v={VER}"></script>\n<script src="js/fx.js?v={VER}"></script>\n' + scripts + '</body>\n</html>\n'
    open(os.path.join(OUT, fname), 'w').write(html.replace('{VER}', VER))

SW_BASE = [('Espresso','#2a1c14'),('Chestnut','#55331f'),('Auburn','#7a3420'),('Mocha','#6a4e3b'),('Soft black','#18140f')]
SW_ENDS = [('Caramel','#b07a43'),('Honey blonde','#d3a463'),('Ash blonde','#c9bea6'),('Platinum','#ebe4d4'),('Copper','#b6582a'),('Rose gold','#c88e7c')]
def studio():
    b = ''.join(f'<button type="button" role="radio" aria-checked="{"true" if i == 0 else "false"}" data-base="{c}" data-name="{n}" style="--c:{c}" aria-label="{n}"><i></i><span>{n}</span></button>' for i, (n, c) in enumerate(SW_BASE))
    e = ''.join(f'<button type="button" role="radio" aria-checked="{"true" if i == 1 else "false"}" data-ends="{c}" data-name="{n}" style="--c:{c}" aria-label="{n}"><i></i><span>{n}</span></button>' for i, (n, c) in enumerate(SW_ENDS))
    return f'''<section class="studio" id="colour-studio">
  <div class="st-stage">
    <canvas class="st-canvas" aria-hidden="true"></canvas>
    <p class="st-hint">Run your cursor or finger through the hair</p>
  </div>
  <div class="st-panel">
    <p class="ph-kicker">Colour Studio</p>
    <h2>Try a colour before you sit in the chair</h2>
    <p class="st-lede">Pick a technique and two shades, then drag to set where the colour starts. Bring the idea to your free consultation.</p>
    <div class="st-ctrl">
      <p class="st-l">Technique</p>
      <div class="seg" role="radiogroup" aria-label="Technique"><button type="button" role="radio" aria-checked="true" data-tech="balayage">Balayage</button><button type="button" role="radio" aria-checked="false" data-tech="highlights">Highlights</button><button type="button" role="radio" aria-checked="false" data-tech="allover">All-over colour</button></div>
    </div>
    <div class="st-ctrl st-base-row"><p class="st-l">Your base</p><div class="sw" role="radiogroup" aria-label="Base shade">{b}</div></div>
    <div class="st-ctrl"><p class="st-l st-ends-l">Lightened ends</p><div class="sw" role="radiogroup" aria-label="Colour shade">{e}</div></div>
    <div class="st-ctrl st-melt-row"><label class="st-l" for="st-melt">Where the colour starts</label><input id="st-melt" type="range" min="5" max="80" value="45"><div class="st-scale" aria-hidden="true"><span>Near the roots</span><span>Just the ends</span></div></div>
    <p class="st-name" aria-live="polite">Espresso to honey blonde balayage</p>
    <div class="st-btns"><button class="btn btn-gold magnetic st-req" type="button" data-book data-service="colour">Request this colour</button></div>
    <p class="st-fine">A preview to start the conversation. Your stylist will tailor the exact shade to your hair at your consultation.</p>
  </div>
</section>'''

def pagehead(title, lede, img=None, kicker=''):
    pic = f'<figure class="ph-img"><img src="{im(img, 1500)}" alt="" fetchpriority="high"></figure>' if img else ''
    return f'''<section class="pagehead{" has-img" if img else ""}">
  <div class="ph-copy">
    {f'<p class="ph-kicker">{kicker}</p>' if kicker else ''}
    <h1 class="rise">{title}</h1>
    <p class="ph-lede">{lede}</p>
  </div>
  {pic}
</section>'''

# ---------------- HOME ----------------
slides = '\n'.join(f'          <img class="hs{" is-on" if i == 0 else ""}" src="{im(I[k], 1500)}" alt=""{"" if i == 0 else " loading=\"lazy\""}>' for i, k in enumerate(['hero1', 'hero2', 'salon', 'hero3']))
svc_rows = '\n'.join(f'''      <li><a class="si" href="services.html#{sid}" data-img="{im(I[ik], 750)}">
        <span class="si-name">{name}</span><span class="si-desc">{desc}</span>
        <img class="si-thumb" src="{im(I[ik], 400)}" alt="" loading="lazy">
      </a></li>''' for sid, name, ik, desc, _ in SERVICES)
strip = '\n'.join(f'<img src="{im(p, 500)}" alt="" loading="lazy">' for p in GALLERY[:12])
reviews = [
 ('Seventeen years with Nancy, and still happy to drive over an hour for it.', 'Rachael Adams, with Nancy and Albina'),
 ('A first visit for highlights and evening curls she loved. She’s coming back.', 'Anna Erb, with Gurminder'),
 ('Kind, funny, easy to talk to. She always leaves feeling her best.', 'Louise McEaren, with Laura'),
 ('A lovely atmosphere, and a team that genuinely works for your satisfaction.', 'Angel, with Ashley'),
 ('Thorough, unhurried work, and a jewellery display worth browsing while you wait.', 'Natasha Trpeski, with Farah'),
 ('Skilled, attentive stylists, a trendy but cozy room, and fair prices.', 'Japmun Sandhu'),
 ('New from the city, the family felt welcome, and the team made room for their autistic son with patience and honest advice.', 'Rochelle Chang'),
 ('A long-time client who loves her hair a little more after every visit.', 'Concetta S., with Charlene'),
]
rv = '\n'.join(f'      <blockquote class="lv{" is-on" if i == 0 else ""}"><p>{q}</p><footer>{w}</footer></blockquote>' for i, (q, w) in enumerate(reviews))

HERO_IMGS = [p for p in GALLERY if 'Screenshot' not in p]
def _hcol(items):
    imgs = ''.join(f'<a class="hw-i" href="gallery.html" tabindex="-1"><img src="{B}{p}?format=750w" alt="" loading="eager" decoding="async"></a>' for p in items)
    return f'    <div class="hw-col"><div class="hw-track">{imgs}{imgs}</div></div>'
hero_cols = '\n'.join(_hcol(HERO_IMGS[c::3]) for c in range(3))

HOURS = [(1,'Monday','Closed'),(2,'Tuesday','9:30 am – 6 pm'),(3,'Wednesday','9:30 am – 6 pm'),(4,'Thursday','9:30 am – 7 pm'),(5,'Friday','9:30 am – 6 pm'),(6,'Saturday','9 am – 5 pm'),(0,'Sunday','Closed')]
def hours_card(dark=True):
    week = ''.join(f'<li data-day="{d}"><span class="hw-d">{n}</span><span class="hw-t">{t}</span></li>' for d, n, t in HOURS)
    return f'''<div class="hcard{" hc-dark" if dark else ""}" data-hours>
      <div class="hc-top"><p class="hc-badge" data-open-status></p><p class="hc-today" data-today></p></div>
      <div class="hc-bar" aria-hidden="true"><div class="hc-track"><span class="hc-fill"></span><span class="hc-dot"></span></div><div class="hc-ends"><span class="hc-o"></span><span class="hc-c"></span></div></div>
      <ul class="hc-week">{week}</ul>
    </div>'''

REVIEWS = [
 ('Seventeen years with Nancy, and still happy to drive over an hour for it.', 'Rachael Adams', 'Nancy', 'Client for 17 years'),
 ('A first visit for highlights and evening curls she loved. She’s coming back.', 'Anna Erb', 'Gurminder', 'First-time client'),
 ('Kind, funny, easy to talk to. She always leaves feeling her best.', 'Louise McEaren', 'Laura', 'Regular client'),
 ('A lovely atmosphere, and a team that genuinely works for your satisfaction.', 'Angel', 'Ashley', 'Regular client'),
 ('Thorough, unhurried work, and a jewellery display worth browsing while you wait.', 'Natasha Trpeski', 'Farah', 'Regular client'),
 ('Skilled, attentive stylists, a trendy but cozy room, and fair prices.', 'Japmun Sandhu', '', 'Client'),
 ('New from the city, they felt welcome, and the team made room for their autistic son with patience and honest advice.', 'Rochelle Chang', '', 'Family client'),
 ('A long-time client who loves her hair a little more after every visit.', 'Concetta S.', 'Charlene', 'Long-time client'),
]
_bookable = {'Nancy', 'Gurminder', 'Ashley', 'Farah', 'Charlene'}
def _rcard(i, q, n, st, tag):
    btn = f'<button class="btn btn-ink btn-sm" type="button" data-book data-stylist="{st}">Request with {st}</button>' if st in _bookable else '<button class="btn btn-ink btn-sm" type="button" data-book>Request an appointment</button>'
    withs = f'Saw {st}' if st else 'Visited the salon'
    return f'''    <article class="rc" tabindex="0" aria-label="Review from {n}">
      <div class="rc-in">
        <div class="rc-f"><span class="rc-q" aria-hidden="true">“</span><p>{q}</p><span class="rc-who">{n}</span><span class="rc-flip">Tap to flip</span></div>
        <div class="rc-b"><p class="rc-k">{tag}</p><h3>{n}</h3><p class="rc-st">{withs}</p>{btn}</div>
      </div>
    </article>'''
cards_r = '\n'.join(_rcard(i, *r) for i, r in enumerate(REVIEWS))

DECK = [
 ('Albina', 'Albina Racco Carusi', 'Owner and stylist', 'Over 20 years behind the chair. Opened the salon in 2002 and founded the bgbb designs jewellery line.'),
 ('Nancy', 'Nancy', 'Senior stylist and manager', 'Here since day one, with 20+ years of experience. Long hair, highlights, colour and balayage.'),
 ('Charlene', 'Charlene', 'Senior stylist', 'A stylist for 20+ years, 22 of them at Carusi.'),
 ('Gurminder', 'Gurminder', 'Senior stylist', 'Styling since 2015 and with us since 2018. Cuts and styling.'),
 ('Farah', 'Farah', 'Level 1 stylist', 'Marca College graduate, 2022. Three years with us. Balayage and colour.'),
 ('Ashley', 'Ashley', 'Junior stylist', 'Marca College graduate, 2024. Hair colour and highlights.'),
 ('David or Joseph', 'David &amp; Joseph', 'Junior stylists', 'Twin brothers and Marca College graduates, trained in hairstyling and barbering.'),
]
_ph = {k: ph for k, n, ph in STYLISTS}
_cards = ''.join(f'<article class="dk" data-k="{k}" data-n="{n}" data-r="{r}" data-b="{b}"><img src="{B}{_ph[k]}?format=700w" alt="{n.replace("&amp;", "and")}" draggable="false"><span class="dk-tag">{n}</span></article>' for k, n, r, b in DECK)
team_strip = f"""<section class="crew" data-deck>
  <div class="crew-in">
    <div class="deck-stage" aria-label="Stylist cards. Drag or throw the top card to see the next stylist.">
      {_cards}
      <p class="deck-hint">Drag a card, or throw it aside</p>
    </div>
    <div class="deck-info">
      <p class="ph-kicker">Book the hands you trust</p>
      <p class="di-count" aria-hidden="true"><span class="di-i">1</span> of {len(DECK)}</p>
      <h2 class="di-name" aria-live="polite">{DECK[0][1]}</h2>
      <p class="di-role">{DECK[0][2]}</p>
      <p class="di-bio">{DECK[0][3]}</p>
      <div class="di-btns">
        <button class="btn btn-ink magnetic di-req" type="button" data-book data-stylist="Albina">Request with Albina</button>
        <div class="di-nav"><button class="di-prev" type="button" aria-label="Previous stylist"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><button class="di-next" type="button" aria-label="Next stylist"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>
      </div>
      <a class="link-line" href="about.html">Meet the whole team</a>
    </div>
  </div>
</section>"""

home = f'''<section class="hero2">
  <div class="h2-copy">
    <p class="h2-kicker">Caledon East, since 2002</p>
    <h1 class="h2-title"><span class="ht-row"><span class="ht-in">Embrace</span></span><span class="ht-row ht-gold"><span class="ht-in" data-rotate="your style|your colour|your curls|your big day">your style</span></span></h1>
    <p class="h2-lede">Hair creations for the whole family. Cuts, colour, balayage, keratin and permanent jewellery on Airport Road, with a free consultation before every service.</p>
    <div class="h2-ctas">
      <button class="btn btn-gold magnetic" type="button" data-book>Request an appointment</button>
      <a class="btn btn-ghost magnetic" href="{TEL}">Call 905-584-5950</a>
    </div>
    <p class="h2-status" data-open-status></p>
    <ul class="h2-trust"><li><b>20+</b> years</li><li><b>8</b> stylists</li><li><b>Free</b> consultations</li></ul>
  </div>
  <div class="h2-wall" aria-label="Recent work from the salon">
{hero_cols}
  </div>
</section>

<section class="intro">
  <p class="intro-text" data-words>In 2002, Albina Racco Carusi saw a space open up in Caledon East and made it hers. More than twenty years later, the salon is a fixture of the community, still family-run, and still growing.</p>
  <div class="facts">
    <div><span class="count" data-to="2002" data-from="1962">2002</span><p>The year Albina opened the doors</p></div>
    <div><span class="count" data-to="22">22</span><p>Years Charlene has been with the salon</p></div>
    <div><span class="count" data-to="8">8</span><p>Stylists, from founding seniors to Marca College grads</p></div>
    <div><span class="count" data-to="17">17</span><p>Years one client has followed Nancy</p></div>
  </div>
  <a class="link-line" href="about.html">Meet Albina and the team</a>
</section>

<section class="svc-index">
  <div class="sec-head">
    <h2>Services</h2>
    <p>Every service starts with a free consultation.</p>
  </div>
  <ul class="si-list">
{svc_rows}
  </ul>
  <div class="si-float" aria-hidden="true"><img alt=""></div>
</section>

{studio()}

<section class="duo">
  <a class="duo-card" href="services.html#keratin">
    <figure><img src="{im(I['keratin'], 1000)}" alt="Smooth, glossy hair after keratin" loading="lazy"></figure>
    <div class="duo-copy"><p class="duo-k">Kerasilk keratin</p><h3>From frizz to glass</h3><p>Vegan, cruelty-free smoothing that strengthens and adds shine, for every hair type.</p><span class="link-line">See how it works</span></div>
  </a>
  <a class="duo-card" href="jewellery.html">
    <figure><img src="{im(I['perm_j'], 1000)}" alt="A permanent bracelet being fitted" loading="lazy"></figure>
    <div class="duo-copy"><p class="duo-k">bgbb designs</p><h3>Permanent jewellery</h3><p>Clasp-free chains in sterling silver, gold or gold filled, welded on in minutes.</p><span class="link-line">Choose your metal</span></div>
  </a>
</section>

{team_strip}

<section class="love" data-reviews>
  <div class="love-head">
    <div><h2>Client love</h2><p>Real reviews, summarized. Pick one up, toss it around, tap to flip it.</p></div>
    <div class="love-tools"><button class="lt-btn" type="button" data-act="shuffle">Shuffle</button><button class="lt-btn" type="button" data-act="tidy">Tidy up</button></div>
  </div>
  <div class="board" aria-label="Client reviews">
{cards_r}
  </div>
  <p class="love-src">Summarized from client reviews on carusihairsalon.ca</p>
</section>

<section class="strip-sec">
  <div class="sec-head"><h2>From the chair</h2><a class="link-line" href="gallery.html">Open the gallery</a></div>
  <div class="strip" aria-hidden="true"><div class="strip-track">{strip}{strip}</div></div>
</section>

<section class="home-visit">
  <div class="hv-copy">
    <p class="ph-kicker">Visit us</p>
    <h2>Come in, we’re close by</h2>
    <address class="hv-addr">16035 Airport Road<br>Caledon East, ON L7C 1E7</address>
    <p class="hv-note">Free consultations, free Wi‑Fi and a wheelchair-accessible entrance.</p>
    <div class="hv-btns"><button class="btn btn-ink magnetic" type="button" data-book>Request an appointment</button><a class="btn btn-line-ink" href="{TEL}">Call 905-584-5950</a></div>
    <a class="link-line hv-dir" href="{MAP}" target="_blank" rel="noopener">Get directions</a>
  </div>
  {hours_card(True)}
</section>
'''
page('index.html', 'Carusi Hair Salon | Caledon East, since 2002',
     'Carusi Hair Salon in Caledon East, Ontario, since 2002. Cuts, colour and balayage, Kerasilk keratin, men’s cuts, special occasions, perms and permanent jewellery. Call 905-584-5950.',
     'index.html', home, '<script src="js/home.js?v={VER}"></script>\n<script src="js/studio.js?v={VER}"></script>\n<script src="js/deck.js?v={VER}"></script>\n<script src="js/reviews.js?v={VER}"></script>\n', overlay=True)

# ---------------- SERVICES ----------------
blocks = []
for i, (sid, name, ik, desc, who) in enumerate(SERVICES):
    blocks.append(f'''  <article class="svc{" flip" if i % 2 else ""}" id="{sid}">
    <figure class="svc-img reveal-img"><img src="{im(I[ik], 1200)}" alt="{name.replace('&amp;', 'and')}" loading="lazy"></figure>
    <div class="svc-copy">
      <h2>{name}</h2>
      <p class="svc-desc">{desc}</p>
      {f'<p class="svc-who"><span>Ask for</span> {who}</p>' if who else ''}
      <div class="svc-btns"><button class="btn btn-ink magnetic" type="button" data-book data-service="{sid}">Request {name.replace('Services', '').strip()}</button><a class="link-line" href="{TEL}">Or call 905-584-5950</a></div>
      {'<a class="svc-studio" href="#colour-studio">Try shades in the Colour Studio</a>' if sid == 'colour' else ''}
    </div>
  </article>''')
services = pagehead('Services', 'Cuts, colour, treatments and styling for every member of the family. Every service starts with a free consultation, so you never have to know exactly what to ask for.', I['colour']) + f'''
<nav class="jump" aria-label="Services on this page">
  {''.join(f'<a href="#{sid}">{name}</a>' for sid, name, *_ in SERVICES)}<a href="#colour-studio">Colour Studio</a><a href="#keratin">Keratin</a>
</nav>
<section class="svc-list">
{chr(10).join(blocks)}
</section>

{studio()}

<section class="ker" id="keratin">
  <div class="ker-stick"><canvas class="frizz" aria-label="Animated strands of hair turning from frizzy to smooth as you scroll" role="img"></canvas></div>
  <div class="ker-copy">
    <div class="ker-intro">
      <p class="ph-kicker">Keratin treatment</p>
      <h2>From frizz to glass</h2>
      <p>We use Goldwell Kerasilk, vegan and cruelty-free. It smooths, strengthens and restores your hair’s natural health, reducing frizz and adding shine for every hair type. Keep scrolling to watch it work.</p>
    </div>
    <ol class="ker-steps">
      <li data-step="0"><span>1</span><h3>Prep &amp; cleanse</h3><p>A deep-cleansing shampoo lifts away buildup, oils and impurities so the treatment can do its work.</p></li>
      <li data-step="1"><span>2</span><h3>Application</h3><p>The keratin-infused formula is applied evenly and left to absorb into the hair shaft.</p></li>
      <li data-step="2"><span>3</span><h3>Seal &amp; style</h3><p>A flat iron seals the keratin in with heat, leaving hair soft, silky and easy to manage.</p></li>
    </ol>
    <div class="ker-cta"><button class="btn btn-ink magnetic" type="button" data-book data-service="keratin">Request a keratin appointment</button></div>
  </div>
</section>

<section class="cta-band">
  <h2>Not sure what to ask for?</h2>
  <p>Answer three quick questions and we’ll match you with a service and a stylist.</p>
  <a class="btn btn-gold magnetic" href="find-your-look.html">Find your look</a>
</section>
'''
page('services.html', 'Services | Carusi Hair Salon, Caledon East',
     'Cut and style, colour and balayage, men’s cuts, hair treatments, special-occasion styling, perms and Kerasilk keratin at Carusi Hair Salon in Caledon East.',
     'services.html', services, '<script src="js/services.js?v={VER}"></script>\n<script src="js/studio.js?v={VER}"></script>\n')

# ---------------- FIND YOUR LOOK ----------------
consult = f'''<section class="consult-page">
  <div class="cp-intro">
    <h1 class="rise">Find your look</h1>
    <p class="ph-lede">Three quick taps. We’ll suggest a service and the stylist whose specialty fits, then you can call to book a free consultation.</p>
  </div>
  <div class="cs-box" data-consult>
    <div class="cs-steps" aria-hidden="true"><i class="on"></i><i></i><i></i></div>
    <div class="cs-q is-active" data-q="goal">
      <p class="cs-n">Question 1 of 3</p>
      <h2>What are you after?</h2>
      <div class="cs-opts">
        <button data-v="cut">A fresh cut</button><button data-v="colour">New colour</button><button data-v="smooth">Smooth, frizz-free hair</button>
        <button data-v="event">A big day</button><button data-v="men">A men’s cut</button><button data-v="volume">Volume and curl</button>
      </div>
    </div>
    <div class="cs-q" data-q="length">
      <p class="cs-n">Question 2 of 3</p>
      <h2>How long is your hair right now?</h2>
      <div class="cs-opts"><button data-v="short">Short</button><button data-v="medium">Shoulder length</button><button data-v="long">Long</button></div>
      <button class="cs-back" type="button">Back</button>
    </div>
    <div class="cs-q" data-q="care">
      <p class="cs-n">Question 3 of 3</p>
      <h2>What matters most?</h2>
      <div class="cs-opts"><button data-v="easy">Easy to look after</button><button data-v="wow">Something that turns heads</button><button data-v="health">Healthier hair</button></div>
      <button class="cs-back" type="button">Back</button>
    </div>
    <div class="cs-result" aria-live="polite">
      <figure><img alt=""></figure>
      <div>
        <p class="cs-n">Your match</p>
        <h2 class="cs-svc"></h2>
        <p class="cs-why"></p>
        <p class="cs-with"></p>
        <div class="cs-ctas"><button class="btn btn-gold cs-req" type="button" data-book>Request this appointment</button><button class="btn btn-ghost cs-restart" type="button">Start over</button></div>
        <p class="cs-note">Your match is filled in for you. Prefer to talk? Call 905-584-5950.</p>
      </div>
    </div>
  </div>
</section>
'''
page('find-your-look.html', 'Find your look | Carusi Hair Salon', 'Answer three quick questions and Carusi Hair Salon will match you with a service and a stylist.', 'find-your-look.html', consult, '<script src="js/consult.js?v={VER}"></script>\n')

# ---------------- ABOUT ----------------
team = [
 ('Albina Racco Carusi', 'Owner and stylist', 'Over 20 years behind the chair. Opened the salon in 2002 and founded the bgbb designs jewellery line.', 'albina', '09d0d887-0b01-4480-b5aa-75a9caaf19e9/Albina+image.jpg'),
 ('Nancy', 'Senior stylist and manager', 'With the salon since day one, with 20+ years of experience. Long hair, highlights, colour and balayage.', '', '552d6a8c-5626-4a02-ad5b-7c674418de73/Nancy.jpg'),
 ('Charlene', 'Senior stylist', 'A stylist for 20+ years, 22 of them at Carusi.', '', 'efccd8f4-ff95-401b-85d1-1514f9004b1f/Charlene.jpg'),
 ('Gurminder', 'Senior stylist', 'Styling since 2015 and with us since 2018. Focused on cuts and styling.', '', '0a782862-2963-4e42-a54e-49280f68d8c7/Gurminder.jpg'),
 ('Farah', 'Level 1 stylist', 'Marca College graduate, 2022. Three years with us. Balayage and colour.', '', '2e76686d-0fe2-4305-8b5b-2501bdd76ada/Farah.jpg'),
 ('Ashley', 'Junior stylist', 'Marca College graduate, 2024. Hair colour and highlights.', '', 'ef5487f1-784c-4f6e-926d-15643cc7722e/Ashley+image.png'),
 ('David &amp; Joseph', 'Junior stylists', 'Twin brothers and Marca College graduates, new to the salon, trained in hairstyling and barbering.', '', '19b7ed30-cc1e-412b-a5c9-bb111c2211f5/D%26J.jpg'),
]
cards = '\n'.join(f'''    <article class="tm">
      <figure class="reveal-img"><img src="{im(p, 750)}" alt="{n.replace('&amp;', 'and')}" loading="lazy"></figure>
      <h3>{n}</h3><p class="tm-role">{r}</p><p class="tm-bio">{b}</p>
      <button class="cr-btn" type="button" data-book data-stylist="{'David or Joseph' if n.startswith('David') else n}">Request with {'David or Joseph' if n.startswith('David') else n}</button>
    </article>''' for n, r, b, _, p in team[1:])
about = pagehead('About Carusi', 'A Caledon East salon built by one stylist, one family and one community, one appointment at a time since 2002.', I['salon']) + f'''
<section class="founder">
  <figure class="founder-img reveal-img"><img src="{im(team[0][4], 1000)}" alt="Albina Racco Carusi" loading="lazy"></figure>
  <div class="founder-copy">
    <h2>Albina’s story</h2>
    <p class="big">When a space opened up in Caledon East in 2002, Albina, already a stylist with years of experience, took the chance and opened her own salon.</p>
    <p>She built the business while raising her family, and that shows in how the salon runs today: warm, unhurried and personal. Over twenty years later, Carusi is a staple of the Caledon community and is still growing.</p>
    <p>Every visit starts with what suits you. The team uses high-quality products, keeps up with current trends and techniques, and wants you to leave feeling confident, refreshed and looked after.</p>
    <p class="sig">Albina Racco Carusi, owner and stylist</p>
    <button class="btn btn-ink magnetic" type="button" data-book data-stylist="Albina">Request with Albina</button>
  </div>
</section>

<section class="team">
  <div class="sec-head"><h2>The team</h2><p>Founding seniors with 20+ years each, and a new generation trained at Marca College.</p></div>
  <div class="team-grid">
{cards}
  </div>
</section>

<section class="cta-band">
  <h2>Not sure who to book with?</h2>
  <p>Tell us what you’re after and we’ll suggest the stylist whose specialty fits.</p>
  <a class="btn btn-gold magnetic" href="find-your-look.html">Find your look</a>
</section>
'''
page('about.html', 'About and team | Carusi Hair Salon', 'Meet Albina Racco Carusi and the stylists of Carusi Hair Salon in Caledon East, established in 2002.', 'about.html', about)

# ---------------- GALLERY ----------------
ratios = ['4/5', '1/1', '3/4', '4/5', '2/3']
gal = '\n'.join(f'    <button class="gi reveal-img" type="button" style="--ar:{ratios[i % 5]}" data-i="{i}" aria-label="Open photo {i + 1} of {len(GALLERY)}"><img src="{im(p, 600)}" alt="" loading="lazy"></button>' for i, p in enumerate(GALLERY))
gallery = pagehead('Gallery', 'Recent work from the chair: colour, balayage, cuts and styling by the Carusi team. Tap any photo to see it larger.') + f'''
<section class="gal">
  <div class="masonry">
{gal}
  </div>
  <p class="gal-ig"><a class="link-line" href="https://www.instagram.com/hairbycarusi/" target="_blank" rel="noopener">See more on Instagram, @hairbycarusi</a></p>
</section>
<dialog class="lightbox" aria-label="Photo viewer">
  <img alt="">
  <button class="lb-close" aria-label="Close">Close</button>
  <button class="lb-prev" aria-label="Previous photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
  <button class="lb-next" aria-label="Next photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
</dialog>
<script>window.GALLERY={[im(p, 1500) for p in GALLERY]!r};</script>
'''
page('gallery.html', 'Gallery | Carusi Hair Salon', 'Hair colour, balayage, cuts and styling by the team at Carusi Hair Salon, Caledon East.', 'gallery.html', gallery, '<script src="js/gallery.js?v={VER}"></script>\n')

# ---------------- JEWELLERY ----------------
bg = '\n'.join(f'    <figure class="reveal-img"><img src="{im(p, 600)}" alt="bgbb designs jewellery" loading="lazy"></figure>' for p in BGBB)
pj = '\n'.join(f'    <figure class="reveal-img"><img src="{im(p, 700)}" alt="Permanent jewellery" loading="lazy"></figure>' for p in PERMJ)
jewel = f'''<section class="jw-hero">
  <div class="jw-stage">
    <canvas class="chain" aria-label="A 3D permanent bracelet. Drag to turn it." role="img"></canvas>
    <p class="jw-drag">Drag to turn</p>
  </div>
  <div class="jw-copy">
    <p class="ph-kicker">By bgbb designs</p>
    <h1 class="rise">Permanent jewellery</h1>
    <p class="ph-lede">Clasp-free bracelets, necklaces and anklets, welded on with a tiny, heat-based weld. Quick, painless and made to be worn every day.</p>
    <p class="jw-pick">Choose your metal</p>
    <div class="metals" role="radiogroup" aria-label="Metal">
      <button role="radio" aria-checked="false" data-metal="silver">Sterling silver</button>
      <button role="radio" aria-checked="true" data-metal="gold">Gold</button>
      <button role="radio" aria-checked="false" data-metal="filled">Gold filled</button>
    </div>
    <div class="jw-btns"><button class="btn btn-gold magnetic jw-req" type="button" data-book data-service="jewellery">Request a fitting</button><button class="btn btn-ghost magnetic" type="button" data-book data-service="jewellery-event">Plan an event or pop-up</button></div>
    <p class="jw-small">Available for pop-ups, events and corporate clients.</p>
  </div>
</section>
<section class="pj-grid">
{pj}
</section>
<section class="bgbb">
  <div class="bgbb-copy">
    <h2>The story of bgbb designs</h2>
    <p class="big">It began with a necklace that didn’t exist.</p>
    <p>When Albina’s niece Nancy couldn’t find the necklace she wanted, Albina made it herself, with no jewellery-making experience at all. What started as a passion project grew into a brand known for one-of-a-kind, custom pieces, sold under the same roof as your next appointment.</p>
    <p>The name follows the birth order of Albina’s children.</p>
    <ul>
      <li>Custom personalized necklaces, bracelets and earrings</li>
      <li>Permanent jewellery, with chains and charms linked on the wearer</li>
      <li>Custom pieces for personal and corporate events</li>
      <li>Crafted with care and ethically sourced materials</li>
    </ul>
  </div>
  <div class="bgbb-grid">
{bg}
  </div>
</section>
'''
page('jewellery.html', 'Permanent jewellery and bgbb designs | Carusi Hair Salon', 'Permanent bracelets, necklaces and anklets in sterling silver, gold or gold filled, plus custom bgbb designs jewellery at Carusi Hair Salon, Caledon East.', 'jewellery.html', jewel,
     '<script type="module" src="js/chain.js?v={VER}"></script>\n', extra_head='<script type="importmap">{"imports":{"three":"./vendor/three.module.min.js"}}</script>\n')

# ---------------- VISIT ----------------
visit = f'''<section class="visit">
  <div class="visit-top">
    <div class="vt-copy">
      <p class="ph-kicker">Visit the salon</p>
      <h1 class="rise">Come see us in Caledon East</h1>
      <p class="ph-lede">Book an appointment or a free consultation. We’re on Airport Road, with free Wi‑Fi and a wheelchair-accessible entrance.</p>
      <div class="visit-btns"><button class="btn btn-gold magnetic" type="button" data-book>Request an appointment</button><a class="btn btn-line-ink" href="{TEL}">Call 905-584-5950</a></div>
    </div>
    {hours_card(True)}
    <dl class="vt-info">
        <div><dt>Phone</dt><dd><a href="{TEL}">905-584-5950</a></dd></div>
        <div><dt>Address</dt><dd>16035 Airport Rd, Caledon East, ON L7C 1E7<br><a class="link-line" href="{MAP}" target="_blank" rel="noopener">Get directions</a></dd></div>
        <div><dt>Email</dt><dd><a href="mailto:Carusihair@hotmail.com">Carusihair@hotmail.com</a></dd></div>
        <div><dt>Good to know</dt><dd>Free consultations. Free Wi‑Fi. Wheelchair accessible. Apple Pay, Visa and Mastercard.</dd></div>
      </dl>
  </div>
  <div class="map"><iframe title="Map to Carusi Hair Salon" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=16035+Airport+Rd,+Caledon+East,+ON+L7C+1E7&output=embed"></iframe></div>
</section>
'''
page('visit.html', 'Visit, hours and booking | Carusi Hair Salon', 'Hours, address and booking for Carusi Hair Salon, 16035 Airport Rd, Caledon East. Call 905-584-5950.', 'visit.html', visit)
print('built')
