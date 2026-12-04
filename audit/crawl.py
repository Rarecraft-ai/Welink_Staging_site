import sys, json, re, csv, time, urllib.request, urllib.error
from html.parser import HTMLParser
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urljoin, urlparse

urls_file, out_dir, html_dir = sys.argv[1], sys.argv[2], sys.argv[3]
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36"


class P(HTMLParser):
    def __init__(s):
        super().__init__(convert_charrefs=True)
        s.title = ""; s.in_title = False
        s.meta = {}; s.links = []; s.canon = None; s.hreflang = []
        s.h = {f"h{i}": [] for i in range(1, 7)}; s.cur_h = None; s.buf = ""
        s.imgs = 0; s.imgs_noalt = 0; s.scripts = []; s.jsonld = []
        s.in_ld = False; s.ld = ""; s.skip = 0; s.text = []; s.forms = 0
        s.iframes = []; s.lang = None
    def handle_starttag(s, t, a):
        a = dict(a)
        if t == "html": s.lang = a.get("lang")
        if t == "title": s.in_title = True
        if t == "meta":
            k = a.get("name") or a.get("property")
            if k: s.meta[k.lower()] = a.get("content", "")
        if t == "link":
            rel = (a.get("rel") or "").lower()
            if rel == "canonical": s.canon = a.get("href")
            if rel == "alternate" and a.get("hreflang"): s.hreflang.append(a.get("hreflang"))
        if t in s.h: s.cur_h = t; s.buf = ""
        if t == "a" and a.get("href"): s.links.append(a["href"])
        if t == "img":
            s.imgs += 1
            if not (a.get("alt") or "").strip(): s.imgs_noalt += 1
        if t == "script":
            if a.get("src"): s.scripts.append(a["src"])
            if (a.get("type") or "").lower() == "application/ld+json": s.in_ld = True; s.ld = ""
            s.skip += 1
        if t == "style": s.skip += 1
        if t == "form": s.forms += 1
        if t == "iframe" and a.get("src"): s.iframes.append(a["src"])
    def handle_endtag(s, t):
        if t == "title": s.in_title = False
        if t == s.cur_h: s.h[t].append(" ".join(s.buf.split())); s.cur_h = None
        if t == "script":
            if s.in_ld: s.jsonld.append(s.ld); s.in_ld = False
            s.skip = max(0, s.skip - 1)
        if t == "style": s.skip = max(0, s.skip - 1)
    def handle_data(s, d):
        if s.in_title: s.title += d
        if s.in_ld: s.ld += d
        if s.cur_h: s.buf += d
        if not s.skip: s.text.append(d)


def ld_types(blobs):
    types, errs = [], 0
    def walk(o):
        if isinstance(o, dict):
            t = o.get("@type")
            if t: types.extend(t if isinstance(t, list) else [t])
            for v in o.values(): walk(v)
        elif isinstance(o, list):
            for v in o: walk(v)
    for b in blobs:
        try: walk(json.loads(b))
        except Exception: errs += 1
    return types, errs


TRACKERS = {
    "hubspot": r"js\.hs-scripts\.com|hs-analytics|js\.hsforms|hbspt|hs-banner|js\.hs-banner|hubspot",
    "gtm": r"googletagmanager\.com/gtm",
    "ga4": r"googletagmanager\.com/gtag|G-[A-Z0-9]{6,}",
    "meta_pixel": r"connect\.facebook\.net|fbq\(",
    "segment": r"cdn\.segment\.com",
    "hotjar": r"hotjar",
    "linkedin": r"snap\.licdn\.com",
    "tiktok": r"analytics\.tiktok",
    "clarity": r"clarity\.ms",
    "intercom": r"intercom",
    "recaptcha": r"recaptcha",
}


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    t0 = time.time()
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            body = r.read().decode("utf-8", "replace"); code = r.status; final = r.geturl()
            hdrs = dict(r.headers)
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", "replace"); code = e.code; final = url; hdrs = dict(e.headers)
    except Exception as e:
        return {"url": url, "status": "ERR " + str(e)}
    ms = int((time.time() - t0) * 1000)
    slug = urlparse(url).path.strip("/").replace("/", "__") or "home"
    open(f"{html_dir}/{slug}.html", "w", encoding="utf-8").write(body)
    p = P(); p.feed(body)
    types, ld_err = ld_types(p.jsonld)
    text = " ".join(" ".join(p.text).split())
    host = "www.welink.com"
    internal = sorted({urljoin(url, l).split("#")[0].split("?")[0].rstrip("/") for l in p.links
                       if urlparse(urljoin(url, l)).netloc in (host, "welink.com")})
    external = sorted({urlparse(urljoin(url, l)).netloc for l in p.links
                       if urlparse(urljoin(url, l)).scheme.startswith("http") and urlparse(urljoin(url, l)).netloc not in (host, "welink.com")})
    return {
        "url": url, "status": code, "final_url": final, "ms": ms, "bytes": len(body),
        "lang": p.lang,
        "title": " ".join(p.title.split()), "title_len": len(" ".join(p.title.split())),
        "description": p.meta.get("description", ""), "desc_len": len(p.meta.get("description", "")),
        "robots_meta": p.meta.get("robots", ""), "canonical": p.canon,
        "og_title": p.meta.get("og:title", ""), "og_description": p.meta.get("og:description", ""),
        "og_image": p.meta.get("og:image", ""), "twitter_card": p.meta.get("twitter:card", ""),
        "x_robots_tag": hdrs.get("X-Robots-Tag", ""),
        "h1": p.h["h1"], "h1_count": len(p.h["h1"]), "h2": p.h["h2"], "h3_count": len(p.h["h3"]),
        "words": len(text.split()),
        "imgs": p.imgs, "imgs_no_alt": p.imgs_noalt,
        "jsonld_types": types, "jsonld_blocks": len(p.jsonld), "jsonld_parse_errors": ld_err,
        "jsonld_raw": p.jsonld,
        "forms": p.forms, "iframes": p.iframes,
        "trackers": [k for k, rx in TRACKERS.items() if re.search(rx, body, re.I)],
        "hubspot_ids": sorted(set(re.findall(r"js\.hs-scripts\.com/(\d+)", body)) | set(re.findall(r"portalId[\"']?\s*[:=]\s*[\"']?(\d+)", body))),
        "webflow_site_id": (re.search(r'data-wf-site="([^"]+)"', body) or [None, None])[1],
        "password_page": bool(re.search(r"w-password-page|wf-password", body)),
        "internal_links": internal, "external_domains": external,
        "text_sample": text[:600],
    }


urls = [u.strip() for u in open(urls_file) if u.strip()]
with ThreadPoolExecutor(6) as ex:
    rows = list(ex.map(fetch, urls))

# discover internal links not in the sitemap
known = {u.rstrip("/") for u in urls}
found = set()
for r in rows:
    for l in r.get("internal_links", []):
        if l and l not in known: found.add(l)
json.dump(rows, open(f"{out_dir}/pages.json", "w", encoding="utf-8"), indent=1)
json.dump(sorted(found), open(f"{out_dir}/links_not_in_sitemap.json", "w"), indent=1)

cols = ["url", "status", "ms", "title", "title_len", "description", "desc_len", "canonical", "robots_meta",
        "og_image", "h1_count", "h1", "h3_count", "words", "imgs", "imgs_no_alt", "jsonld_types", "forms", "trackers"]
with open(f"{out_dir}/pages.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f); w.writerow(cols)
    for r in rows:
        w.writerow([" | ".join(r.get(c)) if isinstance(r.get(c), list) else r.get(c, "") for c in cols])
print(len(rows), "pages;", len(found), "internal links not in sitemap")
