import { LevelCardFrame, LevelCardHeading } from "./LevelCardFrame";

const bone = "rounded-md bg-white/10 motion-safe:animate-pulse";

/** Holds the card's place and shape while the level loads, so the dashboard does not jump. */
export function LevelCardSkeleton() {
  return (
    <LevelCardFrame aria-busy="true">
      <div className="flex items-center justify-between gap-3">
        <LevelCardHeading />
        <span className={`${bone} h-8 w-24 rounded-full`} />
      </div>
      <div className="flex items-end gap-3.5">
        <span className={`${bone} h-[75px] w-14`} />
        <div className="flex flex-1 flex-col gap-2 pb-0.5">
          <span className={`${bone} h-6 w-24`} />
          <span className={`${bone} h-4 w-32`} />
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5 pb-0.5">
          <span className={`${bone} h-7 w-14`} />
          <span className={`${bone} h-3 w-16`} />
        </div>
      </div>
      <span className={`${bone} h-11 w-full rounded-lg`} />
      <span className={`${bone} h-16 w-full rounded-xl`} />
      <p className="sr-only" role="status">
        טוענים את הרמה שלך
      </p>
    </LevelCardFrame>
  );
}
