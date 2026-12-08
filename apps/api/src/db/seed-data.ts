/**
 * Initial catalogue, generated from the original static site (chachas-site-v7).
 * The seed only inserts rows that don't exist yet, so edits made in the admin are never overwritten.
 * Prices are the DRAFT figures from the owner's handwritten notes: confirm them in the admin before launch.
 */
export interface SeedCategory {
  slug: string;
  name: string;
  blurb: string;
  sortOrder: number;
  coverCake: string | null;
}
export interface SeedFlavour {
  slug: string;
  name: string;
  tagline: string;
  pricePerKg: number;
  sortOrder: number;
}
export interface SeedCake {
  slug: string;
  category: string;
  title: string;
  description: string;
  imageAlt: string;
  quoteOnly: boolean;
  file: string;
  objectPosition: string;
}

export const SEED_CATEGORIES: SeedCategory[] = [
  {
    slug: 'birthday',
    name: 'Birthday',
    blurb: 'Elegant, colourful and personal designs for every age.',
    sortOrder: 1,
    coverCake: 'sky-blue-and-gold',
  },
  {
    slug: 'graduation',
    name: 'Graduation & School',
    blurb: 'Cakes for graduations, first days of school and big achievements.',
    sortOrder: 2,
    coverCake: 'class-of-2026-slam-dunk',
  },
  {
    slug: 'baby',
    name: 'Baby Showers & Christening',
    blurb: 'Soft, stylish designs to welcome a little one.',
    sortOrder: 3,
    coverCake: 'gold-line-art-baby-shower',
  },
  {
    slug: 'wedding',
    name: 'Wedding & Engagement',
    blurb: 'Elegant cakes for your big day.',
    sortOrder: 4,
    coverCake: null,
  },
  {
    slug: 'events',
    name: 'Corporate & Other Events',
    blurb: 'Cakes for retirements, office celebrations and special events.',
    sortOrder: 5,
    coverCake: 'lilac-retirement-tiers',
  },
  {
    slug: 'little',
    name: 'Little Celebrations',
    blurb: 'For thanksgiving, small gatherings and the moments in between.',
    sortOrder: 6,
    coverCake: 'lady-in-red',
  },
  {
    slug: 'mini',
    name: 'Mini Treats',
    blurb: 'Bento boxes, cupcakes and cake loaves.',
    sortOrder: 7,
    coverCake: null,
  },
  {
    slug: 'gifting',
    name: 'Giftings',
    blurb: 'Cakes and sweet add-ons made for giving.',
    sortOrder: 8,
    coverCake: 'cake-and-roses',
  },
  {
    slug: 'custom',
    name: 'Custom Creations',
    blurb: 'One-of-a-kind sculpted and themed cakes made to your idea.',
    sortOrder: 9,
    coverCake: 'sculpted-sneaker',
  },
];

export const SEED_FLAVOURS: SeedFlavour[] = [
  {
    slug: 'vanilla',
    name: 'Vanilla',
    tagline: 'Soft and classic',
    pricePerKg: 2800,
    sortOrder: 1,
  },
  {
    slug: 'pina-colada',
    name: 'Piña colada',
    tagline: 'Pineapple and coconut',
    pricePerKg: 2400,
    sortOrder: 2,
  },
  {
    slug: 'red-velvet',
    name: 'Red velvet',
    tagline: 'Velvety with a hint of cocoa',
    pricePerKg: 2500,
    sortOrder: 3,
  },
  {
    slug: 'chocolate',
    name: 'Chocolate',
    tagline: 'Rich and moist',
    pricePerKg: 2500,
    sortOrder: 4,
  },
  {
    slug: 'fruit-cake',
    name: 'Fruit cake',
    tagline: 'Rich, fruity and festive',
    pricePerKg: 2700,
    sortOrder: 5,
  },
  {
    slug: 'carrot',
    name: 'Carrot',
    tagline: 'Moist and lightly spiced',
    pricePerKg: 2400,
    sortOrder: 6,
  },
  {
    slug: 'black-forest',
    name: 'Black Forest',
    tagline: 'Chocolate, cherry and cream',
    pricePerKg: 2500,
    sortOrder: 7,
  },
];

/** Listed newest first; the seed back-dates each cake so this order is the storefront order. */
export const SEED_CAKES: SeedCake[] = [
  {
    slug: 'rose-gold-ombre',
    category: 'birthday',
    title: 'Rose Gold Ombré',
    description:
      'A tall ribbed cake in a soft white-to-pink ombré with a gold drip, a pink rose and a rose-gold fan, finished with a gold milestone topper.',
    imageAlt:
      'Pink and white ribbed cake with a gold drip, a pink rose, a rose-gold fan and a gold 90 Years topper',
    quoteOnly: false,
    file: 'rose-gold-ombre-90-years.jpg',
    objectPosition: '50% 14%',
  },
  {
    slug: 'ruby-and-gold-leaf',
    category: 'birthday',
    title: 'Ruby & Gold Leaf',
    description:
      'A bold red and white cake with gold leaf, sculpted red flowers, butterflies and a gold script topper.',
    imageAlt:
      'Red and white cake with gold leaf, red flowers, butterflies and a gold birthday topper',
    quoteOnly: false,
    file: 'ruby-gold-leaf-birthday.jpg',
    objectPosition: '50% 40%',
  },
  {
    slug: 'sky-blue-and-gold',
    category: 'birthday',
    title: 'Sky Blue & Gold',
    description:
      'A smooth sky-blue cake with gold leaf, black and gold spheres and a gold birthday topper.',
    imageAlt:
      'Blue buttercream cake with gold leaf, black and gold spheres and a gold birthday topper',
    quoteOnly: false,
    file: 'sky-blue-gold-birthday.jpg',
    objectPosition: '50% 40%',
  },
  {
    slug: 'gold-line-art-baby-shower',
    category: 'baby',
    title: 'Gold Line-Art Baby Shower',
    description:
      'A white cake with a gold line-art figure, gold fans, red and gold spheres and a gold script topper.',
    imageAlt:
      'White baby shower cake with a gold line-art figure, gold fans and red and gold spheres',
    quoteOnly: false,
    file: 'baby-shower-gold-line-art.jpg',
    objectPosition: '50% 40%',
  },
  {
    slug: 'lilac-retirement-tiers',
    category: 'events',
    title: 'Lilac Retirement Tiers',
    description:
      'A two-tier lilac and white cake with a gold script topper and printed medallions marking a career milestone.',
    imageAlt:
      'Two-tier lilac and white retirement cake with a gold script topper and printed medallions',
    quoteOnly: true,
    file: 'lilac-retirement-tiers.jpg',
    objectPosition: '50% 72%',
  },
  {
    slug: 'class-of-2026-slam-dunk',
    category: 'graduation',
    title: 'Class of 2026 Slam Dunk',
    description:
      'A tall white and golden-yellow ombré cake with a Class of 2026 emblem and basketball toppers.',
    imageAlt:
      'Tall white and yellow ombré graduation cake with a Class of 2026 emblem and basketball toppers',
    quoteOnly: false,
    file: 'graduation-class-of-2026.jpg',
    objectPosition: '50% 42%',
  },
  {
    slug: 'cake-and-roses',
    category: 'gifting',
    title: 'Cake & Roses',
    description:
      'A cake dressed in a skirt of fresh red and pink roses with baby’s breath and a pink bow.',
    imageAlt: 'Cake dressed in a skirt of fresh red and pink roses with a pink bow',
    quoteOnly: true,
    file: 'cake-and-roses.jpg',
    objectPosition: '50% 60%',
  },
  {
    slug: 'sculpted-sneaker',
    category: 'custom',
    title: 'Sculpted Sneaker',
    description: 'A hand-sculpted high-top sneaker on a shoebox-style cake.',
    imageAlt: 'Sculpted high-top sneaker cake on a shoebox-style base',
    quoteOnly: true,
    file: 'sculpted-sneaker.jpg',
    objectPosition: '50% 55%',
  },
  {
    slug: 'first-grade-ready',
    category: 'graduation',
    title: 'First Grade Ready',
    description:
      'A light blue ombré cake with books, pencils and a graduation cap for a first-day-of-school celebration.',
    imageAlt: 'Light blue school-themed cake with pencils, books and a graduation cap',
    quoteOnly: false,
    file: 'first-grade-ready.jpg',
    objectPosition: '50% 40%',
  },
  {
    slug: 'lady-in-red',
    category: 'little',
    title: 'Lady in Red',
    description:
      'A white and red-pink ombré cake with an elegant printed portrait, red butterflies and red florals.',
    imageAlt:
      'White and red-pink ombré cake with a printed portrait of a woman in a red hat, red butterflies and red florals',
    quoteOnly: false,
    file: 'lady-in-red.jpg',
    objectPosition: '50% 35%',
  },
  {
    slug: 'scripture-print-cake',
    category: 'little',
    title: 'Scripture Print Cake',
    description:
      'A textured white cake with lilac rosettes, purple beads and a printed scripture panel.',
    imageAlt: 'White textured cake with lilac rosettes, purple beads and a printed scripture panel',
    quoteOnly: false,
    file: 'scripture-print-cake.jpg',
    objectPosition: '50% 40%',
  },
  {
    slug: 'royal-blue-three-tier',
    category: 'little',
    title: 'Royal Blue Three-Tier',
    description:
      'A three-tier white cake with royal blue ribbon, gold trim, blue pom-pom flowers and a printed message panel.',
    imageAlt:
      'Three-tier white cake with blue ribbon, gold trim, blue pom-pom flowers and a printed message panel',
    quoteOnly: true,
    file: 'royal-blue-three-tier.jpg',
    objectPosition: '50% 45%',
  },
];
