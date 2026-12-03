import Link from "next/link";
import type { Metadata } from "next";
import { store } from "@/lib/format";

export const metadata: Metadata = { title: "Vehicle reserved", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ReserveSuccess({ searchParams }: Props) {
  const raw = (await searchParams).ref;
  const value = Array.isArray(raw) ? raw[0] : raw;
  const ref = value && /^[A-Za-z0-9-]{3,64}$/.test(value) ? value : null;

  return (
    <div className="container section checkout-page">
      <div className="checkout-card success-card">
        <span className="eyebrow">RESERVED</span>
        <h1 className="checkout-title">Your vehicle is on hold.</h1>
        {ref && <div className="summary-row summary-total"><span>Reservation reference</span><strong>{ref}</strong></div>}
        <p className="muted">What happens next:</p>
        <ol className="next-steps">
          <li>Visit {store.name} at {store.location}{store.phone ? ` or call ${store.phone}` : ""} and mention your reference.</li>
          <li>View the vehicle and take a test drive. Bring a valid ID.</li>
          <li>Complete the payment and paperwork at the dealership, then take delivery.</li>
        </ol>
        <p className="muted small">You can follow the status of your reservation anytime in your account. Reservations that are not confirmed may be released after a few days.</p>
        <div className="success-actions">
          <Link href="/account" className="button button-primary">View my reservations</Link>
          <Link href="/vehicles" className="button button-outline">Browse more vehicles</Link>
        </div>
      </div>
    </div>
  );
}
