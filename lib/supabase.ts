import "server-only";

// Shared, validated Supabase settings. Public anon/publishable key only, never an admin key.
export function supabaseConfig(): { url: string; key: string } | null {
  const rawUrl = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_ANON_KEY?.trim();
  if (!rawUrl || !key || key.startsWith("sb_secret_")) return null;

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  const localHttp =
    process.env.NODE_ENV !== "production" &&
    url.protocol === "http:" &&
    ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
  if ((url.protocol !== "https:" && !localHttp) || url.username || url.password || url.search || url.hash) {
    return null;
  }

  if (key.startsWith("eyJ")) {
    try {
      const decoded = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString("utf8"));
      if (decoded?.role === "service_role") return null; // never run with an admin key
    } catch {
      return null;
    }
  }
  return { url: url.origin + url.pathname.replace(/\/+$/, ""), key };
}
