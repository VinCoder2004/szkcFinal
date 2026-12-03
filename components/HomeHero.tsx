import Link from "next/link";
import Image from "next/image";

export default function HomeHero({ count, image, location }: { count: number; image: string; location: string }) {
  return (
    <section className="hero-section hero-editorial">
      <div className="container hero-layout">
        <div className="hero-copy">
          <div className="eyebrow hero-kicker">PRE-OWNED VEHICLES IN {location.toUpperCase()}</div>
          <h1>Find a vehicle you will <em>love driving.</em></h1>
          <p className="hero-description">Explore pre-owned cars, motorcycles and more. Compare the details, ask questions, and arrange a visit when you are ready.</p>
          <form action="/vehicles" className="hero-search">
            <input name="q" maxLength={100} placeholder="Search Toyota, Honda, Vios..." aria-label="Search by brand or model" />
            <button className="button button-primary" type="submit">Search inventory</button>
          </form>
          <div className="hero-local-note">
            <span className="hero-count-number">{count}</span>
            <span><strong>{count === 1 ? "vehicle currently available" : "vehicles currently available"}</strong><small>Confirm availability with the dealership.</small></span>
          </div>
        </div>
        <div className="hero-visual">
          <div className="hero-image-frame">
            <Image src={image} alt="A vehicle from the current showroom" fill priority sizes="(max-width: 900px) 100vw, 52vw" />
            <div className="hero-image-caption"><span>FROM THE CURRENT LINEUP</span><strong>Take a closer look</strong></div>
          </div>
          <div className="hero-photo-index"><span>01</span><span>VEHICLES WORTH EXPLORING</span></div>
          <div className="hero-location">{location}</div>
        </div>
      </div>
      <div className="hero-bottom-line"><span>EXPLORE THE LINEUP</span><Link href="/vehicles">VIEW AVAILABLE VEHICLES</Link></div>
    </section>
  );
}
