import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import AuthForm from "@/components/AuthForm";
import { getUser } from "@/lib/supabase-server";

export const metadata: Metadata = { title: "Create account", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const safeNext = (value: string | string[] | undefined) => {
  const v = Array.isArray(value) ? value[0] : value;
  return v && /^\/(?!\/)[A-Za-z0-9/_\-?=&%.]{0,200}$/.test(v) ? v : "/account";
};

export default async function RegisterPage({ searchParams }: Props) {
  const next = safeNext((await searchParams).next);
  const { user } = await getUser();
  if (user) redirect(next);

  return (
    <div className="container section checkout-page">
      <div className="checkout-card auth-card">
        <span className="eyebrow">CREATE AN ACCOUNT</span>
        <h1 className="checkout-title">Register to reserve a vehicle.</h1>
        <p className="muted">An account lets you reserve a car and follow your reservation until you visit the dealership.</p>
        <AuthForm mode="register" next={next} />
        <p className="muted small"><Link href="/vehicles">Continue browsing without an account</Link></p>
      </div>
    </div>
  );
}
