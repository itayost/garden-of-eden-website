import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { Database } from "@/types/database";
import { isViewAsRequest } from "@/features/view-as/lib/request";

async function buildClient(withSession: boolean) {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return withSession ? cookieStore.getAll() : [];
        },
        setAll(cookiesToSet) {
          if (!withSession) return;
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    }
  );
}

/**
 * The server client for components, actions and route handlers, signed in as
 * the caller. While a staff member views the trainee area as a player it has
 * no session at all (src/features/view-as/lib/request.ts): nothing written
 * through it can act as them.
 */
export async function createClient() {
  return buildClient(!(await isViewAsRequest()));
}

/**
 * Always the caller's own session. Only for view-as's check of who opened the
 * view; everything else uses createClient().
 */
export async function createSessionClient() {
  return buildClient(true);
}
