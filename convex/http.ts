import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";

import { auth } from "./auth";
import { siteUrl } from "./lib/redirects";

const http = httpRouter();

auth.addHttpRoutes(http);

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type",
};

http.route({
  path: "/pharmacy-requests/upload",
  method: "OPTIONS",
  handler: httpAction(async () => {
    return new Response(null, { status: 204, headers: corsHeaders });
  }),
});

http.route({
  path: "/pharmacy-requests/upload",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const formData = await req.formData();
    const file = (formData as unknown as { get: (name: string) => unknown }).get("file");
    if (!(file instanceof Blob) || file.size === 0) {
      return new Response(
        JSON.stringify({ error: "يجب إرفاق صورة" }),
        { status: 400, headers: { "content-type": "application/json", ...corsHeaders } },
      );
    }
    const storageId = await ctx.storage.store(file);
    return new Response(
      JSON.stringify({ storageId }),
      { status: 200, headers: { "content-type": "application/json", ...corsHeaders } },
    );
  }),
});

// ---------------------------------------------------------------------------
// Explicit Google account linking
// ---------------------------------------------------------------------------
// These routes are separate from `/api/auth/*` because they do not sign the user
// in. They attach a verified Google identity to the user who created the link
// ticket, keeping the existing password session intact.

function convexSiteUrl() {
  return (process.env.CONVEX_SITE_URL ?? "").replace(/\/$/, "");
}

function withQuery(url: string, params: Record<string, string>) {
  const [beforeHash, hash] = url.split("#", 2);
  const query = new URLSearchParams(params).toString();
  const separator = beforeHash.includes("?") ? "&" : "?";
  return `${beforeHash}${separator}${query}${hash ? `#${hash}` : ""}`;
}

function redirect(location: string) {
  return new Response(null, {
    status: 302,
    headers: {
      Location: location,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}

function finish(returnTo: string, result: string) {
  return redirect(withQuery(returnTo, { googleLink: result }));
}

http.route({
  path: "/google/link/start",
  method: "GET",
  handler: httpAction(async (ctx, req) => {
    const token = new URL(req.url).searchParams.get("ticket");
    if (!token) return finish(siteUrl(), "missing");

    const ticket = await ctx.runQuery(internal.googleLink.getTicketByToken, { token });
    if (ticket === null) return finish(siteUrl(), "expired");

    const clientId = process.env.AUTH_GOOGLE_ID;
    const callback = `${convexSiteUrl()}/google/link/callback`;
    if (!clientId || !convexSiteUrl()) return finish(ticket.redirectTo, "config");

    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("redirect_uri", callback);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", "openid email profile");
    url.searchParams.set("state", token);
    url.searchParams.set("code_challenge", ticket.codeChallenge);
    url.searchParams.set("code_challenge_method", "S256");
    url.searchParams.set("nonce", ticket.nonce);
    url.searchParams.set("prompt", "select_account");

    return redirect(url.toString());
  }),
});

http.route({
  path: "/google/link/callback",
  method: "GET",
  handler: httpAction(async (ctx, req) => {
    const params = new URL(req.url).searchParams;
    const token = params.get("state");
    const code = params.get("code");
    const providerError = params.get("error");

    if (!token) return finish(siteUrl(), "missing");
    const ticket = await ctx.runMutation(internal.googleLink.consumeTicket, { token });
    if (ticket === null) return finish(siteUrl(), "expired");

    if (providerError || !code) return finish(ticket.redirectTo, "cancelled");

    const clientId = process.env.AUTH_GOOGLE_ID;
    const clientSecret = process.env.AUTH_GOOGLE_SECRET;
    const site = convexSiteUrl();
    if (!clientId || !clientSecret || !site) return finish(ticket.redirectTo, "config");

    let idToken: string | undefined;
    try {
      const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: `${site}/google/link/callback`,
          grant_type: "authorization_code",
          code_verifier: ticket.codeVerifier,
        }),
      });
      if (!tokenResponse.ok) return finish(ticket.redirectTo, "exchange_failed");
      const tokenBody = (await tokenResponse.json()) as { id_token?: unknown };
      if (typeof tokenBody.id_token !== "string") return finish(ticket.redirectTo, "exchange_failed");
      idToken = tokenBody.id_token;
    } catch {
      return finish(ticket.redirectTo, "exchange_failed");
    }

    // Verify the ID token server-side. `tokeninfo` checks the signature, issuer,
    // audience and expiry; we additionally require a verified email and a matching
    // nonce before writing anything.
    let info: Record<string, unknown>;
    try {
      const infoResponse = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
      );
      if (!infoResponse.ok) return finish(ticket.redirectTo, "invalid_token");
      info = (await infoResponse.json()) as Record<string, unknown>;
    } catch {
      return finish(ticket.redirectTo, "invalid_token");
    }

    const aud = typeof info.aud === "string" ? info.aud : "";
    const iss = typeof info.iss === "string" ? info.iss : "";
    const sub = typeof info.sub === "string" ? info.sub : "";
    const email = typeof info.email === "string" ? info.email : "";
    const emailVerified = info.email_verified === true || info.email_verified === "true";
    const exp = typeof info.exp === "string" ? Number(info.exp) : typeof info.exp === "number" ? info.exp : 0;
    const nonce = typeof info.nonce === "string" ? info.nonce : undefined;

    if (
      aud !== clientId ||
      (iss !== "https://accounts.google.com" && iss !== "accounts.google.com") ||
      sub.length === 0 ||
      email.length === 0 ||
      !emailVerified ||
      !Number.isFinite(exp) ||
      exp * 1000 <= Date.now() ||
      (nonce !== undefined && nonce !== ticket.nonce)
    ) {
      return finish(ticket.redirectTo, "invalid_token");
    }

    const linked = await ctx.runMutation(internal.googleLink.linkAccount, {
      userId: ticket.userId,
      sub,
      email,
      emailVerified,
      ...(typeof info.name === "string" ? { name: info.name } : {}),
      ...(typeof info.picture === "string" ? { image: info.picture } : {}),
    });

    if (!linked.ok) return finish(ticket.redirectTo, "already_linked");
    return finish(ticket.redirectTo, "success");
  }),
});

export default http;
