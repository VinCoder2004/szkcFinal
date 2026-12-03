import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import ReserveForm from "@/components/ReserveForm";
import { getCatalog } from "@/lib/catalog";
import { km, peso } from "@/lib/format";
import { vehicleImage } from "@/lib/images";
import { getUser } from "@/lib/supabase-server";

export const metadata: Metadata = { title: "Reserve a vehicle", robots: { index: false, follow: false } };

type Props = { params: Promise<{ id: string }> };

export default async function ReservePage({ params }: Props) {
  const id = (await params).id;
  const { user } = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/reserve/${id}`)}`);

  const unit = (await getCatalog()).find((item) => item.unit_id === id);
  if (!unit) notFound();
  const title = `${unit.model_year ? `${unit.model_year} ` : ""}${unit.name}`;

  if (unit.status !== "In Stock") {
    return (
      <div className="container section checkout-page">
        <div className="checkout-card">
          <span className="eyebrow">NOT AVAILABLE</span>
          <h1 className="checkout-title">This vehicle is no longer available.</h1>
          <p className="muted">It has been reserved or sold. Browse the other vehicles in the showroom.</p>
          <Link href="/vehicles" className="button button-primary">Back to showroom</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container section checkout-page">
      <Link href={`/vehicles/${encodeURIComponent(unit.unit_id)}`} className="back-link">Back to vehicle</Link>
      <div className="checkout-layout">
        <section className="checkout-card">
          <span className="eyebrow">RESERVE THIS VEHICLE</span>
          <h1 className="checkout-title">Hold it for your visit.</h1>
          <ReserveForm unitId={unit.unit_id} name={String(user.user_metadata?.full_name ?? "")} email={user.email ?? ""} />
        </section>
        <aside className="checkout-card checkout-summary">
          <span className="eyebrow">YOUR VEHICLE</span>
          <div className="summary-photo">
            <Image src={vehicleImage(unit.sku)} alt={title} fill sizes="(max-width: 900px) 100vw, 380px" />
          </div>
          <h2>{title}</h2>
          <p className="muted">{unit.color} · {km(unit.mileage_km)} · {unit.transmission ?? "Not specified"}</p>
          <div className="summary-row"><span>Listing reference</span><strong>{unit.unit_id}</strong></div>
          <div className="summary-row summary-total"><span>Price</span><strong>{peso(unit.price)}</strong></div>
          <p className="muted small">No payment is taken online. You pay at the dealership after your viewing and test drive.</p>
        </aside>
      </div>
    </div>
  );
}
