/* CWS Master Admin — privileged actions run only through the protected Edge Function */
const CWS_SUPABASE_URL = "https://bqyjqsweuybhktznftpi.supabase.co";
const CWS_SUPABASE_KEY = "sb_publishable_BJtcd_AAzLwznixndZnjnA_v3YOXvvi";
const cwsAdminClient = window.supabase.createClient(CWS_SUPABASE_URL, CWS_SUPABASE_KEY);
const $ = (id) => document.getElementById(id);
let clientProfiles = [];
let siteRows = [];

function notice(message, kind = "error") {
  const el = $("form-notice");
  el.textContent = message;
  el.className = "notice " + kind;
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
async function adminRequest(method = "GET", body) {
  const { data, error } = await cwsAdminClient.functions.invoke("cws-admin-clients", { method, body });
  if (error) throw new Error(error.message || "Admin request failed.");
  if (data?.error) throw new Error(data.error);
  return data;
}
async function loadAdmin() {
  const { data: { session }, error } = await cwsAdminClient.auth.getSession();
  if (error || !session) { window.location.replace("client-portal.html"); return; }
  if (session.user.app_metadata?.role !== "cws_admin") {
    window.location.replace("portal-dashboard.html");
    return;
  }
  $("admin-email").textContent = session.user.email || "Administrator";
  try {
    const data = await adminRequest("GET");
    clientProfiles = data.clients || [];
    siteRows = data.sites || [];
    $("client-count").textContent = clientProfiles.length;
    $("site-count").textContent = siteRows.length;
    $("active-count").textContent = siteRows.filter((site) => site.status === "active").length;
    renderClients();
  } catch (error) {
    $("sites-container").innerHTML = '<div class="empty">Could not load admin data. ' + escapeHtml(error.message) + '</div>';\n    notice("Client management could not load: " + error.message, "error");
  }
}
function renderClients() {
  const select = $("existing-client");
  select.innerHTML = clientProfiles.map((client) => {
    const label = (client.display_name || "Client") + (client.email ? " · " + client.email : "");
    return '<option value="' + escapeHtml(client.user_id) + '">' + escapeHtml(label) + '</option>';
  }).join("");
  if (!clientProfiles.length) select.innerHTML = '<option value="">No client accounts yet</option>';

  if (!siteRows.length) {
    $("sites-container").innerHTML = '<div class="empty">No websites assigned yet. Use the form to invite your first client.</div>';
    return;
  }
  const profiles = new Map(clientProfiles.map((client) => [client.user_id, client]));
  $("sites-container").innerHTML = '<div class="table-wrap"><table class="table"><thead><tr><th>CLIENT</th><th>WEBSITE</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>' +
    siteRows.map((site) => {
      const client = profiles.get(site.owner_id) || {};
      const name = client.display_name || "Client";
      const email = client.email || "";
      const status = site.status || "active";
      const next = status === "active" ? "suspended" : "active";
      return '<tr><td><span class="client-name">' + escapeHtml(name) + '</span><span class="client-email">' + escapeHtml(email) + '</span></td><td><span class="client-name">' + escapeHtml(site.site_name) + '</span><span class="domain">' + escapeHtml(site.domain || "Domain not connected") + '</span></td><td><span class="status ' + escapeHtml(status) + '">' + escapeHtml(status.toUpperCase()) + '</span></td><td><button class="small-btn" data-reset-email="' + escapeHtml(email) + '">RESET PASSWORD</button> <button class="small-btn" data-site="' + escapeHtml(site.id) + '" data-status="' + next + '">' + (next === "active" ? "ACTIVATE" : "SUSPEND") + '</button></td></tr>';
    }).join("") + '</tbody></table></div>';
  $("sites-container").querySelectorAll("[data-reset-email]").forEach((button) => {
    button.addEventListener("click", async () => {
      const email = button.dataset.resetEmail;
      if (!email) return notice("This client has no email address on file.");
      if (!window.confirm("Generate a one-time password reset link for " + email + "?")) return;
      button.disabled = true;
      button.textContent = "GENERATING…";
      try {
        const result = await adminRequest("POST", { action: "generate_password_reset", email });
        $("reset-email").textContent = "Account: " + email;
        $("reset-link").value = result.action_link;
        $("reset-panel").hidden = false;
        $("reset-panel").scrollIntoView({ behavior: "smooth", block: "center" });
        notice("Secure reset link generated. Copy it and send it privately to the account owner.", "success");
      } catch (error) {
        notice(error.message);
      } finally {
        button.disabled = false;
        button.textContent = "RESET PASSWORD";
      }
    });
  });
  $("sites-container").querySelectorAll("[data-site]").forEach((button) => {
    button.addEventListener("click", async () => {
      button.disabled = true;
      try {
        await adminRequest("PATCH", { site_id: button.dataset.site, status: button.dataset.status });
        await loadAdmin();
      } catch (error) {
        button.disabled = false;
        notice(error.message);
      }
    });
  });
}
$("client-mode").addEventListener("change", () => {
  const isNew = $("client-mode").value === "new";
  $("new-client-fields").hidden = !isNew;
  $("existing-client-field").hidden = isNew;
  $("display-name").required = isNew;
  $("email").required = isNew;
  $("submit-button").textContent = isNew ? "INVITE CLIENT & ASSIGN WEBSITE →" : "ASSIGN WEBSITE TO CLIENT →";
});
$("client-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("submit-button");
  button.disabled = true;
  button.textContent = "SAVING…";
  $("form-notice").className = "notice";
  const isNew = $("client-mode").value === "new";
  const payload = {
    action: isNew ? "invite" : "assign",
    display_name: $("display-name").value.trim(),
    email: $("email").value.trim(),
    owner_id: $("existing-client").value,
    site_name: $("site-name").value.trim(),
    domain: $("domain").value.trim(),
  };
  try {
    const result = await adminRequest("POST", payload);
    notice(result.message || "Website assigned successfully.", "success");
    $("client-form").reset();
    $("client-mode").dispatchEvent(new Event("change"));
    await loadAdmin();
  } catch (error) {
    notice(error.message);
  } finally {
    button.disabled = false;
    $("client-mode").dispatchEvent(new Event("change"));
  }
});
$("copy-reset-link").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("reset-link").value);
    notice("Reset link copied. Send it privately to the client.", "success");
  } catch {
    $("reset-link").focus();
    $("reset-link").select();
    notice("Select and copy the reset link manually.", "success");
  }
});
$("refresh").addEventListener("click", loadAdmin);
$("logout").addEventListener("click", async () => {
  const button = $("logout");
  button.disabled = true;
  button.textContent = "SIGNING OUT…";
  try {
    const { error } = await cwsAdminClient.auth.signOut({ scope: "local" });
    if (error) throw error;
    window.location.replace("client-portal.html?signedout=1");
  } catch (error) {
    notice("Sign out failed. Please try again. " + (error.message || ""));
    button.disabled = false;
    button.textContent = "SIGN OUT";
  }
});
cwsAdminClient.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_OUT") window.location.replace("client-portal.html");
});
$("client-mode").dispatchEvent(new Event("change"));
loadAdmin();
