import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const DASHBOARD = join(__dirname, "../../../../app/dashboard");

/** Every server file of the trainee area (pages, layouts), by path. */
function serverFiles(): { path: string; code: string }[] {
  return (readdirSync(DASHBOARD, { recursive: true }) as string[])
    .filter((f) => /\.tsx?$/.test(f) && !f.includes("__tests__"))
    .map((f) => ({ path: f, code: readFileSync(join(DASHBOARD, f), "utf8") }))
    .filter(({ code }) => !/^\s*["']use client["']/.test(code));
}

describe("trainee area reads", () => {
  // In a view as player the request has no staff identity: getCurrentUser()
  // is null and the server client has no session. A trainee page that reads
  // through them shows an empty page there (or bounces to the login), so it
  // reads through getSubject() / requireSubject() / readClient() instead.
  it("never reads the signed-in user or the session client directly", () => {
    const offenders = serverFiles()
      .filter(({ code }) => /getCurrentUser\(|getCurrentProfile\(|from "@\/lib\/supabase\/server"/.test(code))
      .map(({ path }) => path);
    expect(offenders).toEqual([]);
  });
});
