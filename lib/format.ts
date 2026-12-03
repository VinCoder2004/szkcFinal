function cleanText(value: string | undefined, fallback: string, maxLength: number): string {
  const clean = value?.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, maxLength);
  return clean || fallback;
}

function cleanPhone(value: string | undefined): string {
  const digits = (value ?? "").replace(/\D/g, "").slice(0, 19);
  const prefix = value?.trim().startsWith("+") ? "+" : "";
  return digits ? `${prefix}${digits}` : "";
}

export const peso = (value: number) => `₱${Math.round(value).toLocaleString("en-PH")}`;
export const km = (value: number | null) => value == null ? "Not specified" : `${value.toLocaleString("en-PH")} km`;

export function listedAgo(value: string) {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return "Listing date unavailable";
  const days = Math.floor((Date.now() - timestamp) / 86400000);
  if (days <= 0) return "Listed today";
  if (days === 1) return "Listed yesterday";
  if (days < 60) return `Listed ${days} days ago`;
  return `Listed ${Math.floor(days / 30)} months ago`;
}

export const store = {
  name: cleanText(process.env.NEXT_PUBLIC_STORE_NAME, "SZKC Vehicles", 80),
  location: cleanText(process.env.NEXT_PUBLIC_STORE_LOCATION, "Bacolod City, Negros Occidental", 120),
  phone: cleanPhone(process.env.NEXT_PUBLIC_STORE_PHONE),
};
