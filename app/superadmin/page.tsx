"use client";
import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import { useTheme } from "next-themes";
import {
  PERIODS,
  bucketsFor,
  percentChange,
  prettyDay,
  sumRange,
  windowFor,
  type DailySeries,
  type DivisionSeries,
  type PeriodName,
  type Sum,
} from "@/lib/period";

type DashboardSection =
  | "Overview"
  | "Organizations"
  | "Sales & Orders"
  | "Inventory"
  | "Customers"
  | "Staff & Roles"
  | "Reports"
  | "Activity Log"
  | "Settings"
  | "Design System";

type OrganizationName =
  | "All Organizations"
  | "Appliances Division"
  | "Instruments Division"
  | "Vehicles Division";
type Department =
  | "Operations"
  | "Sales"
  | "Finance"
  | "Warehouse"
  | "Human Resources"
  | "Engineering"
  | "Procurement";
type StaffRole =
  | "Super Admin"
  | "Organization Admin"
  | "Manager"
  | "Staff"
  | "Viewer";
type StaffStatus = "Active" | "Invited" | "Suspended";

type StaffMember = {
  id: string;
  name: string;
  email: string;
  organization:
    | Exclude<OrganizationName, "All Organizations">
    | "All Divisions";
  department: Department;
  role: StaffRole;
  status: StaffStatus;
  lastActive: string;
};

type SearchItem = {
  title: string;
  type: string;
  section: DashboardSection;
  organization?: Exclude<OrganizationName, "All Organizations">;
};

type MetricDefinition = {
  label: string;
  icon: string;
  chart: string;
  values: number[];
};

type Metric = MetricDefinition & {
  value: string;
  change: string;
  positive: boolean;
  data: number[];
  hasData: boolean;
  caption: string;
  trend: number[];
};

const metricDefinitions: MetricDefinition[] = [
  {
    label: "Total Revenue",
    icon: "◉",
    chart: "var(--chart-1)",
    values: [4, 5, 3, 6, 4, 7, 5, 6, 4, 7, 5, 6],
  },
  {
    label: "Completed Orders",
    icon: "▣",
    chart: "var(--chart-2)",
    values: [3, 5, 4, 6, 5, 7, 4, 5, 6, 4, 7, 6],
  },
  {
    label: "Active Customers",
    icon: "♙",
    chart: "var(--chart-3)",
    values: [4, 3, 5, 4, 6, 5, 7, 4, 5, 6, 5, 7],
  },
  {
    label: "Average Order Value",
    icon: "▤",
    chart: "var(--chart-1)",
    values: [3, 4, 3, 5, 4, 6, 5, 4, 6, 5, 7, 6],
  },
  {
    label: "Gross Profit Margin",
    icon: "▥",
    chart: "var(--chart-2)",
    values: [4, 4, 5, 4, 6, 5, 6, 4, 5, 7, 6, 7],
  },
  {
    label: "Low-stock Alerts",
    icon: "△",
    chart: "var(--destructive)",
    values: [3, 4, 3, 5, 4, 6, 5, 7, 5, 7, 6, 8],
  },
];

const organizationOptions: OrganizationName[] = [
  "All Organizations",
  "Appliances Division",
  "Instruments Division",
  "Vehicles Division",
];
const periodOptions: PeriodName[] = PERIODS;
const departments: Department[] = [
  "Operations",
  "Sales",
  "Finance",
  "Warehouse",
  "Human Resources",
  "Engineering",
  "Procurement",
];
const roles: StaffRole[] = [
  "Super Admin",
  "Organization Admin",
  "Manager",
  "Staff",
  "Viewer",
];

const navigation: { label: DashboardSection; icon: string; badge?: string }[] =
  [
    { label: "Overview", icon: "▦" },
    { label: "Organizations", icon: "▧" },
    { label: "Sales & Orders", icon: "⌑" },
    { label: "Inventory", icon: "◈" },
    { label: "Customers", icon: "♙" },
    { label: "Staff & Roles", icon: "♧" },
    { label: "Reports", icon: "▤" },
    { label: "Activity Log", icon: "◷" },
    { label: "Settings", icon: "⚙" },
  ];

const initialStaff: StaffMember[] = [];

type OrderRow = {
  id: string;
  customer: string;
  organization: string;
  date: string;
  amount: string;
  status: string;
};
type InventoryRow = {
  sku: string;
  item: string;
  organization: string;
  department: string;
  stock: number;
  reorder: number;
  status: string;
};
type CustomerRow = {
  name: string;
  email: string;
  organization: string;
  orders: number;
  lifetimeValue: string;
  status: string;
};
type ActivityRow = {
  action: string;
  user: string;
  target: string;
  time: string;
  type: string;
};
type DivisionDetail = {
  orders: OrderRow[];
  inventory: InventoryRow[];
  customers: CustomerRow[];
  activities: ActivityRow[];
  activeCustomers: number;
  lowStock: number;
  marginPct: number | null;
};

const searchItems: SearchItem[] = [];

const formatCurrency = (value: number): string =>
  `₱${value.toLocaleString("en-PH")}`;

const statusStyle = (status: string): string => {
  if (status === "Active" || status === "Paid")
    return "bg-chart-2/10 text-chart-2";
  if (
    status === "Invited" ||
    status === "Pending" ||
    status === "Processing" ||
    status === "Review" ||
    status === "Low stock"
  )
    return "bg-chart-3/10 text-chart-3";
  if (status === "Suspended" || status === "Critical")
    return "bg-destructive/10 text-destructive";
  return "bg-muted text-muted-foreground";
};

type MonthlyRow = { month: string; grossSales: number; orders: number };
type Summary = {
  products?: {
    productId: string;
    productName?: string;
    model?: string;
    unitsSold?: number;
    completedOrders?: number;
    grossSales: number;
  }[];
  monthly?: MonthlyRow[];
  grossSales?: number;
  completedOrders?: number;
  unitsSold?: number;
  branchId?: string;
  currency?: string;
  start?: string;
  end?: string;
};
type DivisionKey = "appliance" | "musical" | "vehicle";

const NO_DATA = "No data";
const divisionKeys: DivisionKey[] = ["appliance", "musical", "vehicle"];
const divisionMeta = {
  appliance: {
    name: "Appliances Division",
    label: "Appliances",
    code: "SZKC-APL",
    color: "var(--chart-2)",
  },
  musical: {
    name: "Instruments Division",
    label: "Instruments",
    code: "SZKC-INS",
    color: "var(--chart-3)",
  },
  vehicle: {
    name: "Vehicles Division",
    label: "Vehicles",
    code: "SZKC-VEH",
    color: "var(--chart-1)",
  },
} as const;

const NoData: React.FC<{ title: string; note: string }> = ({ title, note }) => (
  <section className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
    <h2 className="text-sm font-semibold">{title}</h2>
    <p className="mt-2 text-sm font-medium text-muted-foreground">{NO_DATA}</p>
    <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
      {note}
    </p>
  </section>
);

const STATS_CACHE_KEY = "szkc.superadmin.stats.v1";

const Skeleton: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div
    aria-hidden="true"
    className={`animate-pulse rounded-xl border border-border bg-muted/60 ${className}`}
  />
);

const MetricCard: React.FC<{ metric: Metric }> = ({ metric }) => (
  <article className="min-w-0 rounded-xl border border-border bg-card p-3 shadow-sm sm:p-4">
    <div className="flex items-start justify-between gap-2">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-sm font-semibold text-primary sm:h-9 sm:w-9">
        {metric.icon}
      </div>
      {metric.hasData && (
        <span className="whitespace-nowrap rounded-full bg-chart-2/10 px-1.5 py-1 text-[10px] font-semibold text-chart-2 sm:px-2 sm:text-[11px]">
          Live
        </span>
      )}
    </div>
    <p className="mt-3 truncate text-[11px] text-muted-foreground sm:text-xs">
      {metric.label}
    </p>
    <p
      className={`mt-1 truncate tracking-tight ${metric.hasData ? "text-lg font-semibold text-card-foreground sm:text-xl" : "text-sm font-medium text-muted-foreground sm:text-base"}`}
    >
      {metric.value}
    </p>
    {metric.change && (
      <p
        className={`mt-0.5 text-[10px] font-medium ${metric.positive ? "text-chart-2" : "text-destructive"}`}
      >
        {metric.positive ? "▲" : "▼"} {metric.change.replace(/^[+−]/, "")}
        <span className="font-normal text-muted-foreground">
          {" "}
          vs previous period
        </span>
      </p>
    )}
    {metric.trend.length > 1 && (
      <div className="mt-2 h-8 w-full" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={metric.trend.map((value, index) => ({ index, value }))}
          >
            <Line
              type="monotone"
              dataKey="value"
              stroke={metric.chart}
              strokeWidth={1.8}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    )}
    <p className="mt-3 text-[10px] text-muted-foreground">{metric.caption}</p>
  </article>
);

type ChartSeries = {
  key: string;
  label: string;
  color: string;
  partial?: boolean;
};
type MonthlyChartRow = Record<string, string | number | undefined>;

const RevenueChart: React.FC<{
  data: { name: string; value: number }[];
  monthly: MonthlyChartRow[];
  series: ChartSeries[];
  height: string;
}> = ({ data, monthly, series, height }) => {
  const byMonth = monthly.length > 0;
  return (
    <div className={`w-full ${height}`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={byMonth ? monthly : data}
          margin={{ top: 8, right: 4, bottom: 0, left: -18 }}
        >
          <defs>
            {series.map((item) => (
              <linearGradient
                key={item.key}
                id={`${item.key}Fill`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={item.color} stopOpacity={0.13} />
                <stop offset="100%" stopColor={item.color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid
            vertical={false}
            stroke="var(--border)"
            strokeDasharray="3 3"
          />
          <XAxis
            dataKey={byMonth ? "month" : "name"}
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 9 }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tickFormatter={(value: number) =>
              `₱${value >= 10 ? Math.round(value) : Number(value.toFixed(1))}M`
            }
            tick={{ fill: "var(--muted-foreground)", fontSize: 9 }}
          />
          {byMonth ? (
            series.flatMap((item) => [
              <Area
                key={item.key}
                type="monotone"
                dataKey={item.key}
                stroke={item.color}
                strokeWidth={1.8}
                fill={`url(#${item.key}Fill)`}
                connectNulls
              />,
              ...(item.partial
                ? [
                    <Area
                      key={`${item.key}__mtd`}
                      type="monotone"
                      dataKey={`${item.key}__mtd`}
                      stroke={item.color}
                      strokeWidth={1.8}
                      strokeDasharray="4 3"
                      fill="none"
                      connectNulls
                      legendType="none"
                    />,
                  ]
                : []),
            ])
          ) : (
            <Area
              type="monotone"
              dataKey="value"
              stroke="var(--chart-2)"
              strokeWidth={1.8}
              fill="var(--chart-2)"
              fillOpacity={0.1}
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

const Graph: React.FC<{
  data: { name: string; value: number }[];
  monthly: MonthlyChartRow[];
  series: ChartSeries[];
  note: string;
  subtitle?: string;
}> = ({ data, monthly, series, note, subtitle = "Monthly gross sales" }) => (
  <article className="min-w-0 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5">
    <div className="mb-3">
      <h2 className="text-sm font-semibold">
        {monthly.length > 0 ? "Revenue over time" : "Top products"}
      </h2>
      <p className="mt-1 text-[10px] text-muted-foreground">
        {monthly.length > 0
          ? `${subtitle} (₱M)`
          : "Gross sales (₱M) from live division data"}
      </p>
    </div>
    <RevenueChart
      data={data}
      monthly={monthly}
      series={series}
      height="h-56 sm:h-64"
    />
    {monthly.length > 0 && (
      <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-2 text-[10px] text-muted-foreground">
        {series.map((item) => (
          <span key={item.key} className="flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            {item.label}
          </span>
        ))}
      </div>
    )}
    {note && (
      <p className="mt-2 text-center text-[10px] text-muted-foreground">
        {note}
      </p>
    )}
  </article>
);

const Page: React.FC = () => {
  const [organization, setOrganization] =
    useState<OrganizationName>("All Organizations");
  const [period, setPeriod] = useState<PeriodName>("All time");
  const [activeSection, setActiveSection] =
    useState<DashboardSection>("Overview");
  const [search, setSearch] = useState("");
  const { theme, setTheme } = useTheme();
  const [searchOpen, setSearchOpen] = useState(false);
  const [organizationOpen, setOrganizationOpen] = useState(false);
  const [periodOpen, setPeriodOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [reportsOpen, setReportsOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [me, setMe] = useState<{ fullName?: string; email?: string } | null>(
    null,
  );
  const [divisions, setDivisions] = useState<
    Partial<Record<DivisionKey, Summary | null>> & {
      vehicleDetail?: DivisionDetail | null;
      applianceDetail?: DivisionDetail | null;
      musicalDetail?: DivisionDetail | null;
      daily?: Partial<Record<DivisionKey, DailySeries | null>>;
      today?: string;
      admins?: StaffMember[];
    }
  >({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(0);
  // Placeholder only; replaced with the real date after mount (see effect below).
  const [fallbackToday, setFallbackToday] = useState("1970-01-01");
  const [staff, setStaff] = useState<StaffMember[]>(initialStaff);
  const [departmentFilter, setDepartmentFilter] = useState<
    "All departments" | Department
  >("All departments");
  const [staffStatusFilter, setStaffStatusFilter] = useState<
    "All statuses" | StaffStatus
  >("All statuses");
  const [settings, setSettings] = useState({
    dailyDigest: true,
    lowStockAlerts: true,
    securityAlerts: true,
    weeklyReport: false,
  });

  useEffect(() => {
    setFallbackToday(
      new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10),
    );
    // show the last numbers instantly, then refresh them in the background
    let hadCache = false;
    try {
      const raw = sessionStorage.getItem(STATS_CACHE_KEY);
      if (raw) {
        const cached = JSON.parse(raw) as { at: number; data: typeof divisions };
        setDivisions(cached.data);
        setUpdatedAt(cached.at);
        setLoading(false);
        hadCache = true;
      }
    } catch {}
    setRefreshing(true);
    fetch("/api/v1/superadmin/stats")
      .then((res) => res.json())
      .then((data) => {
        if (data?.today) {
          setDivisions(data);
          setUpdatedAt(Date.now());
          setNowMs(Date.now());
          try {
            sessionStorage.setItem(
              STATS_CACHE_KEY,
              JSON.stringify({ at: Date.now(), data }),
            );
          } catch {}
        } else if (!hadCache) setDivisions({});
      })
      .catch(() => {
        if (!hadCache) setDivisions({});
      })
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
    fetch("/api/v1/auth/me")
      .then((res) => res.json())
      .then((data) => data.success && setMe(data))
      .catch(() => setMe(null));
  }, []);
  const detailParts = (
    [
      ["vehicle", divisions.vehicleDetail],
      ["appliance", divisions.applianceDetail],
      ["musical", divisions.musicalDetail],
    ] as const
  ).flatMap(([key, d]) => (d ? [{ key, ...divisionMeta[key], d }] : []));
  const byRecent = <T,>(rows: T[], pick: (row: T) => string) =>
    rows.slice().sort((a, b) => pick(b).localeCompare(pick(a)));
  const orders = byRecent(
    detailParts.flatMap((p) => p.d.orders),
    (row) => row.date,
  );
  const inventory = detailParts.flatMap((p) => p.d.inventory);
  const customers = detailParts.flatMap((p) => p.d.customers);
  const activities = byRecent(
    detailParts.flatMap((p) => p.d.activities),
    (row) => row.time,
  );
  const admins = divisions.admins;
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (admins) setStaff(admins);
  }, [admins]);
  const router = useRouter();
  const logout = async () => {
    try {
      sessionStorage.removeItem(STATS_CACHE_KEY);
    } catch {}
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.replace("/");
    router.refresh();
  };
  const updatedLabel = (() => {
    if (!updatedAt) return "";
    const minutes = nowMs ? Math.floor((nowMs - updatedAt) / 60000) : 0;
    return minutes < 1 ? "just now" : `${minutes} min ago`;
  })();
  const displayName = me?.fullName || me?.email || "Admin";
  const firstName = me?.fullName ? me.fullName.split(" ")[0] : displayName;

  const query = search.trim().toLowerCase();

  const liveList = divisionKeys.flatMap((key) => {
    const data = divisions[key];
    return data?.products?.length ? [{ key, ...divisionMeta[key], data }] : [];
  });
  const selectedLive =
    organization === "All Organizations"
      ? liveList
      : liveList.filter((item) => item.name === organization);
  const isDataExist = selectedLive.length > 0;
  const salesData = selectedLive
    .flatMap((item) =>
      (item.data.products ?? []).map((product) => ({
        name: product.productName
          ? product.productName.length > 26
            ? `${product.productName.slice(0, 25)}…`
            : product.productName
          : product.productId,
        value: Number((product.grossSales / 1_000_000).toFixed(2)),
      })),
    )
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);
  const applianceSummary = selectedLive.find(
    (item) => item.key === "appliance",
  )?.data;
  const applianceTop = (
    selectedLive.find((item) => item.key === "appliance")?.data.products ?? []
  )
    .filter((product) => product.productName)
    .slice()
    .sort((a, b) => b.grossSales - a.grossSales)
    .slice(0, 15);
  const monthlyLive = selectedLive.filter((item) => item.data.monthly?.length);
  const today = divisions.today ?? fallbackToday;
  const seriesOf = (item: (typeof liveList)[number]): DivisionSeries => ({
    monthly: item.data.monthly ?? [],
    daily: divisions.daily?.[item.key] ?? null,
  });
  const firstMonthOf = (item: (typeof liveList)[number]) =>
    (item.data.monthly ?? []).map((row) => row.month).sort()[0] ?? "";
  const earliestMonth = monthlyLive.map(firstMonthOf).sort()[0];
  const win = windowFor(
    period,
    today,
    earliestMonth ? `${earliestMonth}-01` : today,
  );
  const periodReady =
    isDataExist && selectedLive.every((item) => item.data.monthly?.length);
  const sumFor = (items: typeof selectedLive, a: string, b: string): Sum =>
    items.reduce<Sum>(
      (acc, item) => {
        const r = sumRange(seriesOf(item), a, b);
        return {
          sales: acc.sales + r.sales,
          orders: acc.orders + r.orders,
          approx: acc.approx || r.approx,
        };
      },
      { sales: 0, orders: 0, approx: false },
    );
  const cur = sumFor(selectedLive, win.start, win.end);
  const prev =
    win.prevStart && win.prevEnd
      ? sumFor(selectedLive, win.prevStart, win.prevEnd)
      : null;
  const { buckets, daily: dayMode, partialLast } = bucketsFor(win, today);
  const monthlyData: MonthlyChartRow[] = monthlyLive.length
    ? buckets.map((bucket) => ({
        month: bucket.label,
        ...Object.fromEntries(
          monthlyLive.map((item) => [
            item.key,
            bucket.b.slice(0, 7) < firstMonthOf(item)
              ? undefined
              : Number(
                  (
                    sumRange(seriesOf(item), bucket.a, bucket.b).sales /
                    1_000_000
                  ).toFixed(3),
                ),
          ]),
        ),
      }))
    : [];
  if (partialLast && monthlyData.length > 1) {
    const n = monthlyData.length;
    for (const item of monthlyLive) {
      monthlyData[n - 2][`${item.key}__mtd`] = monthlyData[n - 2][item.key];
      monthlyData[n - 1][`${item.key}__mtd`] = monthlyData[n - 1][item.key];
      monthlyData[n - 1][item.key] = undefined;
    }
  }
  const chartSeries: ChartSeries[] = monthlyLive.map((item) => ({
    key: item.key,
    label: item.label,
    color: item.color,
    partial: partialLast,
  }));
  const chartSubtitle = `${dayMode ? "Daily" : "Monthly"} gross sales · ${prettyDay(win.start)} – ${prettyDay(win.end)}${partialLast ? " · dotted = month to date" : ""}`;
  const missingMonthly = selectedLive
    .filter((item) => !item.data.monthly?.length)
    .map((item) => item.label);
  const chartNote =
    monthlyLive.length > 0 && missingMonthly.length > 0
      ? `Monthly data not available yet for: ${missingMonthly.join(", ")}`
      : "";

  const bucketTotals = periodReady
    ? buckets.map((bucket) => sumFor(selectedLive, bucket.a, bucket.b))
    : [];
  const trendFor = (index: number): number[] => {
    if (!periodReady) return [];
    if (index === 0) return bucketTotals.map((t) => t.sales);
    if (index === 1) return bucketTotals.map((t) => t.orders);
    if (index === 3)
      return bucketTotals.map((t) => (t.orders > 0 ? t.sales / t.orders : 0));
    return [];
  };
  const rangeText = `${prettyDay(win.start)} – ${prettyDay(win.end)}${cur.approx ? " · approx." : ""}`;
  const totals = isDataExist
    ? periodReady
      ? {
          revenue: cur.sales,
          orders: Math.round(cur.orders),
          range: rangeText,
        }
      : {
          revenue: selectedLive.reduce(
            (sum, item) => sum + (item.data.grossSales ?? 0),
            0,
          ),
          orders: selectedLive.reduce(
            (sum, item) => sum + (item.data.completedOrders ?? 0),
            0,
          ),
          range:
            selectedLive.length === 1
              ? `${selectedLive[0].data.start ?? ""} to ${selectedLive[0].data.end ?? ""}`
              : `${selectedLive.length} live divisions`,
        }
    : null;
  const curAov = cur.orders > 0 ? cur.sales / cur.orders : 0;
  const prevAov = prev && prev.orders > 0 ? prev.sales / prev.orders : null;
  const changeFor = (index: number): string => {
    if (!periodReady || !prev) return "";
    if (index === 0) return percentChange(cur.sales, prev.sales);
    if (index === 1) return percentChange(cur.orders, prev.orders);
    if (index === 3) return percentChange(curAov, prevAov);
    return "";
  };
  const detailInScope = detailParts.filter(
    (p) => organization === "All Organizations" || p.name === organization,
  );
  const liveValue = (index: number): string | null => {
    if (detailInScope.length) {
      if (index === 2)
        return detailInScope
          .reduce((sum, p) => sum + p.d.activeCustomers, 0)
          .toLocaleString("en-PH");
      if (index === 5)
        return String(detailInScope.reduce((sum, p) => sum + p.d.lowStock, 0));
      if (index === 4) {
        const withMargin = detailInScope.filter((p) => p.d.marginPct !== null);
        const weight = (p: (typeof withMargin)[number]) =>
          divisions[p.key]?.grossSales ?? 0;
        const total = withMargin.reduce((sum, p) => sum + weight(p), 0);
        if (withMargin.length && total > 0)
          return `${(withMargin.reduce((sum, p) => sum + (p.d.marginPct ?? 0) * weight(p), 0) / total).toFixed(1)}%`;
      }
    }
    if (!totals) return null;
    if (index === 0) return formatCurrency(Math.round(totals.revenue));
    if (index === 1) return totals.orders.toLocaleString("en-PH");
    if (index === 3)
      return formatCurrency(
        Math.round(totals.orders > 0 ? totals.revenue / totals.orders : 0),
      );
    return null;
  };
  const metrics: Metric[] = metricDefinitions.map((definition, index) => {
    const live = liveValue(index);
    const change = changeFor(index);
    return {
      ...definition,
      value: live ?? NO_DATA,
      change,
      positive: !change.startsWith("−"),
      data: definition.values,
      hasData: live !== null,
      trend: live !== null ? trendFor(index) : [],
      caption:
        live !== null && totals
          ? [2, 4, 5].includes(index)
            ? `Current${detailInScope.length < selectedLive.length ? ` · ${detailInScope.map((p) => p.label).join(" + ")} only` : ""}`
            : totals.range
          : "Not provided by any API yet",
    };
  });
  const organizations = divisionKeys.map((key) => {
    const meta = divisionMeta[key];
    const live = liveList.find((item) => item.key === key);
    const orgSum =
      live && live.data.monthly?.length
        ? sumRange(seriesOf(live), win.start, win.end)
        : null;
    return {
      name: meta.name,
      code: meta.code,
      users: "—",
      orders: live
        ? (orgSum
            ? Math.round(orgSum.orders)
            : (live.data.completedOrders ?? 0)
          ).toLocaleString("en-PH")
        : NO_DATA,
      units:
        live?.data.unitsSold !== undefined
          ? period === "All time"
            ? live.data.unitsSold.toLocaleString("en-PH")
            : "—"
          : NO_DATA,
      revenue: live
        ? formatCurrency(
            Math.round(orgSum ? orgSum.sales : (live.data.grossSales ?? 0)),
          )
        : NO_DATA,
      status: live ? "Active" : NO_DATA,
    };
  });

  const searchResults = useMemo(() => {
    if (!query) return [];
    return searchItems
      .filter((item) =>
        `${item.title} ${item.type}`.toLowerCase().includes(query),
      )
      .slice(0, 6);
  }, [query]);

  const matchingMetrics = metrics.filter((metric) =>
    metric.label.toLowerCase().includes(query),
  );
  const visibleMetrics =
    !query || activeSection !== "Overview" || !matchingMetrics.length
      ? metrics
      : matchingMetrics;

  const shareSums = selectedLive.map((item) =>
    periodReady
      ? sumRange(seriesOf(item), win.start, win.end).sales
      : (item.data.grossSales ?? 0),
  );
  const shareTotal = shareSums.reduce((sum, value) => sum + value, 0);
  const liveShare = selectedLive.map((item, i) => ({
    name: item.label,
    value:
      shareTotal > 0
        ? Number(((shareSums[i] / shareTotal) * 100).toFixed(1))
        : 0,
    color: item.color,
  }));

  const matchesQuery = (...values: (string | number)[]): boolean =>
    !query ||
    values.some((value) => String(value).toLowerCase().includes(query));

  const visibleOrganizations = organizations.filter(
    (item) =>
      (organization === "All Organizations" || item.name === organization) &&
      matchesQuery(item.name, item.code, item.status),
  );
  const visibleOrders = orders.filter(
    (item) =>
      (organization === "All Organizations" ||
        item.organization === organization) &&
      matchesQuery(item.id, item.customer, item.organization, item.status),
  );
  const applianceLatestOrder = divisions.applianceDetail?.orders[0]?.date;
  const ordersCutoffNote =
    applianceLatestOrder &&
    applianceSummary?.end &&
    applianceLatestOrder < applianceSummary.end
      ? `Appliances orders listed only up to ${applianceLatestOrder}; the summary covers through ${applianceSummary.end}.`
      : "";
  const cancelledOrders = visibleOrders.filter(
    (item) => item.status === "Cancelled",
  ).length;
  const visibleInventory = inventory.filter(
    (item) =>
      (organization === "All Organizations" ||
        item.organization === organization) &&
      matchesQuery(
        item.sku,
        item.item,
        item.organization,
        item.department,
        item.status,
      ),
  );
  const visibleCustomers = customers.filter(
    (item) =>
      (organization === "All Organizations" ||
        item.organization === organization) &&
      matchesQuery(item.name, item.email, item.organization, item.status),
  );
  const visibleStaff = staff.filter(
    (member) =>
      (organization === "All Organizations" ||
        member.organization === organization) &&
      (departmentFilter === "All departments" ||
        member.department === departmentFilter) &&
      (staffStatusFilter === "All statuses" ||
        member.status === staffStatusFilter) &&
      matchesQuery(
        member.name,
        member.email,
        member.organization,
        member.department,
        member.role,
        member.id,
      ),
  );
  const visibleActivities = activities.filter((item) =>
    matchesQuery(item.action, item.user, item.target, item.type),
  );

  const updateStaff = (
    id: string,
    field: "department" | "role",
    value: Department | StaffRole,
  ): void => {
    setStaff((currentStaff) =>
      currentStaff.map((member) =>
        member.id === id
          ? ({ ...member, [field]: value } as StaffMember)
          : member,
      ),
    );
    setNotice("Staff assignment updated in mock data.");
  };

  const selectSearchResult = (result: SearchItem): void => {
    setActiveSection(result.section);
    if (result.organization) setOrganization(result.organization);
    setNotice(`${result.type}: ${result.title}`);
    setSearch(result.title);
    setSearchOpen(false);
  };

  const downloadCsv = (fileName: string, rows: object[]): void => {
    if (!rows.length) {
      setNotice("There is no mock data to export for this view.");
      return;
    }
    const headers = Object.keys(rows[0]);
    const csvRows: unknown[][] = [
      headers,
      ...rows.map((row) =>
        headers.map((header) => Reflect.get(row, header) ?? ""),
      ),
    ];
    const csv = csvRows
      .map((row) =>
        row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","),
      )
      .join("\n");
    const file = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice(`${fileName} downloaded.`);
  };

  const exportCurrentView = (): void => {
    if (activeSection === "Staff & Roles") {
      downloadCsv(
        "szkc-staff-and-roles-mock-data.csv",
        visibleStaff.map(
          ({
            id,
            name,
            email,
            organization: org,
            department,
            role,
            status,
            lastActive,
          }) => ({
            id,
            name,
            email,
            organization: org,
            department,
            role,
            status,
            lastActive,
          }),
        ),
      );
      return;
    }
    if (activeSection === "Organizations") {
      downloadCsv("szkc-organizations-mock-data.csv", visibleOrganizations);
      return;
    }
    if (activeSection === "Sales & Orders") {
      downloadCsv("szkc-orders-mock-data.csv", visibleOrders);
      return;
    }
    if (activeSection === "Inventory") {
      downloadCsv("szkc-inventory-mock-data.csv", visibleInventory);
      return;
    }
    if (activeSection === "Customers") {
      downloadCsv("szkc-customers-mock-data.csv", visibleCustomers);
      return;
    }
    downloadCsv(
      "szkc-dashboard-mock-data.csv",
      metrics.map(({ label, value, change }) => ({
        metric: label,
        value,
        change,
        organization,
        period,
      })),
    );
  };

  const navigateTo = (section: DashboardSection): void => {
    setActiveSection(section);
    setSearch("");
    setSearchOpen(false);
    setNotice("");
  };

  const closeMenus = (): void => {
    setOrganizationOpen(false);
    setPeriodOpen(false);
    setNotificationsOpen(false);
  };

  const sectionDescription: Record<DashboardSection, string> = {
    Overview: `Here's what's happening across ${organization === "All Organizations" ? "SZKC Industry" : organization} today.`,
    Organizations:
      "Manage organization workspaces and review their performance.",
    "Sales & Orders": "Review recent orders across every organization.",
    Inventory: "Monitor stock levels and replenishment needs.",
    Customers: "Review customer accounts and purchasing activity.",
    "Staff & Roles":
      "View organization users and manage department and role assignments.",
    Reports: "Review revenue summaries and export mock reports.",
    "Activity Log": "Review recent administrative and organization events.",
    Settings: "Manage organization-wide preferences for this prototype.",
    "Design System":
      "Preview the shadcn theme tokens used across the dashboard.",
  };

  return (
    <div
      className={`${darkMode ? "dark" : ""} min-h-screen bg-background text-foreground`}
      onClick={closeMenus}
    >
      <div className="flex min-h-screen">
        <aside
          className={`dark hidden shrink-0 flex-col bg-sidebar px-3 py-4 text-sidebar-foreground transition-[width] duration-200 lg:flex ${sidebarCollapsed ? "w-[72px]" : "w-60"}`}
        >
          <div
            className={`flex items-center gap-2.5 pb-7 ${sidebarCollapsed ? "justify-center px-0" : "px-2"}`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
              S
            </div>
            {!sidebarCollapsed && (
              <div>
                <p className="text-sm font-semibold tracking-wide">SZKC</p>
                <p className="text-[9px] tracking-[0.24em] text-sidebar-foreground/60">
                  INDUSTRY
                </p>
              </div>
            )}
          </div>
          {!sidebarCollapsed && (
            <p className="px-3 pb-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-sidebar-foreground/50">
              Workspace
            </p>
          )}
          <nav className="space-y-1" aria-label="Main navigation">
            {navigation.map((item) => (
              <button
                key={item.label}
                type="button"
                title={sidebarCollapsed ? item.label : undefined}
                onClick={(event) => {
                  event.stopPropagation();
                  navigateTo(item.label);
                }}
                className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-left text-xs transition-colors ${activeSection === item.label ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground" : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60"}`}
              >
                <span
                  className="w-4 shrink-0 text-center text-sm"
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                {!sidebarCollapsed && (
                  <>
                    <span className="flex-1">{item.label}</span>
                    {item.label === "Activity Log" && activities.length > 0 && (
                      <span className="rounded-full bg-sidebar-accent px-1.5 py-0.5 text-[9px]">
                        {activities.length}
                      </span>
                    )}
                  </>
                )}
              </button>
            ))}
            <button
              type="button"
              title={sidebarCollapsed ? "Design System" : undefined}
              onClick={() => navigateTo("Design System")}
              className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-left text-xs ${activeSection === "Design System" ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground" : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60"}`}
            >
              <span className="w-4 text-center">☷</span>
              {!sidebarCollapsed && "Design System"}
            </button>
          </nav>
          <div className="mt-auto space-y-3 pt-6">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setSidebarCollapsed(!sidebarCollapsed);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-sidebar-foreground/75 hover:bg-sidebar-accent/60"
              title={sidebarCollapsed ? "Expand sidebar" : undefined}
            >
              <span aria-hidden="true">◧</span>
              {!sidebarCollapsed && "Collapse sidebar"}
            </button>
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={() =>
                  setNotice("Admin support contact: support@szkc.com")
                }
                className="w-full rounded-lg border border-sidebar-border bg-sidebar-accent/50 p-3 text-left"
              >
                <p className="text-xs font-semibold">Need help?</p>
                <p className="mt-1 text-[10px] text-sidebar-foreground/60">
                  Visit admin support
                </p>
              </button>
            )}
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
            <div className="flex h-14 items-center gap-2 px-3 sm:gap-3 sm:px-6 xl:px-8">
              <div
                className="relative flex min-w-0 flex-1 items-center gap-2 text-muted-foreground"
                onClick={(event) => event.stopPropagation()}
              >
                <span className="text-base" aria-hidden="true">
                  ⌕
                </span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setSearchOpen(true);
                  }}
                  onFocus={() => setSearchOpen(true)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") setSearchOpen(false);
                    if (event.key === "Enter" && searchResults[0])
                      selectSearchResult(searchResults[0]);
                  }}
                  placeholder="Search orders, products, customers..."
                  className="h-9 min-w-0 w-full bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground"
                  aria-label="Search dashboard data"
                />
                {searchOpen && query && (
                  <div className="absolute left-0 top-11 z-50 w-[min(22rem,90vw)] overflow-hidden rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg">
                    {searchResults.length ? (
                      searchResults.map((result) => (
                        <button
                          key={result.title}
                          type="button"
                          onClick={() => selectSearchResult(result)}
                          className="flex w-full items-start justify-between gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-accent"
                        >
                          <span className="text-xs font-medium">
                            {result.title}
                          </span>
                          <span className="shrink-0 text-[10px] text-muted-foreground">
                            {result.type}
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="px-3 py-3 text-xs text-muted-foreground">
                        No mock records match “{search}”.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div
                className="relative hidden sm:block"
                onClick={(event) => event.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => {
                    setOrganizationOpen(!organizationOpen);
                    setPeriodOpen(false);
                    setNotificationsOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs hover:bg-accent"
                >
                  <span aria-hidden="true">▣</span>
                  <span className="max-w-36 truncate">{organization}</span>
                  <span className="text-muted-foreground">⌄</span>
                </button>
                {organizationOpen && (
                  <div className="absolute right-0 top-11 z-40 w-52 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg">
                    {organizationOptions.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => {
                          setOrganization(item);
                          setOrganizationOpen(false);
                        }}
                        className={`w-full rounded-lg px-3 py-2 text-left text-xs hover:bg-accent ${organization === item ? "bg-accent font-semibold" : ""}`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div
                className="relative hidden md:block"
                onClick={(event) => event.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => {
                    setPeriodOpen(!periodOpen);
                    setOrganizationOpen(false);
                    setNotificationsOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs hover:bg-accent"
                >
                  <span aria-hidden="true">▦</span>
                  <span>{period}</span>
                  <span className="text-muted-foreground">⌄</span>
                </button>
                {periodOpen && (
                  <div className="absolute right-0 top-11 z-40 w-40 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg">
                    {periodOptions.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => {
                          setPeriod(item);
                          setPeriodOpen(false);
                        }}
                        className={`w-full rounded-lg px-3 py-2 text-left text-xs hover:bg-accent ${period === item ? "bg-accent font-semibold" : ""}`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div
                className="relative"
                onClick={(event) => event.stopPropagation()}
              >
                <button
                  type="button"
                  aria-label="Toggle notifications"
                  onClick={() => {
                    setNotificationsOpen(!notificationsOpen);
                    setOrganizationOpen(false);
                    setPeriodOpen(false);
                  }}
                  className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-border text-sm hover:bg-accent"
                >
                  ♧
                  <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-destructive" />
                </button>
                {notificationsOpen && (
                  <div className="absolute right-0 top-10 z-40 w-64 rounded-xl border border-border bg-popover p-4 text-popover-foreground shadow-lg">
                    <p className="text-sm font-semibold">Notifications</p>
                    <p className="mt-3 text-xs text-muted-foreground">
                      No data
                    </p>
                  </div>
                )}
              </div>

              <button
                type="button"
                aria-label="Toggle dark mode"
                onClick={(event) => {
                  event.stopPropagation();
                  setTheme((theme) => (theme === "light" ? "dark" : "light"));
                }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border text-sm hover:bg-accent"
              >
                {theme === "light" ? "☀" : "◐"}
              </button>
              <div className="flex shrink-0 items-center gap-2 pl-1">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                  {displayName.charAt(0).toUpperCase()}
                </div>
                <div className="hidden sm:block">
                  <p className="text-xs font-semibold leading-4">
                    {displayName}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    Super Admin
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                className="shrink-0 rounded-lg border border-border px-2.5 py-1.5 text-xs hover:bg-accent"
              >
                Logout
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto border-t border-border px-3 py-2 lg:hidden">
              {navigation.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => navigateTo(item.label)}
                  className={`shrink-0 rounded-md px-2.5 py-1.5 text-[11px] ${activeSection === item.label ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"}`}
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => navigateTo("Design System")}
                className={`shrink-0 rounded-md px-2.5 py-1.5 text-[11px] ${activeSection === "Design System" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"}`}
              >
                Design System
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto px-3 pb-2 sm:hidden">
              <select
                aria-label="Select organization"
                value={organization}
                onChange={(event) =>
                  setOrganization(event.target.value as OrganizationName)
                }
                className="max-w-40 rounded-md border border-border bg-card px-2 py-1.5 text-[11px] text-foreground"
              >
                {organizationOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <select
                aria-label="Select date range"
                value={period}
                onChange={(event) =>
                  setPeriod(event.target.value as PeriodName)
                }
                className="rounded-md border border-border bg-card px-2 py-1.5 text-[11px] text-foreground"
              >
                {periodOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </header>

          <div className="mx-auto max-w-[1500px] px-4 py-5 sm:px-6 sm:py-6 xl:px-8">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-primary">
                  Control Center · {activeSection}
                </p>
                <h1 className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">
                  {activeSection === "Overview"
                    ? `Good morning, ${firstName}`
                    : activeSection}
                </h1>
                <p className="mt-1 text-xs text-muted-foreground">
                  {sectionDescription[activeSection]}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={exportCurrentView}
                  className="rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium hover:bg-accent"
                >
                  ⇩ <span className="ml-1">Export</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    activeSection === "Reports"
                      ? setReportsOpen(true)
                      : navigateTo("Reports")
                  }
                  className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
                >
                  ▤ <span className="ml-1">View reports</span>
                </button>
              </div>
            </div>

            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-chart-2" />{" "}
                {activeSection === "Overview" ? "Live overview" : activeSection}{" "}
                · {organization}
              </span>
              <span>
                {notice ||
                  `${refreshing ? "Refreshing…" : updatedAt ? `Updated ${updatedLabel}` : "Updated just now"} · ${period}`}
              </span>
            </div>

            {activeSection === "Overview" && (
              <>
                <section
                  className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6 xl:gap-3"
                  aria-label="Key performance indicators"
                >
                  {loading
                    ? metricDefinitions.map((definition) => (
                        <Skeleton key={definition.label} className="h-32" />
                      ))
                    : visibleMetrics.map((metric) => (
                        <MetricCard key={metric.label} metric={metric} />
                      ))}
                </section>
                <section
                  className="mt-3 grid grid-cols-1 gap-3 xl:grid-cols-[1.65fr_1fr]"
                  aria-label="Revenue analytics"
                >
                  {loading && <Skeleton className="h-80" />}
                  {!loading && isDataExist && (
                    <Graph
                      data={salesData}
                      monthly={monthlyData}
                      series={chartSeries}
                      note={chartNote}
                      subtitle={chartSubtitle}
                    />
                  )}
                  {loading ? (
                    <Skeleton className="h-80" />
                  ) : isDataExist ? (
                    <article className="min-w-0 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5">
                      <div>
                        <h2 className="text-sm font-semibold">Revenue share</h2>
                        <p className="mt-1 text-[10px] text-muted-foreground">
                          By organization
                        </p>
                      </div>
                      <div className="relative mx-auto mt-1 h-52 w-full max-w-[280px] sm:h-56">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={liveShare}
                              dataKey="value"
                              nameKey="name"
                              innerRadius="63%"
                              outerRadius="83%"
                              paddingAngle={3}
                              stroke="var(--card)"
                              strokeWidth={2}
                            >
                              {liveShare.map((entry) => (
                                <Cell key={entry.name} fill={entry.color} />
                              ))}
                            </Pie>
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-[10px] text-muted-foreground">
                            Total
                          </span>
                          <span className="mt-1 text-center text-sm font-semibold">
                            {metrics[0].value}
                          </span>
                        </div>
                      </div>
                      <div className="space-y-2 pt-1">
                        {liveShare.map((item) => (
                          <div
                            key={item.name}
                            className="flex items-center justify-between text-[10px]"
                          >
                            <span className="flex items-center gap-2 text-muted-foreground">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: item.color }}
                              />
                              {item.name}
                            </span>
                            <span className="font-semibold text-card-foreground">
                              {item.value}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </article>
                  ) : (
                    <NoData
                      title="Revenue share"
                      note="No division API has returned data yet."
                    />
                  )}
                </section>
              </>
            )}

            {activeSection === "Organizations" && (
              <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                <div className="border-b border-border p-4 sm:p-5">
                  <h2 className="text-sm font-semibold">Organizations</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {visibleOrganizations.length} organizations in the current
                    view
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-xs">
                    <thead className="bg-muted/60 text-muted-foreground">
                      <tr>
                        {[
                          "Organization",
                          "Org ID",
                          "Users",
                          "Orders",
                          "Units sold",
                          "Revenue",
                          "Status",
                          "",
                        ].map((label) => (
                          <th key={label} className="px-4 py-3 font-medium">
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {visibleOrganizations.map((item) => (
                        <tr key={item.code} className="border-t border-border">
                          <td className="px-4 py-3 font-medium">{item.name}</td>
                          <td className="px-4 py-3 font-mono text-muted-foreground">
                            {item.code}
                          </td>
                          <td className="px-4 py-3">{item.users}</td>
                          <td className="px-4 py-3">{item.orders}</td>
                          <td className="px-4 py-3">{item.units}</td>
                          <td className="px-4 py-3 font-medium">
                            {item.revenue}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-2 py-1 text-[10px] ${statusStyle(item.status)}`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => {
                                setOrganization(item.name as OrganizationName);
                                navigateTo("Overview");
                              }}
                              className="font-medium text-primary"
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {activeSection === "Sales & Orders" &&
              (visibleOrders.length ? (
                <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                  <div className="border-b border-border p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-sm font-semibold">
                          Sales & Orders
                        </h2>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Recent orders across the selected organization.
                        </p>
                        {ordersCutoffNote && (
                          <p className="mt-1 text-[10px] text-chart-3">
                            {ordersCutoffNote}
                          </p>
                        )}
                      </div>
                      <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">
                        {cancelledOrders} cancelled of {visibleOrders.length} (
                        {(
                          (cancelledOrders / visibleOrders.length) *
                          100
                        ).toFixed(1)}
                        %)
                      </span>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] text-left text-xs">
                      <thead className="bg-muted/60 text-muted-foreground">
                        <tr>
                          {[
                            "Order",
                            "Customer",
                            "Organization",
                            "Date",
                            "Amount",
                            "Status",
                          ].map((label) => (
                            <th key={label} className="px-4 py-3 font-medium">
                              {label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {visibleOrders.map((item) => (
                          <tr key={item.id} className="border-t border-border">
                            <td className="px-4 py-3 font-mono font-medium text-primary">
                              {item.id}
                            </td>
                            <td className="px-4 py-3 font-medium">
                              {item.customer}
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {item.organization}
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {item.date}
                            </td>
                            <td className="px-4 py-3 font-medium">
                              {item.amount}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded-full px-2 py-1 text-[10px] ${statusStyle(item.status)}`}
                              >
                                {item.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              ) : (
                <NoData
                  title="Sales & Orders"
                  note="No orders data yet. The division APIs do not provide it."
                />
              ))}

            {activeSection === "Sales & Orders" && applianceTop.length > 0 && (
              <section className="mt-6 overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                <div className="border-b border-border p-4 sm:p-5">
                  <h2 className="text-sm font-semibold">
                    Appliances · top products by sales
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Live from the Appliances sales summary
                    {applianceSummary?.branchId
                      ? ` · ${applianceSummary.branchId}`
                      : ""}
                    {applianceSummary?.currency
                      ? ` · ${applianceSummary.currency}`
                      : ""}
                    {applianceSummary?.unitsSold !== undefined
                      ? ` · ${applianceSummary.unitsSold.toLocaleString("en-PH")} units sold`
                      : ""}
                    .
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-xs">
                    <thead className="bg-muted/60 text-muted-foreground">
                      <tr>
                        {[
                          "Product",
                          "Model",
                          "Units sold",
                          "Orders",
                          "Gross sales",
                        ].map((label) => (
                          <th key={label} className="px-4 py-3 font-medium">
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {applianceTop.map((product) => (
                        <tr
                          key={product.productId}
                          className="border-t border-border"
                        >
                          <td className="px-4 py-3 font-medium">
                            {product.productName}
                          </td>
                          <td className="px-4 py-3 font-mono text-muted-foreground">
                            {product.model ?? "—"}
                          </td>
                          <td className="px-4 py-3">
                            {(product.unitsSold ?? 0).toLocaleString("en-PH")}
                          </td>
                          <td className="px-4 py-3">
                            {(product.completedOrders ?? 0).toLocaleString(
                              "en-PH",
                            )}
                          </td>
                          <td className="px-4 py-3 font-semibold">
                            {formatCurrency(Math.round(product.grossSales))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {activeSection === "Inventory" &&
              (visibleInventory.length ? (
                <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4 sm:p-5">
                    <div>
                      <h2 className="text-sm font-semibold">
                        Inventory alerts
                      </h2>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Stock counts that have reached their reorder threshold.
                      </p>
                    </div>
                    <span className="rounded-full bg-destructive/10 px-2.5 py-1 text-[10px] font-semibold text-destructive">
                      {visibleInventory.length} items need attention
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left text-xs">
                      <thead className="bg-muted/60 text-muted-foreground">
                        <tr>
                          {[
                            "SKU",
                            "Product",
                            "Organization",
                            "Department",
                            "Stock",
                            "Reorder at",
                            "Status",
                          ].map((label) => (
                            <th key={label} className="px-4 py-3 font-medium">
                              {label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {visibleInventory.map((item) => (
                          <tr key={item.sku} className="border-t border-border">
                            <td className="px-4 py-3 font-mono text-muted-foreground">
                              {item.sku}
                            </td>
                            <td className="px-4 py-3 font-medium">
                              {item.item}
                            </td>
                            <td className="px-4 py-3">{item.organization}</td>
                            <td className="px-4 py-3">{item.department}</td>
                            <td className="px-4 py-3 font-semibold">
                              {item.stock}
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {item.reorder}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded-full px-2 py-1 text-[10px] ${statusStyle(item.status)}`}
                              >
                                {item.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              ) : (
                <NoData
                  title="Inventory"
                  note="No inventory data yet. The division APIs do not provide it."
                />
              ))}

            {activeSection === "Customers" &&
              (visibleCustomers.length ? (
                <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                  <div className="border-b border-border p-4 sm:p-5">
                    <h2 className="text-sm font-semibold">Customers</h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Customer accounts and order activity across organizations.
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[700px] text-left text-xs">
                      <thead className="bg-muted/60 text-muted-foreground">
                        <tr>
                          {[
                            "Customer",
                            "Organization",
                            "Orders",
                            "Lifetime value",
                            "Status / last order",
                          ].map((label) => (
                            <th key={label} className="px-4 py-3 font-medium">
                              {label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {visibleCustomers.map((item) => (
                          <tr
                            key={`${item.organization}-${item.email}`}
                            className="border-t border-border"
                          >
                            <td className="px-4 py-3">
                              <p className="font-medium">{item.name}</p>
                              <p className="mt-1 text-[10px] text-muted-foreground">
                                {item.email}
                              </p>
                            </td>
                            <td className="px-4 py-3">{item.organization}</td>
                            <td className="px-4 py-3">{item.orders}</td>
                            <td className="px-4 py-3 font-medium">
                              {item.lifetimeValue}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded-full px-2 py-1 text-[10px] ${statusStyle(item.status)}`}
                              >
                                {item.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              ) : (
                <NoData
                  title="Customers"
                  note="No customer data yet. The division APIs do not provide it."
                />
              ))}

            {activeSection === "Staff & Roles" &&
              (visibleStaff.length ? (
                <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                  <div className="flex flex-col gap-4 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div>
                      <h2 className="text-sm font-semibold">Staff & Roles</h2>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Assign each mock user to a department and role. Updates
                        are held in local page state.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <select
                        aria-label="Filter by department"
                        value={departmentFilter}
                        onChange={(event) =>
                          setDepartmentFilter(
                            event.target.value as
                              | "All departments"
                              | Department,
                          )
                        }
                        className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                      >
                        <option>All departments</option>
                        {departments.map((department) => (
                          <option key={department} value={department}>
                            {department}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Filter by status"
                        value={staffStatusFilter}
                        onChange={(event) =>
                          setStaffStatusFilter(
                            event.target.value as "All statuses" | StaffStatus,
                          )
                        }
                        className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                      >
                        <option>All statuses</option>
                        <option>Active</option>
                        <option>Invited</option>
                        <option>Suspended</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 border-b border-border p-4 sm:grid-cols-4">
                    <div className="rounded-lg bg-muted/50 p-3">
                      <p className="text-[10px] text-muted-foreground">
                        Total users
                      </p>
                      <p className="mt-1 text-lg font-semibold">
                        {visibleStaff.length}
                      </p>
                    </div>
                    <div className="rounded-lg bg-muted/50 p-3">
                      <p className="text-[10px] text-muted-foreground">
                        Active
                      </p>
                      <p className="mt-1 text-lg font-semibold">
                        {
                          visibleStaff.filter(
                            (member) => member.status === "Active",
                          ).length
                        }
                      </p>
                    </div>
                    <div className="rounded-lg bg-muted/50 p-3">
                      <p className="text-[10px] text-muted-foreground">
                        Invited
                      </p>
                      <p className="mt-1 text-lg font-semibold">
                        {
                          visibleStaff.filter(
                            (member) => member.status === "Invited",
                          ).length
                        }
                      </p>
                    </div>
                    <div className="rounded-lg bg-muted/50 p-3">
                      <p className="text-[10px] text-muted-foreground">
                        Departments
                      </p>
                      <p className="mt-1 text-lg font-semibold">
                        {
                          new Set(
                            visibleStaff.map((member) => member.department),
                          ).size
                        }
                      </p>
                    </div>
                  </div>
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full min-w-[1040px] text-left text-xs">
                      <thead className="bg-muted/60 text-muted-foreground">
                        <tr>
                          {[
                            "User",
                            "Organization",
                            "Department",
                            "Role",
                            "Status",
                            "Last active",
                          ].map((label) => (
                            <th key={label} className="px-4 py-3 font-medium">
                              {label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {visibleStaff.map((member) => (
                          <tr
                            key={member.id}
                            className="border-t border-border"
                          >
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2.5">
                                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-[10px] font-semibold text-primary">
                                  {member.name
                                    .split(" ")
                                    .map((part) => part[0])
                                    .join("")}
                                </span>
                                <span>
                                  <span className="block font-medium">
                                    {member.name}
                                  </span>
                                  <span className="mt-0.5 block text-[10px] text-muted-foreground">
                                    {member.email} · {member.id}
                                  </span>
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3">{member.organization}</td>
                            <td className="px-4 py-3">
                              <select
                                aria-label={`Department for ${member.name}`}
                                value={member.department}
                                onChange={(event) =>
                                  updateStaff(
                                    member.id,
                                    "department",
                                    event.target.value as Department,
                                  )
                                }
                                className="max-w-40 rounded-md border border-border bg-background px-2 py-1.5 text-xs"
                              >
                                {departments.map((department) => (
                                  <option key={department} value={department}>
                                    {department}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-4 py-3">
                              <select
                                aria-label={`Role for ${member.name}`}
                                value={member.role}
                                onChange={(event) =>
                                  updateStaff(
                                    member.id,
                                    "role",
                                    event.target.value as StaffRole,
                                  )
                                }
                                className="max-w-44 rounded-md border border-border bg-background px-2 py-1.5 text-xs"
                              >
                                {roles.map((role) => (
                                  <option key={role} value={role}>
                                    {role}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded-full px-2 py-1 text-[10px] ${statusStyle(member.status)}`}
                              >
                                {member.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {member.lastActive}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="space-y-3 p-3 md:hidden">
                    {visibleStaff.map((member) => (
                      <article
                        key={member.id}
                        className="rounded-xl border border-border p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-[10px] font-semibold text-primary">
                              {member.name
                                .split(" ")
                                .map((part) => part[0])
                                .join("")}
                            </span>
                            <div>
                              <p className="text-xs font-semibold">
                                {member.name}
                              </p>
                              <p className="mt-0.5 text-[10px] text-muted-foreground">
                                {member.email}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`rounded-full px-2 py-1 text-[10px] ${statusStyle(member.status)}`}
                          >
                            {member.status}
                          </span>
                        </div>
                        <p className="mt-3 text-[10px] text-muted-foreground">
                          {member.organization} · {member.lastActive}
                        </p>
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <label className="space-y-1 text-[10px] text-muted-foreground">
                            Department
                            <select
                              aria-label={`Department for ${member.name}`}
                              value={member.department}
                              onChange={(event) =>
                                updateStaff(
                                  member.id,
                                  "department",
                                  event.target.value as Department,
                                )
                              }
                              className="w-full rounded-md border border-border bg-background px-2 py-2 text-xs text-foreground"
                            >
                              {departments.map((department) => (
                                <option key={department} value={department}>
                                  {department}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="space-y-1 text-[10px] text-muted-foreground">
                            Role
                            <select
                              aria-label={`Role for ${member.name}`}
                              value={member.role}
                              onChange={(event) =>
                                updateStaff(
                                  member.id,
                                  "role",
                                  event.target.value as StaffRole,
                                )
                              }
                              className="w-full rounded-md border border-border bg-background px-2 py-2 text-xs text-foreground"
                            >
                              {roles.map((role) => (
                                <option key={role} value={role}>
                                  {role}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                      </article>
                    ))}
                  </div>
                  {visibleStaff.length === 0 && (
                    <p className="p-8 text-center text-sm text-muted-foreground">
                      No users match these filters.
                    </p>
                  )}
                </section>
              ) : (
                <NoData title="Staff & Roles" note="No staff data yet." />
              ))}

            {activeSection === "Reports" && (
              <div className="space-y-3">
                <section className="grid gap-3 sm:grid-cols-3">
                  {metrics.slice(0, 3).map((metric) => (
                    <div
                      key={metric.label}
                      className="rounded-xl border border-border bg-card p-4 shadow-sm"
                    >
                      <p className="text-xs text-muted-foreground">
                        {metric.label}
                      </p>
                      <p className="mt-2 text-xl font-semibold">
                        {metric.value}
                      </p>
                      <p className="mt-1 text-[10px] text-chart-2">
                        {metric.change
                          ? `${metric.change} vs previous period`
                          : "Current snapshot"}
                      </p>
                    </div>
                  ))}
                </section>
                <section className="grid grid-cols-1 gap-3 xl:grid-cols-[1.65fr_1fr]">
                  <article className="rounded-xl border border-border bg-card p-4 sm:p-5">
                    <h2 className="text-sm font-semibold">
                      Revenue performance
                    </h2>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      Monthly gross sales when available, otherwise top products
                      (₱M)
                    </p>
                    {isDataExist && (
                      <div className="mt-3">
                        <RevenueChart
                          data={salesData}
                          monthly={monthlyData}
                          series={chartSeries}
                          height="h-64"
                        />
                      </div>
                    )}
                  </article>
                  {isDataExist && (
                    <article className="rounded-xl border border-border bg-card p-4 sm:p-5">
                      <h2 className="text-sm font-semibold">
                        Revenue composition
                      </h2>
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        Share by organization
                      </p>
                      <div className="mt-3 h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={liveShare}
                              dataKey="value"
                              nameKey="name"
                              innerRadius="58%"
                              outerRadius="82%"
                            >
                              {liveShare.map((item) => (
                                <Cell key={item.name} fill={item.color} />
                              ))}
                            </Pie>
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <button
                        type="button"
                        onClick={exportCurrentView}
                        className="mt-2 w-full rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-accent"
                      >
                        Export current report
                      </button>
                    </article>
                  )}
                </section>
              </div>
            )}

            {activeSection === "Activity Log" &&
              (visibleActivities.length ? (
                <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                  <div className="border-b border-border p-4 sm:p-5">
                    <h2 className="text-sm font-semibold">Activity log</h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Recent mock events across the admin workspace.
                    </p>
                  </div>
                  <div className="divide-y divide-border">
                    {visibleActivities.map((item, index) => (
                      <div
                        key={`${item.action}-${index}`}
                        className="flex gap-3 p-4"
                      >
                        <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs text-primary">
                          {item.type === "Inventory"
                            ? "△"
                            : item.type === "Sales"
                              ? "▤"
                              : "◷"}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium">{item.action}</p>
                          <p className="mt-1 truncate text-[11px] text-muted-foreground">
                            {item.user} · {item.target}
                          </p>
                        </div>
                        <span className="shrink-0 text-[10px] text-muted-foreground">
                          {item.time}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              ) : (
                <NoData title="Activity Log" note="No activity data yet." />
              ))}

            {activeSection === "Settings" && (
              <section className="grid gap-3 lg:grid-cols-[1fr_1fr]">
                <article className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5">
                  <h2 className="text-sm font-semibold">
                    Organization preferences
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Prototype settings apply only to this page session.
                  </p>
                  <label className="mt-5 block space-y-1.5 text-xs font-medium">
                    Workspace name
                    <input
                      defaultValue="SZKC Industry"
                      className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </label>
                  <label className="mt-4 block space-y-1.5 text-xs font-medium">
                    Default organization
                    <select
                      value={organization}
                      onChange={(event) =>
                        setOrganization(event.target.value as OrganizationName)
                      }
                      className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal"
                    >
                      {organizationOptions.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p className="mt-4 text-[10px] text-muted-foreground">
                    Changes to the workspace name are visual only in this
                    mockup.
                  </p>
                </article>
                <article className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5">
                  <h2 className="text-sm font-semibold">Notifications</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Choose which sample updates appear in your workspace.
                  </p>
                  <div className="mt-4 space-y-4">
                    {(
                      [
                        ["dailyDigest", "Daily operations digest"],
                        ["lowStockAlerts", "Low-stock alerts"],
                        ["securityAlerts", "Security and access alerts"],
                        ["weeklyReport", "Weekly performance report"],
                      ] as const
                    ).map(([key, label]) => (
                      <label
                        key={key}
                        className="flex items-center justify-between gap-4 text-xs"
                      >
                        <span>{label}</span>
                        <input
                          type="checkbox"
                          checked={settings[key]}
                          onChange={(event) =>
                            setSettings((current) => ({
                              ...current,
                              [key]: event.target.checked,
                            }))
                          }
                          className="h-4 w-4 accent-primary"
                        />
                      </label>
                    ))}
                  </div>
                </article>
              </section>
            )}

            {activeSection === "Design System" && (
              <section className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6">
                <h2 className="text-sm font-semibold">Theme tokens</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Color swatches use shadcn semantic tokens so they follow the
                  active theme.
                </p>
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  {[
                    {
                      name: "Background",
                      style: "bg-background text-foreground border-border",
                    },
                    {
                      name: "Foreground",
                      style: "bg-foreground text-background",
                    },
                    {
                      name: "Primary",
                      style: "bg-primary text-primary-foreground",
                    },
                    {
                      name: "Secondary",
                      style: "bg-secondary text-secondary-foreground",
                    },
                    { name: "Muted", style: "bg-muted text-muted-foreground" },
                    {
                      name: "Accent",
                      style: "bg-accent text-accent-foreground",
                    },
                    {
                      name: "Destructive",
                      style: "bg-destructive text-background",
                    },
                    {
                      name: "Card",
                      style: "bg-card text-card-foreground border-border",
                    },
                    {
                      name: "Sidebar",
                      style:
                        "dark bg-sidebar text-sidebar-foreground border-sidebar-border",
                    },
                  ].map((token) => (
                    <div
                      key={token.name}
                      className={`flex min-h-20 items-end rounded-xl border p-3 text-xs font-medium ${token.style}`}
                    >
                      {token.name}
                    </div>
                  ))}
                </div>
                <div className="mt-6 rounded-xl border border-border p-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                    Typography
                  </p>
                  <p className="mt-2 text-2xl font-semibold tracking-tight">
                    Operations, in focus.
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Geist Sans · clear, compact, and readable across devices.
                  </p>
                </div>
              </section>
            )}
          </div>
        </main>
      </div>

      {reportsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4"
          onClick={() => setReportsOpen(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="reports-heading"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                  SZKC Industry
                </p>
                <h2 id="reports-heading" className="mt-1 text-lg font-semibold">
                  Executive report preview
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {organization} · {period}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReportsOpen(false)}
                aria-label="Close report preview"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border hover:bg-accent"
              >
                ×
              </button>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {metrics.slice(0, 4).map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-xl border border-border bg-muted/50 p-3"
                >
                  <p className="text-[10px] text-muted-foreground">
                    {metric.label}
                  </p>
                  <p className="mt-1 text-lg font-semibold">{metric.value}</p>
                  <p className="mt-1 text-[10px] text-chart-2">
                    {metric.change
                      ? `${metric.change} vs previous period`
                      : "Current snapshot"}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs leading-5 text-muted-foreground">
              Figures come from live division data. “No data” means no API
              provides it yet.
            </p>
            <button
              type="button"
              onClick={() => {
                setReportsOpen(false);
                exportCurrentView();
              }}
              className="mt-5 w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              Download current mock data CSV
            </button>
          </section>
        </div>
      )}
    </div>
  );
};

export default Page;
