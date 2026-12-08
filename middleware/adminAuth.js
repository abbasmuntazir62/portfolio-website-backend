import crypto from "crypto";

const COOKIE_NAME = "portfolio_admin_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

function sha256Buffer(value) {
  return crypto.createHash("sha256").update(String(value || "")).digest();
}

function constantTimeEquals(a, b) {
  return crypto.timingSafeEqual(sha256Buffer(a), sha256Buffer(b));
}

function getAdminCredentials() {
  const username = String(process.env.ADMIN_USERNAME || "admin").trim();
  const password = String(process.env.ADMIN_PASSWORD || "");
  const explicitSecret = String(process.env.ADMIN_SESSION_SECRET || "").trim();
  const fallbackSecretSource = `${password}|${
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || ""
  }`;
  const sessionSecret =
    explicitSecret ||
    (password
      ? crypto.createHash("sha256").update(fallbackSecretSource).digest("hex")
      : "");

  return { username, password, sessionSecret };
}

export function isAdminAuthConfigured() {
  const { password, sessionSecret } = getAdminCredentials();
  return Boolean(password && sessionSecret);
}

export function verifyAdminCredentials(username, password) {
  const config = getAdminCredentials();
  if (!config.password || !config.sessionSecret) {
    return { ok: false, misconfigured: true };
  }

  const submittedUser = String(username || "").trim();
  const submittedPass = String(password || "");

  const userMatches = constantTimeEquals(submittedUser, config.username);
  const passMatches = constantTimeEquals(submittedPass, config.password);

  return {
    ok: userMatches && passMatches,
    misconfigured: false,
    username: config.username,
  };
}

function signPayload(encodedPayload, secret) {
  return crypto
    .createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");
}

export function createSessionToken(username) {
  const { sessionSecret } = getAdminCredentials();
  if (!sessionSecret) {
    throw new Error("ADMIN_SESSION_SECRET or ADMIN_PASSWORD is not configured.");
  }

  const payload = {
    u: String(username || "admin"),
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const signature = signPayload(encoded, sessionSecret);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token) {
  const { sessionSecret } = getAdminCredentials();
  if (!token || !sessionSecret || typeof token !== "string") {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  const expectedSig = signPayload(encoded, sessionSecret);
  if (!constantTimeEquals(signature, expectedSig)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    );
    if (!decoded || typeof decoded.exp !== "number" || decoded.exp < Date.now()) {
      return null;
    }
    return { username: String(decoded.u || "admin"), exp: decoded.exp };
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const header = req.headers?.cookie;
  if (!header) return {};

  return header.split(";").reduce((acc, part) => {
    const eqIndex = part.indexOf("=");
    if (eqIndex === -1) return acc;
    const key = part.slice(0, eqIndex).trim();
    const rawVal = part.slice(eqIndex + 1).trim();
    try {
      acc[key] = decodeURIComponent(rawVal);
    } catch {
      acc[key] = rawVal;
    }
    return acc;
  }, {});
}

export function getSessionFromRequest(req) {
  const cookies = parseCookies(req);
  const token = cookies[COOKIE_NAME];
  return verifySessionToken(token);
}

function shouldUseSecureCookie(req) {
  const proto = req.headers?.["x-forwarded-proto"];
  return (
    process.env.NODE_ENV === "production" ||
    Boolean(process.env.VERCEL) ||
    req.secure ||
    proto === "https"
  );
}

export function setSessionCookie(res, req, token) {
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (shouldUseSecureCookie(req)) {
    parts.push("Secure");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}

export function clearSessionCookie(res, req) {
  const parts = [
    `${COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0",
  ];
  if (shouldUseSecureCookie(req)) {
    parts.push("Secure");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}

export function requireAdminAuth(req, res, next) {
  if (!isAdminAuthConfigured()) {
    return res.status(503).json({
      success: false,
      message:
        "Admin authentication is not configured. Set ADMIN_PASSWORD in server environment variables.",
    });
  }

  const session = getSessionFromRequest(req);
  if (!session) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized. Please sign in at /admin.",
    });
  }

  req.adminUser = session;
  return next();
}
