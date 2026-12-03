import "server-only";
import fs from "node:fs";
import path from "node:path";

export function vehicleImage(sku: string) {
  const safe = sku.replace(/[^A-Za-z0-9_-]/g, "");
  if (!safe || safe !== sku) return "/placeholder.svg";
  const file = path.join(process.cwd(), "public", "vehicles", `${safe}.jpg`);
  return fs.existsSync(file) ? `/vehicles/${safe}.jpg` : "/placeholder.svg";
}
