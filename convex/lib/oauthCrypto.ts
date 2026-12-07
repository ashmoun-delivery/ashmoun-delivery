// Web Crypto helpers for the Google linking flow. Convex supports `crypto`
// (`getRandomValues` and `subtle`) in mutations and actions.

const BASE64URL = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

export function randomHex(bytes: number) {
  const data = new Uint8Array(bytes);
  crypto.getRandomValues(data);
  return Array.from(data, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// Hand-rolled base64url so the module doesn't depend on `btoa` being present.
export function base64Url(bytes: Uint8Array) {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const first = bytes[i];
    const second = i + 1 < bytes.length ? bytes[i + 1] : undefined;
    const third = i + 2 < bytes.length ? bytes[i + 2] : undefined;
    out += BASE64URL[first >> 2];
    out += BASE64URL[((first & 0x03) << 4) | ((second ?? 0) >> 4)];
    if (second !== undefined) {
      out += BASE64URL[((second & 0x0f) << 2) | ((third ?? 0) >> 6)];
    }
    if (third !== undefined) out += BASE64URL[third & 0x3f];
  }
  return out;
}

export async function sha256Base64Url(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return base64Url(new Uint8Array(digest));
}

export async function pkceChallenge(verifier: string) {
  return await sha256Base64Url(verifier);
}
