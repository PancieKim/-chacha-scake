import { formatKes, SITE, whatsappLink } from '@chachas/shared';
import { Link } from 'react-router';
import { useLightbox } from '../components/Lightbox';
import { Newsletter } from '../components/Newsletter';
import { Testimonials } from '../components/Testimonials';
import { Photo } from '../components/Photo';
import { useSeo } from '../lib/seo';
import { useCatalogue } from '../lib/queries';

export function HomePage() {
  useSeo(SITE.defaultTitle, SITE.defaultDescription);
  const { data, isLoading, isError, refetch } = useCatalogue();
  const { open } = useLightbox();

  return (
    <main>
      <div className="hero" id="home">
        <div className="ph" data-label="Pink and white cake with a gold drip and a rose-gold fan">
          <img
            src="/images/hero-rose-gold-ombre.jpg"
            alt="Pink and white ribbed cake with a gold drip, a pink rose, a rose-gold fan and a gold 90 Years topper"
            width={675}
            height={900}
            fetchPriority="high"
            decoding="async"
            style={{ objectPosition: '50% 14%' }}
          />
        </div>
        <div className="cap">
          <h1>{SITE.heroLine}</h1>
          <p>Cakes, bouquets and sweet treats for every occasion.</p>
        </div>
      </div>
      <div className="cta">
        <Link className="btn" to="/create">
          Create your cake
        </Link>
        <Link className="btn o" to="/#catalogue">
          Explore cakes
        </Link>
      </div>

      <section style={{ paddingTop: 20 }}>
        <div className="wrap">
          <div className="head">
            <span className="eye">How it works</span>
            <h2>
              From idea to <em>icing.</em>
            </h2>
          </div>
          <div className="steps">
            <div className="st">
              <b>1</b>
              <h3>Share your idea</h3>
              <p>Design it step by step or upload a picture of the cake you love.</p>
            </div>
            <div className="st">
              <b>2</b>
              <h3>Get your quote</h3>
              <p>
                @chacha'scakes reviews it and replies with a personal price. No charge until you
                approve.
              </p>
            </div>
            <div className="st">
              <b>3</b>
              <h3>Collect or deliver</h3>
              <p>
                Choose collection or delivery; @chacha'scakes confirms what is possible for your
                date.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="catalogue" style={{ background: 'var(--blush2)' }}>
        <div className="wrap">
          <div className="head">
            <span className="eye">Catalogue</span>
            <h2>
              Find your <em>occasion.</em>
            </h2>
            <p>Tap a collection to see the cakes inside.</p>
          </div>
          {isError ? (
            <LoadError onRetry={refetch} />
          ) : (
            <div className="cat">
              {isLoading
                ? Array.from({ length: 9 }, (_, i) => (
                    <div key={i} className="skel" style={{ height: 130 }} />
                  ))
                : data?.categories.map((c) => (
                    <Link key={c.slug} to={`/collections/${c.slug}`}>
                      <Photo image={c.cover} label={c.name} />
                      <h3>{c.name}</h3>
                      <small>
                        {c.cakeCount
                          ? `${c.cakeCount} cake${c.cakeCount > 1 ? 's' : ''}`
                          : 'Coming soon'}
                      </small>
                    </Link>
                  ))}
            </div>
          )}
        </div>
      </section>

      <section id="recent">
        <div className="wrap">
          <div className="head">
            <span className="eye">Recent creations</span>
            <h2>
              Fresh from the <em>kitchen.</em>
            </h2>
            <p>Tap any photo to see it full size.</p>
          </div>
          <div className="gal">
            {isLoading
              ? Array.from({ length: 6 }, (_, i) => (
                  <div
                    key={i}
                    className="skel"
                    style={{ height: 180 + (i % 3) * 60, marginBottom: 10 }}
                  />
                ))
              : data?.cakes.map((c) => (
                  <button
                    key={c.slug}
                    className="gi"
                    aria-label={`View ${c.title} full size`}
                    onClick={() => open(c.slug)}
                  >
                    <img
                      src={c.image.thumbSrc}
                      alt={c.image.alt}
                      width={c.image.thumbWidth}
                      height={c.image.thumbHeight}
                      loading="lazy"
                      decoding="async"
                    />
                  </button>
                ))}
          </div>
        </div>
      </section>

      <section id="flavours">
        <div className="wrap">
          <div className="head">
            <span className="eye">Catalogue</span>
            <h2>Our flavours</h2>
            <p>
              Starting prices are a guide only. Each cake is priced individually, depending on size
              and add-ons.
            </p>
          </div>
          <div className="fl">
            {data?.flavours.map((f) => (
              <div key={f.slug}>
                <b>{f.name}</b>
                <small>From {formatKes(f.pricePerKg)} / 1 kg</small>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="band" id="express">
        <div className="wrap head" style={{ marginBottom: 0 }}>
          <span className="eye">Express cakes</span>
          <h2>
            Sweet moments don’t always send a <em>warning.</em>
          </h2>
          <p>
            Need something beautiful without the long wait? Ask about our express cakes.
            @chacha'scakes confirms availability and cut-off times before any order is accepted.
          </p>
          <Enquire
            about="an express cake (I need it soon)"
            label="Ask about express"
            className="btn"
          />
        </div>
      </section>

      <section id="gifting">
        <div className="wrap">
          <div className="head">
            <span className="eye">Giftings &amp; add-ons</span>
            <h2>One beautiful surprise.</h2>
          </div>
          <div className="trio">
            <article className="card">
              <Photo
                image={data?.cakes.find((c) => c.slug === 'cake-and-roses')?.image ?? null}
                label="Cake and roses"
              />
              <div className="b">
                <h3>Cake &amp; flowers</h3>
                <p>A cake dressed in fresh roses, made to order.</p>
                <Enquire about="a cake dressed with flowers" label="Enquire on WhatsApp" />
              </div>
            </article>
            {(
              [
                ['Flower bouquets', 'Flowers say what words sometimes cannot.', 'flower bouquets'],
                [
                  'Money bouquets',
                  'You can’t buy happiness but you can buy Cake. A money bouquet comes pretty close.',
                  'a money bouquet',
                ],
                ['Chocolates', 'A sweet add-on for any cake or bouquet.', 'chocolates'],
              ] as const
            ).map(([title, text, about]) => (
              <article key={title} className="card txt">
                <div>
                  <h3 style={{ fontSize: '1.7rem' }}>{title}</h3>
                  <p>{text}</p>
                  <Enquire about={about} label="Enquire on WhatsApp" />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="training" style={{ background: 'var(--blush2)' }}>
        <div className="wrap head" style={{ marginBottom: 0 }}>
          <span className="eye">Training &amp; mentoring</span>
          <h2>
            Your passion deserves to <em>rise.</em>
          </h2>
          <p>
            Baking classes and one-to-one mentoring for people who want to learn the craft or grow a
            baking business. Message @chacha'scakes for upcoming class dates, fees and mentoring
            packages.
          </p>
          <Enquire
            about="baking classes and mentoring"
            label="Ask about training"
            className="btn"
          />
        </div>
      </section>

      <section id="about">
        <div className="wrap about solo">
          <div>
            <span className="eye">About: our story</span>
            <h2>
              The sweet story behind <em>@chacha'scakes</em>
            </h2>
            <p className="lead2">
              Some love stories begin with a glance. Others begin with a taste.
            </p>
            <p>
              For me, it began with a lifelong love for food, and somewhere along the way, my
              favourite became cake.
            </p>
            <p>
              What started as appreciation grew into fascination: the flavours, the textures, the
              colours and the little details that turn a simple cake into something memorable.
            </p>
            <p>
              Being a cake enthusiast wasn't enough. I wanted to understand the magic behind every
              slice, and to create it myself.
            </p>
            <p className="lead2">And so, a passion found its purpose.</p>
            <p>
              Every bake became a chance to learn, experiment and grow. Every cake carries a little
              more than flour, sugar and butter: patience, imagination and love.
            </p>
            <p>That journey gave life to @chacha'scakes.</p>
            <p>
              Today, from birthdays and anniversaries to graduations, weddings and the little
              occasions that deserve celebrating, I believe every moment can be made a little
              sweeter.
            </p>
            <p className="lead2">And the sweetest part? This is only the beginning.</p>
            <p className="sig">
              Made with passion. Created with love. Served with a little sweetness.
            </p>
          </div>
        </div>
      </section>

      <Testimonials />

      <section>
        <div className="wrap head" style={{ marginBottom: 0 }}>
          <span className="eye">Stay sweet</span>
          <h2>
            Stressed? We prescribe <em>buttercream.</em>
          </h2>
          <Newsletter />
        </div>
      </section>
    </main>
  );
}

/** A real, working enquiry: opens WhatsApp with the message already written. */
function Enquire({
  about,
  label,
  className = 'btn s',
}: {
  about: string;
  label: string;
  className?: string;
}) {
  return (
    <a
      className={className}
      href={whatsappLink(`Hello ${SITE.name}, I'd like to ask about ${about}.`)}
      target="_blank"
      rel="noopener"
    >
      {label}
    </a>
  );
}

export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="empty" role="alert">
      <h3>We couldn’t load the cakes.</h3>
      <p>Check your connection, then try again.</p>
      <button className="btn s" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
