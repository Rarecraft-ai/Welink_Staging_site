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
ORG = {"@id": f"{SITE}/#organization"}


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


def home_offers(prefix=""):
    t = F["home_terms"]
    extras = f"{t['installation']}. {t['router']}. {t['money_back_days']}-day money-back guarantee."
    out = []
    for p in F["home_plans"]:
        out.append(offer(f"{prefix}{p['speed']} home internet, 2-year agreement", p["two_year"],
                         f"Price locked for {t['price_lock_months']} months. {extras} Early termination: {t['early_termination']}."))
        out.append(offer(f"{prefix}{p['speed']} home internet, month to month", p["month_to_month"],
                         f"No agreement. {extras}"))
    return out


def la_market_offers():
    return [offer(f"{p['speed']} home internet, Los Angeles", p["price"], "Los Angeles market rate. No price lock.")
            for p in F["la_market_rate"]]


def la_program_offers():
    lp = F["la_program"]
    return [offer(f"{lp['name']} plan at ${price} a month", price, f"For {lp['eligibility'].lower()}.")
            for price in lp["prices"]]


def business_offers():
    b = F["business"]
    inst = f"One-time installation fee ${b['installation_fee']}."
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
        "availableLanguage": c["languages"],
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
              "description": f"No cost to the property. Residents pay {a['residents_pay'].lower()}. Minimum {a['min_units']} units."}],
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
             "text": "Pick an installation time online."},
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
    write(slug, [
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
        {"@type": "FAQPage", "url": url(path), "mainEntity": [
            {"@type": "Question", "name": strip(q), "acceptedAnswer": {"@type": "Answer", "text": strip(a)}} for q, a in qa]},
        crumbs(("Blog", "/blog"), (headline, path)),
    ])

# llms.txt: plain-text summary for AI tools, built from the same facts
mk = F["markets"]
hp = F["home_plans"]
t = F["home_terms"]
b = F["business"]
lp = F["la_program"]
a = F["apartments"]
hours = "; ".join(f"{', '.join(h['markets'])}: {h['note']}" for h in c["support_hours"])
llms = f"""# {F['name']}

> {F['description']}

{F['name']} is a {F['category'].lower()}. It is not a fiber provider and does not serve customers nationwide: only the markets listed below.

## Markets
- Las Vegas, including Henderson, Nevada: {url(mk['las-vegas']['path'])}
- Phoenix, Arizona: {url(mk['phoenix']['path'])}
- Los Angeles, California: {url(mk['los-angeles']['path'])}
- LA County program areas ({', '.join(lp['areas'])}): {url(lp['path'])}
- Check any address: {F['signup_url']}

## Home internet prices (Las Vegas and Phoenix)
""" + "\n".join(f"- {p['speed']}: ${p['two_year']} a month on a 2-year agreement, ${p['month_to_month']} a month month to month" for p in hp) + f"""
- {t['installation']}. {t['router']}. Price locked for {t['price_lock_months']} months on a 2-year agreement. {t['money_back_days']}-day money-back guarantee.
- Early termination: {t['early_termination']}.

## Los Angeles
""" + "\n".join(f"- {p['speed']}: ${p['price']} a month (market rate, no price lock)" for p in F["la_market_rate"]) + f"""
- {lp['name']}: ${' / $'.join(str(x) for x in lp['prices'])} a month for {lp['eligibility'].lower()}.

## Business internet
- {b['speed']}: ${b['two_year']} a month on a 2-year agreement, ${b['month_to_month']} a month month to month.
- LA County program areas: ${b['la_program_two_year']} a month on both terms.
- One-time installation fee: ${b['installation_fee']}.
- Details: {url(b['path'])}

## Apartments and communities
- No cost to the property. Residents pay {a['residents_pay'].lower()}. Minimum {a['min_units']} units.
- Details: {url(a['path'])}

## Support
- Phone: {c['telephone'].replace('+1-', '(', 1).replace('-', ') ', 1)}
- Email: {c['email']} (reply {c['email_reply'].lower()})
- Hours: {hours}

## Key pages
- Plans and prices: {url('/plans')}
- Where we serve: {url('/where-we-serve')}
- How to order: {url('/how-to-order')}
- How it works: {url('/how-it-works')}
- What is fixed wireless internet? (vs cable, 5G and satellite): {url('/articles/what-is-fixed-wireless-internet')}
- FAQ: {url('/faqs')}
- Contact: {url('/contact-us')}
"""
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
