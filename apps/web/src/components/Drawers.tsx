import { Link } from 'react-router';
import { Icon } from './Icon';
import { useCatalogue } from '../lib/queries';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
}

export function MenuDrawer({ open, onClose }: DrawerProps) {
  const { data } = useCatalogue();
  return (
    <aside className={`dr${open ? ' open' : ''}`} id="menu" aria-label="Menu" inert={!open}>
      <button className="ib" aria-label="Close menu" onClick={onClose}>
        <Icon name="close" />
      </button>
      <Link to="/" onClick={onClose}>
        Home
      </Link>
      <Link to="/#flavours" onClick={onClose}>
        Catalogue: flavours
      </Link>
      <details>
        <summary>Cakes by occasion</summary>
        <div className="sub">
          {data?.categories.map((c) => (
            <Link key={c.slug} to={`/collections/${c.slug}`} onClick={onClose}>
              {c.name}
            </Link>
          ))}
        </div>
      </details>
      <Link to="/#express" onClick={onClose}>
        Express cakes
      </Link>
      <details>
        <summary>Giftings &amp; add-ons</summary>
        <div className="sub">
          {['Flower bouquets', 'Money bouquets', 'Chocolates'].map((t) => (
            <Link key={t} to="/#gifting" onClick={onClose}>
              {t}
            </Link>
          ))}
        </div>
      </details>
      <details>
        <summary>Training</summary>
        <div className="sub">
          {['Classes', 'Mentoring'].map((t) => (
            <Link key={t} to="/#training" onClick={onClose}>
              {t}
            </Link>
          ))}
        </div>
      </details>
      <Link to="/#about" onClick={onClose}>
        About: our story
      </Link>
      <Link to="/reviews" onClick={onClose}>
        Reviews
      </Link>
      <Link to="/#contact" onClick={onClose}>
        Contact &amp; location
      </Link>
      <p style={{ marginTop: 20 }}>
        <Link
          className="btn r"
          to="/create"
          onClick={onClose}
          style={{ display: 'flex', font: '600 .78rem Inter', border: 0 }}
        >
          Create your cake
        </Link>
      </p>
    </aside>
  );
}
