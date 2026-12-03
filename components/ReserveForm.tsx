"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { reserveAction, type ReserveState } from "@/app/reserve/actions";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="button button-primary button-full" disabled={pending}>
      {pending ? "Reserving…" : "Reserve this vehicle"}
    </button>
  );
}

export default function ReserveForm({ unitId, name, email }: { unitId: string; name: string; email: string }) {
  const [state, action] = useActionState<ReserveState, FormData>(reserveAction, {});
  const v = state.values;

  return (
    <form action={action} className="checkout-form">
      <input type="hidden" name="unit_id" value={unitId} />
      <div className="form-grid">
        <label className="form-field">Full name
          <input name="name" defaultValue={name} required minLength={2} maxLength={80} autoComplete="name" />
        </label>
        <label className="form-field">Email
          <input value={email} readOnly aria-readonly="true" />
        </label>
        <label className="form-field">Mobile number
          <input name="phone" defaultValue={v?.phone} required inputMode="tel" placeholder="09XX XXX XXXX" maxLength={20} autoComplete="tel" />
        </label>
        <label className="form-field">City
          <input name="city" defaultValue={v?.city} required minLength={2} maxLength={80} autoComplete="address-level2" />
        </label>
      </div>
      <label className="form-field">Message for the dealership (optional)
        <textarea name="note" defaultValue={v?.note} maxLength={300} rows={3} placeholder="Preferred visit day, financing questions, trade-in…" />
      </label>
      <label className="terms">
        <input type="checkbox" name="terms_ok" required />
        <span>I understand that reserving holds this vehicle for me, and that the viewing, test drive, payment and paperwork are completed at the dealership.</span>
      </label>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      <Submit />
    </form>
  );
}
