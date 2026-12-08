import { SITE, whatsappLink } from '@chachas/shared';
import { Link } from 'react-router';
import { SocialLinks } from './SocialLinks';
import { useSite } from '../lib/queries';

export function Footer() {
  const { data: site } = useSite();
  const hello = whatsappLink("Hello @chacha'scakes");
  return (
    <footer id="contact">
      <div className="wrap">
        <div className="fg">
          <div>
            <h3 style={{ fontSize: '1.7rem' }}>{SITE.name}</h3>
            <p>Cakes, bouquets and sweet treats for every occasion.</p>
          </div>
          <div>
            <h4>Shop</h4>
            <Link to="/#catalogue">Cakes by occasion</Link>
            <Link to="/#flavours">Flavours</Link>
            <Link to="/#express">Express cakes</Link>
            <Link to="/#gifting">Giftings</Link>
            <Link to="/create">Create your cake</Link>
          </div>
          <div>
            <h4>Learn</h4>
            <Link to="/#training">Classes</Link>
            <Link to="/#training">Mentoring</Link>
            <Link to="/#about">Our story</Link>
            <Link to="/reviews">Reviews</Link>
          </div>
          <div>
            <h4>Contact</h4>
            <a href={hello}>WhatsApp {SITE.phoneDisplay}</a>
            <a href={`tel:${SITE.phoneE164}`}>Call {SITE.phoneDisplay}</a>
            <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
            <SocialLinks />
            {site?.town && <p>Based in {site.town}, Kenya.</p>}
          </div>
        </div>
        <p
          style={{
            marginTop: 30,
            fontSize: '.74rem',
            borderTop: '1px solid #ffffff22',
            paddingTop: 16,
          }}
        >
          © {new Date().getFullYear()} {SITE.name} · <Link to="/privacy">Privacy notice</Link>
          {site?.preview !== false && ' · Design preview. Prices are draft and not final.'}
        </p>
      </div>
    </footer>
  );
}
