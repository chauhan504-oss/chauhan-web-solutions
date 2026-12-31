/* Published page-level content connector for CWS client websites.
   Reads only published rows. Bind elements with data-cws-section and data-cws-field.
*/
(() => {
  "use strict";
  const SUPABASE_URL = "https://bqyjqsweuybhktznftpi.supabase.co";
  const SUPABASE_KEY = "sb_publishable_BJtcd_AAzLwznixndZnjnA_v3YOXvvi";
  const SITE_ID = "b50a65d2-4eb0-4f8b-b43e-f9d198ad0f43";
  const page = (location.pathname.split("/").pop() || "index.html").replace(/\.html?$/i, "").toLowerCase();
  const sectionKey = page === "index" || !page ? "homepage" : page;
  const safeUrl = (value, protocols = ["http:", "https:"]) => {
    if (typeof value !== "string" || !value.trim()) return "";
    try {
      const url = new URL(value.trim(), location.href);
      return protocols.includes(url.protocol) ? url.href : "";
    } catch { return ""; }
  };
  const setText = (selectors, value) => {
    if (typeof value !== "string" || !value.trim()) return;
    for (const selector of selectors) {
      const node = document.querySelector(selector);
      if (node) { node.textContent = value; return; }
    }
  };
  const setImage = (selectors, value) => {
    const url = safeUrl(value);
    if (!url) return;
    for (const selector of selectors) {
      const node = document.querySelector(selector);
      if (!node) continue;
      // Respect page-level image locks set by the site-specific content connector.
      if (node.dataset?.cwsImageLocked === "true") continue;
      if (node instanceof HTMLImageElement) node.src = url;
      else node.style.backgroundImage = 'url("' + url.replace(/["\\]/g, "\\$&") + '")';
      return;
    }
  };
  function applyBoundFields(section, content) {
    for (const [field, value] of Object.entries(content || {})) {
      if (typeof value !== "string" || !value.trim()) continue;
      const selector = '[data-cws-section="' + CSS.escape(section) + '"][data-cws-field="' + CSS.escape(field) + '"]';
      document.querySelectorAll(selector).forEach(node => {
        if (/(image|photo|logo|banner)/i.test(field)) {
          const url = safeUrl(value);
          if (!url) return;
          if (node instanceof HTMLImageElement) node.src = url;
          else node.style.backgroundImage = 'url("' + url.replace(/["\\]/g, "\\$&") + '")';
        } else if (field === "button_url" && node instanceof HTMLAnchorElement) {
          const link = safeUrl(value, ["http:", "https:", "mailto:", "tel:"]);
          if (link) node.href = link;
        } else {
          node.textContent = value;
        }
      });
    }
  }
  async function run() {
    try {
      if (!window.supabase?.createClient) return;
      const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
      const { data, error } = await db.from("site_content")
        .select("section_key,published_content")
        .eq("site_id", SITE_ID)
        .not("published_content", "is", null);
      if (error) throw error;
      const sections = Object.fromEntries((data || []).map(row => [row.section_key, row.published_content || {}]));
      Object.entries(sections).forEach(([key, value]) => applyBoundFields(key, value));
      const c = sections[sectionKey] || {};
      setText(["main h1", "h1"], c.title ?? c.hero_title);
      setText(["main .hero p", "main .page-hero p", "main .banner p", "main > section:first-of-type p"], c.hero_subtitle ?? c.subtitle ?? c.hero_description);
      setText(["main .section-heading p", "main .section-intro p", "main section p"], c.description);
      setText(["main h2"], c.heading_2);
      setText(["main section p:nth-of-type(2)"], c.description_2);
      setText(["main .btn", "main a.btn", "main button.btn"], c.button_text);
      const button = document.querySelector("main a.btn, main .btn");
      const buttonUrl = safeUrl(c.button_url, ["http:", "https:", "mailto:", "tel:"]);
      if (button && buttonUrl && button.tagName === "A") button.href = buttonUrl;
      setImage(["main .hero img", "main .page-hero img", "main > section:first-of-type img", "main img"], c.image_url ?? c.hero_image);
      const phone = c.phone ?? c.header_phone;
      if (typeof phone === "string" && phone.trim()) {
        const link = document.querySelector('.header-contact[href^="tel:"], footer a[href^="tel:"]');
        if (link) { link.textContent = phone; link.href = "tel:" + phone.replace(/[^0-9+]/g, ""); }
      }
      if (typeof c.email === "string" && c.email.trim()) {
        const link = document.querySelector('footer a[href^="mailto:"]');
        if (link) { link.textContent = c.email; link.href = "mailto:" + c.email; }
      }
      setText(["footer .footer-brand p"], c.footer_description);
      setText(["footer .footer-grid > div:last-child p:last-child"], c.address);
      document.documentElement.dataset.cwsPageContent = "loaded";
    } catch (error) {
      console.warn("CWS page content connector:", error.message);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run, { once: true });
  else run();
})();
