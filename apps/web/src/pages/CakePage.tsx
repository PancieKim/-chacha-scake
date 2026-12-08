import { formatKes, SITE, whatsappLink } from '@chachas/shared';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { CakeCard } from '../components/CakeCard';
import { useLightbox } from '../components/Lightbox';
import { lowestPrice } from '../lib/pricing';
import { useCatalogue } from '../lib/queries';
import { useSeo } from '../lib/seo';
import { LoadError } from './HomePage';
import { NotFoundPage } from './NotFoundPage';

export function CakePage() {
  const { slug } = useParams();
  const { data, isLoading, isError, refetch } = useCatalogue();
  const { open } = useLightbox();
  const [flavourSlug, setFlavourSlug] = useState<string | null>(null);

  const cake = data?.cakes.find((c) => c.slug === slug);
  useSeo(
    cake ? `${cake.title} | ${SITE.name}` : SITE.defaultTitle,
    cake ? `${cake.title}: ${cake.description}` : undefined,
  );

  if (isError)
    return (
      <main className="wrap">
        <LoadError onRetry={refetch} />
      </main>
    );
  if (isLoading)
    return (
      <main>
        <section>
          <div className="wrap">
            <div className="skel" style={{ height: 480 }} />
          </div>
        </section>
      </main>
    );
  if (!cake || !data) return <NotFoundPage />;

  const category = data.categories.find((c) => c.slug === cake.categorySlug);
  const flavour = data.flavours.find((f) => f.slug === flavourSlug) ?? data.flavours[0];
  const sameCollection = data.cakes.filter(
    (c) => c.categorySlug === cake.categorySlug && c.slug !== cake.slug,
  );
  const more = (
    sameCollection.length ? sameCollection : data.cakes.filter((c) => c.slug !== cake.slug)
  ).slice(0, 3);
  const price = cake.quoteOnly ? null : flavour ? flavour.pricePerKg : lowestPrice(data.flavours);
  const message = `Hello ${SITE.name}, I'd like the "${cake.title}"${flavour ? ` in ${flavour.name}` : ''}.`;

  return (
    <main>
      <section>
        <div className="wrap">
          <Link className="back" to={`/collections/${cake.categorySlug}`}>
            ‹ Back to {category?.name}
          </Link>
          <div className="dt">
            <button
              className="dimg"
              aria-label="View photo full size"
              onClick={() => open(cake.slug)}
            >
              <img
                src={cake.image.src}
                alt={cake.image.alt}
                width={cake.image.width}
                height={cake.image.height}
              />
            </button>
            <div className="dinfo">
              <span className="eye">{category?.name}</span>
              <h1 className="vt">{cake.title}</h1>
              <p>{cake.description}</p>

              <h3>Choose your flavour</h3>
              <div className="seg">
                {data.flavours.map((f) => (
                  <button
                    key={f.slug}
                    type="button"
                    aria-pressed={f.slug === flavour?.slug}
                    onClick={() => setFlavourSlug(f.slug)}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
              {flavour && <p className="ft">Tastes like: {flavour.tagline.toLowerCase()}</p>}

              <div className="price">
                <b>{price == null ? 'Quoted individually' : `From ${formatKes(price)}`}</b>
                <small>
                  {cake.quoteOnly
                    ? 'Tiered, sculpted and floral designs are priced to order.'
                    : 'per 1 kg · starting price is a guide'}
                </small>
              </div>
              <ul className="facts">
                <li>Made to order, with personalised toppers and messages on request</li>
                <li>Collection or delivery, confirmed when you order</li>
                <li>The final price depends on size, design and add-ons</li>
              </ul>
              <div className="cta2">
                <Link
                  className="btn r"
                  to={`/create?cake=${cake.slug}${flavour ? `&flavour=${flavour.slug}` : ''}`}
                >
                  Request this cake
                </Link>
                <a className="btn o" href={whatsappLink(message)} target="_blank" rel="noopener">
                  Order on WhatsApp
                </a>
              </div>
            </div>
          </div>
          <h2 className="vt2">You may also like</h2>
          <div className="cg">
            {more.map((c) => (
              <CakeCard key={c.slug} cake={c} flavours={data.flavours} />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
