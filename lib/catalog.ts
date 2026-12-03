import "server-only";

export type Unit = {
  unit_id: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  kind: string;
  model_year: number | null;
  mileage_km: number | null;
  fuel: string | null;
  transmission: string | null;
  color: string;
  price: number;
  status: "In Stock" | "Reserved";
  added_at: string;
};

type CatalogRow = Record<string, unknown>;

function readString(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const clean = value.trim();
  return clean.length > 0 && clean.length <= maxLength ? clean : null;
}

function readOptionalString(value: unknown, maxLength: number): string | null {
  if (value == null || value === "") return null;
  return readString(value, maxLength);
}

function readNumber(value: unknown, min: number, max: number): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && value.trim() === "") return null;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) && parsed >= min && parsed <= max ? parsed : null;
}

function parseUnit(row: CatalogRow): Unit | null {
  const unit_id = readString(row.unit_id, 128);
  const sku = readString(row.sku, 80);
  const name = readString(row.name, 160);
  const brand = readString(row.brand, 100);
  const category = readString(row.category, 100);
  const kind = readString(row.kind, 100);
  const color = readOptionalString(row.color, 100) ?? "Not specified";
  const price = readNumber(row.price, 0, 1_000_000_000);
  const status = row.status;
  const added_at = readString(row.added_at, 64);
  const date = added_at ? Date.parse(added_at) : Number.NaN;

  if (
    !unit_id || !sku || !/^[A-Za-z0-9_-]+$/.test(sku) || !name || !brand ||
    !category || !kind || price === null ||
    (status !== "In Stock" && status !== "Reserved") ||
    !added_at || !Number.isFinite(date)
  ) return null;

  const model_year = readNumber(row.model_year, 1900, 2100);
  const mileage_km = readNumber(row.mileage_km, 0, 10_000_000);
  const fuel = readOptionalString(row.fuel, 80);
  const transmission = readOptionalString(row.transmission, 80);

  if (row.model_year != null && (model_year === null || !Number.isInteger(model_year))) return null;
  if (row.mileage_km != null && mileage_km === null) return null;
  if (row.fuel != null && row.fuel !== "" && fuel === null) return null;
  if (row.transmission != null && row.transmission !== "" && transmission === null) return null;

  return {
    unit_id,
    sku,
    name,
    brand,
    category,
    kind,
    model_year,
    mileage_km,
    fuel,
    transmission,
    color,
    price,
    status,
    added_at,
  };
}

function getCatalogConfig(): { endpoint: URL; key: string } | null {
  const rawUrl = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_ANON_KEY?.trim();
  if (!rawUrl || !key || key.startsWith("sb_secret_")) return null;

  let endpoint: URL;
  try {
    endpoint = new URL(rawUrl);
  } catch {
    return null;
  }

  const localHttp = process.env.NODE_ENV !== "production" &&
    endpoint.protocol === "http:" &&
    ["localhost", "127.0.0.1", "::1"].includes(endpoint.hostname);

  if (
    (endpoint.protocol !== "https:" && !localHttp) ||
    endpoint.username || endpoint.password || endpoint.search || endpoint.hash
  ) return null;

  if (key.startsWith("eyJ")) {
    try {
      const payload = key.split(".")[1];
      const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
      if (decoded?.role === "service_role") return null;
    } catch {
      return null;
    }
  }

  endpoint.pathname = `${endpoint.pathname.replace(/\/+$/, "")}/rest/v1/vehicle_catalog`;
  endpoint.searchParams.set(
    "select",
    "unit_id,sku,name,brand,category,kind,model_year,mileage_km,fuel,transmission,color,price,status,added_at",
  );
  endpoint.searchParams.set("order", "added_at.desc");
  endpoint.searchParams.set("limit", "500");

  return { endpoint, key };
}

export async function getCatalog(): Promise<Unit[]> {
  const config = getCatalogConfig();
  if (!config) return [];

  try {
    const response = await fetch(config.endpoint, {
      headers: {
        apikey: config.key,
        ...(config.key.startsWith("eyJ") ? { Authorization: `Bearer ${config.key}` } : {}),
      },
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) return [];
    const rows: unknown = await response.json();
    if (!Array.isArray(rows)) return [];

    return rows
      .filter((row): row is CatalogRow => typeof row === "object" && row !== null && !Array.isArray(row))
      .map(parseUnit)
      .filter((unit): unit is Unit => unit !== null);
  } catch {
    return [];
  }
}

