import Link from "next/link";
import Image from "next/image";
import type { Unit } from "@/lib/catalog";
import { km, peso } from "@/lib/format";
import { vehicleImage } from "@/lib/images";

export default function VehicleCard({ unit }: { unit: Unit }) {
  const reserved = unit.status === "Reserved";
  return (
    <Link href={`/vehicles/${encodeURIComponent(unit.unit_id)}`} className="vehicle-card">
      <div className="vehicle-card-image">
        <Image src={vehicleImage(unit.sku)} alt={`${unit.model_year ?? ""} ${unit.name}`} fill sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 50vw" />
        <span className={`status-pill ${reserved ? "status-reserved" : "status-available"}`}>{reserved ? "Reserved" : "Available"}</span>
      </div>
      <div className="vehicle-card-content">
        <div className="vehicle-card-kicker"><span>{unit.brand}</span><span>{unit.category}</span></div>
        <h3>{unit.model_year ? `${unit.model_year} ` : ""}{unit.name}</h3>
        <div className="vehicle-meta">
          <span>{km(unit.mileage_km)}</span>
          <span>{unit.transmission ?? "Not specified"}</span>
          <span>{unit.fuel ?? "Not specified"}</span>
        </div>
        <div className="vehicle-card-bottom"><strong>{peso(unit.price)}</strong><span>View details</span></div>
      </div>
    </Link>
  );
}
