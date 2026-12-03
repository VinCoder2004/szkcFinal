import Link from "next/link";
import Reveal from "@/components/Reveal";
import { store } from "@/lib/format";

export const metadata = { title: "Contact" };
export default function ContactPage() {
  const phoneHref = store.phone.replace(/[^+\d]/g, "");
  return (
    <div className="static-page">
      <section className="static-hero"><div className="container"><span className="eyebrow eyebrow-light">LET'S TALK</span><h1>Questions about a vehicle? <em>We're here to help.</em></h1><p>Reach out to ask about the current inventory or arrange a visit to the showroom.</p></div></section>
      <div className="container section static-content contact-page-grid">
        <Reveal><div className="contact-intro"><span className="eyebrow">CONTACT THE DEALERSHIP</span><h2>Start with a conversation.</h2><p>Found something you like? Mention the vehicle name or reference code so the team can help you with the right details.</p><Link href="/vehicles" className="text-link">Browse available vehicles</Link></div></Reveal>
        <Reveal delay={.1}><div className="contact-info-card"><div className="contact-info-row"><div><small>SHOWROOM LOCATION</small><strong>{store.location}</strong><p>Contact the dealership for directions and viewing arrangements.</p></div></div>{store.phone && <div className="contact-info-row"><div><small>PHONE</small><strong>{store.phone}</strong><p>Call the dealership to ask about a vehicle.</p><a href={`tel:${phoneHref}`} className="text-link">Call now</a></div></div>}</div></Reveal>
      </div>
    </div>
  );
}
