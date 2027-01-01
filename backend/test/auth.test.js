import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import bcrypt from "bcryptjs";
import { createApp } from "../src/app.js";
import { openDatabase, normalizeEmail } from "../src/database.js";

test("admin login creates an authenticated session and logout revokes it", async () => {
  const database = openDatabase(":memory:");
  const email = "admin@example.com";
  const password = "test-password-123";
  const passwordHash = await bcrypt.hash(password, 4);
  database
    .prepare("INSERT INTO users (email, password_hash, role) VALUES (?, ?, 'admin')")
    .run(normalizeEmail(email), passwordHash);

  const app = createApp(database, { sessionSecret: "test-session-secret-at-least-32-bytes" });
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const unauthenticated = await fetch(`${baseUrl}/api/auth/me`);
    assert.equal(unauthenticated.status, 401);

    const invalidLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password: "wrong-password" }),
    });
    assert.equal(invalidLogin.status, 401);

    const login = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    assert.equal(login.status, 200);
    const cookie = login.headers.get("set-cookie");
    assert.ok(cookie?.includes("HttpOnly"));
    const sessionCookie = cookie.split(";")[0];

    const authenticated = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { cookie: sessionCookie },
    });
    assert.equal(authenticated.status, 200);
    assert.deepEqual((await authenticated.json()).user, {
      id: 1,
      email,
      role: "admin",
    });

    const logout = await fetch(`${baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: { cookie: sessionCookie },
    });
    assert.equal(logout.status, 204);

    const afterLogout = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { cookie: sessionCookie },
    });
    assert.equal(afterLogout.status, 401);
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
    database.close();
  }
});
