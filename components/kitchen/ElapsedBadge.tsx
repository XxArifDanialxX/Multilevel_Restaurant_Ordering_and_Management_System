"use client";

import { StatusPill } from "@/components/ui/StatusPill";
import { IconClock } from "@/components/ui/icons";
import { elapsedMinutes } from "@/lib/utils";

/** Elapsed-time chip: neutral → amber >10m → red >20m. */
export function ElapsedBadge({ createdAt }: { createdAt: string }) {
  const mins = elapsedMinutes(createdAt);
  const tone = mins >= 20 ? "elapsed-late" : mins >= 10 ? "elapsed-warn" : "elapsed-ok";

  return (
    <StatusPill
      tone={tone}
      icon={<IconClock size={13} />}
      className="tabular-nums"
    >
      <span aria-label={`${mins} minutes elapsed`}>
        {mins < 1 ? "<1m" : `${mins}m`}
      </span>
    </StatusPill>
  );
}
