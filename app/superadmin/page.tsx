"use client"
import React, { useMemo, useState } from 'react'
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
} from 'recharts'

type DashboardSection =
  | 'Overview'
  | 'Organizations'
  | 'Sales & Orders'
  | 'Inventory'
  | 'Customers'
  | 'Staff & Roles'
  | 'Reports'
  | 'Activity Log'
  | 'Settings'
  | 'Design System'

type OrganizationName = 'All Organizations' | 'Appliances Division' | 'Instruments Division' | 'Vehicles Division'
type PeriodName = 'YTD' | 'This quarter' | 'Last 30 days' | 'This month'
type Department = 'Operations' | 'Sales' | 'Finance' | 'Warehouse' | 'Human Resources' | 'Engineering' | 'Procurement'
type StaffRole = 'Super Admin' | 'Organization Admin' | 'Manager' | 'Staff' | 'Viewer'
type StaffStatus = 'Active' | 'Invited' | 'Suspended'
type RevenueKey = 'appliances' | 'instruments' | 'vehicles'

type StaffMember = {
  id: string
  name: string
  email: string
  organization: Exclude<OrganizationName, 'All Organizations'>
  department: Department
  role: StaffRole
  status: StaffStatus
  lastActive: string
}

type RevenueRow = {
  month: string
  appliances: number
  instruments: number
  vehicles: number
}

type SearchItem = {
  title: string
  type: string
  section: DashboardSection
  organization?: Exclude<OrganizationName, 'All Organizations'>
}

type MetricDefinition = {
  label: string
  icon: string
  chart: string
  values: number[]
}

type Metric = MetricDefinition & {
  value: string
  change: string
  positive: boolean
  data: number[]
}

const revenueData: RevenueRow[] = [
  { month: 'Jul', appliances: 3.1, instruments: 3.2, vehicles: 3.0 },
  { month: 'Aug', appliances: 3.6, instruments: 3.4, vehicles: 3.8 },
  { month: 'Sep', appliances: 4.4, instruments: 4.0, vehicles: 3.5 },
  { month: 'Oct', appliances: 3.5, instruments: 3.6, vehicles: 3.9 },
  { month: 'Nov', appliances: 4.1, instruments: 5.3, vehicles: 4.1 },
  { month: 'Dec', appliances: 4.8, instruments: 4.6, vehicles: 5.5 },
  { month: 'Jan', appliances: 3.6, instruments: 4.1, vehicles: 3.4 },
  { month: 'Feb', appliances: 4.2, instruments: 3.1, vehicles: 4.0 },
  { month: 'Mar', appliances: 4.5, instruments: 3.2, vehicles: 4.8 },
  { month: 'Apr', appliances: 3.4, instruments: 3.7, vehicles: 3.6 },
  { month: 'May', appliances: 4.0, instruments: 4.0, vehicles: 4.2 },
  { month: 'Jun', appliances: 3.1, instruments: 3.1, vehicles: 3.0 },
]

const revenueSeries: { key: RevenueKey; label: string; color: string; fill: string }[] = [
  { key: 'appliances', label: 'Appliances', color: 'var(--chart-2)', fill: 'url(#appliancesFill)' },
  { key: 'instruments', label: 'Instruments', color: 'var(--chart-3)', fill: 'url(#instrumentsFill)' },
  { key: 'vehicles', label: 'Vehicles', color: 'var(--chart-1)', fill: 'url(#vehiclesFill)' },
]

const metricDefinitions: MetricDefinition[] = [
  { label: 'Total Revenue', icon: '◉', chart: 'var(--chart-1)', values: [4, 5, 3, 6, 4, 7, 5, 6, 4, 7, 5, 6] },
  { label: 'Total Orders', icon: '▣', chart: 'var(--chart-2)', values: [3, 5, 4, 6, 5, 7, 4, 5, 6, 4, 7, 6] },
  { label: 'Active Customers', icon: '♙', chart: 'var(--chart-3)', values: [4, 3, 5, 4, 6, 5, 7, 4, 5, 6, 5, 7] },
  { label: 'Average Order Value', icon: '▤', chart: 'var(--chart-1)', values: [3, 4, 3, 5, 4, 6, 5, 4, 6, 5, 7, 6] },
  { label: 'Gross Profit Margin', icon: '▥', chart: 'var(--chart-2)', values: [4, 4, 5, 4, 6, 5, 6, 4, 5, 7, 6, 7] },
  { label: 'Low-stock Alerts', icon: '△', chart: 'var(--destructive)', values: [3, 4, 3, 5, 4, 6, 5, 7, 5, 7, 6, 8] },
]

const organizationMetrics: Record<OrganizationName, [number, number, number, number, number, number]> = {
  'All Organizations': [849128648, 1568, 1084, 541536, 38.6, 47],
  'Appliances Division': [36422800, 422, 287, 86310, 34.2, 8],
  'Instruments Division': [18714300, 221, 184, 84680, 36.8, 12],
  'Vehicles Division': [794491548, 925, 613, 858910, 40.3, 27],
}

const organizationOptions = Object.keys(organizationMetrics) as OrganizationName[]
const periodOptions: PeriodName[] = ['YTD', 'This quarter', 'Last 30 days', 'This month']
const periodFactors: Record<PeriodName, number> = { YTD: 1, 'This quarter': 0.32, 'Last 30 days': 0.11, 'This month': 0.09 }
const metricChanges: string[] = ['+12.8%', '+4.4%', '+6.2%', '+3.1%', '+1.9%']
const departments: Department[] = ['Operations', 'Sales', 'Finance', 'Warehouse', 'Human Resources', 'Engineering', 'Procurement']
const roles: StaffRole[] = ['Super Admin', 'Organization Admin', 'Manager', 'Staff', 'Viewer']

const navigation: { label: DashboardSection; icon: string; badge?: string }[] = [
  { label: 'Overview', icon: '▦' },
  { label: 'Organizations', icon: '▧' },
  { label: 'Sales & Orders', icon: '⌑' },
  { label: 'Inventory', icon: '◈' },
  { label: 'Customers', icon: '♙' },
  { label: 'Staff & Roles', icon: '♧' },
  { label: 'Reports', icon: '▤' },
  { label: 'Activity Log', icon: '◷', badge: '8' },
  { label: 'Settings', icon: '⚙' },
]

const initialStaff: StaffMember[] = [
  { id: 'USR-001', name: 'Eliot Ramos', email: 'eliot.ramos@szkc.com', organization: 'Vehicles Division', department: 'Operations', role: 'Super Admin', status: 'Active', lastActive: 'Now' },
  { id: 'USR-002', name: 'Mara Villanueva', email: 'mara.v@szkc.com', organization: 'Appliances Division', department: 'Sales', role: 'Organization Admin', status: 'Active', lastActive: '5 min ago' },
  { id: 'USR-003', name: 'Daniel Cruz', email: 'daniel.cruz@szkc.com', organization: 'Instruments Division', department: 'Finance', role: 'Manager', status: 'Active', lastActive: '18 min ago' },
  { id: 'USR-004', name: 'Sofia Mendoza', email: 'sofia.m@szkc.com', organization: 'Vehicles Division', department: 'Warehouse', role: 'Staff', status: 'Active', lastActive: '1 hour ago' },
  { id: 'USR-005', name: 'Noah Garcia', email: 'noah.garcia@szkc.com', organization: 'Appliances Division', department: 'Engineering', role: 'Staff', status: 'Invited', lastActive: 'Pending invite' },
  { id: 'USR-006', name: 'Amira Santos', email: 'amira.s@szkc.com', organization: 'Instruments Division', department: 'Procurement', role: 'Manager', status: 'Active', lastActive: 'Yesterday' },
  { id: 'USR-007', name: 'Lucas Reyes', email: 'lucas.reyes@szkc.com', organization: 'Vehicles Division', department: 'Sales', role: 'Viewer', status: 'Active', lastActive: 'Yesterday' },
  { id: 'USR-008', name: 'Isabel Flores', email: 'isabel.f@szkc.com', organization: 'Appliances Division', department: 'Human Resources', role: 'Organization Admin', status: 'Suspended', lastActive: 'Nov 26, 2026' },
]

const organizations = [
  { name: 'Appliances Division', code: 'SZKC-APL', users: 42, orders: 422, revenue: '₱36,422,800', status: 'Active' },
  { name: 'Instruments Division', code: 'SZKC-INS', users: 28, orders: 221, revenue: '₱18,714,300', status: 'Active' },
  { name: 'Vehicles Division', code: 'SZKC-VEH', users: 96, orders: 925, revenue: '₱794,491,548', status: 'Active' },
]

const orders = [
  { id: 'SO-28419', customer: 'Metro Industrial Supply', organization: 'Vehicles Division', date: 'Nov 29, 2026', amount: '₱2,450,000', status: 'Processing' },
  { id: 'SO-28418', customer: 'Northstar Manufacturing', organization: 'Appliances Division', date: 'Nov 29, 2026', amount: '₱846,200', status: 'Paid' },
  { id: 'SO-28417', customer: 'Pacific Equipment Group', organization: 'Instruments Division', date: 'Nov 28, 2026', amount: '₱1,124,500', status: 'Pending' },
  { id: 'SO-28416', customer: 'Central Build Corp.', organization: 'Vehicles Division', date: 'Nov 28, 2026', amount: '₱3,808,900', status: 'Paid' },
  { id: 'SO-28415', customer: 'Prime Appliance Traders', organization: 'Appliances Division', date: 'Nov 27, 2026', amount: '₱329,000', status: 'Processing' },
]

const inventory = [
  { sku: 'HP-204', item: 'Hydraulic Pump Assembly', organization: 'Vehicles Division', department: 'Warehouse', stock: 6, reorder: 20, status: 'Critical' },
  { sku: 'SC-118', item: 'Digital Sensor Controller', organization: 'Instruments Division', department: 'Engineering', stock: 9, reorder: 25, status: 'Low stock' },
  { sku: 'MC-072', item: 'Motor Control Unit', organization: 'Appliances Division', department: 'Warehouse', stock: 12, reorder: 30, status: 'Low stock' },
  { sku: 'VB-501', item: 'Vehicle Bearing Kit', organization: 'Vehicles Division', department: 'Procurement', stock: 4, reorder: 18, status: 'Critical' },
  { sku: 'PT-211', item: 'Pressure Transducer', organization: 'Instruments Division', department: 'Warehouse', stock: 14, reorder: 20, status: 'Low stock' },
]

const customers = [
  { name: 'Northstar Manufacturing', email: 'procurement@northstar.ph', organization: 'Appliances Division', orders: 24, lifetimeValue: '₱8,420,500', status: 'Active' },
  { name: 'Metro Industrial Supply', email: 'orders@metroindustrial.ph', organization: 'Vehicles Division', orders: 19, lifetimeValue: '₱12,803,200', status: 'Active' },
  { name: 'Pacific Equipment Group', email: 'purchasing@pacificeg.ph', organization: 'Instruments Division', orders: 16, lifetimeValue: '₱5,641,000', status: 'Active' },
  { name: 'Central Build Corp.', email: 'finance@centralbuild.ph', organization: 'Vehicles Division', orders: 12, lifetimeValue: '₱4,996,800', status: 'Review' },
]

const activities = [
  { action: 'Department assignment updated', user: 'Eliot Ramos', target: 'Sofia Mendoza · Warehouse', time: '2 minutes ago', type: 'Access' },
  { action: 'Order status changed to Paid', user: 'Mara Villanueva', target: 'SO-28418 · Northstar Manufacturing', time: '18 minutes ago', type: 'Sales' },
  { action: 'New organization administrator invited', user: 'Eliot Ramos', target: 'Noah Garcia · Appliances Division', time: '1 hour ago', type: 'Users' },
  { action: 'Inventory threshold reached', user: 'System', target: 'Hydraulic Pump Assembly · HP-204', time: '2 hours ago', type: 'Inventory' },
  { action: 'Customer profile updated', user: 'Daniel Cruz', target: 'Pacific Equipment Group', time: 'Yesterday', type: 'Customers' },
]

const searchItems: SearchItem[] = [
  { title: 'Appliances Division', type: 'Organization', section: 'Organizations', organization: 'Appliances Division' },
  { title: 'Instruments Division', type: 'Organization', section: 'Organizations', organization: 'Instruments Division' },
  { title: 'Vehicles Division', type: 'Organization', section: 'Organizations', organization: 'Vehicles Division' },
  { title: 'Order SO-28419 · Metro Industrial Supply', type: 'Sales order', section: 'Sales & Orders' },
  { title: 'Hydraulic Pump Assembly · SKU HP-204', type: 'Inventory', section: 'Inventory' },
  { title: 'Northstar Manufacturing', type: 'Customer', section: 'Customers' },
  { title: 'Eliot Ramos · Super Admin', type: 'Staff member', section: 'Staff & Roles' },
  { title: 'Low-stock report · 47 alerts', type: 'Report', section: 'Reports' },
]

const formatMetric = (value: number, index: number, period: PeriodName): string => {
  const factor = periodFactors[period]
  const adjusted = index === 3 || index === 4 ? value : Math.round(value * factor)
  if (index === 0 || index === 3) return `₱${adjusted.toLocaleString('en-PH')}`
  if (index === 4) return `${adjusted}%`
  return adjusted.toLocaleString('en-PH')
}

const formatCurrency = (value: number): string => `₱${value.toLocaleString('en-PH')}`

const statusStyle = (status: string): string => {
  if (status === 'Active' || status === 'Paid') return 'bg-chart-2/10 text-chart-2'
  if (status === 'Invited' || status === 'Pending' || status === 'Processing' || status === 'Review' || status === 'Low stock') return 'bg-chart-3/10 text-chart-3'
  if (status === 'Suspended' || status === 'Critical') return 'bg-destructive/10 text-destructive'
  return 'bg-muted text-muted-foreground'
}

const MetricCard: React.FC<{ metric: Metric }> = ({ metric }) => (
  <article className="min-w-0 rounded-xl border border-border bg-card p-3 shadow-sm sm:p-4">
    <div className="flex items-start justify-between gap-2">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-sm font-semibold text-primary sm:h-9 sm:w-9">{metric.icon}</div>
      <span className={`whitespace-nowrap rounded-full px-1.5 py-1 text-[10px] font-semibold sm:px-2 sm:text-[11px] ${metric.positive ? 'bg-muted text-chart-2' : 'bg-destructive/10 text-destructive'}`}>{metric.change}</span>
    </div>
    <p className="mt-3 truncate text-[11px] text-muted-foreground sm:text-xs">{metric.label}</p>
    <p className="mt-1 truncate text-lg font-semibold tracking-tight text-card-foreground sm:text-xl">{metric.value}</p>
    <div className="mt-2 h-8 w-full" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={metric.data.map((value, index) => ({ index, value }))}>
          <Line type="monotone" dataKey="value" stroke={metric.chart} strokeWidth={1.8} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
    <p className="mt-1 text-[10px] text-muted-foreground">vs previous period</p>
  </article>
)

const Page: React.FC = () => {
  const [organization, setOrganization] = useState<OrganizationName>('All Organizations')
  const [period, setPeriod] = useState<PeriodName>('YTD')
  const [activeSection, setActiveSection] = useState<DashboardSection>('Overview')
  const [search, setSearch] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [organizationOpen, setOrganizationOpen] = useState(false)
  const [periodOpen, setPeriodOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [darkMode, setDarkMode] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [reportsOpen, setReportsOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [staff, setStaff] = useState<StaffMember[]>(initialStaff)
  const [departmentFilter, setDepartmentFilter] = useState<'All departments' | Department>('All departments')
  const [staffStatusFilter, setStaffStatusFilter] = useState<'All statuses' | StaffStatus>('All statuses')
  const [settings, setSettings] = useState({ dailyDigest: true, lowStockAlerts: true, securityAlerts: true, weeklyReport: false })

  const query = search.trim().toLowerCase()
  const rawMetrics = organizationMetrics[organization]
  const metrics: Metric[] = metricDefinitions.map((definition, index) => ({
    ...definition,
    value: formatMetric(rawMetrics[index], index, period),
    change: index === 5 ? '+14.2%' : metricChanges[index] ?? '',
    positive: index !== 5,
    data: definition.values,
  }))

  const searchResults = useMemo(() => {
    if (!query) return []
    return searchItems.filter((item) => `${item.title} ${item.type}`.toLowerCase().includes(query)).slice(0, 6)
  }, [query])

  const matchingMetrics = metrics.filter((metric) => metric.label.toLowerCase().includes(query))
  const visibleMetrics = !query || activeSection !== 'Overview' || !matchingMetrics.length ? metrics : matchingMetrics

  const shareData = useMemo(() => {
    if (organization === 'Appliances Division') return [{ name: 'Appliances', value: 100, color: 'var(--chart-2)' }]
    if (organization === 'Instruments Division') return [{ name: 'Instruments', value: 100, color: 'var(--chart-3)' }]
    if (organization === 'Vehicles Division') return [{ name: 'Vehicles', value: 100, color: 'var(--chart-1)' }]
    return [
      { name: 'Appliances', value: 4, color: 'var(--chart-2)' },
      { name: 'Instruments', value: 2, color: 'var(--chart-3)' },
      { name: 'Vehicles', value: 94, color: 'var(--chart-1)' },
    ]
  }, [organization])

  const selectedRevenueKey: RevenueKey | null = organization === 'Appliances Division'
    ? 'appliances'
    : organization === 'Instruments Division'
      ? 'instruments'
      : organization === 'Vehicles Division'
        ? 'vehicles'
        : null
  const visibleRevenueSeries = selectedRevenueKey ? revenueSeries.filter((series) => series.key === selectedRevenueKey) : revenueSeries

  const matchesQuery = (...values: (string | number)[]): boolean => !query || values.some((value) => String(value).toLowerCase().includes(query))

  const visibleOrganizations = organizations.filter((item) =>
    (organization === 'All Organizations' || item.name === organization) && matchesQuery(item.name, item.code, item.status),
  )
  const visibleOrders = orders.filter((item) =>
    (organization === 'All Organizations' || item.organization === organization) && matchesQuery(item.id, item.customer, item.organization, item.status),
  )
  const visibleInventory = inventory.filter((item) =>
    (organization === 'All Organizations' || item.organization === organization) && matchesQuery(item.sku, item.item, item.organization, item.department, item.status),
  )
  const visibleCustomers = customers.filter((item) =>
    (organization === 'All Organizations' || item.organization === organization) && matchesQuery(item.name, item.email, item.organization, item.status),
  )
  const visibleStaff = staff.filter((member) =>
    (organization === 'All Organizations' || member.organization === organization) &&
    (departmentFilter === 'All departments' || member.department === departmentFilter) &&
    (staffStatusFilter === 'All statuses' || member.status === staffStatusFilter) &&
    matchesQuery(member.name, member.email, member.organization, member.department, member.role, member.id),
  )
  const visibleActivities = activities.filter((item) => matchesQuery(item.action, item.user, item.target, item.type))

  const updateStaff = (id: string, field: 'department' | 'role', value: Department | StaffRole): void => {
    setStaff((currentStaff) => currentStaff.map((member) => member.id === id ? { ...member, [field]: value } as StaffMember : member))
    setNotice('Staff assignment updated in mock data.')
  }

  const selectSearchResult = (result: SearchItem): void => {
    setActiveSection(result.section)
    if (result.organization) setOrganization(result.organization)
    setNotice(`${result.type}: ${result.title}`)
    setSearch(result.title)
    setSearchOpen(false)
  }

  const downloadCsv = (fileName: string, rows: object[]): void => {
    if (!rows.length) {
      setNotice('There is no mock data to export for this view.')
      return
    }
    const headers = Object.keys(rows[0])
    const csvRows: unknown[][] = [headers, ...rows.map((row) => headers.map((header) => Reflect.get(row, header) ?? ''))]
    const csv = csvRows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\n')
    const file = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setNotice(`${fileName} downloaded.`)
  }

  const exportCurrentView = (): void => {
    if (activeSection === 'Staff & Roles') {
      downloadCsv('szkc-staff-and-roles-mock-data.csv', visibleStaff.map(({ id, name, email, organization: org, department, role, status, lastActive }) => ({ id, name, email, organization: org, department, role, status, lastActive })))
      return
    }
    if (activeSection === 'Organizations') {
      downloadCsv('szkc-organizations-mock-data.csv', visibleOrganizations)
      return
    }
    if (activeSection === 'Sales & Orders') {
      downloadCsv('szkc-orders-mock-data.csv', visibleOrders)
      return
    }
    if (activeSection === 'Inventory') {
      downloadCsv('szkc-inventory-mock-data.csv', visibleInventory)
      return
    }
    if (activeSection === 'Customers') {
      downloadCsv('szkc-customers-mock-data.csv', visibleCustomers)
      return
    }
    downloadCsv('szkc-dashboard-mock-data.csv', metrics.map(({ label, value, change }) => ({ metric: label, value, change, organization, period })))
  }

  const navigateTo = (section: DashboardSection): void => {
    setActiveSection(section)
    setSearch('')
    setSearchOpen(false)
    setNotice('')
  }

  const closeMenus = (): void => {
    setOrganizationOpen(false)
    setPeriodOpen(false)
    setNotificationsOpen(false)
  }

  const sectionDescription: Record<DashboardSection, string> = {
    Overview: `Here's what's happening across ${organization === 'All Organizations' ? 'SZKC Industry' : organization} today.`,
    Organizations: 'Manage organization workspaces and review their performance.',
    'Sales & Orders': 'Review mock orders across every organization.',
    Inventory: 'Monitor stock levels and replenishment needs.',
    Customers: 'Review customer accounts and purchasing activity.',
    'Staff & Roles': 'View organization users and manage department and role assignments.',
    Reports: 'Review revenue summaries and export mock reports.',
    'Activity Log': 'Review recent administrative and organization events.',
    Settings: 'Manage organization-wide preferences for this prototype.',
    'Design System': 'Preview the shadcn theme tokens used across the dashboard.',
  }

  return (
    <div className={`${darkMode ? 'dark' : ''} min-h-screen bg-background text-foreground`} onClick={closeMenus}>
      <div className="flex min-h-screen">
        <aside className={`dark hidden shrink-0 flex-col bg-sidebar px-3 py-4 text-sidebar-foreground transition-[width] duration-200 lg:flex ${sidebarCollapsed ? 'w-[72px]' : 'w-60'}`}>
          <div className={`flex items-center gap-2.5 pb-7 ${sidebarCollapsed ? 'justify-center px-0' : 'px-2'}`}>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">S</div>
            {!sidebarCollapsed && <div><p className="text-sm font-semibold tracking-wide">SZKC</p><p className="text-[9px] tracking-[0.24em] text-sidebar-foreground/60">INDUSTRY</p></div>}
          </div>
          {!sidebarCollapsed && <p className="px-3 pb-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-sidebar-foreground/50">Workspace</p>}
          <nav className="space-y-1" aria-label="Main navigation">
            {navigation.map((item) => (
              <button key={item.label} type="button" title={sidebarCollapsed ? item.label : undefined} onClick={(event) => { event.stopPropagation(); navigateTo(item.label) }} className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-left text-xs transition-colors ${activeSection === item.label ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground' : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60'}`}>
                <span className="w-4 shrink-0 text-center text-sm" aria-hidden="true">{item.icon}</span>
                {!sidebarCollapsed && <><span className="flex-1">{item.label}</span>{item.badge && <span className="rounded-full bg-sidebar-accent px-1.5 py-0.5 text-[9px]">{item.badge}</span>}</>}
              </button>
            ))}
            <button type="button" title={sidebarCollapsed ? 'Design System' : undefined} onClick={() => navigateTo('Design System')} className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-left text-xs ${activeSection === 'Design System' ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground' : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60'}`}><span className="w-4 text-center">☷</span>{!sidebarCollapsed && 'Design System'}</button>
          </nav>
          <div className="mt-auto space-y-3 pt-6">
            <button type="button" onClick={(event) => { event.stopPropagation(); setSidebarCollapsed(!sidebarCollapsed) }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-sidebar-foreground/75 hover:bg-sidebar-accent/60" title={sidebarCollapsed ? 'Expand sidebar' : undefined}><span aria-hidden="true">◧</span>{!sidebarCollapsed && 'Collapse sidebar'}</button>
            {!sidebarCollapsed && <button type="button" onClick={() => setNotice('Admin support contact: support@szkc.com')} className="w-full rounded-lg border border-sidebar-border bg-sidebar-accent/50 p-3 text-left"><p className="text-xs font-semibold">Need help?</p><p className="mt-1 text-[10px] text-sidebar-foreground/60">Visit admin support</p></button>}
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
            <div className="flex h-14 items-center gap-2 px-3 sm:gap-3 sm:px-6 xl:px-8">
              <div className="relative flex min-w-0 flex-1 items-center gap-2 text-muted-foreground" onClick={(event) => event.stopPropagation()}>
                <span className="text-base" aria-hidden="true">⌕</span>
                <input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setSearchOpen(true) }} onFocus={() => setSearchOpen(true)} onKeyDown={(event) => { if (event.key === 'Escape') setSearchOpen(false); if (event.key === 'Enter' && searchResults[0]) selectSearchResult(searchResults[0]) }} placeholder="Search orders, products, customers..." className="h-9 min-w-0 w-full bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground" aria-label="Search dashboard data" />
                {searchOpen && query && <div className="absolute left-0 top-11 z-50 w-[min(22rem,90vw)] overflow-hidden rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg">
                  {searchResults.length ? searchResults.map((result) => <button key={result.title} type="button" onClick={() => selectSearchResult(result)} className="flex w-full items-start justify-between gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-accent"><span className="text-xs font-medium">{result.title}</span><span className="shrink-0 text-[10px] text-muted-foreground">{result.type}</span></button>) : <p className="px-3 py-3 text-xs text-muted-foreground">No mock records match “{search}”.</p>}
                </div>}
              </div>

              <div className="relative hidden sm:block" onClick={(event) => event.stopPropagation()}>
                <button type="button" onClick={() => { setOrganizationOpen(!organizationOpen); setPeriodOpen(false); setNotificationsOpen(false) }} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs hover:bg-accent"><span aria-hidden="true">▣</span><span className="max-w-36 truncate">{organization}</span><span className="text-muted-foreground">⌄</span></button>
                {organizationOpen && <div className="absolute right-0 top-11 z-40 w-52 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg">{organizationOptions.map((item) => <button key={item} type="button" onClick={() => { setOrganization(item); setOrganizationOpen(false) }} className={`w-full rounded-lg px-3 py-2 text-left text-xs hover:bg-accent ${organization === item ? 'bg-accent font-semibold' : ''}`}>{item}</button>)}</div>}
              </div>

              <div className="relative hidden md:block" onClick={(event) => event.stopPropagation()}>
                <button type="button" onClick={() => { setPeriodOpen(!periodOpen); setOrganizationOpen(false); setNotificationsOpen(false) }} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs hover:bg-accent"><span aria-hidden="true">▦</span><span>{period}</span><span className="text-muted-foreground">⌄</span></button>
                {periodOpen && <div className="absolute right-0 top-11 z-40 w-40 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg">{periodOptions.map((item) => <button key={item} type="button" onClick={() => { setPeriod(item); setPeriodOpen(false) }} className={`w-full rounded-lg px-3 py-2 text-left text-xs hover:bg-accent ${period === item ? 'bg-accent font-semibold' : ''}`}>{item}</button>)}</div>}
              </div>

              <div className="relative" onClick={(event) => event.stopPropagation()}>
                <button type="button" aria-label="Toggle notifications" onClick={() => { setNotificationsOpen(!notificationsOpen); setOrganizationOpen(false); setPeriodOpen(false) }} className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-border text-sm hover:bg-accent">♧<span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-destructive" /></button>
                {notificationsOpen && <div className="absolute right-0 top-10 z-40 w-64 rounded-xl border border-border bg-popover p-4 text-popover-foreground shadow-lg"><p className="text-sm font-semibold">Notifications</p><div className="mt-3 space-y-3 text-xs"><p className="border-l-2 border-destructive pl-2 text-muted-foreground"><span className="font-medium text-foreground">12 low-stock alerts</span><br />Inventory needs review.</p><p className="border-l-2 border-primary pl-2 text-muted-foreground"><span className="font-medium text-foreground">3 organizations updated</span><br />Latest activity is available.</p></div><button type="button" onClick={() => { setNotificationsOpen(false); setNotice('You’re all caught up on mock notifications.') }} className="mt-3 text-xs font-medium text-primary">Mark all as read</button></div>}
              </div>

              <button type="button" aria-label="Toggle dark mode" onClick={(event) => { event.stopPropagation(); setDarkMode(!darkMode) }} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border text-sm hover:bg-accent">{darkMode ? '☀' : '◐'}</button>
              <div className="flex shrink-0 items-center gap-2 pl-1"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">E</div><div className="hidden sm:block"><p className="text-xs font-semibold leading-4">Eliot</p><p className="text-[10px] text-muted-foreground">Super Admin</p></div></div>
            </div>
            <div className="flex gap-2 overflow-x-auto border-t border-border px-3 py-2 lg:hidden">
              {navigation.map((item) => <button key={item.label} type="button" onClick={() => navigateTo(item.label)} className={`shrink-0 rounded-md px-2.5 py-1.5 text-[11px] ${activeSection === item.label ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'}`}>{item.label}</button>)}
              <button type="button" onClick={() => navigateTo('Design System')} className={`shrink-0 rounded-md px-2.5 py-1.5 text-[11px] ${activeSection === 'Design System' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'}`}>Design System</button>
            </div>
            <div className="flex gap-2 overflow-x-auto px-3 pb-2 sm:hidden">
              <select aria-label="Select organization" value={organization} onChange={(event) => setOrganization(event.target.value as OrganizationName)} className="max-w-40 rounded-md border border-border bg-card px-2 py-1.5 text-[11px] text-foreground">{organizationOptions.map((item) => <option key={item} value={item}>{item}</option>)}</select>
              <select aria-label="Select date range" value={period} onChange={(event) => setPeriod(event.target.value as PeriodName)} className="rounded-md border border-border bg-card px-2 py-1.5 text-[11px] text-foreground">{periodOptions.map((item) => <option key={item} value={item}>{item}</option>)}</select>
            </div>
          </header>

          <div className="mx-auto max-w-[1500px] px-4 py-5 sm:px-6 sm:py-6 xl:px-8">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div><p className="text-[9px] font-bold uppercase tracking-[0.2em] text-primary">Control Center · {activeSection}</p><h1 className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">{activeSection === 'Overview' ? 'Good morning, Eliot' : activeSection}</h1><p className="mt-1 text-xs text-muted-foreground">{sectionDescription[activeSection]}</p></div>
              <div className="flex gap-2"><button type="button" onClick={exportCurrentView} className="rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium hover:bg-accent">⇩ <span className="ml-1">Export</span></button><button type="button" onClick={() => activeSection === 'Reports' ? setReportsOpen(true) : navigateTo('Reports')} className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90">▤ <span className="ml-1">View reports</span></button></div>
            </div>

            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground"><span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-chart-2" /> {activeSection === 'Overview' ? 'Live overview' : activeSection} · {organization}</span><span>{notice || `Updated just now · ${period}`}</span></div>

            {activeSection === 'Overview' && <>
              <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6 xl:gap-3" aria-label="Key performance indicators">{visibleMetrics.map((metric) => <MetricCard key={metric.label} metric={metric} />)}</section>
              <section className="mt-3 grid grid-cols-1 gap-3 xl:grid-cols-[1.65fr_1fr]" aria-label="Revenue analytics">
                <article className="min-w-0 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5">
                  <div className="mb-3 flex items-start justify-between gap-2"><div><h2 className="text-sm font-semibold">Revenue over time</h2><p className="mt-1 text-[10px] text-muted-foreground">Monthly revenue by organization</p></div><span className="text-sm text-muted-foreground">···</span></div>
                  <div className="h-56 w-full sm:h-64"><ResponsiveContainer width="100%" height="100%"><AreaChart data={revenueData} margin={{ top: 8, right: 4, bottom: 0, left: -18 }}>
                    <defs><linearGradient id="appliancesFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.13} /><stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0} /></linearGradient><linearGradient id="instrumentsFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--chart-3)" stopOpacity={0.12} /><stop offset="100%" stopColor="var(--chart-3)" stopOpacity={0} /></linearGradient><linearGradient id="vehiclesFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.12} /><stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} /></linearGradient></defs>
                    <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }} /><YAxis domain={[0, 6]} ticks={[0, 2, 4, 6]} axisLine={false} tickLine={false} tickFormatter={(value: number) => `₱${value}M`} tick={{ fill: 'var(--muted-foreground)', fontSize: 9 }} />
                    {visibleRevenueSeries.map((series) => <Area key={series.key} type="monotone" dataKey={series.key} stroke={series.color} strokeWidth={1.8} fill={series.fill} />)}
                  </AreaChart></ResponsiveContainer></div>
                  <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-2 text-[10px] text-muted-foreground">{visibleRevenueSeries.map((series) => <span key={series.key} className="flex items-center gap-1.5"><span className={`h-2 w-2 rounded-full ${series.key === 'appliances' ? 'bg-chart-2' : series.key === 'instruments' ? 'bg-chart-3' : 'bg-chart-1'}`} />{series.label}</span>)}</div>
                </article>
                <article className="min-w-0 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5">
                  <div><h2 className="text-sm font-semibold">Revenue share</h2><p className="mt-1 text-[10px] text-muted-foreground">By organization</p></div>
                  <div className="relative mx-auto mt-1 h-52 w-full max-w-[280px] sm:h-56"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={shareData} dataKey="value" nameKey="name" innerRadius="63%" outerRadius="83%" paddingAngle={3} stroke="var(--card)" strokeWidth={2}>{shareData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Pie></PieChart></ResponsiveContainer><div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="text-[10px] text-muted-foreground">Total</span><span className="mt-1 text-center text-sm font-semibold">{metrics[0].value}</span></div></div>
                  <div className="space-y-2 pt-1">{shareData.map((item) => <div key={item.name} className="flex items-center justify-between text-[10px]"><span className="flex items-center gap-2 text-muted-foreground"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />{item.name}</span><span className="font-semibold text-card-foreground">{item.value}%</span></div>)}</div>
                </article>
              </section>
            </>}

            {activeSection === 'Organizations' && <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"><div className="border-b border-border p-4 sm:p-5"><h2 className="text-sm font-semibold">Organizations</h2><p className="mt-1 text-xs text-muted-foreground">{visibleOrganizations.length} organizations in the current view</p></div><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-xs"><thead className="bg-muted/60 text-muted-foreground"><tr>{['Organization', 'Org ID', 'Users', 'Orders', 'Revenue', 'Status', ''].map((label) => <th key={label} className="px-4 py-3 font-medium">{label}</th>)}</tr></thead><tbody>{visibleOrganizations.map((item) => <tr key={item.code} className="border-t border-border"><td className="px-4 py-3 font-medium">{item.name}</td><td className="px-4 py-3 font-mono text-muted-foreground">{item.code}</td><td className="px-4 py-3">{item.users}</td><td className="px-4 py-3">{item.orders}</td><td className="px-4 py-3 font-medium">{item.revenue}</td><td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-[10px] ${statusStyle(item.status)}`}>{item.status}</span></td><td className="px-4 py-3"><button type="button" onClick={() => { setOrganization(item.name as OrganizationName); navigateTo('Overview') }} className="font-medium text-primary">View</button></td></tr>)}</tbody></table></div></section>}

            {activeSection === 'Sales & Orders' && <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"><div className="border-b border-border p-4 sm:p-5"><h2 className="text-sm font-semibold">Sales & Orders</h2><p className="mt-1 text-xs text-muted-foreground">Recent mock orders across the selected organization.</p></div><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-xs"><thead className="bg-muted/60 text-muted-foreground"><tr>{['Order', 'Customer', 'Organization', 'Date', 'Amount', 'Status'].map((label) => <th key={label} className="px-4 py-3 font-medium">{label}</th>)}</tr></thead><tbody>{visibleOrders.map((item) => <tr key={item.id} className="border-t border-border"><td className="px-4 py-3 font-mono font-medium text-primary">{item.id}</td><td className="px-4 py-3 font-medium">{item.customer}</td><td className="px-4 py-3 text-muted-foreground">{item.organization}</td><td className="px-4 py-3 text-muted-foreground">{item.date}</td><td className="px-4 py-3 font-medium">{item.amount}</td><td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-[10px] ${statusStyle(item.status)}`}>{item.status}</span></td></tr>)}</tbody></table></div></section>}

            {activeSection === 'Inventory' && <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4 sm:p-5"><div><h2 className="text-sm font-semibold">Inventory alerts</h2><p className="mt-1 text-xs text-muted-foreground">Mock stock counts that have reached their reorder threshold.</p></div><span className="rounded-full bg-destructive/10 px-2.5 py-1 text-[10px] font-semibold text-destructive">{visibleInventory.length} items need attention</span></div><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-xs"><thead className="bg-muted/60 text-muted-foreground"><tr>{['SKU', 'Product', 'Organization', 'Department', 'Stock', 'Reorder at', 'Status'].map((label) => <th key={label} className="px-4 py-3 font-medium">{label}</th>)}</tr></thead><tbody>{visibleInventory.map((item) => <tr key={item.sku} className="border-t border-border"><td className="px-4 py-3 font-mono text-muted-foreground">{item.sku}</td><td className="px-4 py-3 font-medium">{item.item}</td><td className="px-4 py-3">{item.organization}</td><td className="px-4 py-3">{item.department}</td><td className="px-4 py-3 font-semibold">{item.stock}</td><td className="px-4 py-3 text-muted-foreground">{item.reorder}</td><td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-[10px] ${statusStyle(item.status)}`}>{item.status}</span></td></tr>)}</tbody></table></div></section>}

            {activeSection === 'Customers' && <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"><div className="border-b border-border p-4 sm:p-5"><h2 className="text-sm font-semibold">Customers</h2><p className="mt-1 text-xs text-muted-foreground">Customer accounts and order activity across organizations.</p></div><div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-xs"><thead className="bg-muted/60 text-muted-foreground"><tr>{['Customer', 'Organization', 'Orders', 'Lifetime value', 'Status'].map((label) => <th key={label} className="px-4 py-3 font-medium">{label}</th>)}</tr></thead><tbody>{visibleCustomers.map((item) => <tr key={item.name} className="border-t border-border"><td className="px-4 py-3"><p className="font-medium">{item.name}</p><p className="mt-1 text-[10px] text-muted-foreground">{item.email}</p></td><td className="px-4 py-3">{item.organization}</td><td className="px-4 py-3">{item.orders}</td><td className="px-4 py-3 font-medium">{item.lifetimeValue}</td><td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-[10px] ${statusStyle(item.status)}`}>{item.status}</span></td></tr>)}</tbody></table></div></section>}

            {activeSection === 'Staff & Roles' && <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
              <div className="flex flex-col gap-4 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"><div><h2 className="text-sm font-semibold">Staff & Roles</h2><p className="mt-1 text-xs text-muted-foreground">Assign each mock user to a department and role. Updates are held in local page state.</p></div><div className="flex flex-wrap gap-2"><select aria-label="Filter by department" value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value as 'All departments' | Department)} className="rounded-lg border border-border bg-background px-3 py-2 text-xs"><option>All departments</option>{departments.map((department) => <option key={department} value={department}>{department}</option>)}</select><select aria-label="Filter by status" value={staffStatusFilter} onChange={(event) => setStaffStatusFilter(event.target.value as 'All statuses' | StaffStatus)} className="rounded-lg border border-border bg-background px-3 py-2 text-xs"><option>All statuses</option><option>Active</option><option>Invited</option><option>Suspended</option></select></div></div>
              <div className="grid grid-cols-2 gap-3 border-b border-border p-4 sm:grid-cols-4"><div className="rounded-lg bg-muted/50 p-3"><p className="text-[10px] text-muted-foreground">Total users</p><p className="mt-1 text-lg font-semibold">{visibleStaff.length}</p></div><div className="rounded-lg bg-muted/50 p-3"><p className="text-[10px] text-muted-foreground">Active</p><p className="mt-1 text-lg font-semibold">{visibleStaff.filter((member) => member.status === 'Active').length}</p></div><div className="rounded-lg bg-muted/50 p-3"><p className="text-[10px] text-muted-foreground">Invited</p><p className="mt-1 text-lg font-semibold">{visibleStaff.filter((member) => member.status === 'Invited').length}</p></div><div className="rounded-lg bg-muted/50 p-3"><p className="text-[10px] text-muted-foreground">Departments</p><p className="mt-1 text-lg font-semibold">{new Set(visibleStaff.map((member) => member.department)).size}</p></div></div>
              <div className="hidden overflow-x-auto md:block"><table className="w-full min-w-[1040px] text-left text-xs"><thead className="bg-muted/60 text-muted-foreground"><tr>{['User', 'Organization', 'Department', 'Role', 'Status', 'Last active'].map((label) => <th key={label} className="px-4 py-3 font-medium">{label}</th>)}</tr></thead><tbody>{visibleStaff.map((member) => <tr key={member.id} className="border-t border-border"><td className="px-4 py-3"><div className="flex items-center gap-2.5"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-[10px] font-semibold text-primary">{member.name.split(' ').map((part) => part[0]).join('')}</span><span><span className="block font-medium">{member.name}</span><span className="mt-0.5 block text-[10px] text-muted-foreground">{member.email} · {member.id}</span></span></div></td><td className="px-4 py-3">{member.organization}</td><td className="px-4 py-3"><select aria-label={`Department for ${member.name}`} value={member.department} onChange={(event) => updateStaff(member.id, 'department', event.target.value as Department)} className="max-w-40 rounded-md border border-border bg-background px-2 py-1.5 text-xs">{departments.map((department) => <option key={department} value={department}>{department}</option>)}</select></td><td className="px-4 py-3"><select aria-label={`Role for ${member.name}`} value={member.role} onChange={(event) => updateStaff(member.id, 'role', event.target.value as StaffRole)} className="max-w-44 rounded-md border border-border bg-background px-2 py-1.5 text-xs">{roles.map((role) => <option key={role} value={role}>{role}</option>)}</select></td><td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-[10px] ${statusStyle(member.status)}`}>{member.status}</span></td><td className="px-4 py-3 text-muted-foreground">{member.lastActive}</td></tr>)}</tbody></table></div>
              <div className="space-y-3 p-3 md:hidden">{visibleStaff.map((member) => <article key={member.id} className="rounded-xl border border-border p-3"><div className="flex items-start justify-between gap-2"><div className="flex items-center gap-2.5"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-[10px] font-semibold text-primary">{member.name.split(' ').map((part) => part[0]).join('')}</span><div><p className="text-xs font-semibold">{member.name}</p><p className="mt-0.5 text-[10px] text-muted-foreground">{member.email}</p></div></div><span className={`rounded-full px-2 py-1 text-[10px] ${statusStyle(member.status)}`}>{member.status}</span></div><p className="mt-3 text-[10px] text-muted-foreground">{member.organization} · {member.lastActive}</p><div className="mt-3 grid grid-cols-2 gap-2"><label className="space-y-1 text-[10px] text-muted-foreground">Department<select aria-label={`Department for ${member.name}`} value={member.department} onChange={(event) => updateStaff(member.id, 'department', event.target.value as Department)} className="w-full rounded-md border border-border bg-background px-2 py-2 text-xs text-foreground">{departments.map((department) => <option key={department} value={department}>{department}</option>)}</select></label><label className="space-y-1 text-[10px] text-muted-foreground">Role<select aria-label={`Role for ${member.name}`} value={member.role} onChange={(event) => updateStaff(member.id, 'role', event.target.value as StaffRole)} className="w-full rounded-md border border-border bg-background px-2 py-2 text-xs text-foreground">{roles.map((role) => <option key={role} value={role}>{role}</option>)}</select></label></div></article>)}</div>
              {visibleStaff.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">No users match these filters.</p>}
            </section>}

            {activeSection === 'Reports' && <div className="space-y-3"><section className="grid gap-3 sm:grid-cols-3">{metrics.slice(0, 3).map((metric) => <div key={metric.label} className="rounded-xl border border-border bg-card p-4 shadow-sm"><p className="text-xs text-muted-foreground">{metric.label}</p><p className="mt-2 text-xl font-semibold">{metric.value}</p><p className="mt-1 text-[10px] text-chart-2">{metric.change} vs previous period</p></div>)}</section><section className="grid grid-cols-1 gap-3 xl:grid-cols-[1.65fr_1fr]"><article className="rounded-xl border border-border bg-card p-4 sm:p-5"><h2 className="text-sm font-semibold">Revenue performance</h2><p className="mt-1 text-[10px] text-muted-foreground">Monthly sample data by organization</p><div className="mt-3 h-64"><ResponsiveContainer width="100%" height="100%"><AreaChart data={revenueData}><CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }} />{visibleRevenueSeries.map((series) => <Area key={series.key} type="monotone" dataKey={series.key} stroke={series.color} fill={series.color} fillOpacity={0.08} />)}</AreaChart></ResponsiveContainer></div></article><article className="rounded-xl border border-border bg-card p-4 sm:p-5"><h2 className="text-sm font-semibold">Revenue composition</h2><p className="mt-1 text-[10px] text-muted-foreground">Share by organization</p><div className="mt-3 h-64"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={shareData} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="82%">{shareData.map((item) => <Cell key={item.name} fill={item.color} />)}</Pie></PieChart></ResponsiveContainer></div><button type="button" onClick={exportCurrentView} className="mt-2 w-full rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-accent">Export current report</button></article></section></div>}

            {activeSection === 'Activity Log' && <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"><div className="border-b border-border p-4 sm:p-5"><h2 className="text-sm font-semibold">Activity log</h2><p className="mt-1 text-xs text-muted-foreground">Recent mock events across the admin workspace.</p></div><div className="divide-y divide-border">{visibleActivities.map((item, index) => <div key={`${item.action}-${index}`} className="flex gap-3 p-4"><span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs text-primary">{item.type === 'Inventory' ? '△' : item.type === 'Sales' ? '▤' : '◷'}</span><div className="min-w-0 flex-1"><p className="text-xs font-medium">{item.action}</p><p className="mt-1 truncate text-[11px] text-muted-foreground">{item.user} · {item.target}</p></div><span className="shrink-0 text-[10px] text-muted-foreground">{item.time}</span></div>)}</div></section>}

            {activeSection === 'Settings' && <section className="grid gap-3 lg:grid-cols-[1fr_1fr]"><article className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5"><h2 className="text-sm font-semibold">Organization preferences</h2><p className="mt-1 text-xs text-muted-foreground">Prototype settings apply only to this page session.</p><label className="mt-5 block space-y-1.5 text-xs font-medium">Workspace name<input defaultValue="SZKC Industry" className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label><label className="mt-4 block space-y-1.5 text-xs font-medium">Default organization<select value={organization} onChange={(event) => setOrganization(event.target.value as OrganizationName)} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal">{organizationOptions.map((item) => <option key={item} value={item}>{item}</option>)}</select></label><p className="mt-4 text-[10px] text-muted-foreground">Changes to the workspace name are visual only in this mockup.</p></article><article className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5"><h2 className="text-sm font-semibold">Notifications</h2><p className="mt-1 text-xs text-muted-foreground">Choose which sample updates appear in your workspace.</p><div className="mt-4 space-y-4">{([['dailyDigest', 'Daily operations digest'], ['lowStockAlerts', 'Low-stock alerts'], ['securityAlerts', 'Security and access alerts'], ['weeklyReport', 'Weekly performance report']] as const).map(([key, label]) => <label key={key} className="flex items-center justify-between gap-4 text-xs"><span>{label}</span><input type="checkbox" checked={settings[key]} onChange={(event) => setSettings((current) => ({ ...current, [key]: event.target.checked }))} className="h-4 w-4 accent-primary" /></label>)}</div></article></section>}

            {activeSection === 'Design System' && <section className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6"><h2 className="text-sm font-semibold">Theme tokens</h2><p className="mt-1 text-xs text-muted-foreground">Color swatches use shadcn semantic tokens so they follow the active theme.</p><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{[{ name: 'Background', style: 'bg-background text-foreground border-border' }, { name: 'Foreground', style: 'bg-foreground text-background' }, { name: 'Primary', style: 'bg-primary text-primary-foreground' }, { name: 'Secondary', style: 'bg-secondary text-secondary-foreground' }, { name: 'Muted', style: 'bg-muted text-muted-foreground' }, { name: 'Accent', style: 'bg-accent text-accent-foreground' }, { name: 'Destructive', style: 'bg-destructive text-background' }, { name: 'Card', style: 'bg-card text-card-foreground border-border' }, { name: 'Sidebar', style: 'dark bg-sidebar text-sidebar-foreground border-sidebar-border' }].map((token) => <div key={token.name} className={`flex min-h-20 items-end rounded-xl border p-3 text-xs font-medium ${token.style}`}>{token.name}</div>)}</div><div className="mt-6 rounded-xl border border-border p-4"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">Typography</p><p className="mt-2 text-2xl font-semibold tracking-tight">Operations, in focus.</p><p className="mt-1 text-sm text-muted-foreground">Geist Sans · clear, compact, and readable across devices.</p></div></section>}
          </div>
        </main>
      </div>

      {reportsOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4" onClick={() => setReportsOpen(false)}><section role="dialog" aria-modal="true" aria-labelledby="reports-heading" onClick={(event) => event.stopPropagation()} className="w-full max-w-lg rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-xl sm:p-6"><div className="flex items-start justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">SZKC Industry</p><h2 id="reports-heading" className="mt-1 text-lg font-semibold">Executive report preview</h2><p className="mt-1 text-xs text-muted-foreground">{organization} · {period}</p></div><button type="button" onClick={() => setReportsOpen(false)} aria-label="Close report preview" className="flex h-8 w-8 items-center justify-center rounded-lg border border-border hover:bg-accent">×</button></div><div className="mt-5 grid grid-cols-2 gap-3">{metrics.slice(0, 4).map((metric) => <div key={metric.label} className="rounded-xl border border-border bg-muted/50 p-3"><p className="text-[10px] text-muted-foreground">{metric.label}</p><p className="mt-1 text-lg font-semibold">{metric.value}</p><p className="mt-1 text-[10px] text-chart-2">{metric.change} vs previous period</p></div>)}</div><p className="mt-4 text-xs leading-5 text-muted-foreground">This report preview uses sample dashboard data. Connect your reporting source when you wire up the application.</p><button type="button" onClick={() => { setReportsOpen(false); exportCurrentView() }} className="mt-5 w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90">Download current mock data CSV</button></section></div>}
    </div>
  )
}

export default Page
