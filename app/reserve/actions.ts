"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabase } from "@/lib/supabase-server";

export type ReserveState = { error?: string; values?: { phone: string; city: string; note: string } };

const MESSAGES: Record<string, string> = {
  sign_in_required: "Please log in to reserve a vehicle.",
  email_not_verified: "Please confirm your email address first (check your inbox), then try again.",
  unit_unavailable: "Sorry, this vehicle was just reserved or sold. Please choose another one.",
  limit_reached: "You already have 2 active reservations. Visit the dealership or cancel one first.",
  busy: "We are receiving many requests right now. Please try again in a little while.",
  reservations_disabled: "Online reservations are temporarily unavailable. Please contact the dealership.",
  invalid_input: "Please check your details and try again.",
  account_conflict: "This email is already linked to another account. Please contact the dealership.",
};

const clean = (data: FormData, key: string, max: number) =>
  String(data.get(key) ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);

export async function reserveAction(_prev: ReserveState, formData: FormData): Promise<ReserveState> {
  const unitId = clean(formData, "unit_id", 64);
  const name = clean(formData, "name", 80);
  const values = { phone: clean(formData, "phone", 20), city: clean(formData, "city", 80), note: clean(formData, "note", 300) };

  if (
    !/^[A-Za-z0-9_-]{1,64}$/.test(unitId) ||
    name.length < 2 ||
    !/^\+?[0-9][0-9 -]{8,16}$/.test(values.phone) ||
    values.city.length < 2
  ) {
    return { error: MESSAGES.invalid_input, values };
  }
  if (formData.get("terms_ok") !== "on") {
    return { error: "Please agree to the reservation terms to continue.", values };
  }

  const supabase = await createSupabase();
  if (!supabase) return { error: MESSAGES.reservations_disabled, values };
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/login?next=${encodeURIComponent(`/reserve/${unitId}`)}`);

  const { data, error } = await supabase.rpc("vehicle_reserve_online", {
    p_unit_id: unitId,
    p_name: name,
    p_phone: values.phone,
    p_city: values.city,
    p_note: values.note || null,
  });
  if (error) {
    return { error: MESSAGES[error.message] ?? "Something went wrong. Please try again or contact the dealership.", values };
  }

  revalidatePath("/", "layout"); // the reserved vehicle shows as Reserved right away
  redirect(`/reserve/success?ref=${encodeURIComponent(String(data))}`);
}

export async function cancelReservationAction(formData: FormData) {
  const id = clean(formData, "order_id", 40);
  if (!/^[A-Za-z0-9-]{3,40}$/.test(id)) return;
  const supabase = await createSupabase();
  if (!supabase) return;
  await supabase.rpc("vehicle_cancel_my_reservation", { p_order_id: id });
  revalidatePath("/", "layout");
  redirect("/account");
}
