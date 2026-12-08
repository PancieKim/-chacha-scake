import { useEffect } from 'react';
import { useLocation } from 'react-router';

/** Scrolls to #anchors (e.g. /#flavours) after navigation, otherwise back to the top. */
export function ScrollManager() {
  const { pathname, hash, key } = useLocation();
  useEffect(() => {
    const el = hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    // Wait a frame so the destination page has rendered its sections.
    const raf = requestAnimationFrame(() => (el ? el.scrollIntoView() : window.scrollTo(0, 0)));
    return () => cancelAnimationFrame(raf);
  }, [pathname, hash, key]);
  return null;
}
