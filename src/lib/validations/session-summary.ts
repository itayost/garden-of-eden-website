import { z } from "zod";

import { uuidSchema } from "@/lib/validations/training-session";

/** What a trainee may write to the coach at the end of a workout. */
export const MAX_SUMMARY_COMMENT = 2000;
export const MAX_SESSION_MINUTES = 600;

const score = (message: string) => z.number({ message }).int(message).min(1, message).max(10, message);

/** The summary at the end of a workout; filed as the post-workout form. */
export const finishSessionSchema = z.object({
  sessionId: uuidSchema,
  difficulty: score("יש לסמן כמה קשה היה"),
  satisfaction: score("יש לסמן כמה אהבת את האימון"),
  minutes: z
    .number()
    .int("מספר הדקות לא תקין")
    .min(1, "מספר הדקות לא תקין")
    .max(MAX_SESSION_MINUTES, "מספר הדקות לא תקין")
    .nullable(),
  comment: z
    .string()
    .trim()
    .max(MAX_SUMMARY_COMMENT, "ההערה ארוכה מדי")
    .transform((text) => text || null),
});

export type FinishSessionInput = z.input<typeof finishSessionSchema>;
