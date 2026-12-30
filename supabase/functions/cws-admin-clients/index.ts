import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-supabase-api-version",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
  "Content-Type": "application/json",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const body = req.method === "POST" || req.method === "PATCH" ? await req.json() : {};

    // First-admin setup: one-time token, and only while the Auth project is empty.
    if (req.method === "POST" && body.action === "bootstrap") {
      const bootstrapToken = String(body.bootstrap_token || "");
      const email = String(body.email || "").trim().toLowerCase();
      const displayName = String(body.display_name || "").trim();
      if (!bootstrapToken || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !displayName) {
        return json({ error: "Enter the setup key, a valid email, and your name." }, 400);
      }
      const { data: userList, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
      if (listError) return json({ error: listError.message }, 500);
      if ((userList?.users || []).length > 0) return json({ error: "Initial admin setup is already closed." }, 403);

      const { data: consumed, error: tokenError } = await admin.schema("cws_private")
        .from("bootstrap_tokens").update({ used_at: new Date().toISOString() })
        .eq("token", bootstrapToken).is("used_at", null).select("token").maybeSingle();
      if (tokenError || !consumed) return json({ error: "Setup key is invalid or has already been used." }, 403);

      const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
        data: { display_name: displayName },
        redirectTo: "https://chauhan504-oss.github.io/chauhan-web-solutions/client-portal.html",
      });
      if (inviteError || !invited.user) return json({ error: inviteError?.message || "Could not invite the administrator." }, 400);
      const { data: updated, error: roleError } = await admin.auth.admin.updateUserById(invited.user.id, {
        app_metadata: { ...(invited.user.app_metadata || {}), role: "cws_admin" },
      });
      if (roleError) return json({ error: "Invitation sent, but admin role setup failed: " + roleError.message }, 500);
      const { error: profileError } = await admin.from("profiles").upsert({
        user_id: invited.user.id, display_name: displayName, email,
      }, { onConflict: "user_id" });
      if (profileError) return json({ error: "Invitation sent, but profile setup failed: " + profileError.message }, 500);
      return json({ message: "Master Admin invitation sent. Check your email and accept the invitation.", email: updated.user?.email || email }, 201);
    }

    // Public website feed: return published content only; never expose drafts or client records.
    if (req.method === "GET") {
      const publicSiteId = new URL(req.url).searchParams.get("site_id");
      if (publicSiteId) {
        const { data: site, error: siteError } = await admin.from("client_sites")
          .select("id,status").eq("id", publicSiteId).eq("status", "active").maybeSingle();
        if (siteError) return json({ error: siteError.message }, 500);
        if (!site) return json({ error: "Published website not found." }, 404);
        const { data: content, error: contentError } = await admin.from("site_content")
          .select("section_key,published_content").eq("site_id", publicSiteId).not("published_content", "is", null);
        if (contentError) return json({ error: contentError.message }, 500);
        return json({ site_id: site.id, sections: content || [] });
      }
    }

    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Authentication required." }, 401);
    const { data: { user }, error: authError } = await admin.auth.getUser(token);
    if (authError || !user) return json({ error: "Invalid or expired session." }, 401);
    if (user.app_metadata?.role !== "cws_admin") return json({ error: "Admin access only." }, 403);

    // Generate a one-time recovery link only after the caller has passed the admin role check.
    if (req.method === "POST" && body.action === "generate_password_reset") {
      const email = String(body.email || "").trim().toLowerCase();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ error: "A valid client email is required." }, 400);
      }
      const { data: generated, error: linkError } = await admin.auth.admin.generateLink({
        type: "recovery",
        email,
        options: {
          redirectTo: "https://chauhan504-oss.github.io/chauhan-web-solutions/reset-password.html",
        },
      });
      if (linkError || !generated?.properties?.action_link) {
        return json({ error: linkError?.message || "Could not generate a password reset link." }, 400);
      }
      return json({ message: "One-time password reset link generated.", email, action_link: generated.properties.action_link });
    }

    if (req.method === "GET") {
      const [{ data: sites, error: sitesError }, { data: clients, error: clientsError }] = await Promise.all([
        admin.from("client_sites").select("id,owner_id,site_name,domain,status,created_at").order("created_at", { ascending: false }),
        admin.from("profiles").select("user_id,display_name,email"),
      ]);
      if (sitesError || clientsError) return json({ error: sitesError?.message || clientsError?.message }, 500);
      return json({ sites: sites || [], clients: clients || [] });
    }

    if (req.method === "POST") {
      const siteName = String(body.site_name || "").trim();
      const domain = String(body.domain || "").trim() || null;
      if (!siteName) return json({ error: "Website name is required." }, 400);
      let ownerId = String(body.owner_id || "").trim();

      if (body.action === "invite") {
        const email = String(body.email || "").trim().toLowerCase();
        const displayName = String(body.display_name || "").trim();
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Enter a valid client email." }, 400);
        if (!displayName) return json({ error: "Client name is required." }, 400);
        const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
          data: { display_name: displayName },
          redirectTo: "https://chauhan504-oss.github.io/chauhan-web-solutions/client-portal.html",
        });
        if (inviteError || !invited.user) return json({ error: inviteError?.message || "Could not invite this client." }, 400);
        ownerId = invited.user.id;
        const { error: profileError } = await admin.from("profiles").upsert({
          user_id: ownerId, display_name: displayName, email,
        }, { onConflict: "user_id" });
        if (profileError) return json({ error: "Client invited, but profile save failed: " + profileError.message }, 500);
      } else if (body.action === "assign") {
        if (!ownerId) return json({ error: "Choose an existing client." }, 400);
        const { data: existing, error: userError } = await admin.auth.admin.getUserById(ownerId);
        if (userError || !existing.user) return json({ error: "Selected client account was not found." }, 404);
        const email = existing.user.email || null;
        const displayName = existing.user.user_metadata?.display_name || email?.split("@")[0] || "Client";
        const { error: profileError } = await admin.from("profiles").upsert({
          user_id: ownerId, display_name: displayName, email,
        }, { onConflict: "user_id" });
        if (profileError) return json({ error: profileError.message }, 500);
      } else {
        return json({ error: "Unsupported action." }, 400);
      }

      const { data: site, error: siteError } = await admin.from("client_sites").insert({
        owner_id: ownerId, site_name: siteName, domain, status: "active",
      }).select("id,owner_id,site_name,domain,status,created_at").single();
      if (siteError) return json({ error: "Client account saved, but website assignment failed: " + siteError.message }, 500);
      return json({ site, message: "Website assigned successfully." }, 201);
    }

    if (req.method === "PATCH") {
      const siteId = String(body.site_id || "").trim();
      const status = String(body.status || "");
      if (!siteId || !["active", "suspended", "pending"].includes(status)) return json({ error: "Invalid website status update." }, 400);
      const { data: site, error } = await admin.from("client_sites").update({ status }).eq("id", siteId)
        .select("id,owner_id,site_name,domain,status,created_at").single();
      if (error) return json({ error: error.message }, 400);
      return json({ site, message: "Website status updated." });
    }

    return json({ error: "Method not allowed." }, 405);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Unexpected server error." }, 500);
  }
});