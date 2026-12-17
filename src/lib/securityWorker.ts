/** Only fixed categories and counts may enter the worker's reports or AI prompts. */
export type SecuritySignal = "sensitive_path_probe" | "access_denied" | "server_error";
export type SecurityCounts = Record<SecuritySignal, number>;

export function classifySecuritySignal(pathname: string, status: number): SecuritySignal | null {
  // Do not retain the path, query string, request body, headers, or identity.
  let path: string;
  try {
    path = decodeURIComponent(pathname.split("?")[0]).toLowerCase();
  } catch {
    return null;
  }
  if (/(^|\/)\.env(?:\.|\/|$)|(^|\/)\.git(?:\/|$)|^\/wp-admin(?:\/|$)|^\/wp-login\.php$|^\/phpmyadmin(?:\/|$)/.test(path)) {
    return "sensitive_path_probe";
  }
  if (status === 401 || status === 403) return "access_denied";
  if (status >= 500 && status <= 599) return "server_error";
  return null;
}

export function securityCounts(rows: ReadonlyArray<{ kind: string; count: number }>): SecurityCounts {
  const counts: SecurityCounts = { sensitive_path_probe: 0, access_denied: 0, server_error: 0 };
  for (const row of rows) {
    if (row.kind !== "sensitive_path_probe" && row.kind !== "access_denied" && row.kind !== "server_error") continue;
    if (!Number.isFinite(row.count) || row.count < 0) continue;
    counts[row.kind] += Math.min(Math.floor(row.count), 1_000_000);
  }
  return counts;
}

export function securityReview(counts: SecurityCounts) {
  const needsReview = counts.sensitive_path_probe > 0 || counts.access_denied >= 5 || counts.server_error >= 5;
  return {
    status: needsReview ? "needs_review" as const : "no_selected_warning" as const,
    summary: needsReview
      ? "Selected warning signs were recorded. Review them; they do not prove a successful attack."
      : "No selected warning threshold was reached. This is not a full security scan or proof the site is safe.",
    counts,
  };
}