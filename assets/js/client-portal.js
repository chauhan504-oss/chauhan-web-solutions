/* CWS Client Portal — Supabase Auth */
const CWS_SUPABASE_URL = "https://bqyjqsweuybhktznftpi.supabase.co";
const CWS_SUPABASE_KEY = "sb_publishable_BJtcd_AAzLwznixndZnjnA_v3YOXvvi";
const cwsClient = window.supabase.createClient(CWS_SUPABASE_URL, CWS_SUPABASE_KEY);
const loginForm = document.getElementById("login-form");
const notice = document.getElementById("notice");
const loginButton = document.getElementById("login-button");
function showNotice(message, kind = "error") { notice.textContent = message; notice.className = "notice " + kind; }
function friendlyError(error) {
  const message = error?.message || "Something went wrong. Please try again.";
  if (/invalid login credentials/i.test(message)) return "Email or password is incorrect.";
  if (/email not confirmed/i.test(message)) return "Please verify your email address before signing in.";
  if (/too many requests/i.test(message)) return "Too many attempts. Please wait a little and try again.";
  return message;
}
function passwordResetUrl() { return new URL("reset-password.html", window.location.href).toString(); }
function routeForUser(user) { return user?.app_metadata?.role === "cws_admin" ? "master-admin.html" : "portal-dashboard.html"; }
(async function checkSession() {
  const { data: { session } } = await cwsClient.auth.getSession();
  if (session) window.location.replace(routeForUser(session.user));
})();
loginForm?.addEventListener("submit", async (event) => {
  event.preventDefault(); loginButton.disabled = true; loginButton.textContent = "SIGNING IN…"; notice.className = "notice";
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const { data, error } = await cwsClient.auth.signInWithPassword({ email, password });
  if (error) { showNotice(friendlyError(error)); loginButton.disabled = false; loginButton.innerHTML = "SIGN IN TO YOUR PORTAL&nbsp; →"; return; }
  window.location.replace(routeForUser(data.user));
});
document.getElementById("forgot-password")?.addEventListener("click", async () => {
  const email = document.getElementById("email").value.trim();
  if (!email) { showNotice("Enter your email address first, then choose Forgot password again."); document.getElementById("email").focus(); return; }
  const button = document.getElementById("forgot-password"); button.disabled = true;
  const { error } = await cwsClient.auth.resetPasswordForEmail(email, { redirectTo: passwordResetUrl() });
  button.disabled = false;
  if (error) showNotice(friendlyError(error));
  else showNotice("If an account exists for this email, a password reset link has been sent. Open it to set a new password.", "success");
});
