"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import ThemeToggle from "@/components/ThemeToggle";

const links = [
  { href: "/", label: "Home" },
  { href: "/vehicles", label: "Browse vehicles" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/contact", label: "Contact" },
];

export default function SiteHeader({ brand, signedIn = false }: { brand: string; signedIn?: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="brand-lockup" onClick={() => setOpen(false)} aria-label={`${brand} home`}>
          <span className="brand-name">{brand}<small>PRE-OWNED VEHICLES</small></span>
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={pathname === link.href || (link.href === "/vehicles" && pathname.startsWith("/vehicles")) ? "nav-link active" : "nav-link"}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          <ThemeToggle />
          <Link href={signedIn ? "/account" : "/login"} className="nav-link account-link">{signedIn ? "My account" : "Log in"}</Link>
          <Link href="/vehicles" className="button button-primary header-cta">Find a vehicle</Link>
          <button className="mobile-menu-button" type="button" onClick={() => setOpen((value) => !value)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-navigation">
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>
      <nav id="mobile-navigation" className={`mobile-nav${open ? " is-open" : ""}`} aria-label="Mobile navigation" aria-hidden={!open}>
        {links.map((link) => (
          <Link key={link.href} href={link.href} onClick={() => setOpen(false)} className={pathname === link.href || (link.href === "/vehicles" && pathname.startsWith("/vehicles")) ? "mobile-nav-link active" : "mobile-nav-link"} tabIndex={open ? 0 : -1}>
            {link.label}
          </Link>
        ))}
        <Link href={signedIn ? "/account" : "/login"} onClick={() => setOpen(false)} className="mobile-nav-link" tabIndex={open ? 0 : -1}>{signedIn ? "My account" : "Log in"}</Link>
      </nav>
    </header>
  );
}
