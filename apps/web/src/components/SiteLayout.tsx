import { SITE, whatsappLink } from '@chachas/shared';
import { useCallback, useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { AnnouncementBar } from './AnnouncementBar';
import { MenuDrawer } from './Drawers';
import { Footer } from './Footer';
import { Icon } from './Icon';
import { LightboxProvider } from './Lightbox';
import { ScrollManager } from './ScrollManager';
import { SearchPanel } from './SearchPanel';

type Panel = 'menu' | 'search' | null;

export function SiteLayout() {
  const [panel, setPanel] = useState<Panel>(null);
  const [showTop, setShowTop] = useState(false);
  const { pathname, hash } = useLocation();
  const close = useCallback(() => setPanel(null), []);

  useEffect(close, [pathname, hash, close]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    const onScroll = () => setShowTop(window.scrollY > 700);
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll);
    };
  }, [close]);

  return (
    <LightboxProvider>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <AnnouncementBar />
      <header>
        <div className="wrap hd">
          <div>
            <button className="ib" aria-label="Open menu" onClick={() => setPanel('menu')}>
              <Icon name="menu" />
            </button>
          </div>
          <Link className="logo" to="/">
            {SITE.name}
          </Link>
          <div className="r2">
            <button className="ib" aria-label="Search" onClick={() => setPanel('search')}>
              <Icon name="search" />
            </button>
            <Link className="ib" to="/create" aria-label="Create your cake">
              <Icon name="cake" />
            </Link>
          </div>
        </div>
      </header>
      <div className={`scrim${panel ? ' on' : ''}`} onClick={close} />
      <MenuDrawer open={panel === 'menu'} onClose={close} />
      <SearchPanel open={panel === 'search'} onClose={close} />
      <ScrollManager />

      <div id="main" tabIndex={-1} style={{ outline: 'none' }}>
        <Outlet />
      </div>

      <Footer />
      <a
        className="fab wa"
        href={whatsappLink("Hello @chacha'scakes")}
        aria-label="Chat on WhatsApp"
      >
        <Icon name="whatsapp" />
      </a>
      <button
        className="fab up2"
        aria-label="Back to top"
        style={{ display: showTop ? 'grid' : 'none' }}
        onClick={() => window.scrollTo({ top: 0 })}
      >
        <Icon name="up" />
      </button>
    </LightboxProvider>
  );
}
