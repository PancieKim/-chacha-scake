import { SITE } from '@chachas/shared';
import { Link, useParams } from 'react-router';
import { CakeCard } from '../components/CakeCard';
import { useSeo } from '../lib/seo';
import { useCatalogue } from '../lib/queries';
import { LoadError } from './HomePage';
import { NotFoundPage } from './NotFoundPage';

export function CollectionPage() {
  const { slug } = useParams();
  const { data, isLoading, isError, refetch } = useCatalogue();
  const category = data?.categories.find((c) => c.slug === slug);
  useSeo(
    category ? `${category.name} cakes | ${SITE.name}` : SITE.defaultTitle,
    category ? `${category.name} cakes from ${SITE.name}. ${category.blurb}` : undefined,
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
            <div className="skel" style={{ height: 320 }} />
          </div>
        </section>
      </main>
    );
  if (!category) return <NotFoundPage />;

  const cakes = data!.cakes.filter((c) => c.categorySlug === category.slug);
  return (
    <main>
      <section>
        <div className="wrap">
          <Link className="back" to="/#catalogue">
            ‹ Catalogue
          </Link>
          <h1 className="vt">{category.name}</h1>
          <p>{category.blurb}</p>
          <div className="chips">
            {data!.categories.map((c) => (
              <Link
                key={c.slug}
                className={`chip${c.slug === category.slug ? ' on' : ''}`}
                to={`/collections/${c.slug}`}
              >
                {c.name}
              </Link>
            ))}
          </div>
          {cakes.length ? (
            <div className="cg">
              {cakes.map((c) => (
                <CakeCard key={c.slug} cake={c} flavours={data!.flavours} />
              ))}
            </div>
          ) : (
            <div className="empty">
              <h3>Coming soon</h3>
              <p>
                Photos for {category.name} are on the way.{' '}
                <Link to={`/create`}>Request a quote</Link> and we will design it with you.
              </p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
