import { getAdmin } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";

const https = (url?: string) => (url?.startsWith("https://") ? url : undefined);
const SOURCES = {
  appliance:
    https(process.env.APPLIANCE_API_URL) ??
    "https://appliance-store.nightmare52506.workers.dev/api/sales-summary",
  musical: https(process.env.MUSICAL_API_URL),
};

async function load(url?: string) {
  if (!url) return null;
  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

async function loadVehicle() {
  const url = https(process.env.SUPABASE_URL);
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  try {
    const res = await fetch(`${url}/rest/v1/rpc/vehicle_sales_summary`, {
      method: "POST",
      headers: {
        apikey: key,

        ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}),
        "Content-Type": "application/json",
      },
      body: "{}",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const admin = await getAdmin(req);
  if (!admin)
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  if (admin.dept !== "super")
    return NextResponse.json(
      { success: false, message: "Forbidden" },
      { status: 403 },
    );
  const [appliance, vehicle, musical] = await Promise.all([
    load(SOURCES.appliance),
    loadVehicle(),
    load(SOURCES.musical),
  ]);
  return NextResponse.json({ appliance, vehicle, musical });
}
