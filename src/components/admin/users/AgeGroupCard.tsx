import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import type { Profile } from "@/types/database";
import { AgeGroupPicker } from "./AgeGroupPicker";
import { PlaysUpToggle } from "./PlaysUpToggle";

/** The age group and the A mark. Each saves the moment it is changed, so they sit apart from the form. */
export function AgeGroupCard({ user }: { user: Profile }) {
  return (
    <PlayerCard title="קבוצת גיל" end={<span className="text-[13px] text-muted-foreground">נשמר מיד</span>}>
      <AgeGroupPicker
        userId={user.id}
        profile={{
          birthdate: user.birthdate,
          age_group_override: user.age_group_override,
          age_group_override_until: user.age_group_override_until,
        }}
      />
      <div className="border-t pt-2">
        <PlaysUpToggle userId={user.id} playsUp={user.plays_up} />
      </div>
    </PlayerCard>
  );
}
