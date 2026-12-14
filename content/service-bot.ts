/**
 * The service bot's fixed messages on the system's WhatsApp number (054).
 * The bot writes every other answer itself; these go out word for word.
 * Approved by the owner on 2026-12-14; change them only with his OK.
 */

/** Before the bot's first answer in a conversation. */
export const BOT_OPENING_TEXT =
  "שלום, כאן העוזר הדיגיטלי של גארדן אוף עדן. אפשר לשאול אותי על האימונים, המסלולים וההרשמה, ובכל שלב אפשר לבקש לדבר עם נציג.";

/** When the bot passes the conversation to staff. */
export const BOT_HANDOFF_TEXT =
  "העברתי את השיחה לצוות שלנו, ונחזור אליך כאן בהקדם. הצוות זמין בימים א׳ עד ה׳ עד 20:00 ובימי שישי עד 15:00.";

/** A voice note, picture or anything else with no words. */
export const BOT_NON_TEXT_TEXT =
  "אני יודע לקרוא רק הודעות כתובות. אפשר לכתוב לי את השאלה, או לכתוב \"נציג\" ונעביר את השיחה לצוות.";

/** When the bot could not answer: the conversation goes to staff as well. */
export const BOT_FAILURE_TEXT = "משהו השתבש אצלי, אז העברתי את השיחה לצוות שלנו. נחזור אליך כאן בהקדם.";
