import { useEffect, useState } from 'react';

export interface CountdownParts {
  expired: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export function computeCountdown(targetIso: string): CountdownParts {
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const diffMs = targetMs - Date.now();
  if (diffMs <= 0) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { expired: false, days, hours, minutes, seconds };
}

export function pad2(n: number): string {
  return String(Math.max(0, n)).padStart(2, '0');
}

export function useCountdown(targetIso: string): CountdownParts {
  const [countdown, setCountdown] = useState<CountdownParts>(() => computeCountdown(targetIso));

  useEffect(() => {
    setCountdown(computeCountdown(targetIso));
    const id = window.setInterval(() => {
      setCountdown(computeCountdown(targetIso));
    }, 1000);
    return () => window.clearInterval(id);
  }, [targetIso]);

  return countdown;
}
