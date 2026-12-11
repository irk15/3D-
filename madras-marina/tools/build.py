#!/usr/bin/env python3
"""Generates the Madras Marina site into ../ (madras-marina/). Run: python3 tools/build.py"""
import os, json, time, html
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VER = time.strftime('%Y%m%d%H%M')
U = 'https://www.madrasmarina.ca/wp-content/uploads/'
TEL = 'tel:+14165036111'
PHONE = '(416) 503-6111'
ORDER = 'https://gosnappy.io/owa/r/madras-marina-restaurant/7324/'
WA = 'https://wa.me/14165036111'
MAP = 'https://www.google.com/maps/search/?api=1&query=Madras+Marina+Restaurant+21+Rexdale+Blvd+Unit+4006+Etobicoke+ON+M9W+0G5'
EMAIL = 'madrasmarina2m@gmail.com'
IG = 'https://www.instagram.com/madrasmarina'
FB = 'https://www.facebook.com/people/Madrasmarina/61586640084227/'
MENU = json.load(open(os.path.join(ROOT, 'tools', 'menu.json')))

def im(p): return U + p

IMG = {
 'hero': '2026/10/delicious-food-table-scaledd-1024x587.webp',
 'flavours': '2026/11/authentic-south-indian-flavours-1.webp',
 'karidosa': '2026/11/madurai-chicken-kari-dosa.webp',
 'atmos': '2026/11/indian-restaurant-atmosphere.webp',
 'kids': '2026/11/kids-family-friendly-dining.webp',
 'biryani': '2026/11/biryani-restaurant-picks-order.webp',
 'catering': '2026/11/indian-catering-etobicoke.webp',
 'chef': '2026/11/culinary-master-1.webp',
 'chef2': '2026/11/chef-anandhababu-shanmugam.webp',
 'tandoor': '2026/11/chef-signature-tandoor-dishes.webp',
 'masaladosa': '2026/11/masala-dosa-etobicoke.webp',
 'banana': '2026/11/traditional-south-indian-food-etobicoke.webp',
 'creations': '2026/11/madras-marina-chef-creations.webp',
 'copperbiryani': '2026/11/spicy-biriyani-restaurant-etobicoke.png',
 'batter': '2026/11/authentic-south-indian-restaurant.png',
 'thali': '2026/11/comforting-indian-restaurant-etobicoke.webp',
 'party': '2026/11/private-party-banquet-hosting.png',
 'cateringtray': '2026/11/catering-service-etobicoke.webp',
 'logo': '2026/10/logo.webp',
 'logo_t': '2026/01/logo-removebg-preview.png',
}
BOARDS = [('Authentic South Indian cuisine', 'menu-authentic-south-indian-cuisine'), ('Soups & salads', 'soup-salads-menu'), ('Chaat', 'chat-items-menu'),
          ('Appetizers', 'menu-appetizers'), ('Seafood', 'sea-foods'), ('Dosa', 'dosa-menu-items'), ('Special dosa & idly', 'special-dosa-idly-menu'),
          ('Main meals', 'menu-main-meals'), ('Special breads', 'special-bread-menu'), ('Veg & non-veg curry', 'veg-curry-non-veg-curry'),
          ('Tandoori & momos', 'tandoori-momos-menu'), ('Desserts & drinks', 'desserts-drinks-menu')]

def price(name):
    for c in MENU:
        for it in c['items']:
            if it['n'].lower() == name.lower(): return it['p']
    return None

NAV = [('menu.html', 'Menu'), ('about.html', 'About'), ('catering.html', 'Catering'), ('visit.html', 'Visit')]
HOURS = [(1, 'Monday', None), (2, 'Tuesday', (12.5, 22)), (3, 'Wednesday', (12.5, 22)), (4, 'Thursday', (12.5, 22)),
         (5, 'Friday', (12.5, 22)), (6, 'Saturday', (11, 22.5)), (0, 'Sunday', (11, 22.5))]
def fmt(h):
    hr = int(h); m = round((h - hr) * 60); ap = 'pm' if hr >= 12 else 'am'
    return f"{(hr + 11) % 12 + 1}{':%02d' % m if m else ''} {ap}"

REVIEWS = [
 ('Loved the biryani. They had a chicken thali combo too. First time trying South Indian food.', 'Bikash Mishra Chhetri'),
 ('This place is a must-try for delicious dosas and biriyani. Mahesh, the service, was excellent. He explained the menu thoroughly and honestly suggested dishes that we ended up loving. After a long seven-hour drive, it was the best meal we’ve had in ages.', 'Bernad Raj'),
 ('We really enjoyed our dinner. Mathi and Anand were very thoughtful and caring with our orders. Will definitely be coming back to try many more dishes and I’d highly recommend this location for anyone who’s missing traditional south Asian dishes !!', 'Ganka Nagarajah'),
 ('We went for dinner and the food did not disappoint us even a bit, it was top notch with same taste as Chennai cuisine. Only con when we visited was slow service but staff were friendly.', 'Manjula Selvasubramanian'),
 ('Fresh and tasty idli and crispy dosa. Really enjoyed the food and service. Would visit again!', 'Bhawna Sharma'),
 ('To be quite honest, Madras Restaurant was truly excellent overall. We enjoyed the plain dosa and the chicken biryani, and everything tasted wonderfully delicious. It is certainly a highly recommended place if you are seeking a satisfying meal.', 'nanda kumar'),
 ('We loved the breakfast – steaming hot idlis, vada, masala dosas. Excellent sambar. and filter coffee.', 'Shome Sengupta'),
 ('Must must must try Dosa!!!!! First thing!!! Tried so many in Toronto this is my favourite!! Highly experienced chef. We loved mutton raara so much!', 'Kay Dee'),
 ('Perfect place for Dosa. Tried Mysore masala dosa and it was amazing. Crispy dosa with amazing taste of chutney. Shambar was really good too! Definitely a place to go for South Indian dish cravings. From service to food and ambience, every thing was top notch!', 'Bardan Raj Kadel'),
 ('Great service in a great environment. Enjoyed my fish curry + butter chicken alongside parotta and rose milk. Was pleasantly surprised with a complimentary dessert. All in all good quality food.', 'Arex'),
 ('Food was absolutely delicious! We had the veg thali and loved every bite. The service was also excellent, and Mahesh was very friendly and attentive. Overall, a wonderful dining experience. Highly recommended!', 'Anirudh Karthik'),
 ('Had a great lunch here! Their chetinadu chicken was really good. Must try if you’re looking for South Indian cuisine', 'kshitij sharma'),
]

# ---------------------------------------------------------------- shared chrome
def head(title, desc, extra=''):
    return f'''<!DOCTYPE html>
<html lang="en-CA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#0f3332">
<link rel="icon" href="{im(IMG['logo_t'])}">
<link rel="preconnect" href="https://api.fontshare.com" crossorigin>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preconnect" href="https://www.madrasmarina.ca">
<link href="https://api.fontshare.com/v2/css?f[]=gambarino@400&f[]=general-sans@400,500,600&display=swap" rel="stylesheet">
<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+Tamil:wght@500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/style.css?v={VER}">
<script type="application/ld+json">{{"@context":"https://schema.org","@type":"Restaurant","name":"Madras Marina Restaurant","servesCuisine":["South Indian","North Indian"],"telephone":"+1-416-503-6111","email":"{EMAIL}","address":{{"@type":"PostalAddress","streetAddress":"21 Rexdale Blvd Unit 4006","addressLocality":"Etobicoke","addressRegion":"ON","postalCode":"M9W 0G5","addressCountry":"CA"}},"openingHours":["Tu-Fr 12:30-22:00","Sa-Su 11:00-22:30"],"menu":"https://www.madrasmarina.ca/menu/"}}</script>
{extra}</head>
'''

def header(active, over=False):
    links = ''.join(f'<a href="{h}"{" aria-current=\"page\"" if h == active else ""}><span class="roll"><span data-t="{t}">{t}</span></span></a>' for h, t in NAV)
    mlinks = ''.join(f'<a href="{h}"{" aria-current=\"page\"" if h == active else ""}><span>{t}</span></a>' for h, t in [('index.html', 'Home')] + NAV)
    return f'''<a class="skip" href="#main">Skip to content</a>
<div class="curtain" aria-hidden="true"><img src="{im(IMG['logo_t'])}" alt=""></div>
<div class="progress" aria-hidden="true"></div>
<div class="cur" aria-hidden="true"><span></span></div>
<header class="nav{" nav-over" if over else ""}">
  <a class="brand" href="index.html" aria-label="Madras Marina Restaurant, home"><span class="brand-badge"><img src="{im(IMG['logo'])}" alt="Madras Marina Restaurant" width="160" height="80"></span></a>
  <nav class="nav-links" aria-label="Main">{links}</nav>
  <p class="nav-status" data-open-status></p>
  <a class="btn btn-line btn-sm nav-call" href="{TEL}">Call to reserve</a>
  <a class="btn btn-gold btn-sm magnetic" href="{ORDER}" target="_blank" rel="noopener">Order online</a>
  <button class="nav-menu" aria-expanded="false" aria-controls="menu" aria-label="Open menu"><i></i><i></i></button>
</header>
<div class="menu" id="menu" hidden>
  <nav class="menu-links" aria-label="Mobile">{mlinks}</nav>
  <div class="menu-foot">
    <a class="btn btn-gold" href="{ORDER}" target="_blank" rel="noopener">Order online</a>
    <a class="btn btn-line" href="{TEL}">Call {PHONE}</a>
    <p data-open-status></p>
  </div>
</div>
'''

def hours_card():
    week = ''.join(f'<li data-day="{d}"><span class="hw-d">{n}</span><span class="hw-t">{"Closed" if h is None else fmt(h[0]) + " – " + fmt(h[1])}</span></li>' for d, n, h in HOURS)
    return f'''<div class="hcard" data-hours>
      <div class="hc-top"><p class="hc-badge" data-open-status></p><p class="hc-today" data-today></p></div>
      <div class="hc-bar" aria-hidden="true"><div class="hc-track"><span class="hc-fill"></span><span class="hc-dot"></span></div><div class="hc-ends"><span class="hc-o"></span><span class="hc-c"></span></div></div>
      <ul class="hc-week">{week}</ul>
      <p class="hc-note">Holiday timings can differ. Call {PHONE} to confirm.</p>
    </div>'''

FOOT = f'''<footer class="foot">
  <div class="foot-top">
    <div class="foot-cta">
      <span class="brand-badge big"><img src="{im(IMG['logo'])}" alt="Madras Marina Restaurant" loading="lazy" width="200" height="100"></span>
      <p class="foot-about">Madras Marina Restaurant brings the soul of South India to your table with an unwavering commitment to authenticity and quality.</p>
      <div class="foot-btns"><a class="btn btn-gold magnetic" href="{ORDER}" target="_blank" rel="noopener">Order online</a><a class="btn btn-line" href="{TEL}">Call {PHONE}</a></div>
    </div>
    <div class="foot-cols">
      <div><h3>Find us</h3><p>Lower Level Parking of Costco<br>21 Rexdale Blvd Unit 4006<br>Etobicoke, ON M9W 0G5</p><a href="{MAP}" target="_blank" rel="noopener"><span class="roll"><span data-t="Get directions">Get directions</span></span></a></div>
      <div><h3>Hours</h3><p>Tuesday to Friday<br>12:30 pm – 10 pm<br>Saturday and Sunday<br>11 am – 10:30 pm<br>Monday closed</p></div>
      <div><h3>Explore</h3>{''.join(f'<a href="{h}"><span class="roll"><span data-t="{t}">{t}</span></span></a>' for h, t in NAV)}</div>
      <div><h3>Say hello</h3><a href="{WA}" target="_blank" rel="noopener"><span class="roll"><span data-t="WhatsApp">WhatsApp</span></span></a><a href="{IG}" target="_blank" rel="noopener"><span class="roll"><span data-t="Instagram">Instagram</span></span></a><a href="{FB}" target="_blank" rel="noopener"><span class="roll"><span data-t="Facebook">Facebook</span></span></a><a href="mailto:{EMAIL}"><span class="roll"><span data-t="Email us">Email us</span></span></a></div>
    </div>
  </div>
  <p class="foot-word" aria-hidden="true">Madras Marina</p>
  <p class="foot-small">© 2026 Madras Marina Restaurant. All rights reserved.</p>
</footer>
<div class="actbar"><a href="{ORDER}" target="_blank" rel="noopener">Order</a><a href="{TEL}">Call</a><a href="{MAP}" target="_blank" rel="noopener">Directions</a></div>
'''

def page(fname, title, desc, active, body, scripts='', over=False, extra=''):
    h = head(title, desc, extra) + f'<body class="pg-{fname[:-5]}">\n' + header(active, over) + '<main id="main">\n' + body + '\n</main>\n' + FOOT
    h += f'<script src="js/site.js?v={VER}"></script>\n' + scripts.replace('{VER}', VER) + '</body>\n</html>\n'
    open(os.path.join(ROOT, fname), 'w').write(h)

KOLAM = '''<svg class="kolam" viewBox="0 0 400 400" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
<path pathLength="1" d="M200 40 C260 40 260 120 200 120 C140 120 140 40 200 40Z M200 280 C260 280 260 360 200 360 C140 360 140 280 200 280Z M40 200 C40 140 120 140 120 200 C120 260 40 260 40 200Z M280 200 C280 140 360 140 360 200 C360 260 280 260 280 200Z"/>
<path pathLength="1" d="M200 120 C250 160 250 240 200 280 C150 240 150 160 200 120Z M120 200 C160 150 240 150 280 200 C240 250 160 250 120 200Z"/>
<path pathLength="1" d="M85 85 C140 85 140 140 85 140 C30 140 30 85 85 85Z M315 85 C370 85 370 140 315 140 C260 140 260 85 315 85Z M85 260 C140 260 140 315 85 315 C30 315 30 260 85 260Z M315 260 C370 260 370 315 315 315 C260 315 260 260 315 260Z"/>
<circle pathLength="1" cx="200" cy="200" r="150"/><circle pathLength="1" cx="200" cy="200" r="178"/>
</g><g fill="currentColor">''' + ''.join(f'<circle cx="{x}" cy="{y}" r="3.2"/>' for x in (80, 140, 200, 260, 320) for y in (80, 140, 200, 260, 320)) + '</g></svg>'

def pagehead(kicker, title, lede, img=None):
    pic = f'<figure class="ph-img"><img src="{im(img)}" alt="" fetchpriority="high"></figure>' if img else ''
    return f'''<section class="pagehead{" has-img" if img else ""}">
  {KOLAM}
  <div class="ph-copy"><p class="kicker">{kicker}</p><h1 class="rise">{title}</h1><p class="lede">{lede}</p></div>
  {pic}
</section>'''

# ---------------------------------------------------------------- HOME
THALI = [('karidosa', 'Madurai Chicken Kari Dosa', 'Crisp dosa filled with richly spiced chicken kari'),
         ('copperbiryani', 'Madras Chicken Dum Biryani', 'Slow cooked on dum, every grain full of spice'),
         ('masaladosa', 'Masala Dosa', 'Golden, crisp, with soft potato filling'),
         ('tandoor', 'Paneer Tikka', 'Grilled with peppers and onions in the clay oven'),
         ('banana', 'Banana leaf meal', 'Rice, sambar, poriyal, kootu, appalam and payasam'),
         ('creations', 'Chef creations', 'Seasonal Chennai specials on a steel plate'),
         ('thali', 'Special Veg Thali', 'Rice, parotta or chapati, sambar, rasam and more'),
         ('biryani', 'Biryani your way', 'Mild, medium or hot, with raita and gravy on the side')]
katoris = ''.join(f'<button class="kt" type="button" data-i="{i}" data-name="{html.escape(n)}" data-desc="{html.escape(d)}" data-price="{price(n) or ""}" aria-label="{html.escape(n)}"><img src="{im(IMG[k])}" alt="" draggable="false"></button>' for i, (k, n, d) in enumerate(THALI))

def money(p): return f'${p:.2f}' if p else ''

FOUR = [('karidosa', 'Madurai Chicken Kari Dosa', 'Crisp dosa filled with richly spiced chicken kari.'),
        ('creations', 'Mutton Chukka', 'Tender mutton tossed in pepper and aromatic South Indian spices.'),
        ('banana', 'Meen Polichadhu', 'Fish marinated in South Indian spices and cooked until full of flavour.'),
        ('copperbiryani', 'Madras Chicken Dum Biryani', 'Fragrant basmati rice layered with marinated chicken and cooked slowly on dum.')]
four = ''.join(f'''<li class="fv{" on" if i == 0 else ""}" data-img="{im(IMG[k])}"><button type="button" class="fv-b"><span class="fv-n">{n}</span><span class="fv-p">{money(price(n))}</span></button><p class="fv-d">{d}</p></li>''' for i, (k, n, d) in enumerate(FOUR))
tickets = ''.join(f'''<article class="tk"><div class="tk-in"><p class="tk-h"><span>Google review</span><span class="tk-stars" aria-label="Five stars">★★★★★</span></p><p class="tk-q">{html.escape(q)}</p><p class="tk-n">{html.escape(n)}</p><p class="tk-no">No. {100 + i * 7}</p></div></article>''' for i, (q, n) in enumerate(REVIEWS))
gal = ''.join(f'<figure class="gs"><img src="{im(IMG[k])}" alt="{a}" loading="lazy" draggable="false"></figure>' for k, a in [('tandoor', 'Chef signature tandoor dishes'), ('masaladosa', 'Masala dosa'), ('banana', 'Traditional South Indian food'), ('creations', 'Chef creations'), ('copperbiryani', 'Chicken biryani in a copper pot'), ('batter', 'Fresh batter ground in house'), ('thali', 'South Indian thali with rasam bowls'), ('karidosa', 'Madurai chicken kari dosa')])
dosa_count = len(next(c for c in MENU if c['cat'] == 'Dosa Corner')['items'])
total = sum(len(c['items']) for c in MENU)
bahu = price('Baahubali Dosa (4 Feet) - Butter/Ghee/Plain')

FAQ_HOME = [
 ('Is spicy food available, and can spice levels be adjusted?', 'Yes, spicy food is a highlight here. Chettinad specials, Madurai chicken kari dosa and mutton chukka carry bold heat, and most dishes can be prepared mild, medium or hot. Guests who prefer less spice can simply tell the server when ordering.'),
 ('Does this restaurant offer dine-in and takeout parcels?', f'Yes, dine-in, takeout parcels and online ordering are all available. Order by phone at {PHONE} or tap Order online. Every parcel is packed carefully so food reaches home hot. Larger groups can call ahead to arrange seating.'),
 ('Is there a kids menu or kid-friendly food?', 'Yes, the menu includes mild, kid-friendly dishes, and spice levels can be reduced for most dishes on request. Comfortable family seating suits children of all ages, and servers help with portion sizes for little ones.'),
 ('Where is the restaurant located and is parking available?', 'Guests find the restaurant at Lower Level Parking of Costco, 21 Rexdale Blvd Unit 4006, Etobicoke, ON M9W 0G5, with on site parking available for easy arrival. Arriving a little early on busy weekend evenings helps guests settle in comfortably.'),
 ('Is Indian catering available for parties and events?', f'Yes, Indian catering is available for birthdays, office lunches, family gatherings and corporate events. Chef Anandhababu and the team help plan dishes, quantities and spice levels for your guest list. Call {PHONE} to discuss menu options and timing.'),
]
def faq(items):
    return ''.join(f'<details class="fq"><summary><span>{q}</span><i aria-hidden="true"></i></summary><div class="fq-a"><p>{a}</p></div></details>' for q, a in items)

home = f'''<section class="hero">
  {KOLAM}
  <div class="hero-copy">
    <p class="kicker"><span class="tamil" lang="ta">வணக்கம்</span> Indian restaurant in Etobicoke</p>
    <h1 class="hero-title"><span class="ht"><span>India’s authentic</span></span><span class="ht"><span>taste, on every <em>plate</em>.</span></span></h1>
    <p class="lede">From soulful South Indian spices to rich North Indian gravies, cooked fresh every day by Chef Anandhababu and team.</p>
    <div class="hero-ctas"><a class="btn btn-gold magnetic" href="{ORDER}" target="_blank" rel="noopener">Order online</a><a class="btn btn-line magnetic" href="{TEL}">Call to reserve</a></div>
    <p class="hero-status" data-open-status></p>
  </div>
  <div class="thali-wrap">
    <div class="thali" data-thali aria-label="A thali of house favourites. Drag to spin it.">
      <div class="thali-ring">{katoris}</div>
      <div class="thali-center">
        <p class="tc-k">On the plate</p>
        <p class="tc-n"></p>
        <p class="tc-d"></p>
        <p class="tc-p"></p>
        <a class="tc-o" href="{ORDER}" target="_blank" rel="noopener">Order this</a>
      </div>
    </div>
    <p class="thali-hint">Drag the plate to spin it</p>
  </div>
</section>

<div class="marquee" aria-hidden="true"><div class="mq">{''.join(f"<span>{x}</span><b>✺</b>" for x in ["Dosa", "Dum biryani", "Chettinad", "Tandoor", "Idly and vada", "Kothu parotta", "Filter coffee", "Rose milk", "Nattu kozhi", "Momos"]) * 2}</div></div>

<section class="story">
  <figure class="story-img tilt-me"><img src="{im(IMG['flavours'])}" alt="Indian restaurant Etobicoke dishes" loading="lazy"></figure>
  <div class="story-copy">
    <p class="kicker">Cooked fresh every day</p>
    <h2>Authentic South Indian flavours</h2>
    <p>Madras Marina brings together South Indian classics and North Indian favourites, all cooked fresh each day. Chef Anandhababu builds each gravy, batter and masala from scratch, so every dish tastes the way it should. Guests who love bold spice find plenty to enjoy, while those who prefer mild food get gentle options too. Menu choices draw on Chennai and Madurai traditions, served with warm hospitality and generous portions on Rexdale Blvd.</p>
    <dl class="stats">
      <div><dt>Years of chef experience</dt><dd><span class="count" data-to="20">20</span>+</dd></div>
      <div><dt>Dishes on our menu</dt><dd><span class="count" data-to="{total}">{total}</span></dd></div>
      <div><dt>Kinds of dosa</dt><dd><span class="count" data-to="{dosa_count}">{dosa_count}</span></dd></div>
    </dl>
  </div>
</section>

<section class="favs">
  <div class="favs-copy">
    <p class="kicker">Chennai and Madurai kitchens</p>
    <h2>Home style South Indian dishes</h2>
    <p class="sub">Home style recipes bring the flavours of Madurai and Chennai kitchens to every plate.</p>
    <ul class="fv-list">{four}</ul>
    <a class="btn btn-ink magnetic" href="menu.html">See the full menu</a>
  </div>
  <figure class="fv-img"><img src="{im(IMG['karidosa'])}" alt="" loading="lazy"></figure>
</section>

<section class="dosa">
  <div class="dosa-copy">
    <p class="kicker">Crispy golden dosa</p>
    <h2>Fresh off a hot tawa</h2>
    <ul class="ticks"><li>Madurai chicken kari dosa filled with spiced chicken</li><li>Classic masala dosa with soft potato filling</li><li>Mysore masala dosa with a spicy red chutney layer</li><li>Vegetarian dosa choices for meat-free tables</li><li>Served hot with sambar and fresh chutneys</li></ul>
  </div>
  <div class="bahu" data-bahu>
    <p class="bahu-k">Feeling brave?</p>
    <p class="bahu-n">Baahubali Dosa</p>
    <div class="bahu-track"><div class="bahu-dosa"></div><div class="bahu-ruler">{''.join(f'<span>{i} ft</span>' for i in range(5))}</div></div>
    <p class="bahu-m"><span class="bahu-ft">0.0</span> feet of crisp dosa, butter, ghee or plain{f', ${bahu:.2f}' if bahu else ''}</p>
    <a class="btn btn-gold magnetic" href="{ORDER}" target="_blank" rel="noopener">Order a dosa</a>
  </div>
</section>

<section class="chef">
  <figure class="chef-img tilt-me"><img src="{im(IMG['chef'])}" alt="Chef Anandhababu Shanmugam" loading="lazy"></figure>
  <div class="chef-copy">
    <p class="kicker">20+ years experience</p>
    <h2>Meet Chef Anandhababu and team</h2>
    <p>Chef Anandhababu leads the kitchen with more than 20 years of professional experience. Training at Taj Coromandel and The Leela Palace, two names respected across India for fine dining, shaped a style that blends tradition with precision. That background shows in balanced gravies, careful tandoor work and consistent flavour. Every dish gets a final check for taste.</p>
    <ul class="badges"><li><b>Taj Coromandel</b><span>Chennai</span></li><li><b>The Leela Palace</b><span>Fine dining</span></li><li><b>Tandoor</b><span>Specialist</span></li></ul>
    <a class="link-line" href="about.html">Our kitchen story</a>
  </div>
</section>

<section class="rail-sec">
  <div class="sec-head"><div><p class="kicker">Real guest feedback</p><h2>What guests say on Google</h2></div><p class="sec-note">Grab the rail and drag. The tickets swing as you move them.</p></div>
  <div class="rail" data-rail><div class="rail-bar" aria-hidden="true"></div><div class="rail-track">{tickets}</div></div>
</section>

<section class="duo">
  <article class="duo-c"><figure><img src="{im(IMG['atmos'])}" alt="Indian restaurant Etobicoke interior" loading="lazy"></figure><div><p class="kicker">Friendly service</p><h3>Welcoming Indian restaurant</h3><p>The dining room is warm and relaxed, table service is quick and friendly, and food arrives hot from the kitchen. Our servers gladly adjust the spice to suit each guest.</p></div></article>
  <article class="duo-c"><figure><img src="{im(IMG['kids'])}" alt="Family Indian restaurant Etobicoke" loading="lazy"></figure><div><p class="kicker">Table for everyone</p><h3>Kids and family friendly dining</h3><p>Kids enjoy mild, easy dishes while parents order spicier curries and tandoor items. Birthday dinners, weekend lunches and group outings all feel relaxed here.</p><a class="link-line" href="{TEL}">Call to reserve a bigger table</a></div></article>
</section>

<section class="cater-band">
  <figure><img src="{im(IMG['catering'])}" alt="Indian catering in Etobicoke" loading="lazy"></figure>
  <div>
    <p class="kicker">Events made easy</p>
    <h2>Indian catering in Etobicoke</h2>
    <p>Birthdays, office lunches, weddings and festive celebrations. Chef Anandhababu and the kitchen team work with you to choose dishes, quantities and spice levels that match your guest list.</p>
    <div class="btns"><a class="btn btn-gold magnetic" href="catering.html">Plan your event</a><a class="btn btn-line" href="{TEL}">Call {PHONE}</a></div>
  </div>
</section>

<section class="gal-sec">
  <div class="sec-head"><div><p class="kicker">Gallery</p><h2>A visual taste of South India</h2></div><p class="sec-note">Drag to explore</p></div>
  <div class="strip" data-strip><div class="strip-track">{gal}</div></div>
</section>

<section class="visit-home">
  <div>
    <p class="kicker">Easy to find</p>
    <h2>Right by Costco on Rexdale Blvd</h2>
    <address>Lower Level Parking of Costco<br>21 Rexdale Blvd Unit 4006, Etobicoke, ON M9W 0G5</address>
    <ul class="ticks"><li>On site parking, walk straight from your car to your table</li><li>Close to Woodbine, Pearson Airport and Humber College</li><li>Easy drive from Mississauga and Brampton</li></ul>
    <div class="btns"><a class="btn btn-ink magnetic" href="{MAP}" target="_blank" rel="noopener">Get directions</a><a class="btn btn-line-ink" href="{TEL}">Call {PHONE}</a></div>
  </div>
  {hours_card()}
</section>

<section class="faq-sec">
  <div class="sec-head"><div><p class="kicker">Good to know</p><h2>Frequently asked questions</h2></div></div>
  <div class="faq">{faq(FAQ_HOME)}</div>
</section>
'''
page('index.html', 'Madras Marina | Authentic Indian Restaurant in Etobicoke', 'South Indian and North Indian restaurant in Etobicoke near Costco on Rexdale Blvd. Dosa, dum biryani, Chettinad and tandoor, cooked fresh daily. Order online or call (416) 503-6111.', 'index.html', home, '<script src="js/home.js?v={VER}"></script>\n', over=True)

# ---------------------------------------------------------------- MENU
def slug(s): return ''.join(ch.lower() if ch.isalnum() else '-' for ch in s).strip('-').replace('--', '-')
chips = ''.join(f'<a href="#{slug(c["cat"])}" data-c="{slug(c["cat"])}">{c["cat"]}</a>' for c in MENU)
secs = ''
for c in MENU:
    rows = ''.join(f'''<li class="mi" data-s="{html.escape((it['n'] + ' ' + it['d']).lower())}"><div class="mi-l"><span class="mi-n">{html.escape(it['n'])}</span><span class="mi-dots" aria-hidden="true"></span><span class="mi-p">${it['p']:.2f}</span></div>{f'<p class="mi-d">{html.escape(it["d"])}</p>' if it['d'] else ''}</li>''' for it in c['items'])
    extra = ''
    if c['cat'] == 'Dosa Corner':
        extra = f'<p class="cat-flag">{len(c["items"])} ways, including the 4-foot Baahubali Dosa</p>'
    if c.get('note'): extra = f'<p class="cat-flag">{c["note"]}</p>'
    secs += f'''<section class="mcat" id="{slug(c['cat'])}"><div class="mcat-h"><h2>{c['cat']}</h2><span class="mcat-n">{len(c['items'])} dishes</span>{extra}</div><ul class="mlist">{rows}</ul></section>'''
boards = ''.join(f'<button class="bd" type="button" data-i="{i}"><img src="{im("2026/10/" + f + ".webp")}" alt="{t} menu board" loading="lazy"><span>{t}</span></button>' for i, (t, f) in enumerate(BOARDS))
menu = pagehead('Menu', 'Indian restaurant menu', f'{total} South and North Indian dishes, from {dosa_count} kinds of dosa to dum biryani, Chettinad curries, tandoor and momos. Most dishes can be made mild, medium or hot.', IMG['hero']) + f'''
<div class="mbar" data-mbar>
  <label class="msearch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="search" placeholder="Search dishes, like dosa or biryani" aria-label="Search the menu"></label>
  <nav class="mchips" aria-label="Menu categories">{chips}</nav>
</div>
<div class="menu-wrap">
  <p class="mnone" hidden>No dishes match that search. Try a shorter word, like “dosa”.</p>
  {secs}
  <aside class="mnote"><p>Prices are from our online ordering menu and may change. Taxes extra. Spice can be adjusted on most dishes, just ask.</p><div class="btns"><a class="btn btn-gold magnetic" href="{ORDER}" target="_blank" rel="noopener">Order online</a><button class="btn btn-line-ink" type="button" data-boards>See the printed menu</button></div></aside>
</div>
<dialog class="boards" aria-label="Printed menu">
  <div class="boards-in"><div class="boards-head"><h2>Printed menu</h2><button class="bx" type="button" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
  <div class="boards-view"><img alt=""></div>
  <div class="boards-grid">{boards}</div></div>
</dialog>
<div class="mfab"><a class="btn btn-gold" href="{ORDER}" target="_blank" rel="noopener">Order online</a></div>
'''
page('menu.html', 'Menu | Madras Marina Indian Restaurant in Etobicoke', f'Full Madras Marina menu: {total} dishes including dosa, idly, dum biryani, Chettinad curries, tandoor, momos, desserts and drinks, with prices.', 'menu.html', menu, '<script src="js/menu.js?v={VER}"></script>\n')

# ---------------------------------------------------------------- ABOUT
ROWS = [
 ('comfort', 'thali', 'Warm homestyle comfort', 'Indian restaurant Etobicoke', 'Comforting South Indian meals are served fresh every day. Our menu covers soft idli, crisp dosa, fluffy vada, tangy sambar and coconut chutneys prepared each morning. Lunch and dinner bring rice meals, parotta with salna and regional curries seasoned with hand-roasted spices. Each dish follows traditional methods learned in Chennai kitchens, so flavours stay true to home cooking.'),
 ('creations', 'creations', 'Seasonal kitchen specials', 'Madras Marina chef creations', 'Creativity meets tradition on every plate. Favourites like chicken chettinad, fish fry, kothu parotta and paneer butter masala are seasoned with freshly ground masalas, never shortcuts. Seasonal specials appear regularly, giving returning guests something new alongside classics.'),
 ('biryani', 'copperbiryani', 'Fragrant layered rice', 'Spicy biriyani, cooked slowly', 'Basmati rice is layered with marinated chicken, mutton or vegetables, then cooked slowly so every grain absorbs whole spices, saffron and fried onions. Choose mild, medium or fiery heat and pair it with raita, brinjal curry or boiled egg.'),
 ('tandoor', 'tandoor', 'Clay oven grilled', 'Chef signature tandoor dishes', 'Tandoori chicken marinated in yogurt, ginger, garlic and Kashmiri chilli. Paneer tikka grilled with peppers and onions until lightly charred. Seekh kebab made from hand-minced meat and aromatic herbs. Naan, roti and kulcha baked fresh inside the clay oven.'),
 ('authentic', 'batter', 'Hand-roasted spices', 'Authentic South Indian restaurant', 'Our kitchen grinds batter in-house, roasts spices before blending and prepares sambar, rasam and kuzhambu from scratch daily. Coconut, tamarind, curry leaves, mustard seeds and black pepper form the base of many recipes, giving dishes the depth people remember from Tamil Nadu homes.'),
 ('banana', 'banana', 'Banana leaf meals', 'Traditional South Indian food', 'A classic South Indian meal here may begin with rasam, continue with rice, sambar, poriyal, kootu and appalam and finish with payasam. Banana-leaf style presentation, mindful portions and balanced flavours reflect how families eat in Chennai.'),
 ('party', 'party', 'Celebrations planned together', 'Private party banquet hosting', 'Our team helps plan birthday dinners, anniversaries, baby showers, farewell lunches and corporate meetups with set menus tailored to your guest list. Buffet and plated service are both possible, and tandoor starters, biryani and desserts can be combined into a balanced spread.'),
]
rows = ''.join(f'''<article class="arow{" flip" if i % 2 else ""}" id="{rid}"><figure class="tilt-me reveal-img"><img src="{im(IMG[k])}" alt="{t}" loading="lazy"></figure><div><p class="kicker">{kk}</p><h2>{t}</h2><p>{d}</p></div></article>''' for i, (rid, k, kk, t, d) in enumerate(ROWS))
about = pagehead('About Madras Marina', 'Chennai hospitality in the heart of Etobicoke', 'Comforting South Indian meals served fresh every day, from a kitchen led by a chef with over twenty years in professional kitchens.', IMG['thali']) + f'''
<section class="chef big">
  <figure class="chef-img tilt-me"><img src="{im(IMG['chef2'])}" alt="Chef Anandhababu Shanmugam supervising the kitchen" loading="lazy"></figure>
  <div class="chef-copy">
    <p class="kicker">Two decades of experience</p>
    <h2>Meet our culinary master</h2>
    <p>Chef Anandhababu Shanmugam has cooked professionally for more than twenty years, including over five years at Taj Coromandel in Chennai, where he handled South Indian and North Indian menus and specialised in tandoor cooking. He now brings that hotel-kitchen discipline to Madras Marina, training each cook in consistent seasoning, hygiene and presentation.</p>
    <p>Spices are roasted by hand, batter ferments overnight and clay-oven breads arrive blistered and fragrant. Guests with allergies or dietary needs receive straightforward answers about ingredients, spice levels and preparation.</p>
    <ul class="badges"><li><b>20+</b><span>Years cooking</span></li><li><b>5+</b><span>Years at Taj Coromandel</span></li><li><b>Daily</b><span>Batter ground in house</span></li></ul>
  </div>
</section>
<section class="pillars">
  <div class="sec-head"><div><p class="kicker">What drives us</p><h2>Our kitchen story</h2></div></div>
  <div class="pl-grid">
    <article class="pl"><h3>Our mission</h3><p>Serve fresh Chennai flavours through dine-in, takeout and catering, honouring recipes Chef Anandhababu Shanmugam perfected during twenty years in professional kitchens.</p></article>
    <article class="pl"><h3>Our vision</h3><p>Become Etobicoke’s cherished address for tandoor classics, Chettinad gravies and dosa, where Taj Coromandel training inspires memorable gatherings across generations.</p></article>
    <article class="pl"><h3>Core values</h3><p>Honest ingredients, patient cooking, warm hospitality and scrupulous hygiene guide every biryani, kebab and thali, while families, seniors and children receive equal care.</p></article>
  </div>
</section>
<section class="arows">{rows}</section>
<section class="cta-band">{KOLAM}<p class="kicker">Seats await you</p><h2>Reserve your table today</h2><p>For larger groups, early booking helps us arrange seating and prepare dishes properly. Mention any dietary needs, celebration details or preferred time.</p><div class="btns"><a class="btn btn-gold magnetic" href="{TEL}">Call {PHONE}</a><a class="btn btn-line" href="{ORDER}" target="_blank" rel="noopener">Order online</a></div></section>
'''
page('about.html', 'About | Madras Marina Indian Restaurant in Etobicoke', 'Meet Chef Anandhababu Shanmugam and discover what makes Madras Marina in Etobicoke special. Authentic South Indian food cooked fresh daily.', 'about.html', about)

# ---------------------------------------------------------------- CATERING
EVENTS = ['Birthday party', 'Office lunch', 'Corporate event', 'Wedding or engagement', 'Family gathering', 'Temple or community event', 'Something else']
DISHES = ['Biryani', 'Dosa and idly', 'Curries', 'Tandoor starters', 'Parotta and breads', 'Vegetarian spread', 'Desserts']
CSECT = [
 ('Menu planning and order coordination', 'Our event catering can be planned around guest numbers, preferred dishes and event requirements.', ['Guest count: estimate attendance early to determine suitable quantities', 'Menu selection: choose dishes that match guest preferences and event style', 'Order details: confirm items, quantities and requests directly with us', 'Collection: confirm order readiness and pickup details before the event'], 'cateringtray'),
 ('Corporate catering for business events', 'Catering for workplace meetings, team lunches, staff gatherings and business celebrations.', ['Lunch orders planned around meeting schedules', 'Convenient dishes suited to office lunches and team events', 'Dietary needs and food preferences discussed before the menu is final', 'Order early to allow time for confirmation and preparation'], 'tandoor'),
 ('Wedding reception menu selection', 'Wedding receptions bring family and friends together, making menu planning an important part of the celebration. We offer traditional South Indian dishes, flavourful curries and other menu options for couples to consider.', ['Guest numbers and meal timing', 'Variety of dishes you would like to serve', 'Menu availability, portion quantities and current prices'], 'banana'),
]
csect = ''.join(f'''<article class="arow{" flip" if i % 2 else ""}"><figure class="tilt-me reveal-img"><img src="{im(IMG[k])}" alt="{t}" loading="lazy"></figure><div><h2>{t}</h2><p>{d}</p><ul class="ticks">{''.join(f"<li>{x}</li>" for x in li)}</ul></div></article>''' for i, (t, d, li, k) in enumerate(CSECT))
FAQ_C = [
 ('Which events can you cater?', 'Family celebrations, private parties, office lunches, weddings and community events are common choices, with a varied Indian menu for each occasion.'),
 ('Is catering available for corporate events and office lunches?', 'Yes, meetings, team lunches and staff gatherings can all be supported, planned around attendee numbers and dietary needs.'),
 ('Can small groups and family gatherings order catering?', 'Yes, intimate gatherings and family occasions are suitable for catering orders. We help plan food quantities and reduce waste.'),
 ('Are affordable catering options available?', 'Yes, dishes and quantities can be matched to a planned budget. Ask about current prices, minimum order requirements and any available packages.'),
 ('When should a catering order be placed?', 'Early planning gives time to confirm the menu, quantities and pickup details. Request a quote about a week ahead, since popular weekends fill quickly.'),
]
catering = pagehead('Catering service', 'Indian catering in Etobicoke', 'Weddings, parties, office lunches and community events. Share your guest count and favourite dishes, and Chef Anandhababu’s team will plan the menu with you.', IMG['catering']) + f'''
<section class="planner" id="plan">
  <div class="pn-copy">
    <p class="kicker">Plan your event</p>
    <h2>Tell us about your event in a minute</h2>
    <p>Pick the basics and send them straight to our team on WhatsApp or email. We’ll reply with menu ideas, quantities and current prices.</p>
    <ul class="ticks"><li>Freshly prepared trays, pickup timing coordinated</li><li>Spice levels and dietary needs planned in advance</li><li>Serving Etobicoke, Mississauga, Brampton and nearby</li></ul>
  </div>
  <form class="pn" data-planner novalidate>
    <fieldset><legend>Type of event</legend><div class="chips">{''.join(f'<label class="chip"><input type="radio" name="ev" value="{e}"{" checked" if i == 0 else ""}><span>{e}</span></label>' for i, e in enumerate(EVENTS))}</div></fieldset>
    <fieldset><legend>How many guests? <output class="pn-g">40</output></legend><input type="range" name="guests" min="10" max="300" step="5" value="40" aria-label="Number of guests"><div class="pn-scale"><span>10</span><span>300+</span></div></fieldset>
    <fieldset><legend>Dishes you’d like</legend><div class="chips">{''.join(f'<label class="chip"><input type="checkbox" name="dish" value="{d}"><span>{d}</span></label>' for d in DISHES)}</div></fieldset>
    <div class="pn-row">
      <label class="fld"><span>Event date</span><input type="date" name="date"></label>
      <label class="fld"><span>Your name</span><input name="name" autocomplete="name"></label>
      <label class="fld"><span>Phone</span><input name="phone" type="tel" autocomplete="tel" inputmode="tel"></label>
    </div>
    <label class="fld"><span>Anything else? <em>Optional</em></span><textarea name="note" rows="2" placeholder="Spice level, dietary needs, pickup time"></textarea></label>
    <p class="pn-err" role="alert"></p>
    <div class="pn-btns"><button class="btn btn-gold" type="submit" data-via="wa">Send on WhatsApp</button><button class="btn btn-line-ink" type="submit" data-via="mail">Send by email</button><a class="link-line" href="{TEL}">Or call {PHONE}</a></div>
  </form>
</section>
<section class="arows">{csect}</section>
<section class="faq-sec"><div class="sec-head"><div><p class="kicker">Your questions answered</p><h2>Catering FAQ</h2></div></div><div class="faq">{faq(FAQ_C)}</div></section>
'''
page('catering.html', 'Indian Catering Service in Etobicoke | Madras Marina', 'Madras Marina catering for weddings, parties, office lunches and community events in Etobicoke. South Indian biryani, curries, dosa and tandoor.', 'catering.html', catering, '<script src="js/catering.js?v={VER}"></script>\n')

# ---------------------------------------------------------------- VISIT
visit = f'''<section class="visit">
  <div class="v-copy">
    <p class="kicker">Easy to find</p>
    <h1 class="rise">Visit Madras Marina</h1>
    <p class="lede">We’re inside the lower level parking of Costco on Rexdale Blvd, a landmark most locals already know. Park on site and walk straight to your table.</p>
    <div class="btns"><a class="btn btn-gold magnetic" href="{MAP}" target="_blank" rel="noopener">Get directions</a><a class="btn btn-line-ink" href="{TEL}">Call {PHONE}</a></div>
  </div>
  {hours_card()}
    <dl class="v-info">
      <div><dt>Address</dt><dd>Lower Level Parking of Costco, 21 Rexdale Blvd Unit 4006, Etobicoke, ON M9W 0G5</dd></div>
      <div><dt>Phone</dt><dd><a href="{TEL}">{PHONE}</a></dd></div>
      <div><dt>Email</dt><dd><a href="mailto:{EMAIL}">{EMAIL}</a></dd></div>
      <div><dt>Parking</dt><dd>On site parking available</dd></div>
      <div><dt>Coming from</dt><dd>Etobicoke and Rexdale, Woodbine and Pearson Airport, Humber College, Mississauga and Brampton</dd></div>
      <div><dt>Order and reserve</dt><dd>Dine-in, takeout and online ordering. Call ahead for larger groups.</dd></div>
    </dl>
</section>
<section class="msg">
  <div><p class="kicker">Reach out</p><h2>Send us a message</h2><p>Reservations, takeout questions or anything else. Your message opens ready to send on WhatsApp or email.</p></div>
  <form class="pn" data-msg novalidate>
    <div class="pn-row"><label class="fld"><span>Name</span><input name="name" autocomplete="name"></label><label class="fld"><span>Phone</span><input name="phone" type="tel" autocomplete="tel"></label><label class="fld"><span>Location</span><input name="loc" placeholder="e.g. Brampton"></label></div>
    <label class="fld"><span>Message</span><textarea name="note" rows="3" placeholder="Table for 6 on Saturday at 7 pm"></textarea></label>
    <p class="pn-err" role="alert"></p>
    <div class="pn-btns"><button class="btn btn-gold" type="submit" data-via="wa">Send on WhatsApp</button><button class="btn btn-line-ink" type="submit" data-via="mail">Send by email</button></div>
  </form>
</section>
<div class="map"><iframe title="Map to Madras Marina Restaurant" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=Madras+Marina+Restaurant+21+Rexdale+Blvd+Etobicoke+ON+M9W+0G5&output=embed"></iframe></div>
'''
page('visit.html', 'Visit, hours and directions | Madras Marina Etobicoke', 'Madras Marina Restaurant, Lower Level Parking of Costco, 21 Rexdale Blvd Unit 4006, Etobicoke. Hours, parking, directions and contact.', 'visit.html', visit, '<script src="js/catering.js?v={VER}"></script>\n')
print('built', total, 'dishes')
