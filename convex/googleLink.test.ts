import { afterEach, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { authTest } from "./test.setup";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function addUser(t: Awaited<ReturnType<typeof authTest>>) {
  return await t.run(async (ctx) => await ctx.db.insert("users", { role: "customer" }));
}

test("creating a Google link ticket requires a signed-in user", async () => {
  const t = await authTest();
  await expect(
    t.mutation(api.users.createGoogleLinkTicket, { redirectTo: "http://localhost:8081/profile" }),
  ).rejects.toThrow();
});

test("Google link tickets reject untrusted redirect targets", async () => {
  const t = await authTest();
  const userId = await addUser(t);
  await expect(
    t
      .withIdentity({ subject: userId })
      .mutation(api.users.createGoogleLinkTicket, { redirectTo: "https://evil.example/steal" }),
  ).rejects.toThrow();
});

test("a Google link ticket is stored hashed, absolute, and single-use", async () => {
  const t = await authTest();
  const userId = await addUser(t);
  const { token } = await t
    .withIdentity({ subject: userId })
    .mutation(api.users.createGoogleLinkTicket, { redirectTo: "/profile" });

  const ticket = await t.query(internal.googleLink.getTicketByToken, { token });
  expect(ticket?.userId).toBe(userId);
  expect(ticket?.redirectTo).toBe("http://localhost:8081/profile");

  const stored = await t.run(async (ctx) => await ctx.db.query("googleLinkTickets").collect());
  expect(stored).toHaveLength(1);
  expect(stored[0].tokenHash).not.toBe(token);

  expect(await t.mutation(internal.googleLink.consumeTicket, { token })).not.toBeNull();
  expect(await t.mutation(internal.googleLink.consumeTicket, { token })).toBeNull();
});

test("an already-linked Google account can't be attached to a second user", async () => {
  const t = await authTest();
  const owner = await addUser(t);
  const other = await addUser(t);
  await t.run(async (ctx) => {
    await ctx.db.insert("authAccounts", {
      userId: other,
      provider: "google",
      providerAccountId: "google-sub-1",
    });
  });

  const result = await t.mutation(internal.googleLink.linkAccount, {
    userId: owner,
    sub: "google-sub-1",
    email: "owner@example.com",
    emailVerified: true,
  });
  expect(result).toEqual({ ok: false, reason: "already_linked" });

  const links = await t.run(async (ctx) =>
    ctx.db
      .query("authAccounts")
      .withIndex("providerAndAccountId", (q) =>
        q.eq("provider", "google").eq("providerAccountId", "google-sub-1"),
      )
      .collect(),
  );
  expect(links).toHaveLength(1);
  expect(links[0].userId).toBe(other);
});

test("linking fills missing profile fields and records the Google identity", async () => {
  const t = await authTest();
  const userId = await addUser(t);

  const result = await t.mutation(internal.googleLink.linkAccount, {
    userId,
    sub: "google-sub-2",
    email: "sara@example.com",
    emailVerified: true,
    name: "سارة",
    image: "https://lh3.googleusercontent.com/avatar",
  });
  expect(result).toEqual({ ok: true });

  const user = await t.run(async (ctx) => await ctx.db.get(userId));
  expect(user?.email).toBe("sara@example.com");
  expect(user?.name).toBe("سارة");
  expect(user?.image).toBe("https://lh3.googleusercontent.com/avatar");
  expect(user?.googleSub).toBe("google-sub-2");
  expect(user?.emailVerificationTime).toEqual(expect.any(Number));

  const links = await t.run(async (ctx) =>
    ctx.db
      .query("authAccounts")
      .withIndex("providerAndAccountId", (q) =>
        q.eq("provider", "google").eq("providerAccountId", "google-sub-2"),
      )
      .collect(),
  );
  expect(links).toHaveLength(1);
  expect(links[0].userId).toBe(userId);
  expect(links[0].emailVerified).toBe("sara@example.com");
});

test("linking doesn't overwrite profile data the user already entered", async () => {
  const t = await authTest();
  const userId = await t.run(async (ctx) =>
    ctx.db.insert("users", {
      role: "customer",
      name: "اسم المستخدم",
      email: "old@example.com",
      image: "https://example.com/old.png",
    }),
  );

  await t.mutation(internal.googleLink.linkAccount, {
    userId,
    sub: "google-sub-3",
    email: "new@example.com",
    emailVerified: true,
    name: "اسم Google",
    image: "https://example.com/new.png",
  });

  const user = await t.run(async (ctx) => await ctx.db.get(userId));
  expect(user?.name).toBe("اسم المستخدم");
  expect(user?.email).toBe("old@example.com");
  expect(user?.image).toBe("https://example.com/old.png");
  expect(user?.googleSub).toBe("google-sub-3");
});

test("a user who already linked Google can't create another ticket", async () => {
  const t = await authTest();
  const userId = await addUser(t);
  await t.run(async (ctx) => {
    await ctx.db.insert("authAccounts", {
      userId,
      provider: "google",
      providerAccountId: "google-sub-4",
    });
  });

  await expect(
    t
      .withIdentity({ subject: userId })
      .mutation(api.users.createGoogleLinkTicket, { redirectTo: "/profile" }),
  ).rejects.toThrow();
});
