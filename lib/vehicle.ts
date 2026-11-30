import { getAdmin } from "@/lib/auth";
import { NextRequest } from "next/server";

const URL_ = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export async function vehicleAdmin(req: NextRequest) {
  const a = await getAdmin(req);
  return a && (a.dept === "vehicle" || a.dept === "super") ? a : null;
}

export function sb(path: string, init: RequestInit = {}) {
  return fetch(`${URL_}/rest/v1/${path}`, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    headers: {
      apikey: KEY,
      ...(KEY.startsWith("eyJ") ? { Authorization: `Bearer ${KEY}` } : {}),
      "Content-Type": "application/json",
      ...(init.headers as Record<string, string>),
    },
  });
}
