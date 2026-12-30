/* CWS Client Dashboard */
const CWS_SUPABASE_URL = "https://bqyjqsweuybhktznftpi.supabase.co";
const CWS_SUPABASE_KEY = "sb_publishable_BJtcd_AAzLwznixndZnjnA_v3YOXvvi";
const cwsClient = window.supabase.createClient(CWS_SUPABASE_URL, CWS_SUPABASE_KEY);
const $ = (id) => document.getElementById(id);
function showDashboardNotice(message) { $("dashboard-notice").textContent = message; $("dashboard-notice").style.display = "block"; }
function escapeHtml(value) { return String(value ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function passwordResetUrl() { return new URL("reset-password.html", window.location.href).toString(); }

async function loadDashboard() {
  const { data: { session }, error: sessionError } = await cwsClient.auth.getSession();
  if (sessionError || !session) { window.location.replace("client-portal.html"); return; }
  if (session.user.app_metadata?.role === "cws_admin") { window.location.replace("master-admin.html"); return; }
  const user = session.user;
  const displayName = user.user_metadata?.display_name || user.user_metadata?.full_name || user.email?.split("@")[0] || "Client";
  $("user-name").textContent = displayName;
  $("user-email").textContent = user.email || "";
  $("welcome-title").textContent = "Welcome, " + displayName + ".";
  $("avatar").textContent = displayName.trim().charAt(0).toUpperCase();
  const { data: sites, error } = await cwsClient.from("client_sites").select("id,site_name,domain,status,created_at").order("created_at", {ascending:false});
  if (error) {
    $("sites-list").innerHTML = '<div class="empty"><b>Your workspace is ready.</b>Website details could not be loaded. Please refresh or contact support.</div>';
    showDashboardNotice("Could not load website information: " + error.message);
    $("site-count").textContent = "—"; $("content-count").textContent = "—"; return;
  }
  $("site-count").textContent = sites.length;
  $("site-summary").textContent = sites.length + (sites.length === 1 ? " connected project" : " connected projects");
  if (!sites.length) {
    $("content-count").textContent = "0";
    $("sites-list").innerHTML = '<div class="empty"><b>No website connected yet.</b>Your website will appear here once Chauhan Web Solutions connects it to your account.</div>';
    return;
  }
  const ids = sites.map(site => site.id);
  const { data: sections, error: sectionError } = await cwsClient.from("site_content").select("id,site_id").in("site_id", ids);
  $("content-count").textContent = sectionError ? "—" : sections.length;
  $("sites-list").innerHTML = sites.map(site => {
    const status = site.status || "active";
    const domain = site.domain ? '<p>' + escapeHtml(site.domain) + '</p>' : '<p>Domain not connected yet</p>';
    const badge = status === "active" ? "ACTIVE" : status.toUpperCase();
    const action = status === "active"
      ? '<a class="btn btn-outline" href="site-editor.html?id=' + encodeURIComponent(site.id) + '" style="text-decoration:none;display:inline-block">EDIT WEBSITE ↗</a>'
      : '<button class="btn btn-outline" type="button" disabled>ACCESS SUSPENDED</button>';
    return '<article class="site-card"><div class="site-main"><div class="site-icon">⌘</div><div><h3>' + escapeHtml(site.site_name) + '</h3>' + domain + '<span class="site-status">' + escapeHtml(badge) + '</span></div></div><div class="site-actions">' + action + '</div></article>';
  }).join("");
}
$("logout").addEventListener("click", async () => {
  const button = $("logout"); button.disabled = true; button.textContent = "SIGNING OUT…";
  try {
    const { error } = await cwsClient.auth.signOut({ scope: "local" });
    if (error) throw error;
    window.location.replace("client-portal.html?signedout=1");
  } catch (error) {
    showDashboardNotice("Sign out failed. Please try again. " + (error.message || ""));
    button.disabled = false; button.textContent = "SIGN OUT ↗";
  }
});
$("refresh").addEventListener("click", loadDashboard);
const passwordDialog = $("password-dialog");
$("password-reset").addEventListener("click", () => {
  $("password-message").textContent = "";
  $("password-message").className = "dialog-message";
  $("change-password-form").reset();
  passwordDialog.showModal();
  $("new-password").focus();
});
$("cancel-password").addEventListener("click", () => passwordDialog.close());
$("change-password-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const password = $("new-password").value;
  const confirmation = $("confirm-password").value;
  const message = $("password-message");
  const button = $("save-password");
  if (password.length < 8) { message.textContent = "Password must contain at least 8 characters."; return; }
  if (password !== confirmation) { message.textContent = "The passwords do not match. Please check and try again."; return; }
  button.disabled = true; button.textContent = "SAVING…"; message.textContent = "";
  try {
    const { error } = await cwsClient.auth.updateUser({ password });
    if (error) throw error;
    message.textContent = "Your password has been changed successfully.";
    message.className = "dialog-message ok";
    $("change-password-form").reset();
    setTimeout(() => passwordDialog.close(), 1400);
  } catch (error) {
    message.textContent = "Could not change password: " + (error.message || "Please try again.");
  } finally { button.disabled = false; button.textContent = "SAVE PASSWORD"; }
});
cwsClient.auth.onAuthStateChange((event, session) => { if (event === "SIGNED_OUT" || !session) window.location.replace("client-portal.html"); });
loadDashboard();
