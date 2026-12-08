import { SITE } from '@chachas/shared';
import { useEffect, useState } from 'react';

const reduceMotion = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function AnnouncementBar() {
  const lines = SITE.statements;
  const [i, setI] = useState(0);
  const [visible, setVisible] = useState(true);
  const [paused, setPaused] = useState(false);

  const go = (next: number) => {
    setVisible(false);
    setTimeout(() => {
      setI((next + lines.length) % lines.length);
      setVisible(true);
    }, 200);
  };

  useEffect(() => {
    if (paused || reduceMotion()) return;
    const t = setInterval(() => go(i + 1), 4000);
    return () => clearInterval(t);
  });

  return (
    <div className="ann" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <button aria-label="Previous statement" onClick={() => go(i - 1)}>
        ‹
      </button>
      <span style={{ opacity: visible ? 1 : 0 }}>{lines[i]}</span>
      <button aria-label="Next statement" onClick={() => go(i + 1)}>
        ›
      </button>
    </div>
  );
}
