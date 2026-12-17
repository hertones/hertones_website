import { createMiddleware } from "@tanstack/react-start";
import { recordSecurityRequest } from "./security-worker.server";

export const securityWorkerMiddleware = createMiddleware().server(async ({ next, request }) => {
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