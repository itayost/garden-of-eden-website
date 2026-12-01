import { describe, expect, it } from "vitest";
import { templateMessage } from "../template-message";

describe("templateMessage", () => {
  it("puts the parameters in the body, in Hebrew", () => {
    expect(templateMessage("+972501234567", "plan_confirmation", ["דנה", "עומר"])).toEqual({
      messaging_product: "whatsapp",
      to: "+972501234567",
      type: "template",
      template: {
        name: "plan_confirmation",
        language: { code: "he" },
        components: [
          {
            type: "body",
            parameters: [
              { type: "text", text: "דנה" },
              { type: "text", text: "עומר" },
            ],
          },
        ],
      },
    });
  });

  it("adds the dynamic part of a URL button after the body", () => {
    const message = templateMessage("+972501234567", "weekly_report_player", ["עומר"], "player.abc.123.ff");
    expect(message.template.components).toEqual([
      { type: "body", parameters: [{ type: "text", text: "עומר" }] },
      { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: "player.abc.123.ff" }] },
    ]);
  });

  it("leaves the button out when there is no dynamic part", () => {
    expect(templateMessage("+972501234567", "missed_you", ["עומר"]).template.components).toHaveLength(1);
  });
});
