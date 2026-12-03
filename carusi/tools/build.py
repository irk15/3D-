#!/usr/bin/env python3
"""Generates the Carusi multi-page site into ../3d-/carusi/"""
import os
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = 'https://images.squarespace-cdn.com/content/v1/663e2b4ff955b05ff117e027/'
TEL = 'tel:+19055845950'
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

NAV = [('services.html', 'Services'), ('find-your-look.html', 'Find your look'), ('about.html', 'About'),
       ('gallery.html', 'Gallery'), ('jewellery.html', 'Jewellery'), ('visit.html', 'Visit')]

SERVICES = [
 ('cut', 'Cut &amp; Style', 'cut', 'Tailored cuts that bring out your natural features, finished with styling that suits your lifestyle and personality.', 'Gurminder, for cuts and styling. Nancy, for long hair.'),
 ('colour', 'Colour &amp; Blonding', 'colour', 'Long-lasting colour, from rich all-over shades to highlights and hand-painted balayage.', 'Nancy, Farah and Ashley, our colour and balayage specialists.'),
 ('mens', 'Men’s Cut', 'men', 'Grooming that blends classic and contemporary styles, with real attention to precision and detail.', 'David and Joseph, trained in hairstyling and barbering.'),
 ('treatments', 'Hair Treatments', 'treat', 'Nourishing treatments that restore moisture and shine, with custom options for what your hair needs.', ''),
 ('occasions', 'Special Occasions', 'event', 'Weddings, proms and parties. Styling designed to make an entrance and last all night.', ''),
 ('perms', 'Perm Services', 'perm', 'Volume, texture and lasting curl, customized to your hair type and the look you want.', ''),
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
<link rel="stylesheet" href="css/style.css">
{extra}</head>
'''

def header(active, overlay=False):
    links = '\n'.join(f'      <a href="{h}"{" aria-current=\"page\"" if h == active else ""}>{t}</a>' for h, t in NAV)
    mlinks = '\n'.join(f'    <a href="{h}"{" aria-current=\"page\"" if h == active else ""}><span>{t}</span></a>' for h, t in [('index.html', 'Home')] + NAV)
    return f'''<a class="skip" href="#main">Skip to content</a>
<div class="curtain" aria-hidden="true"></div>
<header class="nav{" nav-over" if overlay else ""}">
  <a class="brand" href="index.html" aria-label="Carusi Hair Salon, home"><span class="brand-w">Carusi</span><span class="brand-s">Hair Salon</span></a>
  <nav class="nav-links" aria-label="Main">
{links}
  </nav>
  <a class="btn btn-gold btn-sm nav-book" href="{TEL}">Book a visit</a>
  <button class="nav-menu" aria-expanded="false" aria-controls="menu" aria-label="Open menu"><i></i><i></i></button>
</header>
<div class="menu" id="menu" hidden>
  <nav class="menu-links" aria-label="Mobile">
{mlinks}
  </nav>
  <div class="menu-foot">
    <a class="btn btn-gold" href="{TEL}">Call 905-584-5950</a>
    <p data-open-status></p>
  </div>
</div>
'''

FOOT = f'''<footer class="foot">
  <div class="foot-top">
    <div class="foot-cta">
      <h2>Ready when you are.</h2>
      <a class="btn btn-gold magnetic" href="{TEL}">Call 905-584-5950</a>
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
<div class="callbar"><a href="{TEL}">Call to book</a><a href="{MAP}" target="_blank" rel="noopener">Directions</a></div>
'''

def page(fname, title, desc, active, body, scripts='', overlay=False, extra_head=''):
    html = head(title, desc, extra_head) + f'<body class="pg-{fname.split(".")[0]}">\n' + header(active, overlay) + '<main id="main">\n' + body + '\n</main>\n' + FOOT + '<script src="js/site.js"></script>\n' + scripts + '</body>\n</html>\n'
    open(os.path.join(OUT, fname), 'w').write(html)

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

home = f'''<section class="hero" data-hero>
  <div class="hero-stick">
    <div class="arch" aria-hidden="true">
      <div class="arch-inner">
{slides}
      </div>
    </div>
    <h1 class="hero-title" aria-label="Embrace your style">
      <span class="ht ht-l"><span class="ht-in">Embrace</span></span>
      <span class="ht ht-r"><span class="ht-in">your style</span></span>
    </h1>
    <div class="hero-foot">
      <p class="hero-lede">A family-run salon on Airport Road in Caledon East, cutting, colouring and caring for hair since 2002.</p>
      <div class="hero-ctas">
        <a class="btn btn-gold magnetic" href="{TEL}">Call to book</a>
        <a class="btn btn-ghost magnetic" href="find-your-look.html">Find your look</a>
      </div>
    </div>
    <p class="hero-full" aria-hidden="true">Twenty-plus years of good hair days in Caledon East.</p>
    <span class="hero-scroll" aria-hidden="true">Scroll</span>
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

<section class="love">
  <div class="love-stage" data-reviews>
    <p class="love-count" aria-hidden="true"><span class="lc-i">1</span> of {len(reviews)}</p>
    <div class="love-slides">
{rv}
    </div>
    <div class="love-nav">
      <button class="lv-prev" aria-label="Previous review"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <div class="lv-bar"><span></span></div>
      <button class="lv-next" aria-label="Next review"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
    </div>
    <p class="love-src">Summarized from client reviews</p>
  </div>
</section>

<section class="strip-sec">
  <div class="sec-head"><h2>From the chair</h2><a class="link-line" href="gallery.html">Open the gallery</a></div>
  <div class="strip" aria-hidden="true"><div class="strip-track">{strip}{strip}</div></div>
</section>
'''
page('index.html', 'Carusi Hair Salon | Caledon East, since 2002',
     'Carusi Hair Salon in Caledon East, Ontario, since 2002. Cuts, colour and balayage, Kerasilk keratin, men’s cuts, special occasions, perms and permanent jewellery. Call 905-584-5950.',
     'index.html', home, '<script src="js/home.js"></script>\n', overlay=True)

# ---------------- SERVICES ----------------
blocks = []
for i, (sid, name, ik, desc, who) in enumerate(SERVICES):
    blocks.append(f'''  <article class="svc{" flip" if i % 2 else ""}" id="{sid}">
    <figure class="svc-img reveal-img"><img src="{im(I[ik], 1200)}" alt="{name.replace('&amp;', 'and')}" loading="lazy"></figure>
    <div class="svc-copy">
      <h2>{name}</h2>
      <p class="svc-desc">{desc}</p>
      {f'<p class="svc-who"><span>Ask for</span> {who}</p>' if who else ''}
      <a class="link-line" href="{TEL}">Call to book a free consultation</a>
    </div>
  </article>''')
services = pagehead('Services', 'Cuts, colour, treatments and styling for every member of the family. Every service starts with a free consultation, so you never have to know exactly what to ask for.', I['colour']) + f'''
<nav class="jump" aria-label="Services on this page">
  {''.join(f'<a href="#{sid}">{name}</a>' for sid, name, *_ in SERVICES)}<a href="#keratin">Keratin</a>
</nav>
<section class="svc-list">
{chr(10).join(blocks)}
</section>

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
    <div class="ker-cta"><a class="btn btn-ink magnetic" href="{TEL}">Book a keratin consultation</a></div>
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
     'services.html', services, '<script src="js/services.js"></script>\n')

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
        <div class="cs-ctas"><a class="btn btn-gold" href="{TEL}">Call to book</a><button class="btn btn-ghost cs-restart" type="button">Start over</button></div>
        <p class="cs-note">When you call, ask for a free consultation and mention your match.</p>
      </div>
    </div>
  </div>
</section>
'''
page('find-your-look.html', 'Find your look | Carusi Hair Salon', 'Answer three quick questions and Carusi Hair Salon will match you with a service and a stylist.', 'find-your-look.html', consult, '<script src="js/consult.js"></script>\n')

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
page('gallery.html', 'Gallery | Carusi Hair Salon', 'Hair colour, balayage, cuts and styling by the team at Carusi Hair Salon, Caledon East.', 'gallery.html', gallery, '<script src="js/gallery.js"></script>\n')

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
    <a class="btn btn-gold magnetic" href="{TEL}">Book a fitting</a>
    <p class="jw-small">Also available for pop-ups, events and corporate clients.</p>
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
     '<script type="module" src="js/chain.js"></script>\n', extra_head='<script type="importmap">{"imports":{"three":"./vendor/three.module.min.js"}}</script>\n')

# ---------------- VISIT ----------------
visit = f'''<section class="visit">
  <div class="visit-top">
    <h1 class="rise">Visit the salon</h1>
    <p class="ph-lede">Call to book an appointment or a free consultation. We’re on Airport Road in Caledon East, with free Wi‑Fi and a wheelchair-accessible entrance.</p>
    <a class="visit-phone magnetic" href="{TEL}">905-584-5950</a>
    <p class="v-status" data-open-status></p>
  </div>
  <div class="visit-grid">
    <div class="v-block">
      <h2>Hours</h2>
      <table class="hours"><tbody>
        <tr data-day="1"><th>Monday</th><td>Closed</td></tr>
        <tr data-day="2"><th>Tuesday</th><td>9:30 am – 6:00 pm</td></tr>
        <tr data-day="3"><th>Wednesday</th><td>9:30 am – 6:00 pm</td></tr>
        <tr data-day="4"><th>Thursday</th><td>9:30 am – 7:00 pm</td></tr>
        <tr data-day="5"><th>Friday</th><td>9:30 am – 6:00 pm</td></tr>
        <tr data-day="6"><th>Saturday</th><td>9:00 am – 5:00 pm</td></tr>
        <tr data-day="0"><th>Sunday</th><td>Closed</td></tr>
      </tbody></table>
    </div>
    <div class="v-block">
      <h2>Find us</h2>
      <address>Carusi Hair Salon<br>16035 Airport Rd<br>Caledon East, ON L7C 1E7</address>
      <a class="link-line" href="{MAP}" target="_blank" rel="noopener">Get directions</a>
      <a class="link-line" href="mailto:Carusihair@hotmail.com">Carusihair@hotmail.com</a>
    </div>
    <div class="v-block">
      <h2>Good to know</h2>
      <ul class="v-list"><li>Free consultations</li><li>Free Wi‑Fi</li><li>Wheelchair accessible</li><li>Apple Pay, Visa and Mastercard</li></ul>
    </div>
  </div>
  <div class="map"><iframe title="Map to Carusi Hair Salon" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=16035+Airport+Rd,+Caledon+East,+ON+L7C+1E7&output=embed"></iframe></div>
</section>
'''
page('visit.html', 'Visit, hours and booking | Carusi Hair Salon', 'Hours, address and booking for Carusi Hair Salon, 16035 Airport Rd, Caledon East. Call 905-584-5950.', 'visit.html', visit)
print('built')
