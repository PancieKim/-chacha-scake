import { formatKes, type CakeDto, type FlavourDto } from '@chachas/shared';

export const lowestPrice = (flavours: FlavourDto[]): number | null =>
  flavours.length ? Math.min(...flavours.map((f) => f.pricePerKg)) : null;

export function cardPrice(cake: CakeDto, flavours: FlavourDto[]): string {
  const low = lowestPrice(flavours);
  return cake.quoteOnly || low == null ? 'Quoted individually' : `From ${formatKes(low)}`;
}
