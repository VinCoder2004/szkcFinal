import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { logoutAction } from "@/app/auth/actions";
import { cancelReservationAction } from "@/app/reserve/actions";
import { peso, store } from "@/lib/format";
import { getUser } from "@/lib/supabase-server";

export const metadata: Metadata = { title: "My reservations", robots: { index: false, follow: false } };

type Reservation = {
  id: string;
  status: "Pending" | "Processing" | "Paid" | "Cancelled";
  ordered_at: string;
  amount: number;
  unit_id: string | null;
  name: string;
  model_year: number | null;
  color: string | null;
};

const LABEL: Record<Reservation["status"], { title: string; text: string; tone: string }> = {
  Pending: { title: "Reserved", text: "Your vehicle is on hold. Visit the dealership for a viewing and test drive.", tone: "pill-wait" },
  Processing: { title: "Approved", text: "The dealership confirmed your deal. Complete payment and paperwork to take delivery.", tone: "pill-ok" },
  Paid: { title: "Completed", text: "Payment received and the vehicle has been delivered. Thank you!", tone: "pill-ok" },
  Cancelled: { title: "Cancelled", text: "This reservation was cancelled and the vehicle is back in the showroom.", tone: "pill-off" },
};

export default async function AccountPage() {
  const { supabase, user } = await getUser();
  if (!supabase || !user) redirect("/login?next=/account");

  const { data } = await supabase.from("vehicle_my_reservations").select("*").order("ordered_at", { ascending: false });
  const rows = ((data ?? []) as Reservation[]).map((r) => ({ ...r, amount: Number(r.amount) }));
  const fullName = String(user.user_metadata?.full_name ?? "") || user.email;

  return (
    <div className="container section checkout-page">
      <div className="account-head">
        <div>
          <span className="eyebrow">MY ACCOUNT</span>
          <h1 className="checkout-title">Hello, {fullName}.</h1>
          <p className="muted">{user.email}</p>
        </div>
        <form action={logoutAction}><button type="submit" className="button button-outline">Log out</button></form>
      </div>

      <section className="checkout-card">
        <span className="eyebrow">MY RESERVATIONS</span>
        {rows.length === 0 ? (
          <p className="muted">You have no reservations yet. <Link href="/vehicles" className="auth-switch">Browse the showroom</Link></p>
        ) : (
          <ul className="res-list">
            {rows.map((r) => {
              const info = LABEL[r.status] ?? LABEL.Pending;
              return (
                <li key={r.id} className="res-item">
                  <div>
                    <strong>{r.model_year ? `${r.model_year} ` : ""}{r.name}</strong>
                    <p className="muted small">{r.color ?? ""} · Ref {r.id} · {String(r.ordered_at).slice(0, 10)}</p>
                    <p className="muted">{info.text}</p>
                  </div>
                  <div className="res-side">
                    <span className={`pill ${info.tone}`}>{info.title}</span>
                    <strong>{peso(r.amount)}</strong>
                    {r.status === "Pending" && (
                      <form action={cancelReservationAction}>
                        <input type="hidden" name="order_id" value={r.id} />
                        <button type="submit" className="button button-outline">Cancel reservation</button>
                      </form>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p className="muted small">Visit {store.name} at {store.location}{store.phone ? ` or call ${store.phone}` : ""}. Bring a valid ID and mention your reference number.</p>
      </section>
    </div>
  );
}
