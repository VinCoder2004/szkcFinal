import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import AuthForm from "@/components/AuthForm";
import { getUser } from "@/lib/supabase-server";

export const metadata: Metadata = { title: "Log in", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const safeNext = (value: string | string[] | undefined) => {
  const v = Array.isArray(value) ? value[0] : value;
  return v && /^\/(?!\/)[A-Za-z0-9/_\-?=&%.]{0,200}$/.test(v) ? v : "/account";
};

export default async function LoginPage({ searchParams }: Props) {
  const next = safeNext((await searchParams).next);
  const { user } = await getUser();
  if (user) redirect(next);

  return (
    <div className="container section checkout-page">
      <div className="checkout-card auth-card">
        <span className="eyebrow">WELCOME BACK</span>
        <h1 className="checkout-title">Log in to your account.</h1>
        <AuthForm mode="login" next={next} />
        <p className="muted small"><Link href="/vehicles">Continue browsing without an account</Link></p>
      </div>
    </div>
  );
}
