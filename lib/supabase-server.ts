import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseConfig } from "@/lib/supabase";

// Supabase client that acts as the logged-in customer (session kept in secure cookies).
export async function createSupabase() {
  const cfg = supabaseConfig();
  if (!cfg) return null;
  const store = await cookies();
  return createServerClient(cfg.url, cfg.key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Called from a Server Component: the proxy refreshes the session instead.
        }
      },
    },
  });
}

export async function getUser() {
  const supabase = await createSupabase();
  if (!supabase) return { supabase: null, user: null };
  const { data } = await supabase.auth.getUser(); // validated by Supabase, not just read from the cookie
  return { supabase, user: data.user };
}
