import type { IntakeContent, IntakeOption } from "../src/features/online-intake/lib/types";

/**
 * The online intake questionnaire (שאלון קליטה למתאמן אונליין), Itay's text
 * of 2026-12-07. Bump INTAKE_VERSION on every wording change: each stored
 * intake keeps the version it was answered on. Question ids are stored keys;
 * a new meaning gets a new id. Name and phone come from the profile and are
 * not asked; the birth date is asked only when the profile has none.
 */
export const INTAKE_VERSION = "2026-12-a";

const yes = (label = "כן"): IntakeOption => ({ value: "yes", label });
const no = (label = "לא"): IntakeOption => ({ value: "no", label });
const opts = (...pairs: readonly [string, string][]): IntakeOption[] =>
  pairs.map(([value, label]) => ({ value, label }));

export const POSITION_OPTIONS = opts(
  ["GK", "שוער"],
  ["CB", "בלם"],
  ["FB", "מגן"],
  ["CDM", "קשר אחורי"],
  ["CM", "קשר מרכזי"],
  ["CAM", "קשר התקפי"],
  ["W", "כנף"],
  ["ST", "חלוץ"],
);

export const ONLINE_INTAKE: IntakeContent = {
  version: INTAKE_VERSION,
  intro: [
    "כדי שאוכל לבנות לך תוכנית שבאמת מתאימה לך, אני צריך להכיר אותך קצת: איך נראה השבוע שלך בקבוצה, מה עבר על הגוף שלך ולאן אתה רוצה להגיע. זה לוקח בערך 20 דקות, ושווה להשקיע בזה.",
    "תענה בכנות, גם אם התשובה פחות \"יפה\". לא זוכר מספר מדויק? תכתוב בערך, זה מספיק.",
    "על החלק של הבריאות והפציעות אל תדלג. אני לא רואה אותך מתאמן, אז זה הדבר הכי חשוב שאני צריך לדעת.",
    "מה שתכתוב פה נשאר בינך לבין הצוות שמאמן אותך. אם אתה מתחת לגיל 18, תמלא את זה יחד עם אחד ההורים.",
    "כתבתי בלשון זכר רק בשביל הנוחות. השאלון כמובן גם לשחקניות.",
  ],
  steps: [
    {
      title: "קצת עליך",
      sections: [
        {
          id: "basics",
          title: "פרטים בסיסיים",
          questions: [
            { id: "birthdate", kind: "date", label: "תאריך לידה" },
            { id: "email", kind: "text", label: "מייל", optional: true },
            { id: "city", kind: "text", label: "עיר" },
            { id: "height_cm", kind: "number", label: "גובה", unit: "ס״מ", min: 100, max: 230 },
            { id: "weight_kg", kind: "number", label: "משקל", unit: "ק״ג", min: 20, max: 160 },
            { id: "body_fat", kind: "number", label: "אחוז שומן, אם מדדת פעם", unit: "%", min: 3, max: 60, optional: true },
            { id: "body_fat_how", kind: "text", label: "איך ומתי מדדת?", optional: true },
            { id: "strong_foot", kind: "single", label: "רגל חזקה", options: opts(["right", "ימין"], ["left", "שמאל"], ["both", "שתיהן"]) },
          ],
        },
        {
          id: "team",
          title: "איפה אתה משחק היום?",
          questions: [
            { id: "team_name", kind: "text", label: "באיזו קבוצה?", optional: true },
            {
              id: "team_level",
              kind: "single",
              label: "באיזו רמה?",
              options: opts(
                ["pro", "מקצוען"],
                ["senior", "בוגרים"],
                ["youth", "נוער"],
                ["amateur", "חובבים / שכונה"],
                ["none", "כרגע בלי קבוצה"],
              ),
            },
            { id: "team_league", kind: "text", label: "באיזו ליגה?", optional: true, showIf: { question: "team_level", anyOf: ["senior"] } },
            { id: "team_year", kind: "text", label: "איזה שנתון?", optional: true, showIf: { question: "team_level", anyOf: ["youth"] } },
            { id: "no_team_why", kind: "text", label: "מתכונן למבחנים? חוזר מפציעה? ספר לי", optional: true, showIf: { question: "team_level", anyOf: ["none"] } },
            { id: "team_fitness_coach", kind: "long", label: "יש לכם מאמן כושר בקבוצה? אם כן, מה בערך אתם עושים איתו?", optional: true },
          ],
        },
        {
          id: "position",
          title: "באיזו עמדה אתה משחק?",
          coachHint:
            "כנף ומגן: מהירות מקסימלית וספרינטים חוזרים. בלם: כוח, פתיחה קצרה וכדורי גובה. קשר: סיבולת והתאוששות בין מאמצים. חלוץ: פתיחה, פיצוץ ושינויי כיוון. שוער: פיצוץ, תגובה ותנועתיות.",
          questions: [
            { id: "position", kind: "single", label: "עמדה עיקרית", options: POSITION_OPTIONS },
            { id: "position_other", kind: "text", label: "עמדה נוספת שאתה משחק בה לפעמים", optional: true },
            { id: "formation", kind: "text", label: "באיזו שיטה הקבוצה משחקת (4-3-3, 3-5-2...)?", optional: true },
            { id: "coach_demands", kind: "long", label: "מה המאמן שלך מבקש ממך פיזית?", help: "לחץ גבוה, ריצות לעומק, לחזור להגנה, לנצח בכדורי גובה... במילים שלך", optional: true },
          ],
        },
        {
          id: "background",
          title: "הרקע שלך",
          questions: [
            { id: "playing_since_age", kind: "number", label: "מאיזה גיל אתה משחק בקבוצה?", min: 3, max: 40, optional: true },
            { id: "other_sports", kind: "text", label: "ענפי ספורט אחרים, בעבר או היום", optional: true },
            { id: "proud_of", kind: "text", label: "משהו שאתה גאה בו? נבחרת, אליפות, מבחנים בקבוצה גדולה", optional: true },
          ],
        },
      ],
    },
    {
      title: "השבוע שלך וחדר הכושר",
      sections: [
        {
          id: "week",
          title: "איך נראה אצלך שבוע רגיל?",
          intro: "תמלא לפי שבוע רגיל בעונה. בעצימות תן ציון מ-1 (קליל) עד 10 (גמרתי את עצמי).",
          coachHint:
            "בעונה 1-2 אימונים נוספים, בפגרה ובהכנה 3-4. עבודה קשה ב-MD-4 / MD-3, יום לפני משחק קל. מי שעולה מהספסל מקבל השלמת ריצות.",
          questions: [
            { id: "team_week", kind: "week", label: "השבוע בקבוצה" },
            { id: "game_time", kind: "text", label: "מתי בדרך כלל המשחק? (יום ושעה)", optional: true },
            { id: "two_games", kind: "single", label: "יוצא לכם לשחק פעמיים בשבוע?", options: [yes(), no()] },
            { id: "two_games_every", kind: "number", label: "בערך כל כמה שבועות?", min: 1, max: 20, optional: true, showIf: { question: "two_games", anyOf: ["yes"] } },
          ],
        },
        {
          id: "season",
          title: "כמה אתה משחק, ואיפה אתם בעונה?",
          intro: "מי שעולה מהספסל צריך להשלים עבודה שהוא לא קיבל במשחק, ומי שפותח צריך יותר מנוחה.",
          questions: [
            {
              id: "playing_time",
              kind: "single",
              label: "כמה אתה משחק?",
              options: opts(["starter", "פותח בהרכב"], ["bench", "בדרך כלל עולה מהספסל"], ["mixed", "פעם כן פעם לא"], ["rarely", "כמעט לא משחק"]),
            },
            { id: "minutes_per_game", kind: "number", label: "כמה דקות בממוצע למשחק?", min: 0, max: 120, optional: true },
            {
              id: "season_phase",
              kind: "single",
              label: "איפה אתם עכשיו?",
              options: opts(["break", "פגרה"], ["preseason", "הכנה לעונה"], ["in_season", "באמצע העונה"], ["returning", "אני חוזר מפציעה"]),
            },
            { id: "rehab_cleared", kind: "yesno", label: "קיבלת אישור מפיזיותרפיסט או מרופא לחזור להתאמן?", showIf: { question: "season_phase", anyOf: ["returning"] } },
            { id: "next_game_date", kind: "date", label: "מתי המשחק הרשמי הבא, או מתי העונה מתחילה?", optional: true },
            { id: "next_game_opponent", kind: "text", label: "נגד מי המשחק הבא?", optional: true },
          ],
        },
        {
          id: "gym",
          title: "ניסיון בחדר כושר",
          coachHint: "פחות משנה: דפוסי תנועה וכוח בסיסי. מנוסה: כוח מקסימלי, פיצוץ ופליומטריה מתקדמת.",
          questions: [
            {
              id: "gym_years",
              kind: "single",
              label: "כמה זמן אתה מתאמן עם משקולות?",
              options: opts(["never", "אף פעם"], ["lt1", "פחות משנה"], ["1to3", "1-3 שנים"], ["gt3", "יותר מ-3 שנים"]),
            },
            { id: "gym_per_week", kind: "number", label: "כמה פעמים בשבוע היום?", min: 0, max: 14, optional: true },
            {
              id: "gym_lifts",
              kind: "multi",
              label: "אילו תרגילים אתה מכיר ומרגיש בטוח לעשות?",
              optional: true,
              options: opts(
                ["squat", "סקוואט עם מוט"],
                ["deadlift", "דדליפט / רומני"],
                ["lunge", "לאנג׳ים / בולגרי"],
                ["hip_thrust", "היפ טראסט"],
                ["nordic", "נורדיק"],
                ["copenhagen", "קופנהגן"],
                ["jumps", "קפיצות וניתורים"],
                ["olympic", "קלין / סנאץ׳"],
              ),
            },
            { id: "squat_5rm", kind: "number", label: "סקוואט, 5 חזרות טובות", unit: "ק״ג", min: 0, max: 400, optional: true },
            { id: "deadlift_5rm", kind: "number", label: "דדליפט, 5 חזרות טובות", unit: "ק״ג", min: 0, max: 400, optional: true },
            { id: "hip_thrust_5rm", kind: "number", label: "היפ טראסט, 5 חזרות טובות", unit: "ק״ג", min: 0, max: 500, optional: true },
            { id: "personal_coach_before", kind: "long", label: "עבדת פעם עם מאמן כושר אישי? מה אהבת ומה פחות?", optional: true },
          ],
        },
      ],
    },
    {
      title: "בריאות ופציעות",
      sections: [
        {
          id: "health",
          title: "בריאות כללית",
          intro: "אם תענה \"כן\" באחת מארבע השאלות הראשונות, נבקש אישור מרופא לפני שנתחיל. זה לא עניין של בירוקרטיה, זה פשוט חשוב.",
          questions: [
            { id: "h_heart", kind: "yesno", label: "רופא אמר לך פעם שיש לך בעיה בלב או בלחץ דם?" },
            { id: "h_chest", kind: "yesno", label: "הרגשת כאב או לחץ בחזה, במנוחה או במאמץ?" },
            { id: "h_faint", kind: "yesno", label: "התעלפת או הרגשת סחרחורת חזקה בזמן מאמץ או אחריו?" },
            { id: "h_family", kind: "yesno", label: "מישהו מהמשפחה הקרובה נפטר פתאום או חלה בלב לפני גיל 50?" },
            { id: "h_chronic", kind: "yesno", label: "יש לך אסתמה, סוכרת, אפילפסיה או מחלה כרונית אחרת?" },
            { id: "h_meds", kind: "yesno", label: "אתה לוקח תרופות קבועות?" },
            { id: "h_surgery", kind: "yesno", label: "עברת ניתוחים?" },
            { id: "h_details", kind: "long", label: "ענית \"כן\"? ספר לי קצת", optional: true },
            { id: "h_last_check", kind: "text", label: "מתי עשית בדיקה רפואית או מבחן מאמץ לאחרונה?", optional: true },
            { id: "h_check_valid", kind: "single", label: "הבדיקה בתוקף?", optional: true, options: opts(["valid", "בתוקף"], ["expired", "לא בתוקף"], ["unknown", "לא יודע"]) },
            { id: "h_cycle", kind: "long", label: "לשחקניות, רק אם מתאים לך: המחזור סדיר? תרצי שנתחשב בו כשנתכנן עומסים?", optional: true },
          ],
        },
        {
          id: "injuries",
          title: "פציעות ב-3 השנים האחרונות",
          intro: "כל פציעה שהשביתה אותך יותר משבוע. גם אם זה נראה לך קטן, תכתוב. פציעה שכבר הייתה היא הסימן הכי ברור למה שעלול לקרות שוב, ואפשר לעבוד על זה.",
          coachHint: "ירך אחורית: נורדיק והעלאה הדרגתית עד ספרינט מלא. מפשעה: קופנהגן. קרסול: שיווי משקל. ברך / צולבת: כוח ברגל אחת ונחיתות.",
          questions: [{ id: "injury_list", kind: "injuries", label: "הפציעות שלך", optional: true }],
        },
        {
          id: "pain",
          title: "משהו כואב לך עכשיו?",
          questions: [
            { id: "pain_now", kind: "yesno", label: "משהו כואב לך עכשיו?" },
            {
              id: "pain_where",
              kind: "multi",
              label: "איפה?",
              showIf: { question: "pain_now", anyOf: ["yes"] },
              options: opts(
                ["low_back", "גב תחתון"],
                ["groin", "מפשעה"],
                ["hamstring", "ירך אחורית"],
                ["quad", "ירך קדמית"],
                ["knee", "ברך"],
                ["calf", "שוק / אכילס"],
                ["ankle", "קרסול / כף רגל"],
                ["other", "אחר"],
              ),
            },
            { id: "pain_level", kind: "scale", label: "כמה זה כואב?", min: 0, max: 10, showIf: { question: "pain_now", anyOf: ["yes"] } },
            { id: "pain_night_swelling", kind: "yesno", label: "הכאב מופיע גם בלילה, או שיש נפיחות?", showIf: { question: "pain_now", anyOf: ["yes"] } },
            { id: "pain_diagnosed", kind: "yesno", label: "רופא או פיזיותרפיסט בדק ואבחן את הכאב?", showIf: { question: "pain_now", anyOf: ["yes"] } },
            { id: "pain_when", kind: "text", label: "מתי זה מציק יותר? בספרינט, בבעיטה, בשינוי כיוון, אחרי ישיבה ארוכה...", optional: true, showIf: { question: "pain_now", anyOf: ["yes"] } },
            { id: "pain_treatment", kind: "long", label: "אתה מטופל כרגע אצל פיזיותרפיסט או רופא? קיבלת הוראות מה לא לעשות?", optional: true, showIf: { question: "pain_now", anyOf: ["yes"] } },
          ],
        },
        {
          id: "recurring",
          title: "דברים שחוזרים על עצמם",
          questions: [
            {
              id: "recurring_signs",
              kind: "multi",
              label: "סמן מה שמוכר לך",
              optional: true,
              options: opts(
                ["same_muscle", "תפיסות או מתיחות שחוזרות באותו שריר"],
                ["giving_way", "נקעים חוזרים, או תחושה שהקרסול או הברך \"בורחים\""],
                ["slow_recovery", "אחרי משחק אני תפוס יותר מיומיים"],
                ["asymmetry", "צד אחד מרגיש לי שונה מהשני"],
                ["fatigue", "בשבועות האחרונים אני עייף כל הזמן, או מרגיש שאני פחות טוב במגרש"],
              ),
            },
            { id: "recurring_muscle", kind: "text", label: "איזה שריר?", optional: true, showIf: { question: "recurring_signs", anyOf: ["same_muscle"] } },
            { id: "hard_movement", kind: "text", label: "יש תנועה שקשה לך? (סקוואט עמוק, נחיתה על רגל אחת, ריצה אחורה)", optional: true },
            { id: "medical_contact", kind: "long", label: "פיזיותרפיסט או רופא שמלווה אותך ואתה רוצה שנדבר איתו? תשאיר פרטים", optional: true },
          ],
        },
      ],
    },
    {
      title: "מטרות",
      sections: [
        {
          id: "goals",
          title: "מה אתה רוצה להשיג?",
          intro: "אי אפשר לעבוד על הכול בבת אחת, אז שלוש המטרות שתבחר יקבעו במה נתחיל.",
          coachHint: "2-3 דגשים לכל בלוק של 4-6 שבועות. מה שהמאמן שלו אומר שוקל יותר מההערכה העצמית.",
          questions: [
            {
              id: "goals_top3",
              kind: "rank",
              label: "תבחר את 3 הדברים הכי חשובים לך, לפי הסדר",
              picks: 3,
              options: opts(
                ["first_steps", "להיות מהיר יותר בצעדים הראשונים"],
                ["top_speed", "מהירות בריצה ארוכה"],
                ["jump", "לקפוץ גבוה יותר, להיות פיצוץ"],
                ["agility", "שינויי כיוון וזריזות"],
                ["endurance", "להחזיק 90 דקות בלי להיגמר"],
                ["duels", "להיות חזק יותר בדו-קרבות"],
                ["fewer_injuries", "פחות פציעות"],
                ["return", "לחזור מפציעה"],
                ["body", "לרדת בשומן / לעלות במסה"],
                ["mobility", "גמישות ותנועתיות"],
              ),
            },
            { id: "target_date", kind: "text", label: "יש תאריך שאתה מכוון אליו? פתיחת עונה, מבחנים בקבוצה...", optional: true },
            { id: "vision", kind: "long", label: "איפה אתה רואה את עצמך בעוד שנה? ובעוד 3 שנים?", optional: true },
          ],
        },
        {
          id: "self_rating",
          title: "איך אתה מעריך את עצמך?",
          intro: "ציון מ-1 עד 10 ביחס לשחקנים ברמה שלך. לא צריך להיות צנוע ולא להגזים.",
          questions: [
            {
              id: "self_rating",
              kind: "rate",
              label: "הציונים שלך",
              min: 1,
              max: 10,
              rows: opts(
                ["acceleration", "פתיחה מהירה (5-10 מטר ראשונים)"],
                ["top_speed", "מהירות מקסימלית"],
                ["agility", "שינויי כיוון"],
                ["aerial", "ניתור וכדורי גובה"],
                ["duels", "כוח בדו-קרב"],
                ["endurance", "סיבולת ל-90 דקות"],
                ["repeat_sprint", "כמה מהר אתה מתאושש בין ספרינטים"],
                ["flexibility", "גמישות"],
                ["balance", "שיווי משקל"],
                ["kick_power", "עוצמת בעיטה"],
              ),
            },
          ],
        },
        {
          id: "on_pitch",
          title: "מה קורה לך במגרש?",
          questions: [
            { id: "coach_says_improve", kind: "long", label: "מה המאמן אמר לך שאתה צריך לשפר פיזית?", optional: true },
            { id: "fuel_out_minute", kind: "number", label: "באיזו דקה בערך אתה מתחיל להרגיש שנגמר לך הדלק?", min: 0, max: 120, optional: true },
            {
              id: "losing_where",
              kind: "multi",
              label: "איפה אתה מרגיש שאתה מפסיד בגלל הפיזיות?",
              optional: true,
              options: opts(
                ["sprint_duel", "ספרינט מול יריב"],
                ["backwards", "ריצה אחורה"],
                ["shoulder", "דו-קרב כתף"],
                ["aerial", "כדורי גובה"],
                ["repeat", "ספרינט אחרי ספרינט"],
                ["cut", "שינוי כיוון חד"],
                ["other", "משהו אחר"],
              ),
            },
            { id: "game_video", kind: "text", label: "יש לך סרטון ממשחק? תשלח לינק, זה עוזר מאוד", optional: true },
          ],
        },
      ],
    },
    {
      title: "מחוץ למגרש",
      sections: [
        {
          id: "sleep",
          title: "שינה",
          coachHint: "ישן מעט או לחוץ: פחות נפח ומעקב יומי. אוכל לא מסודר: להפנות לתזונאי.",
          questions: [
            { id: "sleep_hours", kind: "number", label: "כמה שעות אתה ישן בלילה, בערך?", min: 2, max: 14 },
            { id: "sleep_times", kind: "text", label: "מתי אתה הולך לישון ומתי קם?", optional: true },
            { id: "sleep_quality", kind: "scale", label: "כמה טוב אתה ישן?", min: 1, max: 10 },
            {
              id: "sleep_habits",
              kind: "multi",
              label: "מה מוכר לך?",
              optional: true,
              options: opts(
                ["wake_night", "מתעורר באמצע הלילה"],
                ["phone_bed", "גולל בטלפון במיטה"],
                ["naps", "ישן צהריים"],
                ["late_game", "אחרי משחק בערב קשה לי להירדם"],
              ),
            },
          ],
        },
        {
          id: "food",
          title: "אוכל ושתייה",
          questions: [
            { id: "meals_per_day", kind: "number", label: "כמה ארוחות ביום?", min: 1, max: 10 },
            { id: "food_before", kind: "long", label: "מה אתה אוכל לפני אימון או משחק?", optional: true },
            { id: "food_after", kind: "long", label: "ומה אחרי?", optional: true },
            { id: "water", kind: "text", label: "כמה מים אתה שותה ביום?", optional: true },
            {
              id: "supplements",
              kind: "multi",
              label: "לוקח תוספים?",
              optional: true,
              options: opts(["protein", "חלבון"], ["creatine", "קריאטין"], ["caffeine", "קפאין / משקאות אנרגיה"], ["vitamins", "ויטמינים"], ["other", "אחר"], ["none", "לא לוקח"]),
            },
            { id: "food_restrictions", kind: "text", label: "יש משהו שאתה לא אוכל? (אלרגיה, צמחוני, טבעוני, כשרות)", optional: true },
            { id: "has_dietitian", kind: "yesno", label: "יש לך תזונאי?" },
          ],
        },
        {
          id: "life",
          title: "מה עוד יש לך בחיים חוץ מכדורגל?",
          questions: [
            {
              id: "occupation",
              kind: "multi",
              label: "מה אתה עושה?",
              optional: true,
              options: opts(["study", "לומד"], ["work", "עובד"], ["army", "בצבא / שירות לאומי"], ["other", "אחר"]),
            },
            { id: "army_athlete", kind: "yesno", label: "יש לך מעמד של ספורטאי פעיל או מצטיין?", showIf: { question: "occupation", anyOf: ["army"] } },
            { id: "occupation_hours", kind: "number", label: "כמה שעות בשבוע זה לוקח?", min: 0, max: 100, optional: true },
            { id: "occupation_physical", kind: "yesno", label: "זו עבודה פיזית או הרבה בעמידה?", optional: true },
            { id: "commute_minutes", kind: "number", label: "כמה דקות ביום אתה בנסיעות?", min: 0, max: 600, optional: true },
            { id: "stress", kind: "scale", label: "כמה לחוץ היית בחודש האחרון?", min: 1, max: 10 },
            { id: "motivation", kind: "scale", label: "כמה בא לך להתחיל את זה עכשיו?", min: 1, max: 10 },
          ],
        },
      ],
    },
    {
      title: "איך נעבוד ביחד",
      sections: [
        {
          id: "logistics",
          title: "זמן, מקום וציוד",
          coachHint: "תרגילים לפי מה שיש לו, אורך אימון לפי הזמן, ושיטת דיווח שהוא באמת יעמוד בה.",
          questions: [
            { id: "sessions_per_week", kind: "single", label: "כמה אימונים בשבוע אתה יכול לעשות חוץ מהקבוצה?", options: opts(["1", "1"], ["2", "2"], ["3", "3"], ["4", "4 ויותר"]) },
            { id: "session_length", kind: "single", label: "כמה זמן יש לך לאימון?", options: opts(["30", "חצי שעה"], ["45", "45 דקות"], ["60", "שעה"], ["90", "יותר"]) },
            { id: "best_times", kind: "text", label: "באילו ימים ושעות הכי נוח לך?", optional: true },
            {
              id: "train_where",
              kind: "multi",
              label: "איפה תתאמן?",
              options: opts(["gym", "חדר כושר"], ["home", "בבית"], ["field", "במגרש או בפארק"], ["track", "מסלול ריצה"]),
            },
            {
              id: "equipment",
              kind: "multi",
              label: "מה יש לך זמין?",
              optional: true,
              options: opts(
                ["barbell", "מוט ומשקולות"],
                ["rack", "מתקן סקוואט"],
                ["dumbbells", "משקולות יד"],
                ["kettlebell", "קטלבל"],
                ["bands", "גומיות"],
                ["trx", "TRX"],
                ["box", "ארגז לקפיצות"],
                ["cones", "קונוסים / סולם"],
                ["sled", "סלד"],
                ["bike", "אופני כושר"],
                ["ham_machine", "מכשיר לירך אחורית"],
                ["other", "אחר"],
              ),
            },
            { id: "wearable", kind: "text", label: "יש לך שעון דופק או GPS? איזה?", optional: true },
          ],
        },
        {
          id: "contact",
          title: "איך נהיה בקשר",
          questions: [
            {
              id: "contact_channel",
              kind: "multi",
              label: "מה הכי נוח לך?",
              options: opts(["whatsapp", "וואטסאפ"], ["app", "האפליקציה"], ["email", "מייל"], ["video", "שיחת וידאו"]),
            },
            {
              id: "update_rhythm",
              kind: "single",
              label: "כל כמה זמן נתעדכן?",
              options: opts(["every_session", "אחרי כל אימון"], ["weekly", "פעם בשבוע"], ["biweekly_call", "שיחה קבועה כל שבועיים"]),
            },
            { id: "film_ok", kind: "yesno", label: "אין לי בעיה לצלם את עצמי עושה תרגילים, כדי שתוכלו לבדוק טכניקה" },
            { id: "report_ok", kind: "yesno", label: "אין לי בעיה לשלוח אחרי כל אימון כמה מילים: כמה היה קשה, איך ישנתי, ואם משהו כאב" },
            { id: "feedback_style", kind: "single", label: "איך אתה אוהב לקבל הערות?", options: opts(["short", "קצר ולעניין"], ["explained", "עם הסברים"]) },
            { id: "anything_else", kind: "long", label: "משהו שלא שאלתי ואתה חושב שאני צריך לדעת?", optional: true },
          ],
        },
      ],
    },
  ],
  declaration:
    "אני מאשר שכל מה שכתבתי פה נכון, ושאעדכן אם משהו משתנה: פציעה, כאב חדש או כל שינוי בבריאות.",
  thanks: "תודה על הזמן! הצוות יעבור על התשובות ויחזור אליך עם תוכנית.",
};

/** The days of the team week, Sunday first, as weekBounds() counts them. */
export const WEEK_DAYS_HE = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"] as const;

/** What a day of the team week holds (question 5). */
export const WEEK_ACTIVITY_OPTIONS = opts(
  ["practice", "אימון"],
  ["game", "משחק"],
  ["fitness", "כושר"],
  ["off", "חופש"],
);
