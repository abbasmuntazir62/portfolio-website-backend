import { createClient } from "@supabase/supabase-js";

export const CONTACT_SUBMISSIONS_TABLE = "contact_submissions";

function normalizeSupabaseUrl(rawUrl) {
  return String(rawUrl || "")
    .trim()
    .replace(/\/rest\/v1\/?$/i, "")
    .replace(/\/+$/, "");
}

function readSupabaseConfig() {
  const url = normalizeSupabaseUrl(process.env.SUPABASE_URL);
  const serviceRoleKey = String(
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_SECRET_KEY ||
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

export async function checkSupabaseHealth() {
  const { url, serviceRoleKey } = readSupabaseConfig();
  if (!url || !serviceRoleKey) {
    return {
      connected: false,
      detail: "SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not configured.",
    };
  }

  const supabase = getSupabaseAdmin();
  try {
    const { error } = await supabase
      .from(CONTACT_SUBMISSIONS_TABLE)
      .select("id", { count: "exact", head: true });

    if (error) {
      return {
        connected: false,
        detail: error.message || error.code || "Supabase health check failed.",
      };
    }

    return { connected: true };
  } catch (err) {
    return {
      connected: false,
      detail: err?.message || "Unable to reach Supabase.",
    };
  }
}
