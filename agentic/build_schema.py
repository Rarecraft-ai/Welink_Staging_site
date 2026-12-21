"""Build paste-ready JSON-LD snippets for welink.com from facts.json.

Usage:  python agentic/build_schema.py
Output: agentic/schema/<page>.html, each a <script type="application/ld+json"> block.
        Paste sitewide.html into Webflow Site settings > Custom code > Head.
        Paste each page file into that page's Page settings > Custom code > Inside <head>.
        One route per page: never also fill the same schema through a Webflow schema field.

Optional: agentic/faqs.json, a list of {"q": "...", "a": "..."} copied from the approved
/faqs copy. FAQPage answers must match the visible page text word for word.
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
F = json.loads((HERE / "facts.json").read_text(encoding="utf-8"))
OUT = HERE / "schema"
OUT.mkdir(exist_ok=True)

SITE = F["site"]
# Same @id as Claire's pages, so every page describes one organisation (playbook: entity consistency)
ORG = {"@id": f"{SITE}/#org"}


def url(path):
    return SITE + ("" if path == "/" else path)


def city(name, state):
    return {"@type": "City", "name": name, "containedInPlace": {"@type": "State", "name": state}}


ALL_PLACES = [city(*p) for m in F["markets"].values() for p in m["places"]]


def offer(name, price, description):
    return {
        "@type": "Offer",
        "name": name,
        "description": description,
        "price": price,
        "priceCurrency": "USD",
        "priceSpecification": {
            "@type": "UnitPriceSpecification",
            "price": price,
            "priceCurrency": "USD",
            "referenceQuantity": {"@type": "QuantitativeValue", "value": 1, "unitCode": "MON"},
        },
        "availability": "https://schema.org/InStock",
    }


def plan_label(p):
    return f"{p['name']} ({p['speed']})"


def home_offers(prefix=""):
    t = F["home_terms"]
    extras = (f"{t['upload']}. {t['data']}. {t['installation']}. {t['router']}. "
              f"{t['money_back_days']}-day money-back guarantee for new customers.")
    out = []
    for p in F["home_plans"]:
        out.append(offer(f"{prefix}{plan_label(p)} home internet, 2-year agreement", p["two_year"],
                         f"{t['price_lock']}. {extras} Early termination: {t['early_termination']}."))
        out.append(offer(f"{prefix}{plan_label(p)} home internet, month to month", p["month_to_month"],
                         f"No agreement. {extras}"))
    return out


def la_market_offers():
    t = F["home_terms"]
    return [offer(f"{plan_label(p)} home internet, Los Angeles", p["price"],
                  f"Los Angeles market rate. {t['upload']}. {t['data']}.")
            for p in F["la_market_rate"]]


def la_program_offers():
    lp = F["la_program"]
    return [offer(f"{lp['name']}: {plan_label(p)} at ${price} a month", price,
                  f"For {lp['eligibility_short']} ({lp['discount']}). {lp['terms']}. {lp['included']}.")
            for p, price in zip(F["la_market_rate"], lp["prices"])]


def business_offers():
    b = F["business"]
    inst = (f"{b['upload']}. Taxes included. Includes {b['included']}. "
            f"One-time installation fee ${b['installation_fee']}.")
    return [
        offer(f"{b['speed']} business internet, 2-year agreement", b["two_year"], inst),
        offer(f"{b['speed']} business internet, month to month", b["month_to_month"], inst),
        offer(f"{b['speed']} business internet, LA County program areas, 2-year agreement", b["la_program_two_year"], inst),
        offer(f"{b['speed']} business internet, LA County program areas, month to month", b["la_program_month_to_month"], inst),
    ]


def service(path, name, service_type, area, offers, audience=None, description=None):
    s = {
        "@type": "Service",
        "@id": f"{url(path)}#service",
        "name": name,
        "serviceType": service_type,
        "category": F["category"],
        "provider": ORG,
        "areaServed": area,
        "url": url(path),
    }
    if description:
        s["description"] = description
    if audience:
        s["audience"] = {"@type": "Audience", "audienceType": audience}
    if offers:
        s["offers"] = offers
    return s


def crumbs(*trail):
    items = [("Home", "/")] + list(trail)
    return {
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": n, "item": url(p)} for i, (n, p) in enumerate(items)
        ],
    }


def write(name, graph):
    doc = {"@context": "https://schema.org", "@graph": graph}
    text = json.dumps(doc, indent=2, ensure_ascii=False)
    json.loads(text)  # sanity check
    (OUT / f"{name}.html").write_text(f'<script type="application/ld+json">\n{text}\n</script>\n', encoding="utf-8")
    print("wrote", name)


# Site-wide: Organization + WebSite
c = F["contact"]
contact_point = [
    {
        "@type": "ContactPoint",
        "contactType": "customer support",
        "telephone": c["telephone"],
        "email": c["email"],
        "availableLanguage": h["languages"],
        "areaServed": [city(*p) for m in F["markets"].values() for p in m["places"] if p[0] in h["markets"]],
        "hoursAvailable": {
            "@type": "OpeningHoursSpecification",
            "dayOfWeek": h["days"],
            "opens": h["opens"],
            "closes": h["closes"],
        },
    }
    for h in c["support_hours"]
]
write("sitewide", [
    {
        "@type": "Organization",
        "@id": ORG["@id"],
        "name": F["name"],
        "url": SITE,
        "logo": F["logo"],
        "description": F["description"],
        "sameAs": F["same_as"],
        "contactPoint": contact_point,
        "areaServed": ALL_PLACES,
        "knowsAbout": ["Fixed wireless internet", "Home internet", "Small business internet"],
    },
    {
        "@type": "WebSite",
        "@id": f"{SITE}/#website",
        "name": F["name"],
        "url": SITE,
        "publisher": ORG,
        "inLanguage": "en-US",
    },
])

# Market pages
for key, m in F["markets"].items():
    places = [city(*p) for p in m["places"]]
    offers = home_offers() if m["plans"] == "home" else la_market_offers()
    write(m["path"].strip("/"), [
        service(m["path"], f"Home internet in {m['label']}", "Fixed wireless home internet", places, offers),
        crumbs(("Where we serve", "/where-we-serve"), (m["label"], m["path"])),
    ])

# LA County program
lp = F["la_program"]
write("lacounty", [
    service(lp["path"], lp["name"], "Low-cost fixed wireless home internet",
            [{"@type": "Place", "name": a, "containedInPlace": city("Los Angeles", "California")} for a in lp["areas"]],
            la_program_offers(), audience=lp["eligibility"]),
    crumbs(("Where we serve", "/where-we-serve"), (lp["name"], lp["path"])),
])

# Business
b = F["business"]
write("welink-business", [
    service(b["path"], "Business internet in Las Vegas, Phoenix and Los Angeles",
            "Fixed wireless business internet", ALL_PLACES, business_offers(), audience="Small businesses"),
    crumbs(("Business internet", b["path"])),
])

# Apartments
a = F["apartments"]
write("apartments", [
    service(a["path"], "Internet for apartments and communities", "Fixed wireless internet for multi-unit properties",
            ALL_PLACES,
            [{"@type": "Offer", "name": "WeLink for your property", "price": a["cost_to_property"], "priceCurrency": "USD",
              "description": f"{a['program']}. Resident prices: {a['resident_prices']}. Resident installation: {a['resident_installation'].lower()}. Property agreement: {a['property_agreement']}. Minimum {a['min_units']} units."}],
            audience="Property owners and managers"),
    crumbs(("Apartments", a["path"])),
])

# Plans (all segments on one page)
write("plans", [
    service("/plans", "WeLink home internet plans", "Fixed wireless home internet",
            [city(*p) for k in ("las-vegas", "phoenix") for p in F["markets"][k]["places"]], home_offers()),
    {**service("/plans", "WeLink home internet plans, Los Angeles", "Fixed wireless home internet",
               [city("Los Angeles", "California")], la_market_offers()), "@id": f"{url('/plans')}#service-la"},
    {**service("/plans", "WeLink business internet plans", "Fixed wireless business internet",
               ALL_PLACES, business_offers(), audience="Small businesses"), "@id": f"{url('/plans')}#service-business"},
    crumbs(("Plans and pricing", "/plans")),
])

# Where we serve: list of market pages
write("where-we-serve", [
    {
        "@type": "ItemList",
        "name": "Where WeLink serves",
        "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": m["label"], "url": url(m["path"])}
            for i, m in enumerate(F["markets"].values())
        ],
    },
    crumbs(("Where we serve", "/where-we-serve")),
])

# How to order
write("how-to-order", [
    {
        "@type": "HowTo",
        "name": "How to order WeLink internet",
        "step": [
            {"@type": "HowToStep", "position": 1, "name": "Check your address", "url": F["signup_url"],
             "text": f"Enter your address at {F['signup_url'].replace('https://', '')} to see if WeLink serves it."},
            {"@type": "HowToStep", "position": 2, "name": "Pick a plan", "url": url("/plans"),
             "text": "Choose a speed and a 2-year agreement or month to month."},
            {"@type": "HowToStep", "position": 3, "name": "Book installation online",
             "text": f"Book installation online in any market. {F['service']['install_timing']}. The visit takes {F['service']['install_visit'][0].lower()}{F['service']['install_visit'][1:]}."},
        ],
    },
    crumbs(("How to order", "/how-to-order")),
])

# Contact
write("contact-us", [
    {"@type": "ContactPage", "url": url("/contact-us"), "about": ORG, "mainEntity": ORG},
    crumbs(("Contact us", "/contact-us")),
])

# Articles the plan refreshes: Article schema, headline and date read from the snapshot page
import re
from datetime import datetime

PAGES = HERE.parent / "src" / "pages"
for slug in F.get("articles_to_refresh", []):
    page = PAGES / "articles" / f"{slug}.html"
    if not page.exists():
        print("skipped article (no page):", slug)
        continue
    html = page.read_text(encoding="utf-8")
    h1 = re.search(r"<h1[^>]*>(.*?)</h1>", html, re.S)
    headline = re.sub(r"<[^>]+>", "", h1.group(1)).strip() if h1 else slug.replace("-", " ")
    d = re.search(r">([A-Z][a-z]+ \d{1,2}, 20\d\d)<", html)
    published = datetime.strptime(d.group(1), "%B %d, %Y").date().isoformat() if d else None
    path = f"/articles/{slug}"
    art = {
        "@type": "Article",
        "@id": f"{url(path)}#article",
        "headline": headline,
        "url": url(path),
        "mainEntityOfPage": url(path),
        "author": ORG,
        "publisher": ORG,
        "inLanguage": "en-US",
    }
    if published:
        art["datePublished"] = published
    updated = F.get("articles_updated", {}).get(slug)
    art["dateModified"] = updated or published
    write(slug, [art, crumbs(("Blog", "/blog"), (headline, path))])

# New articles written for the proposed site: Article + FAQPage + BreadcrumbList, read from the page
# itself (H1, meta description, dates, and the FAQ <details> blocks), so the schema always matches the copy.
from html import unescape

PROPOSED = HERE.parent / "src" / "proposed"
for slug, published in F.get("new_articles", {}).items():
    page = PROPOSED / "articles" / f"{slug}.html"
    if not page.exists():
        print("skipped new article (no page):", slug)
        continue
    html = page.read_text(encoding="utf-8")
    strip = lambda x: re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", "", x))).strip()
    headline = strip(re.search(r"<h1[^>]*>(.*?)</h1>", html, re.S).group(1))
    description = unescape(re.search(r'<meta name="description" content="([^"]*)"', html).group(1))
    path = f"/articles/{slug}"
    qa = re.findall(r'<details class="wl-faq__item"><summary><h3>(.*?)</h3></summary><p>(.*?)</p></details>', html, re.S)
    # The breadcrumb's last item uses the page's own visible breadcrumb label when it has one
    vis = re.search(r'<nav class="crumbs"[^>]*>(.*?)</nav>', html, re.S)
    label = strip(re.split(r"</a>\s*(?:<span>[^<]*</span>)?", vis.group(1))[-1]) if vis else headline
    nodes = [
        {
            "@type": "Article",
            "@id": f"{url(path)}#article",
            "headline": headline,
            "description": description,
            "url": url(path),
            "mainEntityOfPage": url(path),
            "author": ORG,
            "publisher": ORG,
            "inLanguage": "en-US",
            "datePublished": published,
            "dateModified": F.get("articles_updated", {}).get(slug, published),
        },
    ]
    # FAQPage only when the page's FAQ uses the old markup; Claire's pages carry their own FAQPage
    if qa:
        nodes.append({"@type": "FAQPage", "url": url(path), "mainEntity": [
            {"@type": "Question", "name": strip(q), "acceptedAnswer": {"@type": "Answer", "text": strip(a)}} for q, a in qa]})
    nodes.append(crumbs(("Blog", "/blog"), (label, path)))
    write(slug, nodes)

# llms.txt: plain-text summary for AI tools, built from the same facts
mk = F["markets"]
hp = F["home_plans"]
t = F["home_terms"]
b = F["business"]
lp = F["la_program"]
a = F["apartments"]
hours = "; ".join(f"{', '.join(h['markets'])}: {h['note']}" for h in c["support_hours"])
lf = lambda x: x[0].lower() + x[1:]
svc = F["service"]
ref = F["referral"]
phone = c["telephone"].replace("+1-", "(", 1).replace("-", ") ", 1)
L = []
add = L.append
add(f"# {F['name']}\n\n> {F['description']}\n")
add(f"{F['name']} is a {F['category'].lower()}. It is not a fiber provider and does not serve customers nationwide: only the markets listed below.\n")
add("## Markets")
add(f"- Las Vegas, including Henderson, Nevada: {url(mk['las-vegas']['path'])}")
add(f"- Phoenix, Arizona: {url(mk['phoenix']['path'])}")
add(f"- Los Angeles, California (East LA and Boyle Heights; South LA): {url(mk['los-angeles']['path'])}")
add(f"- No other markets. Service in Dallas, North Texas, Tucson and Schuylkill Haven has ended.")
add(f"- Coverage: {svc['coverage']}. Check an address: {F['signup_url']}\n")
add("## Home internet (Las Vegas and Phoenix, same prices in both)")
for p in hp:
    add(f"- {plan_label(p)}: ${p['two_year']} a month on a 2-year agreement, ${p['month_to_month']} a month month to month")
add(f"- {t['upload']}. {t['data']}.")
add(f"- {t['price_lock']}. Early termination: {t['early_termination']}.")
add(f"- Current promotions for new customers: {t['installation'].lower()}, {t['router'].lower()} and a {t['money_back_days']}-day money-back guarantee from activation.")
add(f"- Equipment: {lf(t['equipment'])}. {t['extra_routers']}.")
add(f"- {t['streaming_tv']}.\n")
add("## Los Angeles")
for p in F["la_market_rate"]:
    add(f"- {plan_label(p)}: ${p['price']} a month (market rate)")
add(f"- {lp['name']} (with {lp['partner']}): ${' / $'.join(str(x) for x in lp['prices'])} a month, {lp['discount']}, for {lp['eligibility_short']}.")
add(f"- Who qualifies: {lf(lp['eligibility'])}.")
add(f"- {lp['terms']}. {lp['included']}.")
add(f"- Support: {lp['support_hours']}, in {lp['support_languages_note'][0].lower()}{lp['support_languages_note'][1:]}.")
add(f"- Details: {url(lp['path'])}\n")
add("## Business internet")
add(f"- {b['name']}: ${b['two_year']} a month on a 2-year agreement, ${b['month_to_month']} a month month to month. {b['upload']}. Taxes included.")
add(f"- LA County program areas: ${b['la_program_two_year']} a month on both terms, for {b['la_program_eligibility'][0].lower()}{b['la_program_eligibility'][1:]}.")
add(f"- One-time installation fee: ${b['installation_fee']}.")
add(f"- Included: {b['included']}.")
add(f"- Static IP: {b['static_ip'][0].lower()}{b['static_ip'][1:]}. Business phone: {b['phone']}. Streaming TV: {b['streaming_tv']}.")
add(f"- Sign-up: {lf(b['signup'])}. Details: {url(b['path'])}\n")
add("## Apartments and communities")
add(f"- {a['program']}.")
add(f"- Resident prices: {a['resident_prices']}. Resident installation: {a['resident_installation'].lower()}.")
add(f"- Property agreement: {a['property_agreement']}. Minimum {a['min_units']} units. Agreement length: {a['agreement_length'][0].lower()}{a['agreement_length'][1:]}.")
add(f"- Contact: {a['contact']}. Details: {url(a['path'])}\n")
add("## How it works")
add(f"- {svc['how_it_works']}.")
add(f"- Installation: {svc['install_timing'][0].lower()}{svc['install_timing'][1:]}. The visit takes {svc['install_visit'][0].lower()}{svc['install_visit'][1:]}. {svc['booking']}.")
add(f"- Renters: {svc['renters'][0].lower()}{svc['renters'][1:]}.")
add(f"- Outages: {lf(svc['outages'])}.")
add(f"- Reliability: {svc['reliability']}.")
add(f"- Network Homes: {svc['network_homes'][0].lower()}{svc['network_homes'][1:]}.\n")
add("## Support")
add(f"- Phone: {phone} (one number for every market)")
add(f"- Email: {c['email']} (reply {c['email_reply'].lower()})")
add(f"- Hours: {hours}")
add(f"- {svc['portal']}.\n")
add("## Refer a neighbor")
add(f"- Refer at {ref['url']}. Rewards are paid {ref['payout']}. No yearly limit. In LA County program areas, rewards apply to standard-rate plans only.\n")
# Page index, grouped the same way as the site's main menu
MENU = [
    ("Home internet", [("Plans and prices", "/plans"), ("How it works", "/how-it-works"), ("How to order", "/how-to-order")]),
    ("Where we serve", [("Las Vegas, including Henderson", "/las-vegas"), ("Phoenix", "/phoenix"), ("Los Angeles", "/los-angeles-california"),
                        ("LA County program", "/lacounty"), ("All service areas", "/where-we-serve")]),
    ("Business", [("Business internet", "/welink-business"), ("Apartments and communities", "/apartments"),
                  ("Network Homes (host equipment, get a discount)", "/network-homes")]),
    ("Support", [("Questions (FAQ)", "/faqs"), ("Contact", "/contact-us"), ("Outages and service updates", "/outages")]),
    ("About WeLink", [("About", "/about-us"), ("Careers", "/careers"), ("Media kit", "/media-kit")]),
    ("Guides and more", [("What is fixed wireless internet? (vs cable, 5G and satellite)", "/articles/what-is-fixed-wireless-internet"),
                         ("Streaming TV marketplace", "/streaming-services-marketplace")]),
]
for i, (group, links) in enumerate(MENU):
    add(("\n" if i else "") + f"## Pages: {group}")
    for label, path in links:
        add(f"- {label}: {url(path)}")
llms = "\n".join(L) + "\n"
(HERE / "llms.txt").write_text(llms, encoding="utf-8")
print("wrote llms.txt")

# FAQ (only when the approved FAQ copy has been exported)
faq_file = HERE / "faqs.json"
if faq_file.exists():
    faqs = json.loads(faq_file.read_text(encoding="utf-8"))
    write("faqs", [
        {"@type": "FAQPage", "url": url("/faqs"), "mainEntity": [
            {"@type": "Question", "name": x["q"], "acceptedAnswer": {"@type": "Answer", "text": x["a"]}} for x in faqs]},
        crumbs(("FAQs", "/faqs")),
    ])
else:
    print("skipped faqs: add agentic/faqs.json from the approved /faqs copy")
