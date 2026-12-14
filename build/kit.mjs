// Finishes the Clean line design pages (src/canvas/, see build/import-design.mjs) at build time.
// The design already follows Claire's brand kit Draft 3 (logos, ground, footer hours, gradients).
// This adds what a static design can't carry:
//
//   font      the Banana Grotesk font files, from WeLink's CDN as the live site loads them
//   address   the kit's "Not here yet" state when the address form is used (review preview)
//   wording   the kit's "Say / Instead of" list, as a safety net
//
// Nothing here edits src/canvas/, so a re-import keeps it.

export const KIT_HEAD = `<link rel="stylesheet" href="/assets/canvas-kit.css">`;


// Review-copy behaviour: the live address check is off, so show the "Not here yet" state,
// which is what about 3 in 4 checks return today. Says the address back, offers a text.
const NOT_HERE = `<div class="wl-nothere wl-nothere--live" role="status" aria-live="polite" hidden><img class="wl-ic" src="/assets/brand-kit/icons/welink-icon-address-pin.svg" alt=""><h3>Not here yet at <span data-addr></span>.</h3><p>Want a text the day we reach your street?</p><div class="wl-actions"><a class="wl-btn" href="https://signup.welink.com">Text me when it's ready</a><a class="wl-link" href="#" data-another>Check another address</a></div></div>`;

export const KIT_SCRIPT = `<script>
document.addEventListener("submit", function (e) {
  var f = e.target.closest && e.target.closest("form.wl-address");
  if (!f) return;
  e.preventDefault(); e.stopImmediatePropagation();
  var inp = f.querySelector("input[name=address]"), box = f.nextElementSibling && f.nextElementSibling.matches(".wl-nothere--live") ? f.nextElementSibling : null;
  if (!box || !inp || !inp.value.trim()) { if (inp) inp.focus(); return; }
  box.querySelector("[data-addr]").textContent = inp.value.trim();
  box.hidden = false;
}, true);
document.addEventListener("click", function (e) {
  var a = e.target.closest && e.target.closest("[data-another]");
  if (!a) return;
  e.preventDefault();
  var box = a.closest(".wl-nothere"), inp = box.previousElementSibling.querySelector("input[name=address]");
  box.hidden = true; inp.value = ""; inp.focus();
});
</script>`;


// Wording from the kit's "Say / Instead of" list. "No data caps", not "Unlimited" (which needs fine
// print); never "real"; "No contract" is for LA only, home plans are a 2-year term. Longest first.
const COPY = [
  ["Unlimited data, with no caps, throttling or overage fees", "No data caps, throttling or overage fees"],
  ["Unlimited data, with no caps or overage fees", "No data caps or overage fees"],
  ["together with unlimited data, with no caps, throttling or overage fees", "together with no data caps, throttling or overage fees"],
  ["Every plan has uploads as fast as downloads and unlimited data, with no caps, throttling or overage fees", "Every plan has uploads as fast as downloads, with no data caps, throttling or overage fees"],
  ["Data is unlimited on every plan, with no caps, throttling or overage fees", "No plan has a data cap, throttling or overage fees"],
  ["Data is unlimited on every plan", "No plan has a data cap"],
  ["Power your business with unlimited internet, without worrying about data caps, throttling, or overage fees", "Power your business with internet that has no data caps, throttling or overage fees"],
  ["come with unlimited data, so you can do more online without worrying about data caps", "have no data caps, so you can do more online without counting gigabytes"],
  ["Does WeLink offer unlimited data?", "Does WeLink have data caps?"],
  ["Yes. Every plan has unlimited data.", "No. No plan has a data cap."],
  ["Every plan has unlimited data", "No plan has a data cap"],
  ["a free premium router, unlimited data, a 2-year price lock", "a free premium router, no data caps, a 2-year price lock"],
  ["with free installation, unlimited data and a price", "with free installation, no data caps and a price"],
  ["a backup power device and unlimited data", "a backup power device and no data caps"],
  ["WeLink offers fast, unlimited data at a great price", "WeLink offers fast internet with no data caps at a great price"],
  ["1 Gig speed, unlimited data, and WeLink Business Care", "1 Gig speed, no data caps, and WeLink Business Care"],
  ["Unlimited data and equal upload speed", "No data caps and equal upload speed"],
  ["Unlimited data at full speed", "No data caps, full speed"],
  [">Unlimited data<", ">No data caps<"],
  [">Unlimited<", ">No data caps<"],
  [", with no contract", ""],
  ["excellent customer service with real people", "excellent customer service with people who know your street"],
  ["(Fact Sheet: real customers who agreed only)", "(Fact Sheet: customers who agreed only)"],
  ["in real time and", "as you check, and"],
  ["runs in real time and", "runs as you check and"],
];

export function applyKit(html) {
  // Canvas exports tables and selects as <sc-raw-table> and so on; they must be the real elements.
  html = html.replace(/<(\/?)sc-raw-([a-z]+)/g, "<$1$2");
  for (const [a, b] of COPY) html = html.split(a).join(b);

  // Font: the Google Fonts links go; the page CSS and the inline header and footer name Banana Grotesk.
  html = html
    .replace(/<link[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>\n?/g, "")
    .replace(/'Albert Sans'/g, "'Banana Grotesk'")
    .replace(/"Albert Sans"/g, '"Banana Grotesk"');

  // Not here yet: under each address form
  html = html.replace(/(<form class="wl-address"[\s\S]*?<\/form>)/g, `$1${NOT_HERE}`);
  if (html.includes("wl-nothere--live")) html = html.replace("</body>", `${KIT_SCRIPT}\n</body>`);
  return html;
}
