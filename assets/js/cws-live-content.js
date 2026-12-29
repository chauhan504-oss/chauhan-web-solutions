/* CWS live content connector.
   Add this script to a client website after assigning its CWS site ID:
   <script src="https://chauhan504-oss.github.io/chauhan-web-solutions/assets/js/cws-live-content.js" data-site-id="YOUR-CWS-SITE-ID" defer><\/script>
   Bind text with data-cws-content="section_key.field_key"
   Bind images with data-cws-image="section_key.image_field"
*/
(() => {
  const script = document.currentScript || document.querySelector("script[data-site-id]");
  const siteId = script?.dataset.siteId;
  if (!siteId) return;
  const projectUrl = "https://bqyjqsweuybhktznftpi.supabase.co";
  const publishableKey = "sb_publishable_BJtcd_AAzLwznixndZnjnA_v3YOXvvi";
  const endpoint = projectUrl + "/functions/v1/cws-admin-clients?site_id=" + encodeURIComponent(siteId);
  const readPath = (object, path) => path.split(".").reduce((value, key) => value == null ? undefined : value[key], object);
  fetch(endpoint, { headers: { apikey: publishableKey } })
    .then(response => { if (!response.ok) throw new Error("CWS content feed unavailable"); return response.json(); })
    .then(payload => {
      const sections = Object.fromEntries((payload.sections || []).map(item => [item.section_key, item.published_content || {}]));
      document.querySelectorAll("[data-cws-content]").forEach(node => {
        const value = readPath(sections, node.dataset.cwsContent);
        if (value !== undefined && value !== null) node.textContent = String(value);
      });
      document.querySelectorAll("[data-cws-image]").forEach(node => {
        const value = readPath(sections, node.dataset.cwsImage);
        if (typeof value === "string" && value) {
          if (node instanceof HTMLImageElement) node.src = value;
          else node.style.backgroundImage = "url(" + JSON.stringify(value) + ")";
        }
      });
      document.documentElement.dataset.cwsContentLoaded = "true";
    })
    .catch(error => console.warn("CWS live content:", error.message));
})();
