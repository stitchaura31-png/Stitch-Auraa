import type { CatalogSection, Product, SectionSlug } from '../types.ts';
import { CATALOG_IMAGES } from './catalogImages.ts';

export const SECTIONS: CatalogSection[] = [
  {
    slug: 'priest-vestments',
    name: 'Priest Vestments',
    shortName: 'Priest',
    description: 'Embroidered phelonion, epitrachelion, and matching vestment sets for priests.',
    featuredSlug: 'p06',
  },
  {
    slug: 'deacon-vestments',
    name: 'Deacon Vestments',
    shortName: 'Deacon',
    description: 'Embroidered sticharion and orarion sets crafted for deacons.',
    featuredSlug: 'd05',
  },
  {
    slug: 'bishop-vestments',
    name: 'Bishop Vestments',
    shortName: 'Bishop',
    description: 'Full episcopal sakkos and omophorion sets with dense icon and floral embroidery.',
    featuredSlug: 'a04',
  },
  {
    slug: 'holy-shrouds',
    name: 'Holy Shrouds',
    shortName: 'Shrouds',
    description: 'Embroidered epitaphios, burial, and Dormition shrouds with listed dimensions.',
    featuredSlug: 'shroud-handcrafted',
  },
  {
    slug: 'stoles',
    name: 'Stoles',
    shortName: 'Stoles',
    description: 'Individual embroidered epitrachelia with cross, floral, and peacock motifs.',
    featuredSlug: 'e184',
  },
  {
    slug: 'altar-boy-vestments',
    name: 'Altar Boy Vestments',
    shortName: 'Altar Boy',
    description: 'Embroidered sticharia and crossed oraria tailored for altar servers.',
    featuredSlug: 'id22',
  },
  {
    slug: 'epigonatia',
    name: 'Epigonatia',
    shortName: 'Epigonatia',
    description: 'Diamond-cut embroidered epigonatia featuring icon and cross needlework.',
    featuredSlug: 'bg1icxc',
  },
  {
    slug: 'flags',
    name: 'Flags',
    shortName: 'Flags',
    description: 'Processional church banners embroidered with icons, borders, and gold fringe.',
    featuredSlug: 's15-arhmihail',
  },
];

function imgs(slug: string): string[] {
  return CATALOG_IMAGES[slug] ?? [];
}

function makeProduct(
  slug: string,
  section: SectionSlug,
  name: string,
  priceEur: number | null,
  catalogPage: number,
  note: string,
  options?: { code?: string; inStock?: boolean; dimensions?: string }
): Product {
  return {
    slug,
    code: options?.code,
    name,
    section,
    priceEur,
    inStock: options?.inStock ?? true,
    dimensions: options?.dimensions,
    catalogPage,
    note,
    images: imgs(slug),
  };
}

export const PRODUCTS: Product[] = [
  // ── Priest Vestments (Catalog pp. 2–23, 44 items) ──
  makeProduct('p31', 'priest-vestments', 'Priest Vestment P31', 500, 2, 'Burgundy velvet with gold floral and back icon embroidery over white under-vestment.', { code: 'P31' }),
  makeProduct('p29', 'priest-vestments', 'Priest Vestment P29', 510, 2, 'Deep crimson velvet with Marian medallion and gold brocade under-vestment.', { code: 'P29' }),
  makeProduct('p10', 'priest-vestments', 'Priest Vestment P10', 650, 3, 'Wine velvet with dense ivory-gold scrollwork and back icon medallion.', { code: 'P10' }),
  makeProduct('p06', 'priest-vestments', 'Priest Vestment P06', 750, 3, 'Deep burgundy velvet with full gold vine and liturgical emblem embroidery.', { code: 'P06' }),
  makeProduct('p41', 'priest-vestments', 'Priest Vestment P41', 499, 4, 'Forest green velvet with gold cross motifs over cream brocade.', { code: 'P41' }),
  makeProduct('p04', 'priest-vestments', 'Priest Vestment P04', 470, 4, 'Red fabric with gold vine embroidery and back icon medallion.', { code: 'P04' }),
  makeProduct('p19', 'priest-vestments', 'Priest Vestment P19', 490, 5, 'White fabric with gold, crimson, and blue floral embroidery.', { code: 'P19' }),
  makeProduct('p20', 'priest-vestments', 'Priest Vestment P20', 470, 5, 'White fabric with geometric crimson floral embroidery and bordered hem.', { code: 'P20' }),
  makeProduct('p35', 'priest-vestments', 'Priest Vestment P35', 460, 6, 'Deep royal blue velvet with gold grapevine embroidery.', { code: 'P35' }),
  makeProduct('p34', 'priest-vestments', 'Priest Vestment P34', null, 6, 'Burgundy velvet and gold jacquard panel set. Listed as Out of Stock in catalog.', { code: 'P34', inStock: false }),
  makeProduct('p07', 'priest-vestments', 'Priest Vestment P07', 500, 7, 'Cobalt blue velvet with gold rose motifs and back icon medallion.', { code: 'P07' }),
  makeProduct('p08', 'priest-vestments', 'Priest Vestment P08', 500, 7, 'Dark green velvet with gold grapevine motifs and back icon medallion.', { code: 'P08' }),
  makeProduct('p54', 'priest-vestments', 'Priest Vestment P54', 430, 8, 'Black velvet with silver-white cross and leaf embroidery.', { code: 'P54' }),
  makeProduct('p45', 'priest-vestments', 'Priest Vestment P45', 450, 8, 'White fabric with rose-garland embroidery and back icon medallion.', { code: 'P45' }),
  makeProduct('p66', 'priest-vestments', 'Priest Vestment P66', 520, 9, 'Ivory fabric with gold floral vines and full-color back icon.', { code: 'P66' }),
  makeProduct('p119', 'priest-vestments', 'Priest Vestment P119', 450, 9, 'Cream-white fabric with ornate gold ornamental borders and rosette cross.', { code: 'P119' }),
  makeProduct('p147', 'priest-vestments', 'Priest Vestment P147', 430, 10, 'Cream fabric with botanical floral vine embroidery and gold fringe.', { code: 'P147' }),
  makeProduct('p166', 'priest-vestments', 'Priest Vestment P166', 450, 10, 'Red fabric with gold borderwork and back cross medallion.', { code: 'P166' }),
  makeProduct('p172', 'priest-vestments', 'Priest Vestment P172', 470, 11, 'Coral-red fabric with dense gold-ivory circular band embroidery and back icon.', { code: 'P172' }),
  makeProduct('p173', 'priest-vestments', 'Priest Vestment P173', 470, 11, 'Ivory fabric with gold lattice pattern, back icon, and matching epigonation.', { code: 'P173' }),
  makeProduct('p175-ivory', 'priest-vestments', 'Priest Vestment P175 (Ivory Gold)', 550, 12, 'Ivory fabric with ornate gold cross and hem border embroidery (catalog page 12).', { code: 'P175' }),
  makeProduct('p176', 'priest-vestments', 'Priest Vestment P176', 525, 12, 'Ivory fabric with sculpted gold floral cross on back and tasseled stole.', { code: 'P176' }),
  makeProduct('p177', 'priest-vestments', 'Priest Vestment P177', 530, 13, 'Cream fabric with pale gold floral band embroidery and medallion cross.', { code: 'P177' }),
  makeProduct('p178', 'priest-vestments', 'Priest Vestment P178', 470, 13, 'Black velvet with silver-white medallion border and back icon.', { code: 'P178' }),
  makeProduct('p181', 'priest-vestments', 'Priest Vestment P181', 430, 14, 'Midnight blue velvet with gold-champagne floral cross embroidery.', { code: 'P181' }),
  makeProduct('p183', 'priest-vestments', 'Priest Vestment P183', 400, 14, 'Black fabric with silver geometric trim and back icon.', { code: 'P183' }),
  makeProduct('p188', 'priest-vestments', 'Priest Vestment P188', 450, 15, 'Deep plum velvet with gold-copper Byzantine cross and border embroidery.', { code: 'P188' }),
  makeProduct('p198', 'priest-vestments', 'Priest Vestment P198', 440, 15, 'Ivory fabric with gold-crimson woven band and cross medallions.', { code: 'P198' }),
  makeProduct('p200', 'priest-vestments', 'Priest Vestment P200', 430, 16, 'White fabric with bright gold scroll motifs and radiant cross.', { code: 'P200' }),
  makeProduct('p175-blue', 'priest-vestments', 'Priest Vestment P175 (White Blue)', 460, 16, 'White fabric with blue-slate geometric embroidery and blue fringe (catalog page 16).', { code: 'P175' }),
  makeProduct('p192', 'priest-vestments', 'Priest Vestment P192', 460, 17, 'White fabric with olive-green geometric cross and floral embroidery.', { code: 'P192' }),
  makeProduct('p83', 'priest-vestments', 'Priest Vestment P83', 460, 17, 'Warm cream fabric with sage-green cross pattern and matching epigonation.', { code: 'P83' }),
  makeProduct('p39', 'priest-vestments', 'Priest Vestment P39', 480, 18, 'White fabric with crimson rose garlands and deep green geometric borders.', { code: 'P39' }),
  makeProduct('p185', 'priest-vestments', 'Priest Vestment P185', 480, 18, 'Cream fabric with fine pale gold lattice embroidery and cross.', { code: 'P185' }),
  makeProduct('p157', 'priest-vestments', 'Priest Vestment P157', 445, 19, 'Royal blue velvet with silver-gold geometric bands and ornate back cross.', { code: 'P157' }),
  makeProduct('p195', 'priest-vestments', 'Priest Vestment P195', 465, 19, 'Crimson fabric with gold scroll embroidery and radiant cross on back.', { code: 'P195' }),
  makeProduct('p17', 'priest-vestments', 'Priest Vestment P17', 700, 20, 'Deep wine velvet with full embroidered icon of Christ and vines.', { code: 'P17' }),
  makeProduct('p33', 'priest-vestments', 'Priest Vestment P33', 530, 20, 'Burgundy velvet with gold scrollwork and Marian icon medallion.', { code: 'P33' }),
  makeProduct('p206', 'priest-vestments', 'Priest Vestment P206', 470, 21, 'White fabric with gold ornate border bands and back medallion cross.', { code: 'P206' }),
  makeProduct('p230', 'priest-vestments', 'Priest Vestment P230', null, 21, 'Pale white and blue all-over cross pattern. Listed as Out of Stock in catalog.', { code: 'P230', inStock: false }),
  makeProduct('p214', 'priest-vestments', 'Priest Vestment P214', 430, 22, 'White vestment set with sky-blue and gold epitrachelion, cuffs, and belt.', { code: 'P214' }),
  makeProduct('p225', 'priest-vestments', 'Priest Vestment P225', 430, 22, 'White vestment set with deep blue floral panel, belt, and matching cuffs.', { code: 'P225' }),
  makeProduct('p215', 'priest-vestments', 'Priest Vestment P215', 450, 23, 'White vestment set with navy-gold floral bands, belt, and matching cuffs.', { code: 'P215' }),
  makeProduct('p222', 'priest-vestments', 'Priest Vestment P222', 450, 23, 'White vestment set with navy-gold medallion panel and sticharion.', { code: 'P222' }),

  // ── Deacon Vestments (Catalog pp. 24–29, 12 items) ──
  makeProduct('d05', 'deacon-vestments', 'Deacon Vestment D05', 460, 24, 'Cream fabric with gold embroidery along sleeves, front panels, and back.', { code: 'D05' }),
  makeProduct('d134', 'deacon-vestments', 'Deacon Vestment D134', 440, 24, 'Ivory fabric with burgundy-gold embroidered cross orarion and hem trim.', { code: 'D134' }),
  makeProduct('d03', 'deacon-vestments', 'Deacon Vestment D03', 430, 25, 'Deep burgundy velvet with scattered gold motifs and gold-trimmed orarion.', { code: 'D03' }),
  makeProduct('d02', 'deacon-vestments', 'Deacon Vestment D02', null, 25, 'Burgundy velvet paired with gold brocade body. Listed as Out of Stock in catalog.', { code: 'D02', inStock: false }),
  makeProduct('d33', 'deacon-vestments', 'Deacon Vestment D33', 405, 26, 'Pearl-white fabric with soft gold floral embroidery and matching orarion.', { code: 'D33' }),
  makeProduct('d06', 'deacon-vestments', 'Deacon Vestment D06', 405, 26, 'Black fabric with gold cross orarion, sleeve trim, and back cross.', { code: 'D06' }),
  makeProduct('d83', 'deacon-vestments', 'Deacon Vestment D83', 420, 27, 'White fabric with crimson-gold geometric crosses across sticharion and orarion.', { code: 'D83' }),
  makeProduct('d93', 'deacon-vestments', 'Deacon Vestment D93', null, 27, 'Ivory and gold brocade deacon set. Listed as Out of Stock in catalog.', { code: 'D93', inStock: false }),
  makeProduct('d135', 'deacon-vestments', 'Deacon Vestment D135', 380, 28, 'Light silver-white fabric with wide gold geometric band embroidery.', { code: 'D135' }),
  makeProduct('d166', 'deacon-vestments', 'Deacon Vestment D166', 370, 28, 'White fabric with sky-blue medallion embroidery and fringed orarion.', { code: 'D166' }),
  makeProduct('d197', 'deacon-vestments', 'Deacon Vestment D197', 360, 29, 'White fabric paired with wide bright gold brocade orarion and trim.', { code: 'D197' }),
  makeProduct('d175', 'deacon-vestments', 'Deacon Vestment D175', 348, 29, 'White fabric with deep olive-charcoal geometric cross embroidery.', { code: 'D175' }),

  // ── Bishop Vestments (Catalog pp. 30–36, 14 items) ──
  makeProduct('a135', 'bishop-vestments', 'Bishop Vestment A135', 800, 30, 'Crimson sakkos and omophorion with gold Byzantine cross borders.', { code: 'A135' }),
  makeProduct('a138', 'bishop-vestments', 'Bishop Vestment A138', 850, 30, 'Royal purple sakkos and omophorion with icon embroidery and gold trim.', { code: 'A138' }),
  makeProduct('a01', 'bishop-vestments', 'Bishop Vestment A01', 790, 31, 'White episcopal set with blue floral embroidery and back icon medallion.', { code: 'A01' }),
  makeProduct('a94', 'bishop-vestments', 'Bishop Vestment A94', 850, 31, 'Crimson velvet sakkos with gold floral scrollwork over gold under-vestment.', { code: 'A94' }),
  makeProduct('a04', 'bishop-vestments', 'Bishop Vestment A04', 900, 32, 'Deep burgundy velvet sakkos and omophorion with full gold vine embroidery.', { code: 'A04' }),
  makeProduct('a31', 'bishop-vestments', 'Bishop Vestment A31', 860, 32, 'Burgundy velvet episcopal set with icon medallions on omophorion and back.', { code: 'A31' }),
  makeProduct('a83', 'bishop-vestments', 'Bishop Vestment A83', 830, 33, 'Ivory episcopal set with sage-green geometric cross embroidery.', { code: 'A83' }),
  makeProduct('a06', 'bishop-vestments', 'Bishop Vestment A06', 950, 33, 'Deep forest velvet sakkos with dense gold grapevine embroidery.', { code: 'A06' }),
  makeProduct('a147', 'bishop-vestments', 'Bishop Vestment A147', 850, 34, 'Cream episcopal set with floral vines and embroidered icon of Christ enthroned.', { code: 'A147' }),
  makeProduct('a166', 'bishop-vestments', 'Bishop Vestment A166', 750, 34, 'White episcopal set with sky-blue cross bands and blue fringe.', { code: 'A166' }),
  makeProduct('a176', 'bishop-vestments', 'Bishop Vestment A176', 730, 35, 'Ivory episcopal set with gold cross medallions and tasseled fringe.', { code: 'A176' }),
  makeProduct('a177', 'bishop-vestments', 'Bishop Vestment A177', 790, 35, 'Ivory episcopal set with rich gold ornamental bands and icon on omophorion.', { code: 'A177' }),
  makeProduct('a202', 'bishop-vestments', 'Bishop Vestment A202', 720, 36, 'White episcopal set with copper-brown geometric crosses and borders.', { code: 'A202' }),
  makeProduct('a193', 'bishop-vestments', 'Bishop Vestment A193', 750, 36, 'White episcopal set with fine gold lattice crosses and trim.', { code: 'A193' }),

  // ── Holy Shrouds (Catalog pp. 37–38, 4 items) ──
  makeProduct('shroud-handcrafted', 'holy-shrouds', 'Handcrafted Shroud', 850, 37, 'Gold-embroidered Epitaphios shroud with deep dark border inscription and corner medallions.', { dimensions: "3'7\"1/2 x 3'3\"1/2 (110 cm x 100 cm)" }),
  makeProduct('shroud-burial', 'holy-shrouds', 'Burial Shroud', 650, 37, 'Embroidered burial shroud with figurative scene and bordered gold frame.', { dimensions: "4'9\" x 3'7\"1/2 (145 x 110 cm)" }),
  makeProduct('shroud-dormition', 'holy-shrouds', 'Dormition Shroud', 700, 38, 'Dormition shroud with corner icon medallions, inscription border, and gold fringe.', { dimensions: "4'1\"1/4 x 2'9\"1/2 (125 x 85 cm)" }),
  makeProduct('efmd200', 'holy-shrouds', 'Dormition Shroud EFMD200', 650, 38, 'Dormition shroud framed in dark velvet gold scrollwork and fringe.', { code: 'EFMD200' }),

  // ── Stoles (Catalog pp. 39–40, 6 items) ──
  makeProduct('e184', 'stoles', 'Stole E184', 260, 39, 'Royal blue epitrachelion with dense gold scrollwork and copper fringe.', { code: 'E184' }),
  makeProduct('e63', 'stoles', 'Stole E63', 200, 39, 'White epitrachelion with olive-green geometric floral crosses.', { code: 'E63' }),
  makeProduct('e102', 'stoles', 'Stole E102', 450, 39, 'Ivory epitrachelion with gold floral motifs and embroidered peacocks.', { code: 'E102' }),
  makeProduct('e188', 'stoles', 'Stole E188', 210, 40, 'Burgundy velvet epitrachelion with gold scrollwork and crimson fringe.', { code: 'E188' }),
  makeProduct('e86', 'stoles', 'Stole E86', 75, 40, 'Green epitrachelion with gold crosses and diamond lattice border.', { code: 'E86' }),
  makeProduct('e202', 'stoles', 'Stole E202', 150, 40, 'White epitrachelion with copper-brown embroidered crosses and gold fringe.', { code: 'E202' }),

  // ── Altar Boy Vestments (Catalog p. 41, 4 items) ──
  makeProduct('id21', 'altar-boy-vestments', 'Altar Boy Vestment ID21', 400, 41, 'White sticharion and orarion with green and rose geometric embroidery.', { code: 'ID21' }),
  makeProduct('id22', 'altar-boy-vestments', 'Altar Boy Vestment ID22', 400, 41, 'Royal blue velvet sticharion with white cross-banded orarion.', { code: 'ID22' }),
  makeProduct('id130', 'altar-boy-vestments', 'Altar Boy Vestment ID130', 430, 41, 'Royal blue child-sized sticharion with gold floral trim and orarion.', { code: 'ID130' }),
  makeProduct('ip134', 'altar-boy-vestments', 'Altar Boy Vestment IP134', 400, 41, 'White sticharion with blue cross-trimmed orarion front and back.', { code: 'IP134' }),

  // ── Epigonatia (Catalog p. 42, 3 items) ──
  makeProduct('b157', 'epigonatia', 'Epigonation B157', 100, 42, 'Burgundy velvet epigonation with gold embroidered cross and border.', { code: 'B157' }),
  makeProduct('bg2sfnect', 'epigonatia', 'Epigonation BG2SFNECT', 120, 42, 'Embroidered saint icon epigonation on ivory brocade with gold tassels.', { code: 'BG2SFNECT' }),
  makeProduct('bg1icxc', 'epigonatia', 'Epigonation BG1ICXC', 120, 42, 'Embroidered icon of Christ epigonation on ivory fabric with yellow tassels.', { code: 'BG1ICXC' }),

  // ── Flags (Catalog pp. 43–46, 8 items) ──
  makeProduct('s15-arhmihail', 'flags', 'Flag S15 ArhMihail', 380, 43, 'Burgundy velvet banner depicting Archangel Michael with gold border and fringe.', { code: 'S15 ArhMihail' }),
  makeProduct('s10-sfgh', 'flags', 'Flag S10 SfGh', 380, 43, 'Dark velvet banner depicting St. George with gold scroll frame and tassels.', { code: 'S10 SfGh' }),
  makeProduct('s13-sdim', 'flags', 'Flag S13 SDIM', 420, 44, 'Dark velvet pointed banner depicting St. Demetrios with gold scroll border.', { code: 'S13 SDIM' }),
  makeProduct('s15-md', 'flags', 'Flag S15 MD', 350, 44, 'Burgundy velvet triple-tailed banner depicting the Theotokos and Child.', { code: 'S15 MD' }),
  makeProduct('s11-sce', 'flags', 'Flag S11 SCE', 430, 45, 'Dark velvet banner depicting Sts. Constantine and Helena with crimson fringe.', { code: 'S11 SCE' }),
  makeProduct('s16-scdav', 'flags', 'Flag S16 SCDAV', 350, 45, 'Dark velvet triple-tailed banner depicting St. David with gold border.', { code: 'S16 SCDAV' }),
  makeProduct('s10-xcic', 'flags', 'Flag S10 XCIC', 350, 46, 'Burgundy velvet triple-tailed banner depicting Christ with gold scrollwork.', { code: 'S10 XCIC' }),
  makeProduct('s15-snek', 'flags', 'Flag S15 SNEK', 350, 46, 'Burgundy velvet triple-tailed banner depicting St. Nektarios with gold fringe.', { code: 'S15 SNEK' }),
];

export function getProductBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function getSectionBySlug(slug: SectionSlug): CatalogSection | undefined {
  return SECTIONS.find((s) => s.slug === slug);
}

export function getProductsBySection(slug: SectionSlug): Product[] {
  return PRODUCTS.filter((p) => p.section === slug);
}

export function formatEur(amount: number | null): string {
  if (amount === null) return 'Out of Stock';
  return new Intl.NumberFormat('en-IE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function getEffectivePrice(product: Product): number | null {
  if (product.priceEur === null) return null;
  if (!product.discountPercent || product.discountPercent <= 0) return product.priceEur;
  return Math.round(product.priceEur * (1 - product.discountPercent / 100) * 100) / 100;
}
