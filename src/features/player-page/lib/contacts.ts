import { normalizePhoneIL } from "@/lib/validations/common";

export interface Contact {
  name: string | null;
  phone: string | null;
}

const wordsOf = (name: string | null) => (name ?? "").trim().split(/\s+/).filter(Boolean);

/** One name says the other: "מיכל" and "מיכל לוי", or one of them is empty. */
function namesAgree(a: string | null, b: string | null): boolean {
  const [short, long] = [wordsOf(a), wordsOf(b)].sort((x, y) => x.length - y.length);
  return short.every((word) => long.includes(word));
}

/**
 * The parent and the emergency contact as one person: the same phone and no
 * two different names. The fuller name is kept. Null when they are two people.
 */
export function sameContact(parent: Contact, emergency: Contact): Contact | null {
  const phone = normalizePhoneIL(parent.phone);
  if (phone === null || phone !== normalizePhoneIL(emergency.phone) || !namesAgree(parent.name, emergency.name)) return null;
  const fuller = wordsOf(emergency.name).length > wordsOf(parent.name).length ? emergency.name : parent.name;
  return { name: fuller, phone: parent.phone };
}
