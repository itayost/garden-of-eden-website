import { describe, expect, it } from "vitest";
import { unassignedWhatsappTask, whatsappSignals, type WaitingConversation } from "../rules/whatsapp";

const BRANCH = "11111111-1111-4111-8111-111111111111";
const chat = (over: Partial<WaitingConversation>): WaitingConversation => ({
  id: "c1",
  name: "דנה",
  branchId: null,
  preview: "כמה עולה כרטיסייה?",
  since: "2026-12-13",
  ...over,
});

describe("whatsappSignals", () => {
  it("makes a branch signal of conversations with a branch only", () => {
    const signals = whatsappSignals([chat({ id: "a", branchId: BRANCH }), chat({ id: "b" })]);
    expect(signals).toHaveLength(1);
    expect(signals[0]).toMatchObject({ key: "whatsapp_waiting", branchId: BRANCH });
    expect(signals[0].entries.map((e) => [e.id, e.href])).toEqual([["a", "/admin/whatsapp?c=a"]]);
  });
});

describe("unassignedWhatsappTask", () => {
  it("is nothing when every waiting conversation has a branch", () => {
    expect(unassignedWhatsappTask([chat({ branchId: BRANCH })], "2026-12-13")).toEqual([]);
  });

  it("opens the one conversation directly, and is late from the next day", () => {
    const [task] = unassignedWhatsappTask([chat({ since: "2026-12-12" })], "2026-12-13");
    expect(task).toMatchObject({ href: "/admin/whatsapp?c=c1", tone: "late", section: "mine", items: [] });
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
