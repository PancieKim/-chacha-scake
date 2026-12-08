import type { CakeDto } from '@chachas/shared';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Link } from 'react-router';
import { useCatalogue } from '../lib/queries';

const LightboxContext = createContext<{ open: (slug: string) => void }>({ open: () => undefined });
export const useLightbox = () => useContext(LightboxContext);

export function LightboxProvider({ children }: { children: ReactNode }) {
  const { data } = useCatalogue();
  const cakes = data?.cakes ?? [];
  const [index, setIndex] = useState<number | null>(null);

  const open = useCallback(
    (slug: string) => {
      const i = cakes.findIndex((c) => c.slug === slug);
      if (i >= 0) setIndex(i);
    },
    [cakes],
  );

  return (
    <LightboxContext.Provider value={{ open }}>
      {children}
      {index !== null && cakes[index] && (
        <Viewer cakes={cakes} index={index} onIndex={setIndex} onClose={() => setIndex(null)} />
      )}
    </LightboxContext.Provider>
  );
}

function Viewer({
  cakes,
  index,
  onIndex,
  onClose,
}: {
  cakes: CakeDto[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const cake = cakes[index]!;
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchX = useRef(0);
  const go = useCallback(
    (d: number) => onIndex((index + d + cakes.length) % cakes.length),
    [index, cakes.length, onIndex],
  );

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = '';
      previous?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, onClose]);

  return (
    <div
      className="lb"
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onTouchStart={(e) => (touchX.current = e.touches[0]!.clientX)}
      onTouchEnd={(e) => {
        const d = e.changedTouches[0]!.clientX - touchX.current;
        if (Math.abs(d) > 50) go(d < 0 ? 1 : -1);
      }}
    >
      <button ref={closeRef} className="lbx" aria-label="Close photo viewer" onClick={onClose}>
        ✕
      </button>
      <button className="lbn lbp" aria-label="Previous photo" onClick={() => go(-1)}>
        ‹
      </button>
      <figure>
        <img src={cake.image.src} alt={cake.image.alt} />
        <figcaption>
          <b>{cake.title}</b>
          <Link className="btn s r" to={`/cakes/${cake.slug}`} onClick={onClose}>
            View this cake
          </Link>
        </figcaption>
      </figure>
      <button className="lbn lbq" aria-label="Next photo" onClick={() => go(1)}>
        ›
      </button>
    </div>
  );
}
