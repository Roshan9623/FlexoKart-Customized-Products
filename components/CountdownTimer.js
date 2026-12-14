"use client";

import { useEffect, useState } from "react";
import { Timer } from "lucide-react";

function getRemaining(endsAt) {
  const total = new Date(endsAt).getTime() - Date.now();
  if (total <= 0) return null;
  const days = Math.floor(total / (1000 * 60 * 60 * 24));
  const hours = Math.floor((total / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((total / 1000 / 60) % 60);
  const seconds = Math.floor((total / 1000) % 60);
  return { days, hours, minutes, seconds };
}

function SingleCountdown({ label, endsAt }) {
  const [remaining, setRemaining] = useState(() => getRemaining(endsAt));

  useEffect(() => {
    const id = setInterval(() => setRemaining(getRemaining(endsAt)), 1000);
    return () => clearInterval(id);
  }, [endsAt]);

  if (!remaining) return null;

  return (
    <div className="flex items-center gap-2 bg-[var(--coral)]/10 text-[var(--coral)] rounded-lg px-3 py-2 text-sm font-medium">
      <Timer size={16} />
      <span>{label}:</span>
      <span className="font-mono">
        {remaining.days > 0 && `${remaining.days}d `}
        {String(remaining.hours).padStart(2, "0")}:
        {String(remaining.minutes).padStart(2, "0")}:
        {String(remaining.seconds).padStart(2, "0")}
      </span>
    </div>
  );
}

export default function CountdownTimer({ countdowns = [] }) {
  const active = (countdowns || []).filter(
    (c) => c.enabled && c.endsAt && new Date(c.endsAt) > new Date()
  );
  if (!active.length) return null;

  return (
    <div className="flex flex-col gap-2">
      {active.map((c, i) => (
        <SingleCountdown key={i} label={c.label || "Deal ends in"} endsAt={c.endsAt} />
      ))}
    </div>
  );
}
