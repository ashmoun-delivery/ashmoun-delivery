import { afterEach, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import { authTest } from "./test.setup";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const phone = "01012345678";

async function phoneTest() {
  const t = await authTest();
  vi.stubEnv("AUTH_LOG_CODES", "true");
  return t;
}

async function requestCode(t: Awaited<ReturnType<typeof authTest>>) {
  const sms = vi.spyOn(console, "warn").mockImplementation(() => {});
  await t.action(api.auth.signIn, { provider: "phone", params: { phone } });
  const code = sms.mock.calls.flat().join(" ").match(/\d{6}$/)?.[0];
  sms.mockRestore();
  if (!code) throw new Error("no code logged");
  return code;
}

async function signInWith(t: Awaited<ReturnType<typeof authTest>>, params: Record<string, unknown>) {
  try {
    await t.action(api.auth.signIn, { provider: "phone", params });
  } catch {
    return null;
  }
  const sessions = await t.run((ctx) => ctx.db.query("authSessions").collect());
  return sessions.at(-1)?.userId ?? null;
}

test("an existing customer signs in by code onto their account, and wrong codes can't get in", async () => {
  const t = await phoneTest();
  const existing = await t.run((ctx) => ctx.db.insert("users", { name: "سارة", phone, role: "customer" }));
  const code = await requestCode(t);
  const wrong = code === "000000" ? "111111" : "000000";

  for (let i = 0; i < 12; i++) {
    expect(await signInWith(t, { phone, code: wrong, email: `x${i}` })).toBeNull();
  }
  expect(await signInWith(t, { phone, code, email: "attacker" })).toBeNull();
  expect(await signInWith(t, { phone: "01099999999", code })).toBeNull();
  expect(await signInWith(t, { phone: `+2${phone}`, code })).toBeNull();
  expect(await signInWith(t, { phone, code })).toBe(existing);
  expect(await t.run((ctx) => ctx.db.query("users").collect())).toHaveLength(1);
});

test("a resend inside the minute is refused and the code already sent still works", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const t = await phoneTest();
  const code = await requestCode(t);
  vi.advanceTimersByTime(30_000);
  await expect(t.action(api.auth.signIn, { provider: "phone", params: { phone } })).rejects.toThrow("ثانية");
  const userId = await signInWith(t, { phone, code });
  expect(userId).not.toBeNull();
});
