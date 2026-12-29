import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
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
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\\s+/i, "");
    if (!token) return json({ error: "Authentication required." }, 401);
    const { data: { user }, error: authError } = await admin.auth.getUser(token);
    if (authError || !user) return json({ error: "Invalid or expired session." }, 401);
    if (user.app_metadata?.role !== "cws_admin") return json({ error: "Admin access only." }, 403);

    if (req.method === "GET") {
      const [{ data: sites, error: sitesError }, { data: clients, error: clientsError }] = await Promise.all([
        admin.from("client_sites").select("id,owner_id,site_name,domain,status,created_at").order("created_at", { ascending: false }),
        admin.from("profiles").select("user_id,display_name,email"),
      ]);
      if (sitesError || clientsError) return json({ error: sitesError?.message || clientsError?.message }, 500);
      return json({ sites: sites || [], clients: clients || [] });
    }

    if (req.method === "POST") {
      const body = await req.json();
      const siteName = String(body.site_name || "").trim();
      const domain = String(body.domain || "").trim() || null;
      if (!siteName) return json({ error: "Website name is required." }, 400);
      let ownerId = String(body.owner_id || "").trim();

      if (body.action === "invite") {
        const email = String(body.email || "").trim().toLowerCase();
        const displayName = String(body.display_name || "").trim();
        if (!email || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) return json({ error: "Enter a valid client email." }, 400);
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
      const body = await req.json();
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
