// Activity Log Types for User Editing Feature

// Field change tracking
export interface FieldChange {
  field: string;
  old_value: string | number | boolean | null;
  new_value: string | number | boolean | null;
}

// Hebrew names of the actions; its keys are every action the database allows.
export const ACTIVITY_ACTION_LABELS_HE = {
  user_created: "המשתמש נוצר",
  user_updated: "הפרטים עודכנו",
  user_activated: "החשבון הופעל",
  user_deactivated: "החשבון הושבת",
  user_deleted: "המשתמש נמחק",
  bulk_users_created: "נוספו משתמשים מקובץ",
  role_changed: "התפקיד שונה",
  profile_updated: "הפרופיל עודכן",
  avatar_updated: "התמונה הוחלפה",
  avatar_cleared: "התמונה הוסרה",
  stats_created: "דירוג נוצר",
  stats_updated: "הדירוג עודכן",
  assessment_created: "מבדק נוסף",
  assessment_updated: "מבדק עודכן",
  assessment_deleted: "מבדק נמחק",
  shift_change_request_created: "נשלחה בקשה לשינוי משמרת",
  shift_change_request_approved: "בקשה לשינוי משמרת אושרה",
  shift_change_request_rejected: "בקשה לשינוי משמרת נדחתה",
  shift_change_request_cancelled: "בקשה לשינוי משמרת בוטלה",
  access_override_changed: "הגישה לאפליקציה שונתה",
  course_access_mark_changed: "הגישה לקורסים שונתה",
  measurement_created: "מדידת גוף נוספה",
  measurement_updated: "מדידת גוף עודכנה",
  measurement_deleted: "מדידת גוף נמחקה",
  plan_granted: "מסלול נרשם",
  invoice_issued: "קבלה הופקה",
  plan_voided: "רישום מסלול בוטל",
  plan_cancelled: "עסקה בוטלה",
  plan_ended_early: "מסלול הסתיים מוקדם",
  payment_link_created: "קישור תשלום נשלח",
  card_entry_started: "הקלדת כרטיס בשם ההורה",
  slot_called_off: "אימון סומן כבוטל",
  slot_called_off_cleared: "סימון הביטול הוסר",
  age_group_override_changed: "קבוצת הגיל שונתה",
  plays_up_changed: "סימון A שונה",
  weekly_report_stop_changed: "שליחת הדוח השבועי שונתה",
  view_as_started: "צפייה כשחקן נפתחה",
  view_as_ended: "צפייה כשחקן נסגרה",
  online_intake_doctor_cleared: "אישור רופא לשאלון הקליטה סומן",
} as const satisfies Record<string, string>;

export type ActivityAction = keyof typeof ACTIVITY_ACTION_LABELS_HE;

// Hebrew labels for fields
export const FIELD_LABELS_HE: Record<string, string> = {
  full_name: "שם מלא",
  phone: "טלפון",
  birthdate: "תאריך לידה",
  role: "תפקיד",
  managed_branches: "מנהל/ת סניף",
  is_active: "סטטוס",
  position: "עמדה",
  avatar_url: "תמונת פרופיל",
  club: "מועדון",
  gender: "בן או בת",
  guardian_phone: "טלפון הורה",
  guardian_name: "שם ההורה",
  branches: "סניפים",
  age_group_override: "קבוצת גיל",
  plays_up: "סימון A (עולה שנתון)",
  access_override: "האפליקציה",
  course_access_until: "קורסים פתוחים עד",
  health: "קשר ובריאות",
  count: "כמה",
  weekly_report: "דוח שבועי",
};

// Hebrew labels for role values
export const ROLE_LABELS_HE: Record<string, string> = {
  trainee: "מתאמן",
  trainer: "מאמן",
  admin: "מנהל",
};
