import type { MainCategory } from './models/Product.js';

export type CuratedProduct = {
  category: MainCategory;
  subcategory: string;
  productType: string;
  title: string;
};

const group = (category: MainCategory, subcategory: string, entries: [string, string][]): CuratedProduct[] =>
  entries.map(([productType, title]) => ({ category, subcategory, productType, title }));

export const CURATED_REPLACEMENTS: CuratedProduct[] = [
  ...group('Electronics', 'smartphones', [
    ['foldable smartphone', 'Foldable Smartphone Demo'],
    ['rugged smartphone', 'Rugged Smartphone Demo'],
    ['camera-style smartphone', 'Photography Smartphone Demo'],
    ['compact smartphone', 'Compact Smartphone Demo'],
  ]),
  ...group('Electronics', 'laptops', [
    ['convertible laptop', 'Convertible Laptop Demo'],
    ['desktop-replacement laptop', 'Large-Format Laptop Demo'],
  ]),
  ...group('Electronics', 'tablets', [
    ['e-reader tablet', 'E-Reader Demo'],
    ['drawing tablet', 'Digital Drawing Tablet Demo'],
  ]),
  ...group('Electronics', 'mobile-accessories', [
    ['wireless earbuds', 'Wireless Earbuds Demo'],
    ['charging cable', 'USB-C Charging Cable Demo'],
    ['tablet cover', 'Protective Tablet Cover Demo'],
    ['portable power bank', 'Portable Power Bank Demo'],
    ['bluetooth speaker', 'Portable Bluetooth Speaker Demo'],
    ['wireless charging dock', 'Wireless Charging Dock Demo'],
    ['phone tripod', 'Phone Tripod Stand Demo'],
  ]),

  ...group('Fashion', 'footwear', [
    ['running shoe', 'Road Running Shoe Demo'],
    ['basketball high-top', 'Basketball High-Top Demo'],
    ['football cleat', 'Football Cleat Demo'],
    ['trail boot', 'Trail Hiking Boot Demo'],
    ['loafer', 'Everyday Loafer Demo'],
    ['ballet flat', 'Ballet Flat Demo'],
    ['ankle boot', 'Ankle Boot Demo'],
    ['skate shoe', 'Skate Shoe Demo'],
    ['oxford shoe', 'Oxford Dress Shoe Demo'],
    ['walking sandal', 'Walking Sandal Demo'],
  ]),
  ...group('Fashion', 'watches', [
    ['field watch', 'Field Watch Demo'],
    ['digital sports watch', 'Digital Sports Watch Demo'],
    ['dress watch', 'Dress Watch Demo'],
    ['chronograph-style watch', 'Chronograph-Style Watch Demo'],
    ['pocket watch', 'Pocket Watch Demo'],
    ['diver-style watch', 'Diver-Style Watch Demo'],
    ['mechanical-style watch', 'Mechanical-Style Watch Demo'],
    ['smartwatch', 'Smartwatch Demo'],
    ['travel alarm watch', 'Travel Alarm Watch Demo'],
    ['children watch', 'Children Watch Demo'],
  ]),
  ...group('Fashion', 'eyewear', [
    ['round sunglasses', 'Round Sunglasses Demo'],
    ['wraparound sunglasses', 'Wraparound Sunglasses Demo'],
    ['reading glasses', 'Reading Glasses Demo'],
    ['computer glasses', 'Computer Glasses Demo'],
    ['cat-eye sunglasses', 'Cat-Eye Sunglasses Demo'],
  ]),
  ...group('Fashion', 'bags', [
    ['crossbody bag', 'Crossbody Bag Demo'],
    ['tote bag', 'Canvas Tote Bag Demo'],
    ['backpack', 'Everyday Backpack Demo'],
    ['messenger bag', 'Messenger Bag Demo'],
    ['clutch bag', 'Clutch Bag Demo'],
  ]),
  ...group('Fashion', 'dresses', [
    ['wrap dress', 'Wrap Dress Demo'],
    ['shirt dress', 'Shirt Dress Demo'],
    ['a-line day dress', 'A-Line Day Dress Demo'],
    ['formal gown', 'Formal Gown Demo'],
    ['knit midi dress', 'Knit Midi Dress Demo'],
  ]),
  ...group('Fashion', 'jewellery', [
    ['pendant necklace', 'Pendant Necklace Demo'],
    ['hoop earrings', 'Hoop Earrings Demo'],
    ['chain bracelet', 'Chain Bracelet Demo'],
  ]),
  ...group('Fashion', 'outerwear', [
    ['rain shell', 'Rain Shell Demo'],
    ['tailored blazer', 'Tailored Blazer Demo'],
  ]),

  ...group('Beauty', 'makeup', [
    ['liquid foundation', 'Liquid Foundation Demo'],
    ['concealer', 'Concealer Demo'],
    ['eyeliner', 'Eyeliner Demo'],
    ['brow pencil', 'Brow Pencil Demo'],
    ['blush compact', 'Blush Compact Demo'],
    ['face primer', 'Face Primer Demo'],
    ['setting spray', 'Setting Spray Demo'],
    ['makeup brush set', 'Makeup Brush Set Demo'],
  ]),
  ...group('Beauty', 'skincare', [
    ['face cleanser', 'Face Cleanser Demo'],
    ['face toner', 'Face Toner Demo'],
    ['face serum', 'Face Serum Demo'],
    ['face moisturiser', 'Face Moisturiser Demo'],
    ['sunscreen', 'Sunscreen Demo'],
    ['face exfoliant', 'Face Exfoliant Demo'],
    ['night cream', 'Night Cream Demo'],
    ['sheet mask', 'Sheet Mask Demo'],
    ['face oil', 'Face Oil Demo'],
    ['eye cream', 'Eye Cream Demo'],
    ['micellar water', 'Micellar Water Demo'],
  ]),
  ...group('Beauty', 'fragrances', [
    ['eau de parfum', 'Eau de Parfum Demo'],
    ['eau de toilette', 'Eau de Toilette Demo'],
    ['perfume oil', 'Perfume Oil Demo'],
    ['solid fragrance balm', 'Solid Fragrance Balm Demo'],
    ['body mist', 'Body Mist Demo'],
    ['roll-on fragrance', 'Roll-On Fragrance Demo'],
    ['fragrance discovery set', 'Fragrance Discovery Set Demo'],
  ]),
  ...group('Beauty', 'hair-care', [
    ['shampoo', 'Shampoo Demo'],
    ['conditioner', 'Conditioner Demo'],
    ['hair mask', 'Hair Mask Demo'],
    ['leave-in treatment', 'Leave-In Hair Treatment Demo'],
    ['hair styling cream', 'Hair Styling Cream Demo'],
  ]),
  ...group('Beauty', 'body-care', [
    ['body wash', 'Body Wash Demo'],
    ['body lotion', 'Body Lotion Demo'],
    ['hand soap', 'Hand Soap Demo'],
    ['hand cream', 'Hand Cream Demo'],
    ['body scrub', 'Body Scrub Demo'],
  ]),
  ...group('Beauty', 'nails', [
    ['nail lacquer', 'Nail Lacquer Demo'],
    ['manicure tool kit', 'Manicure Tool Kit Demo'],
  ]),
  ...group('Beauty', 'beauty-tools', [
    ['makeup mirror', 'Makeup Mirror Demo'],
    ['makeup sponge set', 'Makeup Sponge Set Demo'],
  ]),

  ...group('Home & Living', 'home-decor', [
    ['decorative cushion cover', 'Decorative Cushion Cover Demo'],
    ['table vase', 'Table Vase Demo'],
    ['wall print', 'Wall Print Demo'],
  ]),
  ...group('Home & Living', 'furniture', [
    ['side table', 'Side Table Demo'],
    ['storage shelf', 'Storage Shelf Demo'],
  ]),
  ...group('Home & Living', 'kitchen-dining', [
    ['serving bowl', 'Serving Bowl Demo'],
    ['utensil holder', 'Utensil Holder Demo'],
    ['reusable bottle', 'Reusable Bottle Demo'],
  ]),
  ...group('Home & Living', 'lighting', [
    ['pendant light', 'Pendant Light Demo'],
  ]),
  ...group('Home & Living', 'bedding-bath', [
    ['bath mat', 'Bath Mat Demo'],
  ]),
];

export const CURATED_ALLOCATION: Record<MainCategory, Record<string, number>> = {
  Electronics: { laptops: 7, 'mobile-accessories': 18, smartphones: 10, tablets: 5 },
  Fashion: { footwear: 10, watches: 10, eyewear: 5, bags: 5, dresses: 5, jewellery: 3, outerwear: 2 },
  Beauty: { skincare: 11, makeup: 8, fragrances: 7, 'hair-care': 5, 'body-care': 5, nails: 2, 'beauty-tools': 2 },
  'Home & Living': { 'kitchen-dining': 33, 'home-decor': 3, furniture: 2, lighting: 1, 'bedding-bath': 1 },
};

function escapeXml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function hash(value: string) {
  let result = 2166136261;
  for (const char of value) result = Math.imul(result ^ char.charCodeAt(0), 16777619);
  return result >>> 0;
}

function productShape(product: CuratedProduct) {
  const title = product.title.toLowerCase();
  switch (product.subcategory) {
    case 'smartphones': return '<rect x="216" y="106" width="168" height="320" rx="26"/><rect x="230" y="130" width="140" height="258" rx="15" fill="#f7f6f2"/><circle cx="300" cy="406" r="7" fill="#f7f6f2"/>';
    case 'laptops': return '<path d="M170 142h260v190H170z"/><path d="M130 350h340l-30 35H160z"/><rect x="185" y="158" width="230" height="154" fill="#f7f6f2"/>';
    case 'tablets': return '<rect x="168" y="108" width="264" height="326" rx="22"/><rect x="185" y="128" width="230" height="280" rx="10" fill="#f7f6f2"/><circle cx="300" cy="420" r="5" fill="#f7f6f2"/>';
    case 'mobile-accessories':
      if (/lens/.test(title)) return '<circle cx="300" cy="265" r="104"/><circle cx="300" cy="265" r="66" fill="#f7f6f2"/><circle cx="300" cy="265" r="34"/><path d="M350 190h100v64h-72" fill="none" stroke="currentColor" stroke-width="20"/><path d="M183 386h234" stroke="#f7f6f2" stroke-width="16"/>';
      if (/earbud/.test(title)) return '<path d="M205 190a38 38 0 0 1 76 0v86a28 28 0 0 1-56 0v-46h-20zM319 190a38 38 0 0 1 76 0v86a28 28 0 0 1-56 0v-46h-20z"/><rect x="208" y="326" width="184" height="84" rx="34"/>';
      if (/cable/.test(title)) return '<path d="M210 176v92a90 90 0 0 0 180 0v-72" fill="none" stroke="currentColor" stroke-width="24"/><rect x="190" y="135" width="40" height="60" rx="12"/><rect x="370" y="155" width="40" height="60" rx="12"/>';
      if (/cover/.test(title)) return '<rect x="188" y="112" width="224" height="326" rx="28"/><rect x="206" y="132" width="188" height="286" rx="18" fill="#f7f6f2"/><circle cx="240" cy="164" r="12"/>';
      if (/power/.test(title)) return '<rect x="218" y="132" width="164" height="294" rx="28"/><circle cx="300" cy="377" r="18" fill="#f7f6f2"/><path d="M285 184h30v54h-30z" fill="#f7f6f2"/>';
      if (/speaker/.test(title)) return '<rect x="196" y="156" width="208" height="238" rx="60"/><circle cx="300" cy="276" r="68" fill="#f7f6f2"/><circle cx="300" cy="276" r="26"/>';
      if (/dock/.test(title)) return '<rect x="170" y="300" width="260" height="74" rx="28"/><path d="M235 298V205a65 65 0 0 1 130 0v93" fill="none" stroke="currentColor" stroke-width="22"/><circle cx="300" cy="193" r="28"/>';
      return '<path d="M225 385V222a75 75 0 1 1 150 0v163z"/><circle cx="300" cy="180" r="16" fill="#f7f6f2"/><path d="M300 385v42m-58 0h116" fill="none" stroke="currentColor" stroke-width="18"/>';
    case 'footwear':
      if (/boot/.test(title)) return '<path d="M210 140h130v160l80 44 36 50H152v-62l58-38z"/><path d="M180 365h270" stroke="#f7f6f2" stroke-width="12"/>';
      if (/sandal/.test(title)) return '<path d="M242 120c-36 25-63 82-66 155-4 89 31 158 90 164 59 6 95-63 88-153-6-78-31-142-66-166-14-10-32-10-46 0z"/><path d="M225 218h150m-142 62h133" fill="none" stroke="#f7f6f2" stroke-width="20"/>';
      return '<path d="M175 330c52-10 91-58 108-150l37-5c14 69 32 112 77 128 33 11 59 31 68 67H164z"/><path d="M170 368h300" stroke="#f7f6f2" stroke-width="12"/>';
    case 'watches': return '<path d="M260 105h80l18 88h-116zM242 308h116l-18 112h-80z"/><circle cx="300" cy="252" r="82"/><circle cx="300" cy="252" r="60" fill="#f7f6f2"/><path d="M300 208v46l34 22" fill="none" stroke="currentColor" stroke-width="10"/>';
    case 'eyewear': return '<path d="M116 228q18-46 54-46h74q34 0 42 35q8-35 42-35h74q36 0 54 46l-18 96q-10 47-64 47h-35q-43 0-53-49q-10 49-53 49h-35q-54 0-64-47z" fill="none" stroke="currentColor" stroke-width="20"/><path d="M286 226h28" stroke="currentColor" stroke-width="18"/>';
    case 'bags':
      if (/backpack/.test(title)) return '<rect x="198" y="174" width="204" height="238" rx="54"/><path d="M247 174v-24a53 53 0 0 1 106 0v24" fill="none" stroke="currentColor" stroke-width="20"/><rect x="230" y="298" width="140" height="75" rx="20" fill="#f7f6f2"/>';
      if (/clutch/.test(title)) return '<rect x="155" y="204" width="290" height="176" rx="32"/><path d="M190 244h220" stroke="#f7f6f2" stroke-width="12"/><circle cx="300" cy="216" r="12" fill="#f7f6f2"/>';
      return '<path d="M168 206h264v205H168z"/><path d="M218 206v-48a82 82 0 0 1 164 0v48" fill="none" stroke="currentColor" stroke-width="20"/><path d="M198 246h204" stroke="#f7f6f2" stroke-width="12"/>';
    case 'dresses': return '<path d="M254 130h92l30 92 84 170H140l84-170z"/><path d="M236 218h128" stroke="#f7f6f2" stroke-width="14"/><path d="M260 130q40 44 80 0" fill="none" stroke="#f7f6f2" stroke-width="12"/>';
    case 'jewellery':
      if (/earring/.test(title)) return '<path d="M244 150a56 56 0 1 1 112 0v35" fill="none" stroke="currentColor" stroke-width="16"/><path d="M244 190v100l56 84 56-84V190" fill="none" stroke="currentColor" stroke-width="18"/><circle cx="300" cy="374" r="22"/>';
      if (/bracelet/.test(title)) return '<ellipse cx="300" cy="266" rx="125" ry="92" fill="none" stroke="currentColor" stroke-width="24"/><circle cx="300" cy="358" r="22"/>';
      return '<path d="M210 130 300 225l90-95" fill="none" stroke="currentColor" stroke-width="16"/><path d="m300 225 62 68-62 84-62-84z"/><circle cx="300" cy="377" r="18" fill="#f7f6f2"/>';
    case 'outerwear': return '<path d="m235 126 65 45 65-45 78 74-42 58-35-24v172H234V234l-35 24-42-58z"/><path d="M300 171v235m-46-176 46 38 46-38" fill="none" stroke="#f7f6f2" stroke-width="14"/>';
    case 'makeup':
      if (/brush/.test(title)) return '<path d="M245 265 365 145l38 38-120 120z"/><path d="m233 279-38 38 48 48 38-38z"/><path d="m195 317-34 34 48 48 34-34z"/>';
      if (/spray/.test(title)) return '<rect x="218" y="202" width="164" height="218" rx="30"/><path d="M257 202v-43h86v43m-27-43v-33h76" fill="none" stroke="currentColor" stroke-width="18"/><path d="M350 126h70" stroke="currentColor" stroke-width="12"/>';
      if (/pencil|liner/.test(title)) return '<path d="m210 380 135-220 46 28-135 220z"/><path d="m345 160 32-52 46 28-32 52z"/><path d="m210 380-20 48 66-20z"/>';
      return '<rect x="166" y="150" width="268" height="250" rx="30"/><rect x="186" y="170" width="228" height="210" rx="18" fill="#f7f6f2"/><path d="M202 220h196m-196 42h196m-196 42h126" stroke="currentColor" stroke-width="14"/>';
    case 'skincare':
    case 'hair-care':
    case 'body-care':
    case 'fragrances':
      if (/mask/.test(title)) return '<path d="M206 144h188l34 74-32 202H204l-32-202z"/><path d="M206 236h188" stroke="#f7f6f2" stroke-width="16"/><circle cx="248" cy="184" r="10" fill="#f7f6f2"/><circle cx="300" cy="184" r="10" fill="#f7f6f2"/><circle cx="352" cy="184" r="10" fill="#f7f6f2"/>';
      if (/oil|serum|roll-on|parfum|toilette|mist|fragrance/.test(title)) return '<path d="M247 162h106v58l49 49v151H198V269l49-49z"/><rect x="268" y="120" width="64" height="44" rx="8"/><rect x="222" y="286" width="156" height="86" rx="18" fill="#f7f6f2"/><path d="M243 316h114" stroke="currentColor" stroke-width="12"/>';
      return '<rect x="208" y="188" width="184" height="230" rx="30"/><rect x="242" y="130" width="116" height="60" rx="14"/><path d="M238 264h124v78H238z" fill="#f7f6f2"/><path d="M258 301h84" stroke="currentColor" stroke-width="12"/>';
    case 'nails': return /tool/.test(title) ? '<rect x="170" y="210" width="260" height="186" rx="28"/><path d="m220 330 70-82m14 92 70-82m-194 16 42 42" stroke="#f7f6f2" stroke-width="16"/>' : '<rect x="238" y="195" width="124" height="214" rx="26"/><rect x="250" y="130" width="100" height="65" rx="10"/><path d="M300 235v120" stroke="#f7f6f2" stroke-width="16"/>';
    case 'beauty-tools': return /mirror/.test(title) ? '<ellipse cx="300" cy="235" rx="115" ry="134"/><ellipse cx="300" cy="235" rx="91" ry="108" fill="#f7f6f2"/><path d="M300 369v58m-65 0h130" stroke="currentColor" stroke-width="18"/>' : '<path d="M300 123c96 75 132 142 111 218-19 68-101 121-111 128-10-7-92-60-111-128-21-76 15-143 111-218z"/><ellipse cx="300" cy="260" rx="54" ry="74" fill="#f7f6f2"/>';
    case 'home-decor': return /vase/.test(title) ? '<path d="M260 142h80v72l48 45-22 153H234l-22-153 48-45z"/><path d="M220 280h160" stroke="#f7f6f2" stroke-width="14"/>' : '<rect x="160" y="136" width="280" height="294" rx="8"/><rect x="185" y="161" width="230" height="244" fill="#f7f6f2"/><path d="M220 350q80-160 160 0" fill="none" stroke="currentColor" stroke-width="16"/>';
    case 'furniture': return /shelf/.test(title) ? '<path d="M170 132v300m260-300v300M170 215h260m-260 96h260m-260 96h260" fill="none" stroke="currentColor" stroke-width="20"/><rect x="188" y="180" width="48" height="35" rx="8"/><rect x="330" y="272" width="55" height="35" rx="8"/>' : '<path d="M180 225h240v74H180zm30 74v130m180-130v130"/><path d="M205 226v-55h190v55" fill="none" stroke="currentColor" stroke-width="20"/>';
    case 'kitchen-dining': return /bowl/.test(title) ? '<path d="M140 235h320q-18 165-160 165T140 235z"/><path d="M160 235q140-85 280 0" fill="none" stroke="#f7f6f2" stroke-width="16"/>' : /bottle/.test(title) ? '<path d="M255 125h90v58l45 42v196H210V225l45-42z"/><rect x="267" y="108" width="66" height="25" rx="6"/><path d="M235 275h130v80H235z" fill="#f7f6f2"/>' : '<rect x="178" y="204" width="244" height="188" rx="30"/><path d="M202 242h196m-196 48h196m-196 48h130" stroke="#f7f6f2" stroke-width="14"/>';
    case 'lighting': return '<path d="M300 120v110m-120 0h240l-42 112H222z"/><path d="M300 342v68m-70 0h140" fill="none" stroke="currentColor" stroke-width="18"/><circle cx="300" cy="256" r="30" fill="#f7f6f2"/>';
    case 'bedding-bath':
      if (/vanity|basin/.test(title)) return '<path d="M170 185q130-72 260 0l-20 60H190z"/><path d="M195 254h210l-30 72H225z"/><path d="M225 326v92m150-92v92m-182 0h214" fill="none" stroke="currentColor" stroke-width="20"/><circle cx="300" cy="218" r="10" fill="#f7f6f2"/>';
      return '<path d="M170 220q0-60 60-60h140q60 0 60 60v194H170z"/><path d="M190 257h220m-220 45h220m-220 45h220" stroke="#f7f6f2" stroke-width="16"/><path d="M210 160q0 40 40 40m100-40q0 40 40 40" fill="none" stroke="currentColor" stroke-width="12"/>';
    default: return '<circle cx="300" cy="270" r="110"/><path d="M240 270h120m-60-60v120" stroke="#f7f6f2" stroke-width="20"/>';
  }
}

export function makeCuratedImage(product: CuratedProduct, uniqueKey: string) {
  const palette = ['#76836e', '#a87360', '#708b98', '#af8b56', '#806f91', '#6d927f', '#ae7183', '#7785a4'];
  const colour = palette[hash(uniqueKey) % palette.length];
  const safeTitle = escapeXml(product.title);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><title>${safeTitle} - fictional demo illustration</title><rect width="600" height="600" fill="#f1f0eb"/><circle cx="475" cy="120" r="82" fill="#e5e5dd"/><ellipse cx="300" cy="452" rx="170" ry="24" fill="#dcdcd4"/><g color="${colour}" fill="${colour}" stroke="${colour}" stroke-linecap="round" stroke-linejoin="round">${productShape(product)}</g><text x="300" y="526" text-anchor="middle" font-family="Arial,sans-serif" font-size="20" fill="#55594f">${safeTitle}</text><text x="300" y="556" text-anchor="middle" font-family="Arial,sans-serif" font-size="12" letter-spacing="2" fill="#85877f">FICTIONAL DEMO ITEM</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
