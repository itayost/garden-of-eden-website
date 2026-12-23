"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import { sameContact } from "@/features/player-page/lib/contacts";
import { formatPhoneToLocal } from "@/lib/validations/common";
import { updateTraineeHealthAction, type TraineeHealth } from "../lib/actions/trainee-health";

/** The parent and emergency contact, one tap from a call, and their editing with the medical notes. */
export function HealthCard({ traineeId, health }: { traineeId: string; health: TraineeHealth }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [medical, setMedical] = useState(health.medicalNotes ?? "");
  const [name, setName] = useState(health.emergencyContactName ?? "");
  const [phone, setPhone] = useState(formatPhoneToLocal(health.emergencyContactPhone));
  const [guardianName, setGuardianName] = useState(health.guardianName ?? "");
  const [guardianPhone, setGuardianPhone] = useState(formatPhoneToLocal(health.guardianPhone));

  // The user form edits the parent phone too, so editing starts from
  // what the page loaded last, not from what this card first mounted with.
  const startEditing = () => {
    setMedical(health.medicalNotes ?? "");
    setName(health.emergencyContactName ?? "");
    setPhone(formatPhoneToLocal(health.emergencyContactPhone));
    setGuardianName(health.guardianName ?? "");
    setGuardianPhone(formatPhoneToLocal(health.guardianPhone));
    setEditing(true);
  };

  const save = () =>
    startTransition(async () => {
      const result = await updateTraineeHealthAction({
        traineeId,
        medicalNotes: medical,
        emergencyContactName: name,
        emergencyContactPhone: phone,
        guardianName,
        guardianPhone,
      });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("נשמר");
      setEditing(false);
      router.refresh();
    });

  const shared = sameContact(
    { name: health.guardianName, phone: health.guardianPhone },
    { name: health.emergencyContactName, phone: health.emergencyContactPhone },
  );

  return (
    <PlayerCard
      title="קשר ובריאות"
      end={
        !editing && (
          <Button variant="outline" size="tap" className="lg:h-9 lg:rounded-md" onClick={startEditing}>
            עריכה
          </Button>
        )
      }
    >
      <div className="space-y-3 text-sm">
        {editing ? (
          <>
            <div className="space-y-1">
              <Label htmlFor="h-medical">מגבלות רפואיות</Label>
              <Textarea id="h-medical" rows={2} value={medical} onChange={(e) => setMedical(e.target.value)} disabled={pending} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="h-name">איש קשר לחירום</Label>
              <Input id="h-name" value={name} onChange={(e) => setName(e.target.value)} disabled={pending} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="h-phone">טלפון לחירום</Label>
              <Input id="h-phone" type="tel" inputMode="tel" dir="ltr" className="text-right" placeholder="0501234567" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={pending} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="h-guardian-name">שם ההורה</Label>
              <Input id="h-guardian-name" value={guardianName} onChange={(e) => setGuardianName(e.target.value)} disabled={pending} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="h-guardian-phone">טלפון ההורה</Label>
              <Input id="h-guardian-phone" type="tel" inputMode="tel" dir="ltr" className="text-right" placeholder="0501234567" value={guardianPhone} onChange={(e) => setGuardianPhone(e.target.value)} disabled={pending} />
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={save} disabled={pending}>
                {pending ? <Loader2 className="h-3 w-3 me-1 animate-spin" /> : null}
                שמירה
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)} disabled={pending}>
                ביטול
              </Button>
            </div>
          </>
        ) : (
          <div className="divide-y divide-forest/10">
            {shared ? (
              <ContactRow role="הורה ואיש קשר לחירום" name={shared.name} phone={shared.phone} />
            ) : (
              <>
                <ContactRow role="הורה" name={health.guardianName} phone={health.guardianPhone} />
                <ContactRow role="איש קשר לחירום" name={health.emergencyContactName} phone={health.emergencyContactPhone} />
              </>
            )}
            {/* Written ones lead the page in their own banner. */}
            {!health.medicalNotes && <p className="py-3 text-muted-foreground">אין מגבלות רפואיות רשומות</p>}
          </div>
        )}
      </div>
    </PlayerCard>
  );
}

function ContactRow({ role, name, phone }: { role: string; name: string | null; phone: string | null }) {
  return (
    <div className="flex items-center gap-3 py-3 first:pt-0">
      <div className="min-w-0 flex-1">
        <p className="text-[13px] text-muted-foreground">{role}</p>
        <p className="break-words text-[14.5px] font-semibold">{name || (phone ? "ללא שם" : "לא צוין")}</p>
        {phone && (
          <p dir="ltr" className="text-end text-[13.5px] text-muted-foreground">
            {formatPhoneToLocal(phone)}
          </p>
        )}
      </div>
      {phone && (
        <Button variant="secondary" className="size-11 rounded-xl bg-chip p-0 has-[>svg]:px-0" asChild>
          <a href={`tel:${phone}`} aria-label={`התקשרות: ${role}${name ? `, ${name}` : ""}`}>
            <Phone aria-hidden="true" />
          </a>
        </Button>
      )}
    </div>
  );
}
