const PATHS = {
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  cake: (
    <>
      <path d="M4 20h16v-6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2z" />
      <path d="M4 16c2 1.5 4 1.5 6 0s4-1.5 6 0 2 1 4 0" />
      <path d="M12 12V8M12 8c-1-1.2 0-2.6 0-2.6s1 1.4 0 2.6z" />
    </>
  ),
  whatsapp: <path d="M21 12a8 8 0 0 1-11.7 7l-5 1.4 1.5-4.8A8 8 0 1 1 21 12z" />,
  up: <path d="M6 14l6-6 6 6" />,
} as const;

export function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  );
}
