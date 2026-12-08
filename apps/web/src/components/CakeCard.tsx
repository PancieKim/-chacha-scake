import type { CakeDto, FlavourDto } from '@chachas/shared';
import { Link } from 'react-router';
import { cardPrice } from '../lib/pricing';
import { Photo } from './Photo';

export function CakeCard({ cake, flavours }: { cake: CakeDto; flavours: FlavourDto[] }) {
  return (
    <Link className="cc" to={`/cakes/${cake.slug}`}>
      <Photo image={cake.image} label={cake.title} />
      <div className="b">
        <h3>{cake.title}</h3>
        <span>{cardPrice(cake, flavours)}</span>
      </div>
    </Link>
  );
}
