/**
 * The Cloud API body of a Meta-approved template message in Hebrew: the body
 * parameters in order, and, for a template with a dynamic URL button, the part
 * of the URL that follows the template's fixed prefix. Pure.
 */
// A type alias, not an interface, so it passes where the API takes Record<string, unknown>.
export type TemplateMessage = {
  messaging_product: "whatsapp";
  to: string;
  type: "template";
  template: {
    name: string;
    language: { code: "he" };
    components: Record<string, unknown>[];
  };
};

export function templateMessage(
  phone: string,
  templateName: string,
  parameters: readonly string[],
  urlButtonSuffix?: string,
): TemplateMessage {
  const body = { type: "body", parameters: parameters.map((text) => ({ type: "text", text })) };
  const button =
    urlButtonSuffix === undefined
      ? []
      : [{ type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: urlButtonSuffix }] }];
  return {
    messaging_product: "whatsapp",
    to: phone,
    type: "template",
    template: { name: templateName, language: { code: "he" }, components: [body, ...button] },
  };
}
