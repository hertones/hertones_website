import { randomUUID } from "node:crypto";
import { expect, test } from "bun:test";
import { supabaseAdmin } from "../src/integrations/supabase/client.server";
import { analyticsApiScopes, generateAnalyticsApiKey } from "../src/lib/analyticsApi.server";

test("an Analytics key stops working when its creator no longer has admin access", async () => {
  const { data: admin, error: adminError } = await supabaseAdmin
    .from("user_roles")
    .select("user_id")
    .eq("role", "admin")
    .limit(1)
    .maybeSingle();
  expect(adminError).toBeNull();
  expect(admin?.user_id).toBeTruthy();
  if (!admin) throw new Error("An administrator is required for this regression test");

  const generated = generateAnalyticsApiKey();
  const { data: key, error: insertError } = await supabaseAdmin
    .from("analytics_api_keys")
    .insert({
      name: "Temporary key revocation regression",
      prefix: generated.prefix,
      key_hash: generated.keyHash,
      scopes: ["summary:read"],
      created_by: admin.user_id,
    })
    .select("id")
    .single();
  expect(insertError).toBeNull();
  if (!key) throw new Error("The temporary Analytics key was not created");

  try {
    const request = new Request("https://dev-env.hertones.com/api/v1/metrics/summary", {
      headers: { Authorization: `Bearer ${generated.key}` },
    });
    expect(await analyticsApiScopes(request)).toEqual(["summary:read"]);

    // Move only the temporary key to a creator with no admin role. Real team
    // membership and every existing Analytics key remain untouched.
    const { error: updateError } = await supabaseAdmin
      .from("analytics_api_keys")
      .update({ created_by: randomUUID() })
      .eq("id", key.id);
    expect(updateError).toBeNull();
    expect(await analyticsApiScopes(request)).toBeNull();
  } finally {
    const { error: cleanupError } = await supabaseAdmin.from("analytics_api_keys").delete().eq("id", key.id);
    expect(cleanupError).toBeNull();
  }
});
