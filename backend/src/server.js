import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { openDatabase, normalizeEmail } from "./database.js";
import { createApp } from "./app.js";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret || Buffer.byteLength(sessionSecret, "utf8") < 32) {
  throw new Error("Set SESSION_SECRET to a random value of at least 32 bytes in backend/.env.");
}

const database = openDatabase(process.env.AUTH_DB_PATH || "data/auth.sqlite");
const userCount = database.prepare("SELECT COUNT(*) AS count FROM users").get().count;

if (userCount === 0) {
  const email = process.env.ADMIN_EMAIL?.trim();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !email.includes("@") || !password) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env to create the first admin.");
  }
  if (password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("ADMIN_PASSWORD must be at least 12 characters and no more than 72 UTF-8 bytes.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  database
    .prepare("INSERT INTO users (email, password_hash, role) VALUES (?, ?, 'admin')")
    .run(normalizeEmail(email), passwordHash);
  console.log("Created the initial admin account from backend/.env.");
}

const port = Number(process.env.PORT || 3001);
const app = createApp(database, {
  sessionSecret,
  production: process.env.NODE_ENV === "production",
});

app.listen(port, "127.0.0.1", () => {
  console.log(`Local authentication API listening on http://127.0.0.1:${port}`);
});
