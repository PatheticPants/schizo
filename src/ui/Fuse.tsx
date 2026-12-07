import { useState } from "react";
import { TrefoilIcon } from "./Icons";
import { useNow } from "./hooks";

interface FuseProps {
  /** Epoch time the fuse reaches the charge, or null when the player has removed it. */
  readonly deadline: number | null;
  readonly seconds: number;
}

const URGENT_MS = 3000;

export function Fuse({ deadline, seconds }: FuseProps) {
  if (deadline === null) {
    return <p className="fuse fuse--off label">Fuse removed. Take all the time you need.</p>;
  }
  return <BurningFuse deadline={deadline} seconds={seconds} />;
}

function BurningFuse({ deadline, seconds }: { deadline: number; seconds: number }) {
  const burnMs = seconds * 1000;
  // The burn is one CSS animation pinned to the deadline. A negative delay
  // starts it part-way along, which is how a reloaded page picks up mid-fuse.
  const [delay] = useState(() => deadline - burnMs - Date.now());
  const left = Math.min(burnMs, Math.max(0, deadline - useNow(100)));
  const urgent = left <= URGENT_MS;
  const timing = { animationDuration: `${burnMs}ms`, animationDelay: `${delay}ms` };

  return (
    <div className="fuse" data-urgent={urgent}>
      <div className="fuse__track" aria-hidden="true">
        <div className="fuse__rope" style={timing} />
        <div className="fuse__rail" style={timing}>
          <span className="fuse__spark" />
        </div>
        <TrefoilIcon className="fuse__charge" size={18} />
      </div>
      <p className="fuse__time" role="timer">
        {urgent ? (left / 1000).toFixed(1) : Math.ceil(left / 1000)}
        <span className="visually-hidden"> seconds left</span>
      </p>
    </div>
  );
}
