import { describe, expect, it } from "vitest";
import { BOT_TOOLS, parseToolCall } from "../tools-schema";

describe("BOT_TOOLS", () => {
  it("are strict, with every property required and no extras", () => {
    for (const tool of BOT_TOOLS) {
      const schema = tool.input_schema as unknown as { properties: object; required: string[]; additionalProperties: boolean };
      expect(tool.strict).toBe(true);
      expect(schema.additionalProperties).toBe(false);
      expect(schema.required.toSorted()).toEqual(Object.keys(schema.properties).toSorted());
    }
  });
});

describe("parseToolCall", () => {
  it("reads each tool's arguments", () => {
    expect(parseToolCall("get_catalog", { branch: "haifa" })).toEqual({ name: "get_catalog", branch: "haifa" });
    expect(parseToolCall("send_join_link", { branch: "kiryat_ata", product_id: null })).toEqual({
      name: "send_join_link",
      branch: "kiryat_ata",
      productId: null,
    });
    expect(parseToolCall("create_lead", { player_name: " נועם ", branch: "haifa", birth_year: 2014, note: null })).toEqual({
      name: "create_lead",
      playerName: "נועם",
      branch: "haifa",
      birthYear: 2014,
      note: null,
    });
  });

  it("reads the registered customer's tools, a blank player as none", () => {
    expect(parseToolCall("get_my_plan", { player: " נועה " })).toEqual({ name: "get_my_plan", player: "נועה" });
    expect(parseToolCall("send_renewal_link", { player: "" })).toEqual({ name: "send_renewal_link", player: null });
    expect(parseToolCall("get_open_slots", {})).toEqual({ name: "get_open_slots" });
    expect(parseToolCall("send_booking_link", { extra: 1 })).toEqual({ name: "send_booking_link" });
  });

  it("refuses an unknown tool, a missing branch or a missing name", () => {
    expect(parseToolCall("book_slot", {})).toBeNull();
    expect(parseToolCall("get_catalog", { branch: "tel_aviv" })).toBeNull();
    expect(parseToolCall("create_lead", { player_name: " ", branch: "haifa" })).toBeNull();
  });

  it("drops a birth year that cannot be right", () => {
    const call = parseToolCall("create_lead", { player_name: "דן", branch: "haifa", birth_year: 1850, note: null });
    expect(call).toMatchObject({ birthYear: null });
  });

  it("always hands off, with a fallback reason", () => {
    expect(parseToolCall("hand_off", { reason: "", summary: "רוצה נציג", branch: null })).toEqual({
      name: "hand_off",
      reason: "העברה לצוות",
      summary: "רוצה נציג",
      branch: null,
    });
  });
});
