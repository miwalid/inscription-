import { createClient } from "npm:@supabase/supabase-js@2.118.0";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "apikey, authorization, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};

function json(body: object, status: number) {
  return Response.json(body, { status, headers });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: "invalid_email" }, 400);
  }
  if (password.length < 12 || new TextEncoder().encode(password).length > 72) {
    return json({ error: "invalid_password" }, 400);
  }

  try {
    const { data: allowed, error: quotaError } = await admin.rpc("reserve_organizer_signup");
    if (quotaError) throw quotaError;
    if (!allowed) return json({ error: "rate_limited" }, 429);

    // Approval is granted separately after checking the person's identity.
    const { error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: { organizer_signup_email_unverified: true },
    });

    // Do not reveal whether an address already has an account.
    if (error && error.code !== "email_exists" && error.code !== "user_already_exists") {
      if (error.code === "weak_password") return json({ error: "invalid_password" }, 400);
      if (error.code === "email_address_invalid" || error.code === "validation_failed") {
        return json({ error: "invalid_email" }, 400);
      }
      throw error;
    }
    return json({ ok: true }, 200);
  } catch (error) {
    console.error("Organizer signup failed", (error as { code?: string })?.code ?? "unknown");
    return json({ error: "signup_failed" }, 503);
  }
});
