import { getAdmin } from "@/lib/auth";
import { sb } from "@/lib/vehicle";
import { connectDB } from "@/lib/connect";
import adminModel from "@/models/adminSchema";
import { NextRequest, NextResponse } from "next/server";

const https = (url?: string) => (url?.startsWith("https://") ? url : undefined);
const SOURCES = {
  appliance:
    https(process.env.APPLIANCE_API_URL) ??
    "https://appliance-store.nightmare52506.workers.dev/api/sales-summary",
  musical: https(process.env.MUSICAL_API_URL),
};

async function load(url?: string, token?: string) {
  if (!url) return null;
  try {
    const res = await fetch(url, {
      cache: "no-store",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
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

const peso = (n: number) => `₱${Math.round(n).toLocaleString("en-PH")}`;
const day = (v: unknown) => (v ? String(v).slice(0, 10) : "—");

const APPLIANCE_ORG = "Appliances Division";
const DETAIL_KEYS = new Set(["orders", "customers", "activities", "inventory"]);

const summarize = (raw: any) =>
  raw
    ? Object.fromEntries(
        Object.entries(raw).filter(([k]) => !DETAIL_KEYS.has(k)),
      )
    : null;

function applianceDetail(raw: any) {
  if (!raw) return null;
  const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
  return {
    orders: list(raw.orders)
      .slice(0, 200)
      .map((o) => ({
        id: String(o.id),
        customer: String(o.customer ?? "—"),
        organization: APPLIANCE_ORG,
        date: day(o.date),
        amount: peso(Number(o.amount || 0)),
        status: String(o.status ?? "Pending"),
      })),
    inventory: [],
    customers: list(raw.customers)
      .slice()
      .sort((a, b) =>
        String(b.lastOrderDate).localeCompare(String(a.lastOrderDate)),
      )
      .slice(0, 200)
      .map((c) => ({
        name: String(c.name ?? "—"),
        email: String(c.email ?? "—"),
        organization: APPLIANCE_ORG,
        orders: Number(c.orders || 0),
        lifetimeValue: peso(Number(c.lifetimeValue || 0)),
        status: day(c.lastOrderDate),
      })),
    activities: list(raw.activities)
      .slice(0, 100)
      .map((a) => ({
        action: String(a.action ?? ""),
        user: String(a.user ?? "System"),
        target: String(a.target ?? ""),
        time: day(a.date),
        type: "Sales",
      })),
    activeCustomers: Number(raw.activeCustomers || 0),
    lowStock: Number(raw.lowStock || 0),
    marginPct: typeof raw.marginPct === "number" ? raw.marginPct : null,
  };
}

async function loadVehicleDetail() {
  if (
    !https(process.env.SUPABASE_URL) ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  )
    return null;
  const q = async (path: string): Promise<any[]> => {
    try {
      const r = await sb(path);
      const j = r.ok ? await r.json() : [];
      return Array.isArray(j) ? j : [];
    } catch {
      return [];
    }
  };
  const [orders, products, customers, activity] = await Promise.all([
    q(
      "vehicle_orders?select=id,ordered_at,amount,status,customer_id,vehicle_customers(name),vehicle_products(margin_pct)&order=ordered_at.desc&limit=1000",
    ),
    q("vehicle_products?select=sku,name,stock,low_stock_at&order=name"),
    q("vehicle_customers?select=*"),
    q("vehicle_activity_log?order=created_at.desc&limit=100"),
  ]);
  const ORG = "Vehicles Division";
  const yearAgo = Date.now() - 365 * 86400000;

  const perCustomer = new Map<
    string,
    { n: number; ltv: number; last: number }
  >();
  let paidTotal = 0;
  let marginTotal = 0;
  for (const o of orders) {
    const id = String(o.customer_id ?? "");
    const c = perCustomer.get(id) ?? { n: 0, ltv: 0, last: 0 };
    c.n += 1;
    const amount = Number(o.amount || 0);
    if (o.status === "Paid") {
      c.ltv += amount;
      paidTotal += amount;
      marginTotal +=
        (amount * Number(o.vehicle_products?.margin_pct || 0)) / 100;
    }
    c.last = Math.max(c.last, new Date(o.ordered_at).getTime() || 0);
    perCustomer.set(id, c);
  }

  const lowItems = products.filter(
    (p) => Number(p.stock) < Number(p.low_stock_at ?? 0),
  );
  const customerRows = customers.map((c) => {
    const st = perCustomer.get(String(c.id)) ?? { n: 0, ltv: 0, last: 0 };
    return {
      name: String(c.name ?? "—"),
      email: String(c.email ?? c.phone ?? "—"),
      organization: ORG,
      orders: st.n,
      lifetimeValue: peso(st.ltv),
      status: st.last >= yearAgo ? "Active" : "Inactive",
    };
  });

  return {
    orders: orders.slice(0, 200).map((o) => ({
      id: String(o.id),
      customer: String(o.vehicle_customers?.name ?? "—"),
      organization: ORG,
      date: day(o.ordered_at),
      amount: peso(Number(o.amount || 0)),
      status: String(o.status ?? "Pending"),
    })),
    inventory: lowItems.map((p) => ({
      sku: String(p.sku),
      item: String(p.name),
      organization: ORG,
      department: "Vehicles",
      stock: Number(p.stock),
      reorder: Number(p.low_stock_at ?? 0),
      status: Number(p.stock) === 0 ? "Critical" : "Low stock",
    })),
    customers: customerRows,
    activities: activity.map((a) => ({
      action:
        String(a.action ?? "").replace(/[_-]+/g, " ") +
        (a.detail ? ` · ${a.detail}` : ""),
      user: String(a.actor ?? "System"),
      target: String(a.entity_id ?? a.entity ?? ""),
      time: day(a.created_at),
      type: a.entity === "inventory" ? "Inventory" : "Sales",
    })),
    activeCustomers: customerRows.filter((c) => c.status === "Active").length,
    lowStock: lowItems.length,
    marginPct: paidTotal > 0 ? (marginTotal / paidTotal) * 100 : null,
  };
}

const ORG_BY_DEPT: Record<string, string> = {
  vehicle: "Vehicles Division",
  musical: "Instruments Division",
  appliance: "Appliances Division",
};
async function loadAdmins() {
  try {
    await connectDB();
    const rows = await adminModel
      .find({})
      .select("fullName email dept status createdAt")
      .sort({ createdAt: 1 })
      .lean();
    return rows.map((a: any) => ({
      id: String(a._id),
      name: String(a.fullName ?? ""),
      email: String(a.email ?? ""),
      organization: ORG_BY_DEPT[a.dept] ?? "All Divisions",
      department:
        a.dept === "super" || a.dept === "none" ? "Operations" : "Sales",
      role: a.dept === "super" ? "Super Admin" : "Organization Admin",
      status: a.status === "verified" ? "Active" : "Invited",
      lastActive: day(a.createdAt),
    }));
  } catch {
    return [];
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
  const [appliance, vehicle, musical, vehicleDetail, admins] =
    await Promise.all([
      load(SOURCES.appliance),
      loadVehicle(),
      load(SOURCES.musical, process.env.MUSICAL_API_TOKEN),
      loadVehicleDetail(),
      loadAdmins(),
    ]);
  const { detail: musicalDetail, ...musicalSummary } = musical ?? {};
  return NextResponse.json({
    appliance: summarize(appliance),
    vehicle,
    musical: musical ? musicalSummary : null,
    musicalDetail: musical
      ? {
          ...musicalDetail,
          activeCustomers: Number(musicalSummary.activeCustomers || 0),
          lowStock: Number(musicalSummary.lowStockAlerts || 0),
          marginPct:
            typeof musicalSummary.grossProfitMargin === "number"
              ? musicalSummary.grossProfitMargin
              : null,
        }
      : null,
    vehicleDetail,
    applianceDetail: applianceDetail(appliance),
    admins,
  });
}
