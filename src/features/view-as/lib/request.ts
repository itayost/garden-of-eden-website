import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { VIEW_AS_HEADER } from "./rules";

/**
 * Whether this request renders, or calls an action of, the trainee area for a
 * staff member viewing it as a player. Only the middleware sets the header (it
 * strips any the browser sent). Outside a request (a script, a test) it is
 * false.
 *
 * While it is true the request carries no staff identity at all:
 * getCurrentUser() is null and the server Supabase client has no session, so
 * no write can act as the staff member and no unconverted loader can show
 * their data. Trainee-area reads go through getSubject().
 */
export const isViewAsRequest = cache(async (): Promise<boolean> => {
  try {
    return (await headers()).get(VIEW_AS_HEADER) === "1";
  } catch (error) {
    // Next's own signals (a dynamic render, a prerender bail-out) must pass.
    unstable_rethrow(error);
    return false;
  }
});
