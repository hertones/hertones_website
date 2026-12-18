import { createMiddleware } from "@tanstack/react-start";
import { recordSecurityRequest } from "./security-worker.server";
import { isOwnSecurityTest } from "./security-tests.server";
import { SECURITY_TEST_HEADER } from "./securityTests";

export const securityWorkerMiddleware = createMiddleware().server(async ({ next, request }) => {
  // The worker's own signed daily tests are not attacks and must not raise the warning counts.
  if (isOwnSecurityTest(request.headers.get(SECURITY_TEST_HEADER), process.env["SECURITY_WORKER_TOKEN"])) return next();
  try {
    const result = await next();
    await recordSecurityRequest(request.url, result.response.status);
    return result;
  } catch (error) {
    const denied = error instanceof Error && /Unauthorized|Administrator access required/.test(error.message);
    await recordSecurityRequest(request.url, denied ? 403 : 500);
    throw error;
  }
});