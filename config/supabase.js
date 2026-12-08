import { createClient } from "@supabase/supabase-js";

export const CONTACT_SUBMISSIONS_TABLE = "contact_submissions";

function normalizeSupabaseUrl(rawUrl) {
  return String(rawUrl || "")
    .trim()
    .replace(/\/rest\/v1\/?$/i, "")
    .replace(/\/+$/, "");
}

export function readSupabaseConfig() {
  const url = normalizeSupabaseUrl(process.env.SUPABASE_URL);
  const serviceRoleKey = String(
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_SECRET_KEY ||
      process.env.SUPABASE_SERVICE_KEY ||
      ""
  ).trim();

  return { url, serviceRoleKey };
}

const CLIENT_OPTIONS = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
};

let cachedSignature = "";
let cachedAdminClient = null;

/**
 * Returns a server-side Supabase client authenticated with SUPABASE_SERVICE_ROLE_KEY
 * (or SUPABASE_SECRET_KEY). Never expose these credentials to the frontend.
 */
export function getSupabaseAdmin() {
  const { url, serviceRoleKey } = readSupabaseConfig();
  if (!url || !serviceRoleKey) {
    return null;
  }

  const signature = `${url}|${serviceRoleKey}`;
  if (signature !== cachedSignature || !cachedAdminClient) {
    cachedSignature = signature;
    cachedAdminClient = createClient(url, serviceRoleKey, CLIENT_OPTIONS);
  }

  return cachedAdminClient;
}

export function describeSupabaseError(context, { error, status } = {}) {
  const { serviceRoleKey } = readSupabaseConfig();
  const code = error?.code || "";
  const message = error?.message || "";
  const hint = error?.hint || "";

  console.error(`[Supabase ${context}]`, {
    status: status ?? null,
    code: code || null,
    message: message || null,
    hint: hint || null,
  });

  if (serviceRoleKey.startsWith("sb_publishable_")) {
    return {
      httpStatus: 503,
      clientMessage:
        "SUPABASE_SERVICE_ROLE_KEY is set to a publishable key. Replace it in Vercel Environment Variables with your Supabase secret (sb_secret_...) or service_role key.",
    };
  }

  if (code === "42P01" || code === "PGRST205") {
    return {
      httpStatus: 503,
      clientMessage:
        "The contact_submissions table does not exist in Supabase yet. Run backend/supabase/schema.sql first.",
    };
  }

  if (code === "42703") {
    return {
      httpStatus: 500,
      clientMessage:
        "Database column mismatch on contact_submissions. Run backend/supabase/schema.sql in Supabase SQL Editor.",
    };
  }

  if (status === 401 || status === 403 || code === "42501" || code === "PGRST301") {
    return {
      httpStatus: 503,
      clientMessage:
        "Supabase rejected the backend credentials (401/42501). Verify SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (secret/service_role key) in Vercel Environment Variables.",
    };
  }

  return {
    httpStatus: 500,
    clientMessage:
      message || "Failed to query contact submissions from Supabase.",
  };
}

export async function checkSupabaseHealth() {
  const { url, serviceRoleKey } = readSupabaseConfig();
  if (!url || !serviceRoleKey) {
    return {
      connected: false,
      detail: "SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not configured.",
    };
  }

  if (serviceRoleKey.startsWith("sb_publishable_")) {
    return {
      connected: false,
      detail:
        "SUPABASE_SERVICE_ROLE_KEY is set to a publishable key; use your secret/service_role key instead.",
    };
  }

  const supabase = getSupabaseAdmin();
  try {
    // Use GET (.limit(1)) instead of HEAD so PostgREST returns full JSON error details on failure.
    const { error, status } = await supabase
      .from(CONTACT_SUBMISSIONS_TABLE)
      .select("id", { count: "exact" })
      .limit(1);

    if (error) {
      const described = describeSupabaseError("HealthCheck", { error, status });
      return {
        connected: false,
        detail: described.clientMessage,
      };
    }

    return { connected: true };
  } catch (err) {
    console.error("[Supabase HealthCheck Exception]", err?.message || err);
    return {
      connected: false,
      detail: err?.message || "Unable to reach Supabase.",
    };
  }
}
