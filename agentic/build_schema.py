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
contact_point = {
    "@type": "ContactPoint",
    "contactType": "customer support",
    "telephone": c["telephone"],
    "email": c["email"],
    "availableLanguage": c["languages"],
    "areaServed": "US",
}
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
