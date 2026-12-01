import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import express from "express";
import { rateLimit } from "express-rate-limit";
import session from "express-session";

const SESSION_LENGTH = 8 * 60 * 60 * 1000;
const REMEMBERED_SESSION_LENGTH = 30 * 24 * 60 * 60 * 1000;
const dummyPasswordHash = bcrypt.hashSync(randomBytes(32).toString("hex"), 12);

export function createApp(database, { sessionSecret, production = false }) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "4kb" }));
  app.use(
    session({
      name: "highway-loan.sid",
      secret: sessionSecret,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: production,
        maxAge: SESSION_LENGTH,
      },
    }),
  );

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many sign-in attempts. Try again later." },
  });

  const requireUser = (request, response, next) => {
    const user = request.session.userId
      ? database
          .prepare("SELECT id, email, role FROM users WHERE id = ?")
          .get(request.session.userId)
      : null;

    if (!user) {
      return response.status(401).json({ error: "Not signed in." });
    }

    request.user = user;
    return next();
  };

  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.post("/api/auth/login", loginLimiter, async (request, response) => {
    const { email, password, remember } = request.body ?? {};
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      email.length > 254 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return response.status(400).json({ error: "Enter a valid email and password." });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = database
      .prepare("SELECT id, email, password_hash, role FROM users WHERE email = ?")
      .get(normalizedEmail);
    const passwordMatches = await bcrypt.compare(
      password,
      user?.password_hash ?? dummyPasswordHash,
    );

    if (!user || !passwordMatches) {
      return response.status(401).json({ error: "Invalid email or password." });
    }

    request.session.userId = user.id;
    request.session.cookie.maxAge =
      remember === true ? REMEMBERED_SESSION_LENGTH : SESSION_LENGTH;

    return response.json({
      user: { id: user.id, email: user.email, role: user.role },
    });
  });

  app.get("/api/auth/me", requireUser, (request, response) => {
    response.json({ user: request.user });
  });

  app.post("/api/auth/logout", (request, response, next) => {
    request.session.destroy((error) => {
      if (error) {
        return next(error);
      }

      response.clearCookie("highway-loan.sid", {
        httpOnly: true,
        sameSite: "lax",
        secure: production,
      });
      return response.sendStatus(204);
    });
  });

  app.use((error, _request, response, _next) => {
    console.error(error);
    response.status(500).json({ error: "The authentication service encountered an error." });
  });

  return app;
}
