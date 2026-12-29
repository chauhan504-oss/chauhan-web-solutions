const CWS_URL = "https://bqyjqsweuybhktznftpi.supabase.co";
const CWS_KEY = "sb_publishable_BJtcd_AAzLwznixndZnjnA_v3YOXvvi";
const supabaseClient = window.supabase.createClient(CWS_URL, CWS_KEY);
const form = document.getElementById("setup-form");
const button = document.getElementById("setup-button");
const notice = document.getElementById("notice");
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  button.disabled = true;
  button.textContent = "SENDING INVITATION…";
  notice.className = "notice";
  const { data, error } = await supabaseClient.functions.invoke("cws-admin-clients", {
    method: "POST",
    body: {
      action: "bootstrap",
      display_name: document.getElementById("name").value.trim(),
      email: document.getElementById("email").value.trim(),
      bootstrap_token: document.getElementById("setup-key").value,
    },
  });
  if (error || data?.error) {
    notice.textContent = data?.error || error.message || "Could not complete setup.";
    notice.className = "notice error";
    button.disabled = false;
    button.textContent = "SEND MASTER ADMIN INVITATION →";
    return;
  }
  notice.textContent = (data.message || "Invitation sent.") + " After accepting it, return to Client Login. Use Forgot password to set a password if needed.";
  notice.className = "notice success";
  form.querySelector("button").disabled = true;
});
