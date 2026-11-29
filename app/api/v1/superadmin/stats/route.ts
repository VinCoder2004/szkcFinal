import { NextResponse } from "next/server";

const SOURCES = {
  appliance:
    process.env.APPLIANCE_API_URL ??
    "https://appliance-store.nightmare52506.workers.dev/api/sales-summary",
  vehicle: process.env.VEHICLE_API_URL,
  musical: process.env.MUSICAL_API_URL,
};

async function load(url?: string) {
  if (!url) return null;
  try {
    const res = await fetch(url, { cache: "no-store" });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export async function GET() {
  const [appliance, vehicle, musical] = await Promise.all([
    load(SOURCES.appliance),
    load(SOURCES.vehicle),
    load(SOURCES.musical),
  ]);
  return NextResponse.json({ appliance, vehicle, musical });
}
