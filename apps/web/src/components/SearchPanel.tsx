import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useCatalogue } from '../lib/queries';

interface Props {
  open: boolean;
  onClose: () => void;
}

const PAGES: [string, string][] = [
  ['Home', '/'],
  ['Flavours & catalogue', '/#flavours'],
  ['Express cakes', '/#express'],
  ['Flower bouquets', '/#gifting'],
  ['Money bouquets', '/#gifting'],
  ['Chocolates', '/#gifting'],
  ['Training & mentoring', '/#training'],
  ['Create your cake', '/create'],
  ['Our story', '/#about'],
  ['Reviews and testimonials', '/reviews'],
  ['Contact & location', '/#contact'],
];

export function SearchPanel({ open, onClose }: Props) {
  const { data } = useCatalogue();
  const [q, setQ] = useState('');
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) input.current?.focus();
    else setQ('');
  }, [open]);

  const results = useMemo(() => {
    const index: [string, string][] = [
      ...PAGES,
      ...(data?.categories.map((c): [string, string] => [
        `${c.name} cakes`,
        `/collections/${c.slug}`,
      ]) ?? []),
      ...(data?.cakes.map((c): [string, string] => [c.title, `/cakes/${c.slug}`]) ?? []),
    ];
    const needle = q.trim().toLowerCase();
    return index.filter(([label]) => label.toLowerCase().includes(needle)).slice(0, 8);
  }, [data, q]);

  return (
    <div className={`so${open ? ' on' : ''}`} role="search" inert={!open}>
      <input
        ref={input}
        type="search"
        placeholder="Search the menu…"
        aria-label="Search the menu"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div>
        {results.length ? (
          results.map(([label, to]) => (
            <Link key={label + to} to={to} onClick={onClose}>
              {label}
            </Link>
          ))
        ) : (
          <p>Nothing found. Try “birthday” or “flowers”.</p>
        )}
      </div>
    </div>
  );
}
