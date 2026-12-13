import { describe, expect, it } from "vitest";
import {
  botAnswers,
  canSeeConversation,
  canUseInbox,
  conversationState,
  inServiceWindow,
  replyProblem,
  switchesFromRows,
  type InboxConversation,
} from "../inbox-rules";

const BRANCH = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

const conversation = (over: Partial<InboxConversation> = {}): InboxConversation => ({
  branchId: null,
  mode: "bot",
  lastMessageAuthor: "customer",
  lastCustomerMessageAt: "2026-12-13T10:00:00.000Z",
  handledAt: null,
  hasOpenHandoff: false,
  ...over,
});

const off = switchesFromRows([]);
const allOn = switchesFromRows([
  { branch_id: null, enabled: true },
  { branch_id: BRANCH, enabled: true },
]);

describe("switchesFromRows", () => {
  it("treats a missing row as off", () => {
    expect(off.global).toBe(false);
    expect(allOn.global).toBe(true);
    expect(allOn.branches.get(BRANCH)).toBe(true);
    expect(allOn.branches.get(OTHER)).toBeUndefined();
  });
});

describe("botAnswers", () => {
  it("needs the global switch, the branch switch when there is a branch, and bot mode", () => {
    expect(botAnswers(conversation(), off)).toBe(false);
    expect(botAnswers(conversation(), allOn)).toBe(true);
    expect(botAnswers(conversation({ branchId: BRANCH }), allOn)).toBe(true);
    expect(botAnswers(conversation({ branchId: OTHER }), allOn)).toBe(false);
    expect(botAnswers(conversation({ mode: "staff" }), allOn)).toBe(false);
  });
});

describe("conversationState", () => {
  it("waits for staff on an open handoff, whatever else holds", () => {
    expect(conversationState(conversation({ hasOpenHandoff: true, lastMessageAuthor: "bot" }), allOn)).toBe("waiting");
  });

  it("waits when the customer wrote last and the bot will not answer", () => {
    expect(conversationState(conversation(), off)).toBe("waiting");
    expect(conversationState(conversation({ mode: "staff" }), allOn)).toBe("waiting");
  });

  it("does not wait once staff marked it handled after the customer's last message", () => {
    expect(conversationState(conversation({ handledAt: "2026-12-13T11:00:00.000Z" }), off)).toBe("quiet");
    expect(conversationState(conversation({ handledAt: "2026-12-13T09:00:00.000Z" }), off)).toBe("waiting");
  });

  it("names the rest by who handles the conversation", () => {
    expect(conversationState(conversation({ mode: "staff", lastMessageAuthor: "staff" }), off)).toBe("staff");
    expect(conversationState(conversation(), allOn)).toBe("bot");
    expect(conversationState(conversation({ lastMessageAuthor: "staff" }), off)).toBe("quiet");
    expect(conversationState(conversation({ lastMessageAuthor: null, lastCustomerMessageAt: null }), off)).toBe("quiet");
  });
});

describe("inServiceWindow", () => {
  const now = new Date("2026-12-14T09:59:00.000Z");
  it("allows free text until 24 hours after the customer's last message", () => {
    expect(inServiceWindow("2026-12-13T10:00:00.000Z", now)).toBe(true);
    expect(inServiceWindow("2026-12-13T09:58:00.000Z", now)).toBe(false);
    expect(inServiceWindow(null, now)).toBe(false);
    expect(inServiceWindow("not a date", now)).toBe(false);
  });
});

describe("access", () => {
  const admin = { isAdmin: true, managedBranchIds: [] };
  const manager = { isAdmin: false, managedBranchIds: [BRANCH] };
  const trainer = { isAdmin: false, managedBranchIds: [] };

  it("opens the inbox to admins and branch managers only", () => {
    expect(canUseInbox(admin)).toBe(true);
    expect(canUseInbox(manager)).toBe(true);
    expect(canUseInbox(trainer)).toBe(false);
  });

  it("shows a manager their branches' conversations and those with no branch", () => {
    expect(canSeeConversation(admin, OTHER)).toBe(true);
    expect(canSeeConversation(manager, BRANCH)).toBe(true);
    expect(canSeeConversation(manager, null)).toBe(true);
    expect(canSeeConversation(manager, OTHER)).toBe(false);
    expect(canSeeConversation(trainer, null)).toBe(false);
  });
});

describe("replyProblem", () => {
  it("refuses an empty or too long reply", () => {
    expect(replyProblem("שלום")).toBeNull();
    expect(replyProblem("   ")).not.toBeNull();
    expect(replyProblem("א".repeat(4097))).not.toBeNull();
  });
});
