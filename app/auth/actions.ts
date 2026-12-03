"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabase } from "@/lib/supabase-server";

export type AuthState = { error?: string; notice?: string; values?: { name?: string; email?: string } };

const clean = (data: FormData, key: string, max: number) =>
  String(data.get(key) ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);

// Only same-site paths, so a crafted link can never send someone to another website.
const safeNext = (data: FormData) => {
  const value = String(data.get("next") ?? "");
  return /^\/(?!\/)[A-Za-z0-9/_\-?=&%.]{0,200}$/.test(value) ? value : "/account";
};

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = clean(formData, "email", 120).toLowerCase();
  const password = String(formData.get("password") ?? "").slice(0, 72);
  if (!EMAIL.test(email) || !password) return { error: "Enter your email and password.", values: { email } };

  const supabase = await createSupabase();
  if (!supabase) return { error: "Sign-in is temporarily unavailable.", values: { email } };

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const needsConfirm = error.message.toLowerCase().includes("confirm");
    return {
      error: needsConfirm ? "Please confirm your email first. Check your inbox." : "Incorrect email or password.",
      values: { email },
    };
  }
  revalidatePath("/", "layout");
  redirect(safeNext(formData));
}

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const name = clean(formData, "name", 80);
  const email = clean(formData, "email", 120).toLowerCase();
  const password = String(formData.get("password") ?? "").slice(0, 72);
  const confirm = String(formData.get("confirm") ?? "").slice(0, 72);
  const values = { name, email };

  if (name.length < 2) return { error: "Please enter your full name.", values };
  if (!EMAIL.test(email)) return { error: "Please enter a valid email address.", values };
  if (password.length < 8) return { error: "Use a password with at least 8 characters.", values };
  if (password !== confirm) return { error: "The two passwords do not match.", values };

  const supabase = await createSupabase();
  if (!supabase) return { error: "Registration is temporarily unavailable.", values };

  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name } } });
  if (error) return { error: "We could not create that account. If you already registered, please log in.", values };

  if (!data.session) {
    // Email confirmation is switched on in Supabase.
    return { notice: "Account created. Check your email to confirm it, then log in.", values };
  }
  revalidatePath("/", "layout");
  redirect(safeNext(formData));
}

export async function logoutAction() {
  const supabase = await createSupabase();
  await supabase?.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
