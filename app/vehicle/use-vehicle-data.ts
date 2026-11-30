"use client";

import { useCallback, useEffect, useState } from "react";
import {
  hasServiceField,
  mapOrder,
  mapStock,
  type Order,
  type StockItem,
  type StaffMember,
} from "./helpers";

export type Me = { fullName: string; email: string; dept: string };
type Status = "loading" | "ready" | "error";

async function get(path: string): Promise<any[]> {
  const res = await fetch(`/api/v1/vehicle/${path}`, { cache: "no-store" });
  if (res.status === 401 || res.status === 403) {
    window.location.href = "/";
    throw new Error("unauthorized");
  }
  const json = await res.json();
  if (!Array.isArray(json)) throw new Error(json?.message || "bad response");
  return json;
}

export function useVehicleData() {
  const [status, setStatus] = useState<Status>("loading");
  const [orders, setOrders] = useState<Order[]>([]);
  const [serviceTracked, setServiceTracked] = useState(false);
  const [stock, setStock] = useState<StockItem[]>([]);
  const [customerStats, setCustomerStats] = useState<any[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [activityRaw, setActivityRaw] = useState<any[]>([]);
  const [settings, setSettings] = useState<Record<string, any>>({});
  const [me, setMe] = useState<Me | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const load = useCallback(async (silent = false) => {
    if (!silent) setStatus("loading");
    const names = [
      "orders",
      "inventory",
      "customers",
      "staff",
      "activity",
      "settings",
    ] as const;
    const results = await Promise.allSettled(names.map((n) => get(n)));
    const failed = names.filter((_, i) => results[i].status === "rejected");
    const rows = (i: number): any[] =>
      results[i].status === "fulfilled"
        ? (results[i] as PromiseFulfilledResult<any[]>).value
        : [];

    const rawOrders = rows(0);
    setOrders(rawOrders.map(mapOrder));
    setServiceTracked(hasServiceField(rawOrders));
    setStock(rows(1).map(mapStock));
    setCustomerStats(rows(2));
    setStaff(
      rows(3).map((s) => ({
        name: String(s.name ?? ""),
        role: String(s.role ?? "Staff"),
        email: String(s.email ?? ""),
      })),
    );
    setActivityRaw(rows(4));
    setSettings(Object.fromEntries(rows(5).map((r: any) => [r.key, r.value])));
    setErrors(failed);

    setStatus(results[0].status === "rejected" ? "error" : "ready");
  }, []);

  useEffect(() => {
    load(true);
    fetch("/api/v1/auth/me")
      .then((r) => r.json())
      .then((j) => {
        if (j?.success)
          setMe({
            fullName: j.fullName ?? "",
            email: j.email ?? "",
            dept: j.dept ?? "",
          });
      })
      .catch(() => {});
  }, [load]);

  return {
    status,
    orders,
    serviceTracked,
    stock,
    customerStats,
    staff,
    activityRaw,
    settings,
    me,
    errors,
    reload: () => load(true),
    retry: () => load(false),
    setSettings,
  };
}
