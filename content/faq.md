> Exported 10 Dec 2026 from the "FAQ page" tab of "WeLink Website Staging - Draft content for pages" (Google Doc, the master copy). Approved by Suraj for staging. Edit the doc, not this file.

**Design artifact:** [FAQ page canvas](https://claude.ai/artifact/QAWnMnMXtVf2jd2Av9i7Hu#page-faq)

Draft v3 · 8 Dec 2026 · Suraj · Internal, not for WeLink yet. Rebuilt from v2.2 on the 8 Dec build plan: ten themes ordered by who asks first, a fixed wireless theme and a Moving? theme added, and the copywriting, copy-editing, cro and AI-search skills applied. Checked against the live WeLink Fact Sheet (read 8 Dec; no rows changed since 7 Dec). [CONFIRM] marks facts WeLink still has to give.

# Page notes

- **What the page is for:** Help and AEO. One public set of short answers to what home buyers, business owners, property managers and AI tools ask most. The same answers feed the short FAQ blocks on other pages. Main action: check your address.
- **Personas:** all (H1 to H4, B1 to B4, M1 to M3) plus A1, the AI search check.
- **Build:** one Webflow FAQs collection grouped by theme. On phones: a sticky jump bar and collapsible answers, with the answer text kept in the page. Theme = H2, question = H3, answer = 1 to 3 sentences of visible text. FAQPage schema must match the visible answers. Each theme ends with an address-check button and a link to the page that covers the topic.
- **Search and schema:** URL /faqs (keep; Aakash removes the password). Breadcrumb: Home > FAQs. Page title: Prices, Installation, Coverage and Support FAQs | WeLink. Meta description: WeLink fixed wireless internet in Las Vegas, Henderson, Phoenix and Los Angeles: home plans from $70 a month, free installation, unlimited data. Open Graph title: WeLink FAQs: prices, installation, coverage and support. Open Graph description: Answers on WeLink fixed wireless internet for homes, small businesses and apartment buildings. Open Graph image idea: the Clean line drawing of a roof antenna with coral signal arcs.
- **Schema for Aakash:** FAQPage on every question, plus BreadcrumbList. Questions whose answer still holds a [CONFIRM] stay out of the schema until WeLink answers, so the schema always matches the visible text. Draft: docs/content/faq-v3-schema.json.
- **Links in:** the header Help menu, every footer, the Moving? line on the contact page, and the FAQ blocks on other pages. **Links out:** /plans, /how-it-works, /where-we-serve, /how-to-order, /contact-us, /welink-business, /apartments, /las-vegas, /phoenix, /los-angeles-california, /lacounty, the address check, the customer portal and welink.aklamio.com.
- **Keywords:** primary "fixed wireless internet pros and cons" (170 a month). Also drawbacks, gaming, working from home, weather, "is welink better than cox". Left to /how-it-works: "what is fixed wireless" and how it works. Left to /plans: price searches. Not used: fiber terms, 5G, free low-income internet, bulk internet, North Las Vegas and Mesa, Gilbert and Chandler.
- **Wording:** fixed wireless, never "fiber" as WeLink's service, never "nationwide" or "8x faster". Every price is plain text.
- **To settle before WeLink sees it:** (1) Settled 9 Dec (Suraj): the reliability answer uses "99.9% reliability", as the Fact Sheet and the Clean line kit say. (2) "Is WeLink better than Cox?" names a rival; Dennis to approve. (3) The Plan doc says to answer "Tucson? Dallas?"; the Fact Sheet says remove every mention of Tucson and Dallas, so the question reads "Does WeLink serve other cities?". (4) Las Vegas and Phoenix support hours say MST; Kelly to confirm the time zone and weekend cover. (5) The Fact Sheet says apartment residents in LA program areas pay the $70 home prices, which sits oddly beside the $25 discount; Dennis to confirm.
- **Skills used:** site-architecture, cro, copywriting then copy-editing (AI tells removed), seo-content-brief, ai-seo, seo-page, seo-content and welink-business-personas. frontend-design for the wireframe.
- **Word count (data, not a limit):** recommended for an SEO/AEO page: 1,000. This draft: about 190 words of hero and closing text, plus the FAQ block of 57 questions and answers at about 1,730 words (about 2,260 with labels). Each answer is 1 to 3 sentences.
- **Persona test (synthetic, not customer research, 8 Dec 2026, two passes each, Claude Sonnet 5.5), out of 18, pass 1 / pass 2:** H1 12/12, H2 13/11, H3 9/10, H4 12/11, B1 11/12, B2 11/10, B3 8/9, B4 11/12, M1 12/11, M2 10/11, M3 9/9. Bar (no one under 12): not met. H3, B3 and M3 are weak cards and H4 is a hypothesis. Every persona scored 1 or 2 on "answers my worries", because the open [CONFIRM] items are the worries: price after 24 months, weather, reliability %, card machines, business cancel terms, roof repair, how a move works. Not re-run after the fixes below; re-run next round.
- **Fixes made after the test:** the LA price ($65, or $25 with the program) in the lead and the Prices answer; plan names Fast, Faster and Fastest with "1 Gig is 1,000 Mbps"; an "other charges" answer with a $120 example; the 24-month lock scoped to Las Vegas and Phoenix home plans; "home" and "new home customers" labels so business owners don't read home terms as theirs; business and apartment questions added to the lead and "Start here"; a business outage question; an apartment agreement question; resident billing added; the LA theme opens with price and puts languages third; Network Home retitled in plain words.
- **Fact Sheet check:** no conflicts left. The "Tucson, Dallas" question became "other cities" because the Fact Sheet says to remove every mention. Cut as unsupported: "where a cable would otherwise bring it" and "suits video calls, large uploads and streaming". Referral answer no longer opens with "Yes" because the reward rows are TBD.
- **Content checks (Checklist tab):** Fit for purpose, Facts verified, SEO ready and Safe to publish: pass. AEO ready: pass on answer first and question headings; AI check partial, because moving and weather wait on WeLink. Customer tested: persona bar not met, gap written down above as WeLink [CONFIRM] items. Plain words: pass after fixes ("Tier 1" explained as first-line, mesh explained). Word count: information only.
- **Questions an AI tool should answer from the page, and the sentence that answers each:**
- **How much is WeLink home internet?** "On a 2-year agreement: $70 a month for Fast (up to 500 Mbps), $80 for Faster (up to 1 Gig, which is 1,000 Mbps) and $85 for Fastest (up to 2 Gig)."
- **Is WeLink fiber?** "No. WeLink is fixed wireless."
- **Where does WeLink serve?** "Las Vegas (including Henderson), Phoenix and Los Angeles."
- **Is there an installation fee?** "Installation is free for homes. Small businesses pay a one-time $99."
- **Is there a contract?** "You choose a 2-year agreement, or month to month at a higher price."
- **Support number and hours?** "Call (844) 285-9434 or email support@welink.com." Hours: "Las Vegas and Phoenix: Monday to Friday, 6am to 10pm MST. Los Angeles: 24/7."
- **Business internet price?** "One plan, 1 Gig with uploads as fast as downloads, for $139 a month on a 2-year agreement or $149 month to month."
- **Internet for an apartment building?** "Yes, for buildings with at least 4 units."
- **Low-cost internet in East LA, Boyle Heights and South LA?** "Discount prices are $25, $35 and $45 a month ($40 off) for households on a federal or California income subsidy program."
- **How do I sign up?** "Check your address at signup.welink.com, pick a plan and book your installation online."
- **Not yet answerable (open [CONFIRM] items):** moving, weather.

# Page copy

## Hero

- **H1:** WeLink FAQs: Las Vegas, Phoenix, LA
- **Lead:** Fast and reliable home internet. Free installation. No data caps. Uploads as fast as downloads.
- **Start here: ten boxes, one per theme heading, each linking to its section: Home prices, contracts and fees · Is fixed wireless right for me? · Where WeLink serves · Installation and equipment · Moving? · Support and outages · Small business · Apartments and communities · Los Angeles and the LA County program · Signing up and referrals**
- **Buttons:** Check your address | Call (844) 285-9434
- **Under the buttons:** The address check shows the plans and prices for your address. New customers get a 30-day money-back guarantee from activation.

## Home prices, contracts and fees

- **How much does home internet cost?** On a 2-year agreement: $70 a month for Fast (up to 500 Mbps), $80 for Faster (up to 1 Gig, which is 1,000 Mbps) and $85 for Fastest (up to 2 Gig). Month to month: $75, $85 and $95. Las Vegas and Phoenix have the same prices. In Los Angeles, plans start at $65 a month, or $25 for households on an income support program; see the Los Angeles section below.
- **Will my price go up?** On Las Vegas and Phoenix home plans, your monthly price stays the same for 24 months from installation. [CONFIRM: what the price is after 24 months, Dennis]
- **Are taxes and fees included?** Yes. Taxes and fees are included in the monthly price.
- **Is there an installation fee?** Installation is free for homes. Small businesses pay a one-time $99.
- **Are there any other charges?** Installation is free for homes and your first router is free. Extra routers are $10 a month each. Leaving a 2-year agreement early costs $10 for each month left, so 12 months left is $120.
- **Do I need a contract?** You choose a 2-year agreement, or month to month at a higher price.
- **What if I cancel a home 2-year agreement early?** The fee is $10 for each month left on the agreement.
- **Is there a money-back guarantee?** Yes. New customers have 30 days from activation to get their money back. New home customers also get free installation and their first router free.
- **Button:** Check your address
- **Learn more:** See WeLink plans and prices (to /plans)

## Is fixed wireless right for me?

- **Is WeLink fiber?** No. WeLink is fixed wireless. Fiber carries the internet to WeLink's towers, then it travels wirelessly to a small radio on your roof, about 4 inches across. A router and mesh WiFi go inside your home.
- **What is fixed wireless internet?** Fixed wireless sends your internet from a WeLink tower to a small radio on your roof. Read how WeLink works for the full picture.
- **Is fixed wireless internet reliable?** WeLink's network runs at 99.9% reliability and is engineered for 99.99%. The address check tells you whether WeLink works at your address, and new customers have a 30-day money-back guarantee. WeLink needs a clear line from your roof to its network, so service can differ from building to building. During an outage, WeLink sends an email or text alert.
- **Does weather affect fixed wireless internet?** [CONFIRM: how the roof equipment handles heat, wind and storms, WeLink]
- **What are the drawbacks of fixed wireless internet?** It needs that clear line from your roof, so it isn't available at every address. Renters need the owner's approval for the roof equipment. Checking your address is the only sure answer.
- **Is it good for working from home, streaming and gaming?** Every plan has uploads as fast as downloads and unlimited data, with no caps, throttling or overage fees. [CONFIRM: which plan WeLink recommends for gaming and for homes with many devices]
- **Is WeLink better than Cox?** WeLink home plans start at $70 a month on a 2-year agreement, with free installation, unlimited data and a price that stays the same for 24 months. Check Cox's price for your address, then check WeLink's, and compare the same things side by side. [CONFIRM: Dennis to approve naming Cox]
- **Button:** Check your address
- **Learn more:** How WeLink works (to /how-it-works)

## Where WeLink serves

- **Where does WeLink offer service?** Las Vegas (including Henderson), Phoenix and Los Angeles. In Los Angeles, WeLink serves East LA and Boyle Heights, and South LA.
- **Does WeLink serve other cities?** No. WeLink serves only Las Vegas (including Henderson), Phoenix and Los Angeles.
- **Can I get WeLink at my address?** Check your address at signup.welink.com. It checks in real time and shows the plans and prices for that address.
- **Button:** Check your address
- **Learn more:** See where WeLink serves (to /where-we-serve)

## Installation and equipment

- **How soon can I be connected?** Usually within 3 to 7 business days. WeLink's installation contractors come at a time you pick, weekends included.
- **What happens on installation day?** The visit takes about 2.5 hours, with no digging. The installer puts a small radio on your roof and a router and mesh WiFi inside.
- **What equipment is included?** The rooftop receiver, a modem and a WiFi router with mesh, which spreads WiFi to every room, and parental controls, at no charge. You can use your own router if you prefer.
- **How much are extra routers?** Your first router is included. A second or third router is $10 a month each.
- **I rent my home. Can I get WeLink?** Yes, with your landlord's approval for the roof equipment.
- **Does WeLink offer streaming TV?** Yes, for homes. [CONFIRM: how customers add streaming TV and what it costs]
- **Can I get a discount for hosting WeLink equipment?** Yes. A Network Home hosts WeLink equipment to extend coverage to neighbors, and gets a discount on its service.
- **Button:** Check your address
- **Learn more:** How to order WeLink (to /how-to-order)

## Moving?

- **I'm moving. Can I keep WeLink?** Check your new address at signup.welink.com first. It shows whether WeLink serves it and the plans and prices there. [CONFIRM: how existing customers move their service and what happens to the old address, Kelly Lee]
- **Does moving end my 2-year agreement without a fee?** The fee for leaving a 2-year agreement early is $10 for each month left. [CONFIRM: whether a move to a new address avoids it, Dennis]
- **Button:** Check your new address
- **Learn more:** Contact WeLink (to /contact-us)

## Support and outages

- **How do I contact WeLink?** Call (844) 285-9434 or email support@welink.com.
- **When is support open?** Las Vegas and Phoenix: Monday to Friday, 6am to 10pm MST. Los Angeles: 24/7.
- **How fast do you reply to email?** Within 1 business day.
- **What happens if there's an outage?** WeLink sends you an email or text alert. If you call (844) 285-9434 during an outage, press 2 for a recorded update.
- **Can I manage my account online?** Yes. Every customer has a portal to sign in, pay bills and confirm their plan details.
- **Button:** Call (844) 285-9434
- **Learn more:** WeLink contact and support (to /contact-us)

## Small business

- **Does WeLink offer business internet?** Yes. One plan, 1 Gig with uploads as fast as downloads, for $139 a month on a 2-year agreement or $149 month to month. Taxes are included, and installation is a one-time $99.
- **What comes with business internet?** WeLink Business Care (priority service, Tier 1 or first-line support, and no truck roll fees), WiFi equipment, a backup power device and unlimited data.
- **Will card machines and business phones work on WeLink?** [CONFIRM: that card terminals and VoIP phones work on WeLink, Kelly Lee or WeLink IT]
- **What if my internet goes down at my business?** Your plan includes a backup power device and WeLink Business Care with priority service. During an outage, WeLink sends an email or text alert, and you can call (844) 285-9434 and press 2 for a recorded update. [CONFIRM: how long the backup power device keeps you online, Kelly Lee]
- **Can I get a static IP?** Yes, for $10 a month.
- **Do you offer business phone and TV?** Yes, through partners. Ooma Office business phone starts at $19.95 per user a month, billed by Ooma. MyBundle TV streaming is billed by each streaming service.
- **How much is business internet in the LA County program areas?** In the East LA, Boyle Heights and South LA program areas, business internet is $99 a month, on a 2-year agreement or month to month. The price is for businesses whose headquarters office is inside these areas.
- **Is there a fee to cancel a business agreement?** [CONFIRM: early termination fee and price lock for business plans, Dennis]
- **How does a business sign up?** The same way as a home: check your address at signup.welink.com. There is no quote form.
- **Button:** Check your business address
- **Learn more:** See WeLink business internet (to /welink-business)

## Apartments and communities

- **Can WeLink serve my apartment building?** Yes, for buildings with at least 4 units. WeLink installs the roof equipment at no cost to the property, and residents sign up and pay individually.
- **What do apartment residents pay?** WeLink's home prices, from $70 a month on a 2-year agreement, with installation waived. [CONFIRM: resident prices in LA program-area buildings, Dennis]
- **What does the property agree to?** Roof access and permission for WeLink to market to residents. The agreement isn't exclusive.
- **How long is the property agreement, and can we end it?** It depends on the price plan, month to month or annual. [CONFIRM: how a property can end the agreement, David Criswell]
- **What goes on the roof, and who looks after it?** [CONFIRM: how the radio is mounted, what power it needs, and who repairs any roof damage]
- **How long does setup take?** About 7 business days.
- **Who handles residents' support?** WeLink, directly with each resident, including billing. Residents call (844) 285-9434 or email support@welink.com.
- **Button:** Call (844) 285-9434
- **Learn more:** WeLink for apartments and communities (to /apartments)

## Los Angeles and the LA County program

- **How much does WeLink cost in Los Angeles?** Standard prices are $65 a month for 500 Mbps, $75 for 1 Gig and $85 for 2 Gig. Discount prices are $25, $35 and $45 a month ($40 off) for households on a federal or California income subsidy program.
- **Who qualifies for the discount prices?** Households that say at sign-up that they are on a federal or State of California income subsidy program. No documents are needed. Residents of LA County housing authority (LACDA) properties qualify automatically.
- **Is there a contract or price lock on discount plans?** No contract. Discount plans are month to month only, as the County contract requires, with no price lock.
- **Can I get help in other languages?** In Los Angeles, support is available in up to about 21 languages, including Spanish, Mandarin, Cantonese, Korean, Japanese and Armenian. Sign-up supports your browser's default language, depending on your setup. [CONFIRM: languages for Las Vegas and Phoenix, Kelly Lee]
- **Is installation free in Los Angeles?** Yes. Installation is free for homes, and in the program areas a router is included at no charge.
- **What is the WeLink Community Broadband Network?** WeLink's network in East LA and Boyle Heights, and South LA, run in partnership with Los Angeles County. It is funded in part by the American Rescue Plan Act and a California Public Utilities Commission grant.
- **Grant credit:** Service made possible in part through funding from the American Rescue Plan Act, from the County of Los Angeles, and from a grant for Local Agency Technical Assistance from a program administered by the California Public Utilities Commission.
- **Button:** Check your address
- **Learn more:** See the LA County program (to /lacounty)

## Signing up and referrals

- **How do I sign up?** Check your address at signup.welink.com, pick a plan and book your installation online. Online booking works in every market.
- **Can I pay online?** [CONFIRM: online payment at sign-up in each market, Kelly Lee] In the LA County program areas, you don't need a payment method to sign up. You can add one, or set up autopay, in the portal.
- **Does WeLink have a referral program?** Customers refer friends and neighbors at welink.aklamio.com, with no yearly limit. Rewards are paid 31 days after installation, once the first payment is made. [CONFIRM: reward amounts] In the LA County program areas, rewards apply to standard-rate plans only.
- **Button:** Check your address
- **Learn more:** How to order WeLink (to /how-to-order)

## Bottom call to action

- **Heading:** See what WeLink costs at your address
- **Text:** The address check runs in real time and shows the plans and prices for your address. Prefer to talk? Call (844) 285-9434.
- **Button:** Check your address

# What changed from v2.2

- **Hero (10 Dec): the H1 is 6 words and names the topic and the markets. The lead is 14 words, 2 over the 12-word limit [CONFIRM: Suraj to keep or cut]. The Start here row is ten boxes, one per theme heading, and the jump-to chips are removed. The hero drawing is a person with a question in a speech bubble, in the Clean line style, instead of the house. The canvas boards have the sticky header (desktop) and the phone bar.**
- **Order:** ten themes, ordered by who asks first. Prices and contracts merged into one theme; About WeLink folded into the new fixed wireless theme.
- **New theme, "Is fixed wireless right for me?":** fiber, what fixed wireless is, reliability, weather, drawbacks, working from home and gaming, and "better than Cox". These are the target keywords of the page. The reliability answer gives 99.9% (Suraj, 9 Dec; it had no percentage after the 7 Dec call).
- **New theme, "Moving?":** two questions for existing customers, with [CONFIRM] on the move process and the fee. Was due 7 Dec in the README.
- **Questions:** card machines and phones (business) added with [CONFIRM]; the streaming TV question added; extra routers moved to equipment; the data cap answer folded into the gaming and working from home answer; the money-back guarantee and the offers merged. The Network Home question is kept pending the 7 Dec decision on /network-homes.
- **LA:** the approved grant credit sentence added to the LA theme; the installation answer now matches both Fact Sheet rows.
- **Plain words:** "Tier 1" replaced with "first-line"; "line of sight" explained as "a clear line from your roof".
- **After the 8 Dec persona and Fact Sheet test:** see "Fixes made after the test" in the Page notes.
- **Each theme ends** with an address-check button and a link to the page that covers it in depth.
