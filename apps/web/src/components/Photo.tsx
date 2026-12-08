import type { ImageDto } from '@chachas/shared';

interface Props {
  image: ImageDto | null;
  /** Use the small version (cards, galleries). Full size is for the detail view. */
  thumb?: boolean;
  /** Text shown on the blush placeholder while loading, or when there is no photo yet. */
  label: string;
  className?: string;
  eager?: boolean;
}

/** Blush placeholder with the photo laid on top; width/height attributes prevent layout shift. */
export function Photo({ image, thumb = true, label, className = '', eager = false }: Props) {
  return (
    <div className={`ph ${className}`.trim()} data-label={label}>
      {image && (
        <img
          src={thumb ? image.thumbSrc : image.src}
          alt={image.alt}
          width={thumb ? image.thumbWidth : image.width}
          height={thumb ? image.thumbHeight : image.height}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          style={{ objectPosition: image.objectPosition }}
        />
      )}
    </div>
  );
}
