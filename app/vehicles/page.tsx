import Link from "next/link";
import type { Metadata } from "next";
import VehicleCard from "@/components/VehicleCard";
import Reveal from "@/components/Reveal";
import { getCatalog } from "@/lib/catalog";

export const metadata: Metadata = { title: "Browse vehicles" };
type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const uniq = (list: (string | null)[]) => [...new Set(list.filter((x): x is string => !!x))].sort();

export default async function Vehicles({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const q = one(sp.q).trim().slice(0, 100).toLowerCase();
  const brand = one(sp.brand).slice(0, 100);
  const category = one(sp.category).slice(0, 100);
  const fuel = one(sp.fuel).slice(0, 80);
  const transmission = one(sp.transmission).slice(0, 80);
  const rawMaxPrice = Number(one(sp.max));
  const maxPrice = Number.isFinite(rawMaxPrice) && rawMaxPrice > 0 && rawMaxPrice <= 1_000_000_000 ? rawMaxPrice : 0;
  const allowedSorts = new Set(["newest", "price-asc", "price-desc", "mileage", "year"]);
  const requestedSort = one(sp.sort);
  const sort = allowedSorts.has(requestedSort) ? requestedSort : "newest";
  const all = await getCatalog();
  const availableCount = all.filter((unit) => unit.status === "In Stock").length;
  const reservedCount = all.filter((unit) => unit.status === "Reserved").length;
  let list = all.filter((u) => (!q || `${u.brand} ${u.name} ${u.category}`.toLowerCase().includes(q)) && (!brand || u.brand === brand) && (!category || u.category === category) && (!fuel || u.fuel === fuel) && (!transmission || u.transmission === transmission) && (!maxPrice || u.price <= maxPrice));
  list = [...list].sort((a, b) => {
    if (sort === "price-asc") return a.price - b.price;
    if (sort === "price-desc") return b.price - a.price;
    if (sort === "mileage") return (a.mileage_km ?? 0) - (b.mileage_km ?? 0);
    if (sort === "year") return (b.model_year ?? 0) - (a.model_year ?? 0);
    return new Date(b.added_at).getTime() - new Date(a.added_at).getTime();
  });
  const select = (name: string, label: string, value: string, options: string[]) => <label className="filter-field"><span>{label}</span><select name={name} defaultValue={value}><option value="">All {label.toLowerCase()}</option>{options.map((o) => <option key={o} value={o}>{o}</option>)}</select></label>;
  const activeFilters = Boolean(q || brand || category || fuel || transmission || maxPrice);

  return (
    <div className="catalog-page">
      <div className="catalog-banner"><div className="container"><span className="eyebrow eyebrow-light">PRE-OWNED VEHICLES IN BACOLOD</span><h1>Find the one that <em>fits you.</em></h1><p>Browse our current selection of pre-owned vehicles. Use the filters to make your search easier.</p><div className="catalog-banner-meta"><span>{availableCount} available</span><span>{reservedCount} reserved</span><span>{all.length} total vehicles</span></div></div></div>
      <div className="container section catalog-content">
        <Reveal><div className="catalog-toolbar"><div><span className="eyebrow">BROWSE INVENTORY</span><h2>{list.length} {list.length === 1 ? "vehicle" : "vehicles"} to explore</h2></div><Link href="/contact" className="text-link">Need help choosing?</Link></div></Reveal>
        <form className="filter-panel" method="get">
          <div className="filter-panel-title"><span>Refine your search</span>{activeFilters && <Link href="/vehicles">Clear all</Link>}</div>
          <div className="filter-grid">
            <label className="filter-field filter-search"><span>Keyword</span><input name="q" maxLength={100} defaultValue={one(sp.q).slice(0, 100)} placeholder="Try Toyota, Honda or Vios" /></label>
            {select("brand", "Brand", brand, uniq(all.map((u) => u.brand)))}
            {select("category", "Vehicle type", category, uniq(all.map((u) => u.category)))}
            {select("fuel", "Fuel type", fuel, uniq(all.map((u) => u.fuel)))}
            {select("transmission", "Transmission", transmission, uniq(all.map((u) => u.transmission)))}
            <label className="filter-field"><span>Maximum price (₱)</span><input name="max" type="number" min="0" max="1000000000" step="50000" defaultValue={maxPrice || ""} placeholder="No limit" /></label>
            <label className="filter-field"><span>Sort by</span><select name="sort" defaultValue={sort}><option value="newest">Recently listed</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="year">Newest model year</option><option value="mileage">Lowest mileage</option></select></label>
          </div>
          <div className="filter-actions"><button type="submit" className="button button-primary">Apply filters</button><Link href="/vehicles" className="button button-quiet">Reset search</Link></div>
        </form>
        {list.length === 0 ? <div className="empty-state empty-state-large"><h3>No matching vehicles</h3><p>Try adjusting your filters or clearing your search to see the full inventory.</p><Link href="/vehicles" className="button button-primary">Clear filters</Link></div> : <div className="vehicle-grid">{list.map((u, i) => <Reveal key={u.unit_id} delay={(i % 4) * .04}><VehicleCard unit={u} /></Reveal>)}</div>}
      </div>
    </div>
  );
}
