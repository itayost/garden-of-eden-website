import { describe, expect, it } from "vitest";
import { unassignedWhatsappTask, whatsappSignals, type WaitingConversation } from "../rules/whatsapp";

const BRANCH = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const chat = (over: Partial<WaitingConversation>): WaitingConversation => ({
  id: "c1",
  name: "דנה",
  branchIds: [],
  preview: "כמה עולה כרטיסייה?",
  since: "2026-12-13",
  ...over,
});

describe("whatsappSignals", () => {
  it("makes a branch signal of conversations with a branch only", () => {
    const signals = whatsappSignals([chat({ id: "a", branchIds: [BRANCH] }), chat({ id: "b" })]);
    expect(signals).toHaveLength(1);
    expect(signals[0]).toMatchObject({ key: "whatsapp_waiting", branchId: BRANCH });
    expect(signals[0].entries.map((e) => [e.id, e.href])).toEqual([["a", "/admin/whatsapp?c=a"]]);
  });

  it("puts a parent of children in two branches on both", () => {
    const signals = whatsappSignals([chat({ branchIds: [BRANCH, OTHER] })]);
    expect(signals.map((s) => s.branchId).sort()).toEqual([BRANCH, OTHER]);
  });
});

describe("unassignedWhatsappTask", () => {
  it("is nothing when every waiting conversation has a branch", () => {
    expect(unassignedWhatsappTask([chat({ branchIds: [BRANCH] })], "2026-12-13")).toEqual([]);
  });

  it("opens the one conversation directly, and is late from the second day", () => {
    const [yesterday] = unassignedWhatsappTask([chat({ since: "2026-12-12" })], "2026-12-13");
    expect(yesterday).toMatchObject({ href: "/admin/whatsapp?c=c1", tone: "today", section: "mine", items: [] });
    const [older] = unassignedWhatsappTask([chat({ since: "2026-12-11" })], "2026-12-13");
    expect(older.tone).toBe("late");
  });

  it("lists several, oldest first, and cuts long previews", () => {
    const [task] = unassignedWhatsappTask(
      [chat({ id: "new" }), chat({ id: "old", since: "2026-12-10", preview: "א".repeat(100) })],
      "2026-12-13",
    );
    expect(task.href).toBe("/admin/whatsapp");
    expect(task.items.map((i) => i.id)).toEqual(["old", "new"]);
    expect(task.items[0].detail).toHaveLength(83);
  });
});
