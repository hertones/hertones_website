import { expect, test } from "bun:test";
import { withBrowserSecurityHeaders } from "../src/lib/browserSecurity";

test("browser responses gain transport and content protections without losing their body", async () => {
  const response = withBrowserSecurityHeaders(
    new Response("hertones", { status: 201, headers: { "Content-Type": "text/plain" } }),
  );

  expect(response.status).toBe(201);
  expect(await response.text()).toBe("hertones");
  expect(response.headers.get("Strict-Transport-Security")).toBe("max-age=31536000");
  expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
  expect(response.headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
  expect(response.headers.get("Permissions-Policy")).toBe("camera=(), geolocation=(), microphone=()");
  expect(response.headers.get("Content-Security-Policy")).toBe("upgrade-insecure-requests");
});

test("a route's stricter browser policy is preserved", () => {
  const response = withBrowserSecurityHeaders(
    new Response(null, { headers: { "Referrer-Policy": "no-referrer" } }),
  );

  expect(response.headers.get("Referrer-Policy")).toBe("no-referrer");
});
