import Link from "next/link";
import Reveal from "@/components/Reveal";
import { store } from "@/lib/format";

export const metadata = { title: "How it works" };

const steps = [
  { number: "01", title: "Explore the listings", description: "Browse the current pre-owned cars, motorcycles and other vehicles. Use the filters to narrow down the options." },
  { number: "02", title: "Talk to the dealership", description: "Found something interesting? Call the dealership to ask about the vehicle, its condition, availability and other details." },
  { number: "03", title: "Arrange a visit", description: "Coordinate with the dealership to view the vehicle in person before deciding what to do next." },
];

export default function HowItWorksPage() {
  return (
    <div className="static-page how-page">
      <section className="static-hero how-hero"><div className="container"><span className="eyebrow eyebrow-light">A SIMPLE WAY TO START</span><h1>From browsing to <em>seeing it in person.</em></h1><p>Take your time exploring pre-owned vehicles. When you have questions, the dealership is there to help.</p></div></section>
      <div className="container section static-content">
        <Reveal><div className="how-intro"><span className="eyebrow">THREE SIMPLE STEPS</span><h2>Start with what matters to you.</h2><p>There is no online checkout here. Browse the listings, speak directly with the dealership, and arrange a visit to learn more.</p></div></Reveal>
        <div className="how-steps">{steps.map(({ number, title, description }, index) => <Reveal key={number} delay={index * .08}><article className="how-step"><div className="how-step-top"><span>{number}</span></div><h3>{title}</h3><p>{description}</p></article></Reveal>)}</div>
        <div className="how-note"><strong>A quick note about vehicle information</strong><p>Listings show the details currently available in the catalog. For the latest availability, vehicle condition, history and viewing arrangements, please confirm directly with {store.name}.</p></div>
        <div className="static-cta"><div><h2>Ready to look around?</h2><p>See what is currently listed in the showroom.</p></div><Link href="/vehicles" className="button button-primary">Browse vehicles</Link></div>
      </div>
    </div>
  );
}
