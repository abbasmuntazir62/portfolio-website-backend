import {
  CONTACT_SUBMISSIONS_TABLE,
  describeSupabaseError,
  getSupabaseAdmin,
} from "../config/supabase.js";
import {
  clearSessionCookie,
  createSessionToken,
  getSessionFromRequest,
  isAdminAuthConfigured,
  setSessionCookie,
  verifyAdminCredentials,
} from "../middleware/adminAuth.js";
import {
  ADMIN_APP_JS,
  ADMIN_STYLES_CSS,
  renderAdminDashboardHtml,
  renderAdminLoginHtml,
} from "../views/adminDashboard.js";

export function serveAdminPage(req, res) {
  const session = getSessionFromRequest(req);
  res.setHeader("Cache-Control", "no-store");

  if (!session) {
    return res
      .status(200)
      .type("html")
      .send(renderAdminLoginHtml({ configured: isAdminAuthConfigured() }));
  }

  return res
    .status(200)
    .type("html")
    .send(renderAdminDashboardHtml({ username: session.username }));
}

export function serveAdminStyles(req, res) {
  return res.status(200).type("text/css").send(ADMIN_STYLES_CSS);
}

export function serveAdminScript(req, res) {
  return res.status(200).type("application/javascript").send(ADMIN_APP_JS);
}

export function loginAdmin(req, res) {
  const { username, password } = req.body || {};
  const result = verifyAdminCredentials(username, password);

  if (result.misconfigured) {
    return res.status(503).json({
      success: false,
      message:
        "Admin authentication is not configured. Set ADMIN_PASSWORD in environment variables.",
    });
  }

  if (!result.ok) {
    return res.status(401).json({
      success: false,
      message: "Invalid username or password.",
    });
  }

  const token = createSessionToken(result.username);
  setSessionCookie(res, req, token);

  return res.status(200).json({
    success: true,
    username: result.username,
  });
}

export function logoutAdmin(req, res) {
  clearSessionCookie(res, req);
  return res.status(200).json({ success: true });
}

function getRangeStartMs(range) {
  const now = Date.now();
  if (range === "24h") return now - 24 * 60 * 60 * 1000;
  if (range === "7d") return now - 7 * 24 * 60 * 60 * 1000;
  if (range === "30d") return now - 30 * 24 * 60 * 60 * 1000;
  return null;
}

export async function getSubmissions(req, res, next) {
  try {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return res.status(503).json({
        success: false,
        message:
          "Supabase admin client is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
      });
    }

    const search = String(req.query.search || "").trim().toLowerCase();
    const range = String(req.query.range || "all").trim().toLowerCase();

    // Use a single GET query with exact count (avoids HTTP HEAD empty error bodies)
    const { data, count, error, status } = await supabase
      .from(CONTACT_SUBMISSIONS_TABLE)
      .select(
        "id, name, email, purpose, budget, subject, message, created_at",
        { count: "exact" }
      )
      .order("created_at", { ascending: false })
      .limit(500);

    if (error) {
      const described = describeSupabaseError("GetSubmissions", {
        error,
        status,
      });
      return res.status(described.httpStatus).json({
        success: false,
        message: described.clientMessage,
      });
    }

    const allRows = Array.isArray(data) ? data : [];
    const sevenDaysAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;

    let recent7dCount = 0;
    for (const row of allRows) {
      const ts = Date.parse(row.created_at);
      if (!Number.isNaN(ts) && ts >= sevenDaysAgoMs) {
        recent7dCount += 1;
      }
    }

    // If total rows exceed our 500-row fetch cap, query exact 7d count via GET
    if (typeof count === "number" && count > allRows.length) {
      const { count: exact7d, error: recentErr } = await supabase
        .from(CONTACT_SUBMISSIONS_TABLE)
        .select("id", { count: "exact" })
        .gte("created_at", new Date(sevenDaysAgoMs).toISOString())
        .limit(1);
      if (!recentErr && typeof exact7d === "number") {
        recent7dCount = exact7d;
      }
    }

    const rangeStartMs = getRangeStartMs(range);
    const filtered = allRows.filter((row) => {
      if (rangeStartMs !== null) {
        const ts = Date.parse(row.created_at);
        if (Number.isNaN(ts) || ts < rangeStartMs) {
          return false;
        }
      }

      if (search) {
        const matches = [
          row.name,
          row.email,
          row.purpose,
          row.budget,
          row.subject,
          row.message,
        ]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(search));
        if (!matches) return false;
      }

      return true;
    });

    return res.status(200).json({
      success: true,
      totalCount: typeof count === "number" ? count : allRows.length,
      recent7dCount,
      submissions: filtered,
    });
  } catch (err) {
    console.error("[Admin GetSubmissions Exception]", err?.message || err);
    return next(err);
  }
}
