import {
  CONTACT_SUBMISSIONS_TABLE,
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

function getRangeStartIso(range) {
  const now = Date.now();
  if (range === "24h") return new Date(now - 24 * 60 * 60 * 1000).toISOString();
  if (range === "7d") return new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString();
  if (range === "30d") return new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString();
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
    const sevenDaysAgo = new Date(
      Date.now() - 7 * 24 * 60 * 60 * 1000
    ).toISOString();

    const [
      { count: totalCount, error: totalErr },
      { count: recent7dCount, error: recentErr },
    ] = await Promise.all([
      supabase
        .from(CONTACT_SUBMISSIONS_TABLE)
        .select("id", { count: "exact", head: true }),
      supabase
        .from(CONTACT_SUBMISSIONS_TABLE)
        .select("id", { count: "exact", head: true })
        .gte("created_at", sevenDaysAgo),
    ]);

    if (totalErr || recentErr) {
      const dbErr = totalErr || recentErr;
      if (dbErr.code === "42P01" || dbErr.code === "PGRST205") {
        return res.status(503).json({
          success: false,
          message:
            "The contact_submissions table does not exist in Supabase yet. Run backend/supabase/schema.sql first.",
        });
      }
      return res.status(500).json({
        success: false,
        message: "Failed to query submission counts from Supabase.",
      });
    }

    let query = supabase
      .from(CONTACT_SUBMISSIONS_TABLE)
      .select("id, name, email, purpose, budget, subject, message, created_at")
      .order("created_at", { ascending: false })
      .limit(250);

    const rangeIso = getRangeStartIso(range);
    if (rangeIso) {
      query = query.gte("created_at", rangeIso);
    }

    const { data, error } = await query;
    if (error) {
      return res.status(500).json({
        success: false,
        message: "Failed to load submissions from Supabase.",
      });
    }

    const rows = Array.isArray(data) ? data : [];
    const filtered = search
      ? rows.filter((row) =>
          [row.name, row.email, row.purpose, row.budget, row.subject, row.message]
            .filter(Boolean)
            .some((field) => String(field).toLowerCase().includes(search))
        )
      : rows;

    return res.status(200).json({
      success: true,
      totalCount: totalCount ?? rows.length,
      recent7dCount: recent7dCount ?? 0,
      submissions: filtered,
    });
  } catch (err) {
    return next(err);
  }
}
