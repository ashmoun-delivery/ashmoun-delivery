// Allowed post-auth redirect targets.
//
// Convex Auth's redirect callback must return an absolute URL: the OAuth
// callback appends `?code=...` to it with a helper that expects a scheme.
// Relative paths are therefore resolved against SITE_URL here.

const APP_SCHEME = "ashmoundelivery://";
const DEFAULT_SITE_URL = "http://localhost:8081";

export function siteUrl() {
  return (process.env.SITE_URL ?? DEFAULT_SITE_URL).replace(/\/+$/, "");
}

function isLocalOrigin(value: string) {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1")
    );
  } catch {
    return false;
  }
}

export function isAllowedRedirect(value: string) {
  // Protocol-relative URLs ("//evil.example") would otherwise look like paths.
  if (value.startsWith("//")) return false;
  if (value.startsWith("?") || value.startsWith("/")) return true;
  if (value.startsWith(APP_SCHEME)) return true;
  // Expo Go development deep links.
  if (value.startsWith("exp://") || value.startsWith("exps://")) return true;

  const site = siteUrl();
  if (site.length > 0 && value.startsWith(site)) {
    const after = value[site.length];
    if (after === undefined || after === "?" || after === "/" || after === "#") return true;
  }
  // Expo web on any local port while developing.
  return isLocalOrigin(value);
}

export function absoluteRedirect(value: string) {
  const site = siteUrl();
  if (!isAllowedRedirect(value)) return site;
  if (value.startsWith("?")) return `${site}${value}`;
  if (value.startsWith("/") && !value.startsWith("//")) return `${site}${value}`;
  return value;
}
