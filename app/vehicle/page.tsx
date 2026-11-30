"use client";
import { useEffect, useState, type ReactNode } from "react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  CarFront,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Moon,
  Settings as SettingsIcon,
  Sun,
  Users,
} from "lucide-react";

const peso = (n: number) => "₱" + Number(n || 0).toLocaleString("en-PH");
const day = (v?: string) => (v ? String(v).slice(0, 10) : "-");
const STATUS = ["Paid", "Processing", "Pending", "Cancelled"];

const LABEL: Record<string, string> = {
  Paid: "Delivered",
  Processing: "Approved",
};
const financed = (m: string) =>
  m === "Bank Financing" || m === "In-house Installment";
const NAV = [
  ["Overview", LayoutDashboard],
  ["Inventory", CarFront],
  ["Orders", ClipboardList],
  ["Customers", Users],
  ["Staff", Users],
  ["Activity Log", Activity],
  ["Settings", SettingsIcon],
] as const;
const THEME = {
  light: {
    "--bg": "#f7f8fc",
    "--sf": "#fff",
    "--tx": "#282b3c",
    "--mu": "#858b9e",
    "--bd": "#e9ebf2",
    "--soft": "#f0efff",
  },
  dark: {
    "--bg": "#141621",
    "--sf": "#1e2130",
    "--tx": "#ececf7",
    "--mu": "#a0a4bc",
    "--bd": "#303344",
    "--soft": "#2f2d4d",
  },
};

function useApi(path: string, tick = 0) {
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let on = true;
    setD(null);
    setErr(false);
    fetch(`/api/v1/vehicle/${path}`)
      .then((r) => {
        if (r.status === 401 || r.status === 403) {
          location.href = "/";
          throw 0;
        }
        return r.json();
      })
      .then((j) => on && setD(j))
      .catch(() => on && setErr(true));
    return () => {
      on = false;
    };
  }, [path, tick]);
  return { d, err };
}

const Card = ({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) => (
  <div
    className={`mb-5 overflow-auto rounded-[10px] border border-[var(--bd)] bg-[var(--sf)] p-[18px] ${className}`}
  >
    {children}
  </div>
);
const Pill = ({ t }: { t: string }) => {
  const g = ["Paid", "VIP", "In Stock", "Approved"],
    a = ["Pending", "low", "Reserved", "Under review"],
    r = ["Cancelled", "out", "Declined"];
  const c = g.includes(t)
    ? "bg-[#d8f5ea] text-[#158365]"
    : a.includes(t)
      ? "bg-[#fff1d6] text-[#9a6700]"
      : r.includes(t)
        ? "bg-[#fde2e2] text-[#b42318]"
        : "bg-[var(--soft)] text-[#4f46e5]";
  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] ${c}`}>
      {LABEL[t] ?? t}
    </span>
  );
};
function Table({
  cols,
  rows,
  empty = "No data yet.",
}: {
  cols: [string, (r: any) => ReactNode][];
  rows: any[];
  empty?: string;
}) {
  return (
    <Card>
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr>
            {cols.map(([h]) => (
              <th
                key={h}
                className="border-b border-[var(--bd)] p-2.5 text-left text-[11px] font-medium text-[var(--mu)]"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {cols.map(([h, f]) => (
                <td key={h} className="border-b border-[var(--bd)] p-2.5">
                  {f(r)}
                </td>
              ))}
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td className="p-2.5 text-[var(--mu)]">{empty}</td>
            </tr>
          )}
        </tbody>
      </table>
    </Card>
  );
}
const Loading = ({ err }: { err: boolean }) => (
  <Card>{err ? "Could not load this page." : "Loading..."}</Card>
);

function Overview() {
  const { d: s, err } = useApi("summary");
  const { d: o } = useApi("orders");
  if (!s || s.message) return <Loading err={err || !!s?.message} />;
  const orders: any[] = Array.isArray(o) ? o : [];
  const sum = (k: string) => orders.reduce((a, x) => a + Number(x[k] || 0), 0);
  const fin = orders.length
    ? Math.round(
        (orders.filter((x) => financed(x.payment_method)).length /
          orders.length) *
          100,
      )
    : 0;
  const byCat: Record<string, number> = {};
  orders
    .filter((x) => x.status === "Paid")
    .forEach((x) => {
      const c = x.vehicle_products?.category ?? "Other";
      byCat[c] = (byCat[c] || 0) + Number(x.amount);
    });
  const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  const kpi = (l: string, v: ReactNode) => (
    <Card key={l} className="!mb-0">
      <small className="text-[var(--mu)]">{l}</small>
      <b className="mt-1.5 block text-2xl">{v}</b>
    </Card>
  );
  const data = (s.monthly || []).map((m: any) => ({
    month: m.month,
    sales: Number(m.grossSales),
  }));
  return (
    <>
      <div className="mb-5 grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-4">
        {kpi("Gross sales", peso(s.grossSales))}
        {kpi("Completed orders", s.completedOrders)}
        {kpi("Active customers", s.activeCustomers)}
        {kpi("Gross margin", `${s.grossProfitMargin ?? 0}%`)}
        {kpi("Low stock alerts", s.lowStockAlerts)}
        {kpi("Test drives", sum("test_drives"))}
        {kpi("Walk-ins", sum("walk_ins"))}
        {kpi("Financed orders", `${fin}%`)}
      </div>
      <Card>
        <h3 className="mb-3 font-semibold">Monthly revenue</h3>
        <div className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis
                tickFormatter={(v) => `${v / 1e6}M`}
                tick={{ fontSize: 11 }}
              />
              <Tooltip formatter={(v) => peso(Number(v))} />
              <Bar dataKey="sales" fill="#6366f1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Table
          cols={[
            ["Top products", (p) => p.productName],
            ["Orders", (p) => p.orders],
            ["Gross sales", (p) => peso(p.grossSales)],
          ]}
          rows={(s.products || []).slice(0, 6)}
        />
        <Table
          cols={[
            ["Sales by category", (c) => c[0]],
            ["Revenue", (c) => peso(c[1])],
          ]}
          rows={cats}
        />
      </div>
    </>
  );
}
function Orders() {
  const [tick, setTick] = useState(0);
  const [f, setF] = useState("");
  const { d, err } = useApi("orders", tick);
  if (!Array.isArray(d)) return <Loading err={err} />;
  const setStatus = async (id: string, status: string) => {
    const r = await fetch("/api/v1/vehicle/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    })
      .then((x) => x.json())
      .catch(() => null);
    if (!r?.success) alert("Could not update (not enough stock?)");
    setTick((t) => t + 1);
  };
  const sel = "rounded-md border border-[var(--bd)] bg-[var(--sf)] px-2 py-1";
  return (
    <>
      <select
        value={f}
        onChange={(e) => setF(e.target.value)}
        className={`mb-3.5 ${sel}`}
      >
        <option value="">All statuses</option>
        {STATUS.map((s) => (
          <option key={s} value={s}>
            {LABEL[s] ?? s}
          </option>
        ))}
      </select>
      <Table
        rows={d.filter((o) => !f || o.status === f)}
        cols={[
          ["Order", (o) => o.id],
          ["Date", (o) => day(o.ordered_at)],
          ["Customer", (o) => o.vehicle_customers?.name],
          ["Vehicle", (o) => o.vehicle_products?.name],
          ["Amount", (o) => peso(o.amount)],
          [
            "Payment",
            (o) => (financed(o.payment_method) ? "Financed" : "Cash"),
          ],
          [
            "Financing",
            (o) =>
              o.financing_status && o.financing_status !== "Not applicable" ? (
                <Pill t={o.financing_status} />
              ) : (
                "-"
              ),
          ],
          ["City", (o) => o.city ?? "-"],
          ["Sales rep", (o) => o.vehicle_staff?.name ?? "-"],
          [
            "Status",
            (o) => (
              <select
                value={o.status}
                onChange={(e) => setStatus(o.id, e.target.value)}
                className={sel}
              >
                {STATUS.map((s) => (
                  <option key={s} value={s}>
                    {LABEL[s] ?? s}
                  </option>
                ))}
              </select>
            ),
          ],
        ]}
      />
    </>
  );
}
function Inventory() {
  const [f, setF] = useState("");
  const { d, err } = useApi("inventory");
  if (!Array.isArray(d)) return <Loading err={err} />;
  return (
    <>
      <select
        value={f}
        onChange={(e) => setF(e.target.value)}
        className="mb-3.5 rounded-md border border-[var(--bd)] bg-[var(--sf)] px-2 py-1.5"
      >
        <option value="">All statuses</option>
        {["In Stock", "Reserved", "Sold", "Incoming"].map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <Table
        rows={d.filter((u) => !f || u.status === f)}
        cols={[
          ["Stock ID", (u) => u.id],
          ["Model", (u) => u.model],
          ["Category", (u) => u.category],
          ["Color", (u) => u.color],
          ["Year", (u) => u.model_year ?? "-"],
          ["Price", (u) => peso(u.price)],
          ["Status", (u) => <Pill t={u.status} />],
          ["Days on lot", (u) => u.days_in_stock],
        ]}
      />
    </>
  );
}
function SettingsPage() {
  const [tick, setTick] = useState(0);
  const { d, err } = useApi("settings", tick);
  if (!Array.isArray(d)) return <Loading err={err} />;
  const get = (k: string) => d.find((r: any) => r.key === k)?.value;
  const n = get("notifications") || {};
  const save = async (key: string, value: unknown) => {
    await fetch("/api/v1/vehicle/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value }),
    });
    setTick((t) => t + 1);
  };
  return (
    <>
      <Card>
        <h3 className="mb-2 font-semibold">Store</h3>
        <p>
          {get("store_name")} · {get("store_location")} · {get("currency")}
        </p>
      </Card>
      <Card>
        <h3 className="mb-2 font-semibold">Notifications</h3>
        {Object.keys(n).map((k) => (
          <label
            key={k}
            className="flex items-center justify-between border-b border-[var(--bd)] py-2.5 capitalize"
          >
            <span>{k.replace(/([A-Z])/g, " $1")}</span>
            <input
              type="checkbox"
              checked={!!n[k]}
              onChange={(e) =>
                save("notifications", { ...n, [k]: e.target.checked })
              }
            />
          </label>
        ))}
      </Card>
    </>
  );
}
const List = ({
  path,
  cols,
}: {
  path: string;
  cols: [string, (r: any) => ReactNode][];
}) => {
  const { d, err } = useApi(path);
  return Array.isArray(d) ? (
    <Table cols={cols} rows={d} />
  ) : (
    <Loading err={err} />
  );
};
const VIEWS: Record<string, () => ReactNode> = {
  Overview: () => <Overview />,
  Orders: () => <Orders />,
  Inventory: () => <Inventory />,
  Customers: () => (
    <List
      path="customers"
      cols={[
        ["Customer", (c) => c.name],
        ["City", (c) => c.city],
        ["Phone", (c) => c.phone],
        ["Paid orders", (c) => c.paid_orders],
        ["Total spend", (c) => peso(c.total_spend)],
        ["Segment", (c) => <Pill t={c.segment} />],
      ]}
    />
  ),
  Staff: () => (
    <List
      path="staff"
      cols={[
        ["Name", (s) => s.name],
        ["Role", (s) => s.role],
        ["Email", (s) => s.email],
        ["Units sold", (s) => s.units_sold],
        ["Test drives", (s) => s.test_drives],
        ["Gross sales", (s) => peso(s.gross_sales)],
      ]}
    />
  ),
  "Activity Log": () => (
    <List
      path="activity"
      cols={[
        ["When", (a) => day(a.created_at)],
        ["Who", (a) => a.actor],
        ["Action", (a) => a.action],
        ["Item", (a) => a.entity_id || a.entity],
        ["Detail", (a) => a.detail],
      ]}
    />
  ),
  Settings: () => <SettingsPage />,
};

export default function VehiclePage() {
  const [page, setPage] = useState("Overview");
  const [dark, setDark] = useState(false);
  const [who, setWho] = useState("");
  useEffect(() => {
    fetch("/api/v1/auth/me")
      .then((r) => r.json())
      .then((j) => j.success && setWho(j.fullName || j.email))
      .catch(() => {});
  }, []);
  const logout = async () => {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    location.href = "/";
  };
  return (
    <div
      style={THEME[dark ? "dark" : "light"] as React.CSSProperties}
      className="min-h-screen bg-[var(--bg)] text-[13px] text-[var(--tx)]"
    >
      <aside className="fixed inset-y-0 left-0 hidden w-56 border-r border-[var(--bd)] bg-[var(--sf)] px-4 md:block">
        <div className="flex h-[76px] items-center gap-2 text-[19px] font-extrabold">
          <span className="flex gap-[3px]">
            <i className="h-5 w-[7px] -skew-y-12 rounded-sm bg-[#6366f1]" />
            <i className="h-7 w-[7px] -skew-y-12 rounded-sm bg-[#4541ca]" />
            <i className="h-6 w-[7px] -skew-y-12 rounded-sm bg-[#a4a1fa]" />
          </span>
          <span>
            SZKC{" "}
            <small className="block text-[9px] tracking-widest text-[var(--mu)]">
              VEHICLES
            </small>
          </span>
        </div>
        {NAV.map(([n, Icon]) => (
          <button
            key={n}
            onClick={() => setPage(n)}
            className={`mb-1 flex w-full items-center gap-3 rounded-[7px] px-3 py-2.5 text-left ${page === n ? "bg-[var(--soft)] font-semibold text-[#4f46e5]" : "text-[var(--mu)] hover:bg-[var(--bg)]"}`}
          >
            <Icon size={16} />
            {n}
          </button>
        ))}
      </aside>
      <div className="md:ml-56">
        <header className="flex h-[72px] items-center justify-between border-b border-[var(--bd)] bg-[var(--sf)] px-8">
          <h1 className="text-[22px] font-semibold tracking-tight">{page}</h1>
          <div className="flex items-center gap-3 text-[var(--mu)]">
            <span>{who}</span>
            <button
              onClick={() => setDark(!dark)}
              className="rounded-md border border-[var(--bd)] p-2"
            >
              {dark ? <Sun size={14} /> : <Moon size={14} />}
            </button>
            <button
              onClick={logout}
              className="flex items-center gap-1.5 rounded-md border border-[var(--bd)] px-3 py-1.5"
            >
              <LogOut size={14} />
              Log out
            </button>
          </div>
        </header>
        <main className="px-8 py-7">{VIEWS[page]()}</main>
      </div>
    </div>
  );
}
