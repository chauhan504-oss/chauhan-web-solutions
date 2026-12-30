/* Published page-level content connector for CWS client sites. */
(() => {
  const SUPABASE_URL = "https://bqyjqsweuybhktznftpi.supabase.co";
  const SUPABASE_KEY = "sb_publishable_BJtcd_AAzLwznixndZnjnA_v3YOXvvi";
  const SITE_ID = "b50a65d2-4eb0-4f8b-b43e-f9d198ad0f43";
  const page = (location.pathname.split("/").pop() || "index.html").replace(/\.html?$/i, "").toLowerCase();
  const sectionKey = page === "index" || !page ? "homepage" : page;
  const first = selectors => {
    for (const selector of selectors) {
      const node = document.querySelector(selector);
      if (node) return node;
    }
    return null;
  };
  const safeUrl = value => {
    try {
      const url = new URL(String(value || ""), location.href);
      return ["http:", "https:", "mailto:", "tel:"].includes(url.protocol) ? url.href : "";
    } catch { return ""; }
  };
  const setText = (selectors, value) => {
    const node = first(selectors);
    if (node && typeof value === "string" && value.trim()) node.textContent = value;
  };
  async function run() {
    try {
      if (!window.supabase?.createClient) return;
      const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
      const { data, error } = await db.from("site_content")
        .select("published_content")
        .eq("site_id", SITE_ID)
        .eq("section_key", sectionKey)
        .not("published_content", "is", null)
        .maybeSingle();
      if (error || !data?.published_content) return;
      const c = data.published_content;
      setText(["main h1", "h1"], c.title ?? c.hero_title);
      setText(["main .hero p", "main .page-hero p", "main .banner p", "main > section:first-of-type p"], c.subtitle ?? c.hero_description);
      setText(["main .section-heading p", "main .section-intro p", "main section p"], c.description);
      setText(["main h2"], c.heading_2);
      setText(["main section p:nth-of-type(2)"], c.description_2);
      setText(["main .btn", "main a.btn", "main button.btn"], c.button_text);
      const button = first(["main .btn", "main a.btn", "main button.btn"]);
      const buttonUrl = safeUrl(c.button_url);
      if (button && buttonUrl && button.tagName === "A") button.href = buttonUrl;
      const image = first(["main .hero img", "main .page-hero img", "main > section:first-of-type img", "main img"]);
      const imageUrl = safeUrl(c.image_url ?? c.hero_image);
      if (image && imageUrl) image.src = imageUrl;
      if (typeof (c.phone ?? c.header_phone) === "string" && (c.phone ?? c.header_phone).trim()) {
        const phone = first(['footer a[href^="tel:"]', '.topbar a[href^="tel:"]']);
        if (phone) { phone.textContent = c.phone ?? c.header_phone; phone.href = "tel:" + (c.phone ?? c.header_phone).replace(/[^0-9+]/g, ""); }
      }
      if (typeof c.email === "string" && c.email.trim()) {
        const email = first(['footer a[href^="mailto:"]', '.topbar a[href^="mailto:"]']);
        if (email) { email.textContent = c.email; email.href = "mailto:" + c.email; }
      }
      setText(["footer .footer-brand p"], c.footer_description);\n      if (typeof c.address === "string" && c.address.trim()) {\n        const address = first(["footer .footer-grid > div:last-child p:last-child", ".topbar .wrap > span:last-of-type"]);\n        if (address) address.textContent = c.address;\n      }
      document.documentElement.dataset.cwsPageContent = "loaded";
    } catch (error) {
      console.warn("CWS page content connector:", error.message);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run, { once: true });
  else run();
})();
