import { useEffect, useRef, useState } from 'react';

/** Animates a number from its previous value to `target` (ease-out), for dashboard stats. */
export default function useCountUp(target, durationMs = 900) {
  const [value, setValue] = useState(target);
  const from = useRef(0);

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce || typeof target !== 'number') {
      setValue(target);
      return undefined;
    }
    const start = performance.now();
    const begin = from.current;
    let frame;
    const step = (t) => {
      const p = Math.min((t - start) / durationMs, 1);
      const eased = 1 - (1 - p) ** 3;
      setValue(Math.round(begin + (target - begin) * eased));
      if (p < 1) frame = requestAnimationFrame(step);
      else from.current = target;
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, durationMs]);

  return value;
}
