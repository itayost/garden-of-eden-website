import { describe, expect, it } from "vitest";
import {
  canSeeConversation,
  canUseInbox,
  conversationBranches,
  conversationState,
  inServiceWindow,
  replyProblem,
  type InboxConversation,
} from "../inbox-rules";

const BRANCH = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

const conversation = (over: Partial<InboxConversation> = {}): InboxConversation => ({
  mode: "bot",
  lastMessageAuthor: "customer",
  waitingSince: null,
  ...over,
});

describe("conversationState", () => {
  it("waits while the database holds a waiting time, whoever handles it", () => {
    expect(conversationState(conversation({ waitingSince: "2026-12-13T10:00:00.000Z", lastMessageAuthor: "bot" }))).toBe(
      "waiting",
    );
    expect(conversationState(conversation({ mode: "staff", waitingSince: "2026-12-13T10:00:00.000Z" }))).toBe("waiting");
  });

  it("names the rest by who handles the conversation", () => {
    expect(conversationState(conversation({ mode: "staff", lastMessageAuthor: "staff" }))).toBe("staff");
    expect(conversationState(conversation({ lastMessageAuthor: "bot" }))).toBe("bot");
    expect(conversationState(conversation({ lastMessageAuthor: "system" }))).toBe("sent");
    expect(conversationState(conversation({ mode: "staff", lastMessageAuthor: "system" }))).toBe("staff");
    expect(conversationState(conversation())).toBe("quiet");
  });
});

describe("conversationBranches", () => {
  it("takes the matched trainees' branches once each, else the stored branch", () => {
    expect(conversationBranches([OTHER, OTHER, BRANCH], BRANCH)).toEqual([OTHER, BRANCH]);
    expect(conversationBranches([], BRANCH)).toEqual([BRANCH]);
    expect(conversationBranches([], null)).toEqual([]);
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
  const admin = { role: "admin", managedBranchIds: [] };
  const manager = { role: "trainer", managedBranchIds: [BRANCH] };
  const trainer = { role: "trainer", managedBranchIds: [] };
  const trainee = { role: "trainee", managedBranchIds: [BRANCH] };

  it("opens the inbox to admins and branch managers only", () => {
    expect(canUseInbox(admin)).toBe(true);
    expect(canUseInbox(manager)).toBe(true);
    expect(canUseInbox(trainer)).toBe(false);
    expect(canUseInbox(trainee)).toBe(false);
  });

  it("shows a manager their branches' conversations and those with no branch", () => {
    expect(canSeeConversation(admin, [OTHER])).toBe(true);
    expect(canSeeConversation(manager, [BRANCH])).toBe(true);
    expect(canSeeConversation(manager, [OTHER, BRANCH])).toBe(true);
    expect(canSeeConversation(manager, [])).toBe(true);
    expect(canSeeConversation(manager, [OTHER])).toBe(false);
    expect(canSeeConversation(trainer, [])).toBe(false);
  });
});

describe("replyProblem", () => {
  it("refuses an empty or too long reply", () => {
    expect(replyProblem("שלום")).toBeNull();
    expect(replyProblem("   ")).not.toBeNull();
    expect(replyProblem("א".repeat(4097))).not.toBeNull();
  });
});
