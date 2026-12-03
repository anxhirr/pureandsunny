/**
 * Initial catalog for Pure & Sunny.
 * - Category tree from KATEGORITE.docx
 * - Cosmetics texts from "pershkrim i produkteve.docx" (spelling cleaned up)
 * - Candles / décor named from the photo shoot (client should rename/confirm)
 * Prices are PLACEHOLDERS: confirm with the client before launch.
 * Photo numbers refer to the sorted list of processed photos (see scripts/contact-sheet.ts).
 */

export type SeedCategory = { slug: string; name: string; description?: string; image?: number; children: { slug: string; name: string }[] }

export const CATEGORIES: SeedCategory[] = [
  {
    slug: 'kozmetike-artizanale',
    name: 'Kozmetikë Artizanale',
    description: 'Sapunë, kremra, maska dhe vajra të bëra me dorë me përbërës natyralë.',
    image: 89,
    children: [
      { slug: 'kremra-per-fytyren', name: 'Kremra për fytyrën' },
      { slug: 'maska-per-fytyren', name: 'Maska për fytyrën' },
      { slug: 'kremra-per-trupin', name: 'Kremra për trupin' },
      { slug: 'vajra-natyrale', name: 'Vajra natyralë' },
      { slug: 'balsam-buzesh', name: 'Balsam buzësh' },
      { slug: 'scrub-per-trupin', name: 'Scrub për trupin' },
      { slug: 'sapune-artizanale', name: 'Sapunë artizanalë' },
      { slug: 'produkte-per-floket', name: 'Produkte për flokët' },
      { slug: 'kozmetike-sete-dhuratash', name: 'Sete dhuratash' },
    ],
  },
  {
    slug: 'qirinj-artizanale',
    name: 'Qirinj Artizanalë',
    description: 'Qirinj të derdhur me dorë, me dyll natyral dhe aroma të buta.',
    image: 24,
    children: [
      { slug: 'qirinj-aromatike', name: 'Qirinj aromatikë' },
      { slug: 'qirinj-dekorative', name: 'Qirinj dekorativë' },
      { slug: 'qirinj-ne-ene', name: 'Qirinj në enë' },
      { slug: 'qirinj-me-lule-te-thata', name: 'Qirinj me lule të thata' },
      { slug: 'qirinj-sezonale', name: 'Qirinj sezonalë' },
      { slug: 'qirinj-per-evente', name: 'Qirinj për evente' },
      { slug: 'qirinj-sete-dhuratash', name: 'Sete dhuratash' },
    ],
  },
  {
    slug: 'home-decor',
    name: 'Home Décor',
    description: 'Objekte dekorative prej jesmoniti dhe gipsi, të lëmuara një nga një.',
    image: 119,
    children: [
      { slug: 'tabaka-dekorative', name: 'Tabaka dekorative' },
      { slug: 'ene-dekorative', name: 'Enë dekorative' },
      { slug: 'mbajtese-qirinjsh', name: 'Mbajtëse qirinjsh' },
      { slug: 'vazo-dekorative', name: 'Vazo dekorative' },
      { slug: 'mbajtese-bizhuterish', name: 'Mbajtëse bizhuterish' },
      { slug: 'pjata-dekorative', name: 'Pjata dekorative' },
      { slug: 'objekte-dekorative', name: 'Objekte dekorative' },
      { slug: 'artikuj-te-personalizuar', name: 'Artikuj të personalizuar' },
    ],
  },
  {
    slug: 'gift-sets',
    name: 'Gift Sets',
    description: 'Dhurata të gatshme, të paketuara me kujdes, për çdo rast.',
    image: 73,
    children: [
      { slug: 'kuti-dhuratash', name: 'Kuti dhuratash' },
      { slug: 'sete-kozmetike', name: 'Sete kozmetike' },
      { slug: 'sete-qirinjsh', name: 'Sete qirinjsh' },
      { slug: 'dhurata-per-raste-speciale', name: 'Dhurata për raste speciale' },
      { slug: 'dhurata-te-personalizuara', name: 'Dhurata të personalizuara' },
    ],
  },
]

type Opt = { name: string; type?: 'select' | 'text'; required?: boolean; maxLength?: number; priceDelta?: number; values?: [string, number][] }

export type SeedProduct = {
  name: string
  categories: string[]
  price: number
  images?: number[]
  short?: string
  description?: string
  ingredients?: string
  howToUse?: string
  skinTypes?: string[]
  scent?: string
  options?: Opt[]
  featured?: boolean
  bestseller?: boolean
  isNew?: boolean
  stock?: number
}

const SOAP_USE = 'Lagni sapunin dhe lëkurën, krijoni shkumë me lëvizje rrethore dhe shpëlajeni me ujë të vakët. Mbajeni sapunin në një sapunore që thahet mirë, që të zgjasë më shumë.'
const LIP_USE = 'Aplikojeni në buzë sa herë të nevojitet, sidomos para daljes në diell ose në të ftohtë.'
const LABEL_OPT: Opt = { name: 'Etiketë me emër', type: 'text', maxLength: 24, priceDelta: 200 }
const WRAP_OPT: Opt = { name: 'Paketimi', values: [['Standard', 0], ['Kuti dhuratë me fjongo', 350]] }
const SCENT_OPT: Opt = {
  name: 'Aroma',
  required: true,
  values: [['Vanilje & Amber', 0], ['Lavandë', 0], ['Pambuk i pastër', 0], ['Kanellë & Portokall', 0], ['Pa aromë', 0]],
}

export const PRODUCTS: SeedProduct[] = [
  // ── Sapunë (from the description document; no photos yet) ──
  {
    name: 'Sapun me Karbon Vegjetal & Tea Tree',
    categories: ['sapune-artizanale'],
    price: 650,
    short: 'Pastrim i thellë kundër toksinave, për lëkurë mikse dhe me prirje akneike.',
    description:
      'Sapun me karbon vegjetal, me bazë vaj ulliri, vaj kokosi dhe vaj ricini. Karboni konsiderohet si një nga përbërësit më të dobishëm për pastrimin e toksinave. I kombinuar me vajin esencial të Tea Tree, bëhet një pastrues shumë i mirë i yndyrës dhe i smogut, si dhe një antioksidant i fuqishëm për lëkurën tuaj.\n\nEkuilibron sekretimin e yndyrës në lëkurë.',
    ingredients: 'Karbon vegjetal, vaj ulliri, vaj kokosi, vaj ricini, vaj esencial Tea Tree.',
    howToUse: SOAP_USE,
    skinTypes: ['Mikse', 'Me prirje akneike', 'E yndyrshme'],
    scent: 'Tea Tree',
  },
  {
    name: 'Sapun Tea Tree',
    categories: ['sapune-artizanale'],
    price: 650,
    short: 'Antiseptik, anti-inflamator dhe antimykotik, për lëkurë me akne.',
    description:
      'Sapun i pasur me Tea Tree, kundër akneve dhe rregullues i nivelit të yndyrës në lëkurë, me bazë vaj avokadoje, vaj ulliri dhe vaj kokosi.\n\nVaji i Tea Tree është po aq efektiv sa peroksidi i benzoilit në trajtimin e akneve, por pa efekte anësore si skuqja apo irritimi. Falë vetive të theksuara antimikrobike dhe antiseptike, ndihmon edhe në rastet e psoriazës dhe ekzemës.\n\nPastron në thellësi lëkurën, largon qelizat e vdekura dhe ekuilibron sekretimin e yndyrës, duke e lënë lëkurën të hidratuar.',
    ingredients: 'Vaj avokadoje, vaj ulliri, vaj kokosi, vaj esencial Tea Tree.',
    howToUse: SOAP_USE,
    skinTypes: ['Me prirje akneike', 'E yndyrshme'],
    scent: 'Tea Tree',
  },
  {
    name: 'Sapun Shafran & Karotë',
    categories: ['sapune-artizanale'],
    price: 650,
    short: 'Për hiperpigmentim, tonin e lëkurës dhe lëkurë të irrituar.',
    description:
      'Sapun i pasur me shafran (turmeric), karotë dhe mjaltë, perfekt për lëkurat e hiperpigmentuara, me prirje akneike ose të irrituara nga ekzema dhe psoriaza.\n\nShafrani ndihmon në ndriçimin dhe njëtrajtshmërinë e tonit, strukturës dhe balancës së lëkurës, me veti antibakteriale dhe anti-inflamatore. Karota, falë beta-karotenit, ndihmon kundër hiperpigmentimit dhe irritimit. Mjalti është një antibakterial natyral, i pasur me antioksidantë, që i jep lëkurës një pamje rinore dhe të hidratuar.',
    ingredients: 'Shafran (turmeric), karotë, mjaltë, vajra bimorë.',
    howToUse: SOAP_USE,
    skinTypes: ['Me hiperpigmentim', 'Me prirje akneike', 'E ndjeshme'],
  },
  {
    name: 'Sapun Hithër & Rozmarinë',
    categories: ['sapune-artizanale'],
    price: 650,
    short: 'Anti-inflamator, për lëkurë të irrituar, të thatë dhe me dermatit.',
    description:
      'Hithra është një nga bimët më të pasura dhe më qetësuese për irritimet e lëkurës, falë përbërësve të gjetheve të saj: aminoacide, vitamina A, C, K dhe minerale si magnezi, fosfori dhe kaliumi.\n\nKy sapun anti-inflamator me hithër dhe rozmarinë përdoret për lëkurat e irrituara, të thata, me psoriazë dhe dermatit.',
    ingredients: 'Hithër, rozmarinë, vajra bimorë.',
    howToUse: SOAP_USE,
    skinTypes: ['E thatë', 'E ndjeshme'],
    scent: 'Rozmarinë',
  },
  {
    name: 'Sapun Kanellë & Mjaltë',
    categories: ['sapune-artizanale'],
    price: 650,
    short: 'Antibakterial dhe hidratues, me eksfolim të lehtë.',
    description:
      'Sapun artizanal me kanellë dhe mjaltë, me veti antibakteriale dhe hidratuese falë vajit esencial të kanellës dhe mjaltit. Pluhuri i kanellës vepron si eksfoliues i lehtë.\n\nPërdoret për të gjitha tipet e lëkurës.',
    ingredients: 'Kanellë pluhur, vaj esencial kanelle, mjaltë, vajra bimorë.',
    howToUse: SOAP_USE,
    skinTypes: ['Të gjitha tipet'],
    scent: 'Kanellë',
  },
  {
    name: 'Sapun Verë e Kuqe & Argjilë e Kuqe Maroku',
    categories: ['sapune-artizanale'],
    price: 700,
    short: 'Antioksidant, përmirëson tonin dhe elasticitetin e lëkurës.',
    description:
      'Argjila e kuqe e Marokut përmban okside hekuri, bakër dhe shumë minerale të tjera që përmirësojnë tonin e lëkurës, largojnë qelizat e vdekura dhe rrisin elasticitetin.\n\nResveratroli i lëkurës së rrushit vepron si antimykotik, anti-inflamator, kundër rrudhave dhe si antioksidant i fuqishëm. Polifenolet e verës së kuqe ndihmojnë në zbutjen e rrudhave të holla. Një sapun tërësisht natyral, me një aromë të lehtë.',
    ingredients: 'Verë e kuqe, argjilë e kuqe Maroku, vajra bimorë.',
    howToUse: SOAP_USE,
    skinTypes: ['Të gjitha tipet', 'E pjekur'],
  },
  {
    name: 'Sapun Scrub Loofah & Patchouli',
    categories: ['sapune-artizanale', 'scrub-per-trupin'],
    price: 700,
    short: 'Sapun trupi eksfoliues me sfungjer organik loofah.',
    description:
      'Sapun trupi me aromën e patchoulit, me copëza sfungjeri organik tropikal (Luffa aegyptiaca, nga familja e kastravecit). Sfungjeri eksfolion lëkurën duke e pastruar nga qelizat e vdekura.\n\nI përshtatshëm për çdo lloj lëkure.',
    ingredients: 'Loofah organike, vaj esencial patchouli, vajra bimorë.',
    howToUse: SOAP_USE,
    skinTypes: ['Të gjitha tipet'],
    scent: 'Patchouli',
  },
  {
    name: 'Sapun Kokos & Gjalpë Shea',
    categories: ['sapune-artizanale'],
    price: 650,
    short: 'I butë dhe hidratues, për lëkurë normale dhe të thatë.',
    description:
      'Sapun me gjalpë shea dhe vaj kokosi, i butë dhe hidratues, i përshtatshëm për lëkura normale dhe të thata. Gjalpi shea hidraton dhe ushqen lëkurën e thatë të trupit dhe të fytyrës.',
    ingredients: 'Gjalpë shea, vaj kokosi, vajra bimorë.',
    howToUse: SOAP_USE,
    skinTypes: ['Normale', 'E thatë'],
    scent: 'Kokos',
  },
  {
    name: 'Sapun me Qumësht Dhie',
    categories: ['sapune-artizanale'],
    price: 650,
    short: 'I pasur me vitamina dhe acide yndyrore, nuk e irriton lëkurën.',
    description:
      'Qumështi i dhisë është i pasur me proteina, kalcium, magnez, fosfor, kalium dhe vitaminat A, B2, C dhe D. Acidet yndyrore esenciale dhe trigliceridet e bëjnë shumë të mirë për lëkurën.\n\nPërdoret për lëkurë normale dhe të thatë pa e irrituar. Vitamina A vepron kundër rrudhave, ndërsa acidi laktik e hidraton dhe e shkëlqen lëkurën. Mund të sjellë lehtësim edhe nga simptomat e ekzemës.',
    ingredients: 'Qumësht dhie, vajra bimorë.',
    howToUse: SOAP_USE,
    skinTypes: ['Normale', 'E thatë', 'E ndjeshme'],
  },
  {
    name: 'Sapun Vanilje & Kafe',
    categories: ['sapune-artizanale', 'scrub-per-trupin'],
    price: 650,
    short: 'Eksfoliues trupi me kokrriza kafeje, kundër celulitit.',
    description:
      'Sapun trupi me kafe: kokrrizat e kafesë eksfoliojnë lëkurën duke larguar qelizat e vdekura, për një lëkurë të pastër dhe të shndritshme. Kafeina nxit qarkullimin e gjakut dhe vepron shkëlqyeshëm kundër celulitit.\n\nPërdoret për të gjitha tipet e lëkurës.',
    ingredients: 'Kafe e bluar, vanilje, vajra bimorë.',
    howToUse: SOAP_USE,
    skinTypes: ['Të gjitha tipet'],
    scent: 'Vanilje & Kafe',
  },
  {
    name: 'Sapun Lavandë',
    categories: ['sapune-artizanale'],
    price: 650,
    short: 'Klasik, zbutës dhe relaksues, me vaj ulliri ekstra të virgjër.',
    description:
      'Sapun me bazë vaj ulliri ekstra të virgjër dhe vaj esencial lavande. Natyral, zbutës dhe pastrues: një sapun klasik me aromën dehëse dhe relaksuese të fushave me lavandë.\n\nPër të gjitha tipet e lëkurës.',
    ingredients: 'Vaj ulliri ekstra i virgjër, vaj esencial lavande.',
    howToUse: SOAP_USE,
    skinTypes: ['Të gjitha tipet'],
    scent: 'Lavandë',
  },
  {
    name: 'Sapun me Birrë',
    categories: ['sapune-artizanale'],
    price: 650,
    short: 'Tonifikues dhe antibakterial, për lëkurë të yndyrshme.',
    description:
      'Sapuni me bazë birre ka veti tonifikuese dhe antibakteriale falë majasë, e pasur me vitaminat e grupit B. Kujdeset për lëkurën e yndyrshme dhe me prirje akneike. Lulja e hops-it në birrë vepron si antiseptik.\n\nSapuni i birrës është një nga formulat antike të kujdesit për lëkurën.',
    ingredients: 'Birrë, vajra bimorë.',
    howToUse: SOAP_USE,
    skinTypes: ['E yndyrshme', 'Me prirje akneike'],
  },

  // ── Lip balm (photos 101–105) ──
  {
    name: 'Lip Balm Organik',
    categories: ['balsam-buzesh'],
    price: 450,
    images: [102, 101, 104, 105],
    short: 'Me dyll blete dhe gjalpë shea, mbrojtje gjatë gjithë vitit.',
    description:
      'Zbutës organik për buzët, me bazë dyll blete, gjalpë shea dhe një kombinim vajrash, për hidratim dhe mbrojtje të buzëve gjatë gjithë vitit. Zgjidhni aromën tuaj me vaj esencial natyral.',
    ingredients: 'Dyll blete, gjalpë shea, vajra bimorë, vaj esencial sipas aromës.',
    howToUse: LIP_USE,
    options: [
      {
        name: 'Aroma',
        required: true,
        values: [
          ['Kanellë · SPF 15', 0],
          ['Luleshtrydhe · SPF 20', 0],
          ['Mente · SPF 15', 0],
          ['Portokall · SPF 15', 0],
        ],
      },
    ],
    bestseller: true,
    stock: 40,
  },

  // ── Face masks ──
  {
    name: 'Maskë Cocoa Clay & Guarana',
    categories: ['maska-per-fytyren'],
    price: 1800,
    images: [1, 5, 2, 287],
    short: 'Maskë anti-age me argjilë kakao dhe ekstrakt guarane.',
    description:
      'Maskë me argjilë kakao, me ngjyrën karakteristike kafe të errët, që ofron veti kundër plakjes duke ristrukturuar lëkurën. Pastron në thellësi: gjatë aplikimit temperatura e lëkurës rritet, poret hapen dhe përbërësit e dobishëm depërtojnë.\n\nEkstrakti i guaranës, i pasur me kafeinë, nxit qarkullimin e gjakut. Ekstrakti i gjembaçit (milk thistle) është i pasur me flavonoide që rrisin aktivitetin antioksidues, me veti anti-inflamatore dhe anti-plakje. Kompleksi i vitaminave B (B1, B2, B3, B5, B6, B12) përmirëson shëndetin e lëkurës.',
    ingredients: 'Argjilë kakao, ekstrakt guarane, ekstrakt gjembaçi, kompleks vitaminash B.',
    howToUse: 'Aplikohet në lëkurë të pastër, 2–3 herë në javë. Lëreni 10–15 minuta dhe shpëlajeni me ujë të vakët.',
    skinTypes: ['E pjekur', 'Të gjitha tipet'],
    featured: true,
    bestseller: true,
    stock: 15,
  },
  {
    name: 'Maskë Pastruese Green Grace',
    categories: ['maska-per-fytyren'],
    price: 1800,
    short: 'Argjilë jeshile dhe avokado, për lëkurë të yndyrshme dhe mikse.',
    description:
      'Maskë pastruese me bazë argjile jeshile dhe avokadoje. Argjila jeshile, një nga argjilat më të njohura në botë, balancon nivelin e sebumit dhe është e përshtatshme për lëkura të yndyrshme dhe mikse.\n\nFitosterolet e avokados veprojnë si anti-inflamatorë dhe rigjenerues qelizorë pas dëmtimeve nga dielli, i ftohti apo trajtime të ndryshme. Ky kombinim pastron duke e lënë lëkurën të butë dhe të hidratuar, pa e tharë.',
    ingredients: 'Argjilë jeshile, avokado.',
    howToUse: 'Aplikohet në lëkurë të pastër për 15 minuta, 2–3 herë në javë.',
    skinTypes: ['E yndyrshme', 'Mikse'],
  },

  // ── Hair ──
  {
    name: 'Vaj Bimor për Flokët',
    categories: ['produkte-per-floket', 'vajra-natyrale'],
    price: 1500,
    short: 'Kundër rënies së flokëve, ushqen bulbin dhe hidraton thellë.',
    description:
      'Kombinimi i vajrave të hithrës, rozmarinës, ricinit dhe vajrave esencialë të lavandës e mentes përbën një formulë fantastike kundër rënies së flokëve, për ushqimin e bulbit, hidratimin e thellë dhe mirëmbajtjen e flokut.\n\nNxit mikroqarkullimin e skalpit, duke ushqyer flokun dhe ndërprerë rënien.',
    ingredients: 'Vaj hithre, vaj rozmarine, vaj ricini, vaj esencial lavande, vaj esencial mente.',
    howToUse: 'Aplikohet 3 herë në javë në skalp dhe flokë. Mbahet rreth 1 orë, pastaj lahet floku.',
  },

  // ── Face & body care (from the studio shoot) ──
  {
    name: 'Krem Fytyre Tamanu',
    categories: ['kremra-per-fytyren'],
    price: 2200,
    images: [94, 95, 96, 97],
    short: 'Krem ushqyes me vaj tamanu për lëkurë të ndjeshme dhe me shenja.',
    description:
      'Krem fytyre i bërë me dorë me vaj tamanu, i njohur për vetitë rigjeneruese dhe qetësuese. I butë për lëkurën, i përshtatshëm për përdorim ditor.\n\n[Përshkrimi i plotë dhe përbërësit për t’u plotësuar nga Pure & Sunny.]',
    skinTypes: ['E ndjeshme', 'Të gjitha tipet'],
    featured: true,
    stock: 12,
  },
  {
    name: 'Krem Fytyre Caviar',
    categories: ['kremra-per-fytyren'],
    price: 2500,
    images: [93, 92],
    short: 'Krem luksoz kundër plakjes për lëkurë të pjekur.',
    description: 'Krem fytyre i pasur, për hidratim të thellë dhe elasticitet.\n\n[Përshkrimi i plotë dhe përbërësit për t’u plotësuar nga Pure & Sunny.]',
    skinTypes: ['E pjekur'],
    stock: 10,
  },
  {
    name: 'Serum Fytyre me Vajra Natyralë',
    categories: ['kremra-per-fytyren', 'vajra-natyrale'],
    price: 1900,
    images: [98, 99, 100],
    short: 'Serum i lehtë me pikatore, për shkëlqim dhe ushqim të lëkurës.',
    description: 'Serum fytyre me vajra natyralë, që thithet shpejt dhe e lë lëkurën të butë.\n\n[Përshkrimi i plotë dhe përbërësit për t’u plotësuar nga Pure & Sunny.]',
    stock: 10,
  },
  {
    name: 'Losion Trupi Aromatik',
    categories: ['kremra-per-trupin'],
    price: 1600,
    images: [87, 85, 88, 89],
    short: 'Losion hidratues trupi me aroma të veçanta.',
    description: 'Losion trupi i lehtë dhe hidratues, që thithet shpejt dhe lë një aromë delikate gjatë gjithë ditës.\n\n[Përbërësit për t’u plotësuar nga Pure & Sunny.]',
    options: [{ name: 'Aroma', required: true, values: [['Bergamot', 0], ['Black Orchid', 0], ['Sweet Spirit', 0]] }],
    featured: true,
    isNew: true,
    stock: 20,
  },
  {
    name: 'Set Kozmetik i Festave',
    categories: ['kozmetike-sete-dhuratash', 'sete-kozmetike', 'kuti-dhuratash'],
    price: 4500,
    images: [17, 20, 18, 21],
    short: 'Kujdes natyral për lëkurën, i paketuar me dashuri për festat.',
    description: 'Një përzgjedhje e produkteve tona kozmetike, e paketuar në qese pambuku dhe kuti dhuratash. Ideale për dikë që e meriton një moment kujdesi.\n\n[Përmbajtja e saktë e setit për t’u konfirmuar.]',
    options: [LABEL_OPT],
    featured: true,
    isNew: true,
    stock: 8,
  },

  // ── Candles ──
  {
    name: 'Qiri Pemë Krishtlindjesh — e Kuqe',
    categories: ['qirinj-sezonale', 'qirinj-dekorative'],
    price: 900,
    images: [24, 25, 28, 27],
    short: 'Pemë të derdhura me dorë, në të kuqe festive.',
    description: 'Qirinj dekorativë në formë peme Krishtlindjesh, të derdhur me dorë një nga një. Zgjidhni formën tuaj të preferuar ose krijoni një pyll të vogël në tryezën e festave.',
    options: [
      { name: 'Forma', required: true, values: [['Pemë me fletë', 0], ['Pemë me sfera', 0], ['Kon me vija', 0], ['Pemë me shtresa', 0]] },
      SCENT_OPT,
    ],
    featured: true,
    bestseller: true,
    isNew: true,
    stock: 30,
  },
  {
    name: 'Qiri Pemë Krishtlindjesh — Jeshile',
    categories: ['qirinj-sezonale', 'qirinj-dekorative'],
    price: 900,
    images: [31, 32, 33, 30],
    short: 'Jeshile e thellë, si pishat e dimrit.',
    description: 'Qirinj dekorativë në formë peme Krishtlindjesh, në ngjyrë jeshile të thellë. Të derdhur me dorë, perfektë për dekor festiv ose si dhuratë e vogël.',
    options: [
      { name: 'Forma', required: true, values: [['Pemë me fletë', 0], ['Pemë me sfera', 0], ['Kon me vija', 0], ['Pemë me shtresa', 0]] },
      SCENT_OPT,
    ],
    isNew: true,
    stock: 30,
  },
  {
    name: 'Fshati i Dimrit — Set Qirinjsh të Bardhë',
    categories: ['qirinj-sezonale', 'qirinj-sete-dhuratash', 'sete-qirinjsh'],
    price: 2800,
    images: [37, 36, 38, 40],
    short: 'Shtëpizë dhe pemë të bardha, një skenë dimri në tryezën tuaj.',
    description: 'Set qirinjsh dekorativë në të bardhë: një shtëpizë dimri e shoqëruar nga pemë të vogla me forma të ndryshme. Krijon një skenë të qetë dhe elegante festash.',
    options: [WRAP_OPT],
    featured: true,
    isNew: true,
    stock: 10,
  },
  {
    name: 'Qirinj Pemë në Rozë Pluhuri',
    categories: ['qirinj-sezonale', 'qirinj-dekorative'],
    price: 950,
    images: [50, 49, 51, 46],
    short: 'Tone të buta rozë, bezhë dhe krem.',
    description: 'Pemë qirinjsh në tone të buta rozë pluhuri, bezhë dhe krem, për një dekor festiv më ndryshe dhe më të ëmbël.',
    options: [{ name: 'Ngjyra', required: true, values: [['Rozë pluhuri', 0], ['Bezhë', 0], ['Krem', 0]] }, SCENT_OPT],
    isNew: true,
    stock: 25,
  },
  {
    name: 'Qiri Shtëpizë Dimri',
    categories: ['qirinj-sezonale', 'qirinj-dekorative'],
    price: 1200,
    images: [54, 55, 45],
    short: 'Shtëpizë e bardhë me dritare, me fjongo të kuqe.',
    description: 'Qiri dekorativ në formë shtëpize dimri me detaje të holla dritaresh. I bukur i ndezur, edhe më i bukur si dekor.',
    options: [SCENT_OPT, WRAP_OPT],
    stock: 15,
  },
  {
    name: 'Qiri Babagjyshi',
    categories: ['qirinj-sezonale', 'qirinj-dekorative'],
    price: 1300,
    images: [80, 81],
    short: 'Babagjyshi i Vitit të Ri, në të kuqe ose të bardhë.',
    description: 'Qiri dekorativ në formë Babagjyshi, me detaje të derdhura me dorë. Një dhuratë e ëmbël për fëmijë dhe të rritur.',
    options: [{ name: 'Ngjyra', required: true, values: [['E kuqe', 0], ['E bardhë', 0]] }],
    stock: 12,
  },
  {
    name: 'Qirinj Yje & Xhenxhefil',
    categories: ['qirinj-sezonale', 'qirinj-dekorative'],
    price: 450,
    images: [57, 56],
    short: 'Qirinj të vegjël festivë, ideal si dhuratë simbolike.',
    description: 'Qirinj të vegjël në formë ylli dhe biskote xhenxhefili. Perfektë si dhurata simbolike, për tavolinën e festave ose për t’i varur në pemë.',
    options: [{ name: 'Forma', required: true, values: [['Yll', 0], ['Xhenxhefil', 0], ['Set me 4 copë', 1100]] }],
    stock: 40,
  },
  {
    name: 'Qiri Festiv në Gotë',
    categories: ['qirinj-sezonale', 'qirinj-ne-ene', 'qirinj-aromatike'],
    price: 1400,
    images: [160, 161, 159, 162],
    short: 'Shtresa ngjyrash dhe dekor festiv mbi dyll.',
    description: 'Qiri aromatik në gotë qelqi, me shtresa ngjyrash dhe dekor të derdhur me dorë mbi sipërfaqe.',
    options: [{ name: 'Ngjyra', required: true, values: [['E kuqe', 0], ['Jeshile', 0]] }, SCENT_OPT],
    stock: 15,
  },
  {
    name: 'Qiri Re me Tre Fitila',
    categories: ['qirinj-dekorative', 'qirinj-aromatike'],
    price: 2200,
    images: [185, 183, 182, 181],
    short: 'Formë organike reje, me tre fitila për një dritë të ngrohtë.',
    description: 'Qiri i madh në formë reje me tre fitila, i derdhur me dyll natyral. Krijon një dritë të ngrohtë dhe të butë, perfekt si qendër tavoline.',
    options: [SCENT_OPT, WRAP_OPT],
    featured: true,
    bestseller: true,
    stock: 8,
  },
  {
    name: 'Qiri Pemë Gjeometrike',
    categories: ['qirinj-dekorative', 'qirinj-sezonale'],
    price: 1000,
    images: [186],
    short: 'Pemë me faqe gjeometrike, në rozë të thellë.',
    description: 'Qiri dekorativ me formë peme gjeometrike, me faqe të mprehta që kapin dritën bukur.',
    options: [SCENT_OPT],
    stock: 15,
  },
  {
    name: 'Qirinj Vintage me Reliev',
    categories: ['qirinj-dekorative'],
    price: 1100,
    images: [167, 168, 164, 165],
    short: 'Ngjyrë çokollate, me detaje të gdhendura.',
    description: 'Qirinj dekorativë me reliev të detajuar, në ngjyrë çokollate dhe jeshile të errët. Një ndjesi vintage për raftet dhe tavolinat.',
    options: [{ name: 'Modeli', required: true, values: [['Kolonë me pyll', 0], ['Kambanë', 0], ['Pemë', 0]] }],
    stock: 12,
  },
  {
    name: 'Qirinj të Kuq me Reliev',
    categories: ['qirinj-sezonale', 'qirinj-per-evente'],
    price: 1100,
    images: [173, 177, 174, 176],
    short: 'Shtylla, sfera dhe pemë të kuqe për festat.',
    description: 'Koleksion qirinjsh të kuq me reliev festiv: shtylla, sfera dhe pemë. Ideal për dekor eventesh dhe tavolina festash.',
    options: [{ name: 'Modeli', required: true, values: [['Shtyllë', 0], ['Sferë', 0], ['Pemë', 0]] }],
    stock: 20,
  },
  {
    name: 'Qirinj të Bardhë Festivë',
    categories: ['qirinj-sezonale', 'qirinj-dekorative'],
    price: 900,
    images: [148, 146, 147, 152],
    short: 'Burrë bore, kambanë, yje dhe pemë në të bardhë.',
    description: 'Qirinj të bardhë me motive festive: burrë bore, kambanë, yje dhe pemë. Elegantë dhe të pastër, për çdo dekor.',
    options: [{ name: 'Modeli', required: true, values: [['Burrë bore', 0], ['Kambanë', 0], ['Yll', 0], ['Pemë', 0]] }],
    stock: 25,
  },
  {
    name: 'Qiri në Tas Jesmoniti',
    categories: ['qirinj-ne-ene', 'qirinj-aromatike'],
    price: 1900,
    images: [156, 158, 157],
    short: 'Tas jesmoniti i ripërdorshëm me qiri dhe dekor.',
    description: 'Tas dekorativ prej jesmoniti me qiri aromatik dhe dekor të vogël qiriri. Pasi mbaron qiriri, tasi mbetet si objekt dekorativ.',
    options: [SCENT_OPT],
    stock: 10,
  },
  {
    name: 'Qiri në Enë me Teksturë Guri',
    categories: ['qirinj-ne-ene', 'qirinj-aromatike'],
    price: 2300,
    images: [237, 235, 240, 241],
    short: 'Enë me kapak, me teksturë si gur deti.',
    description: 'Qiri aromatik me dyll soje në enë dekorative me kapak, me teksturë si gur deti. Enën mund ta ripërdorni si kuti për bizhuteri ose gjëra të vogla.',
    options: [
      { name: 'Ngjyra e enës', required: true, values: [['Krem', 0], ['Gri e butë', 0], ['Jeshile mente', 0]] },
      SCENT_OPT,
      LABEL_OPT,
    ],
    featured: true,
    bestseller: true,
    stock: 14,
  },
  {
    name: 'Qiri në Enë me Reliev Antik',
    categories: ['qirinj-ne-ene', 'qirinj-aromatike'],
    price: 2100,
    images: [188, 225, 189, 226],
    short: 'Skena antike të gdhendura rreth enës.',
    description: 'Qiri aromatik në enë me reliev të frymëzuar nga skenat antike. Në tone të buta, bezhë, gri dhe rozë.',
    options: [{ name: 'Ngjyra e enës', required: true, values: [['Bezhë', 0], ['Gri', 0], ['Rozë', 0]] }, SCENT_OPT],
    stock: 10,
  },
  {
    name: 'Qiri në Enë Katedrale',
    categories: ['qirinj-ne-ene', 'qirinj-aromatike'],
    price: 2400,
    images: [229, 227, 228, 230],
    short: 'Enë tetëkëndëshe me arkitekturë gotike.',
    description: 'Qiri aromatik në enë tetëkëndëshe me detaje arkitekturore gotike. Një objekt që mbetet dekorativ edhe pasi qiriri mbaron.',
    options: [{ name: 'Ngjyra e enës', required: true, values: [['Gri guri', 0], ['Rozë e çelur', 0]] }, SCENT_OPT],
    stock: 8,
  },
  {
    name: 'Qiri në Enë me Guaska',
    categories: ['qirinj-ne-ene', 'qirinj-aromatike'],
    price: 2100,
    images: [253, 257, 250, 252],
    short: 'Guaska dhe yje deti, me dekor dylli sipër.',
    description: 'Qiri aromatik në enë me reliev guaskash dhe yjesh deti, me dekor të vogël dylli mbi sipërfaqe. Frymëzim veror për çdo stinë.',
    options: [{ name: 'Ngjyra e enës', required: true, values: [['Jeshile mente', 0], ['Krem', 0], ['Rozë', 0]] }, SCENT_OPT],
    isNew: true,
    stock: 12,
  },
  {
    name: 'Qiri në Enë Të Dashuruarit',
    categories: ['qirinj-ne-ene', 'qirinj-aromatike', 'dhurata-per-raste-speciale'],
    price: 2200,
    images: [278, 274, 283, 271],
    short: 'Dy të dashuruar dhe lule në reliev, dhuratë romantike.',
    description: 'Qiri aromatik në enë me reliev romantik të dy të dashuruarve mes luleve. Një dhuratë e veçantë për përvjetorë, Shën Valentin ose fejesa.',
    options: [{ name: 'Ngjyra e enës', required: true, values: [['Vanilje', 0], ['Rozë', 0], ['Bezhë', 0]] }, SCENT_OPT, LABEL_OPT],
    featured: true,
    stock: 12,
  },
  {
    name: 'Qiri në Enë me Kolona',
    categories: ['qirinj-ne-ene', 'qirinj-aromatike'],
    price: 2200,
    images: [243, 244, 242, 266],
    short: 'Hark dhe kolona klasike, si një tempull i vogël.',
    description: 'Qiri aromatik në enë me hark dhe kolona klasike në reliev. Elegant, i qetë, perfekt për dhomën e ndenjes.',
    options: [{ name: 'Ngjyra e enës', required: true, values: [['Krem', 0], ['Gri', 0], ['Rozë', 0]] }, SCENT_OPT],
    stock: 10,
  },
  {
    name: 'Qiri në Enë Qyteti me Kube',
    categories: ['qirinj-ne-ene', 'qirinj-aromatike'],
    price: 2100,
    images: [263, 261, 264],
    short: 'Panoramë qyteti me kube rreth enës së rrumbullakët.',
    description: 'Qiri aromatik në enë të rrumbullakët me panoramë qyteti me kube në reliev.',
    options: [SCENT_OPT],
    stock: 8,
  },
  {
    name: 'Kuti Dhuratash me Qirinj Festivë',
    categories: ['kuti-dhuratash', 'sete-qirinjsh', 'qirinj-sete-dhuratash'],
    price: 3200,
    images: [73, 43, 75, 41],
    short: 'Kuti kartoni me fjongo, me një përzgjedhje qirinjsh festivë.',
    description: 'Kuti dhuratash Pure & Sunny me një përzgjedhje qirinjsh festivë të bërë me dorë, të paketuar me fjongo dhe kartolinë.',
    options: [{ name: 'Ngjyrat', required: true, values: [['Klasike (e kuqe, e bardhë, jeshile)', 0], ['E bardhë', 0], ['Rozë pluhuri', 0]] }, LABEL_OPT],
    featured: true,
    bestseller: true,
    stock: 10,
  },

  // ── Home décor ──
  {
    name: 'Kuti Bizhuterish Karusel',
    categories: ['mbajtese-bizhuterish', 'ene-dekorative'],
    price: 1600,
    images: [11, 8, 9, 14],
    short: 'Karusel me kuaj në reliev, me kapak.',
    description: 'Kuti dekorative me kapak në formë karuseli, me kuaj në reliev. Prej gipsi/jesmoniti, e lëmuar me dorë. Perfekte për bizhuteri ose si dekor.',
    options: [WRAP_OPT],
    featured: true,
    stock: 10,
  },
  {
    name: 'Shtëpiza Dekorative Dimri',
    categories: ['objekte-dekorative', 'mbajtese-qirinjsh'],
    price: 1400,
    images: [12, 13],
    short: 'Shtëpiza të bardha për qirinj tealight.',
    description: 'Shtëpiza dekorative të bardha me dritare, që mund të përdoren si mbajtëse për qirinj tealight. Drita që del nga dritaret krijon një atmosferë magjike.',
    stock: 10,
  },
  {
    name: 'Burrë Bore Dekorativ',
    categories: ['objekte-dekorative', 'mbajtese-bizhuterish'],
    price: 1200,
    images: [110, 108, 109, 111],
    short: 'Kuti e vogël me kapak në formë burri bore.',
    description: 'Burrë bore prej jesmoniti, me kapak që hapet, për gjëra të vogla ose thjesht si dekor dimri. Në të bardhë ose me pika granit.',
    options: [{ name: 'Finitura', required: true, values: [['E bardhë', 0], ['Me pika granit', 0]] }],
    stock: 15,
  },
  {
    name: 'Vazo Vajza me Kurorë',
    categories: ['vazo-dekorative'],
    price: 1500,
    images: [115, 112, 116, 113],
    short: 'Vazo e vogël për bimë ose lule të thata.',
    description: 'Vazo dekorative në formë vajze me kurorë lulesh. Perfekte për sukulentë, lule të thata ose furça makiazhi.',
    stock: 10,
  },
  {
    name: 'Mbajtëse Duart',
    categories: ['mbajtese-bizhuterish', 'objekte-dekorative'],
    price: 1300,
    images: [117, 118, 140],
    short: 'Duar të bashkuara, për unaza dhe bizhuteri.',
    description: 'Mbajtëse dekorative në formë duarsh të bashkuara, për unaza, vathë ose çelësa.',
    options: [{ name: 'Ngjyra', required: true, values: [['Rozë pluhuri', 0], ['E bardhë', 0]] }],
    stock: 12,
  },
  {
    name: 'Set Pjatash Zemër & Guaskë',
    categories: ['pjata-dekorative', 'mbajtese-bizhuterish'],
    price: 1800,
    images: [119, 120, 121, 122],
    short: 'Pjata të vogla për bizhuteri, në forma zemre dhe guaske.',
    description: 'Set pjatash dekorative prej jesmoniti në forma zemre, guaske dhe ovale, për bizhuteri ose si mbajtëse sapuni.',
    stock: 10,
  },
  {
    name: 'Enë me Kapak me Vija',
    categories: ['ene-dekorative'],
    price: 1400,
    images: [129, 130, 127],
    short: 'Enë e brinjëzuar me kapak, në rozë mauve.',
    description: 'Enë dekorative me vija vertikale dhe kapak, për gjëra të vogla, pambuk ose bizhuteri.',
    options: [{ name: 'Ngjyra', required: true, values: [['Mauve', 0], ['E bardhë', 0]] }],
    stock: 12,
  },
  {
    name: 'Tabaka Terrazzo',
    categories: ['tabaka-dekorative'],
    price: 1300,
    images: [131, 132, 128],
    short: 'Tabaka dekorative me efekt terrazzo dhe mermeri.',
    description: 'Tabaka prej jesmoniti me efekt terrazzo ose mermeri, në forma ovale, zemër dhe katrore.',
    options: [{ name: 'Forma', required: true, values: [['Ovale', 0], ['Zemër', 0], ['Katrore', 0]] }],
    stock: 15,
  },
  {
    name: 'Mbajtëse Qiri Tealight',
    categories: ['mbajtese-qirinjsh'],
    price: 700,
    images: [134, 135],
    short: 'Mbajtëse e rrumbullakët dhe e thjeshtë për tealight.',
    description: 'Mbajtëse qiri tealight prej jesmoniti, e thjeshtë dhe elegante.',
    stock: 25,
  },
  {
    name: 'Difuzor Aromatik me Shkopinj',
    categories: ['objekte-dekorative', 'qirinj-aromatike'],
    price: 1900,
    images: [136, 138, 137, 139],
    short: 'Aromë e qëndrueshme për shtëpinë, pa flakë.',
    description: 'Difuzor aromatik në shishe qelqi me shkopinj dekorativë. Aromatizon dhomën në mënyrë të vazhdueshme për javë të tëra.',
    options: [SCENT_OPT],
    stock: 12,
  },
  {
    name: 'Mbajtëse Temjani',
    categories: ['objekte-dekorative'],
    price: 600,
    images: [141],
    short: 'Mbajtëse minimaliste për shkopinj temjani.',
    description: 'Mbajtëse e thjeshtë prej jesmoniti për shkopinj temjani, me formë të lëmuar.',
    stock: 20,
  },
  {
    name: 'Pjata Guaskë me Ngjyra',
    categories: ['pjata-dekorative'],
    price: 800,
    images: [194, 195, 192],
    short: 'Guaska në rozë, blu, të verdhë dhe të bardhë.',
    description: 'Pjata dekorative në formë guaske, në ngjyra pasteli. Për bizhuteri, sapun ose si dekor në banjë.',
    options: [{ name: 'Ngjyra', required: true, values: [['Rozë', 0], ['Blu', 0], ['E verdhë', 0], ['E bardhë', 0]] }],
    isNew: true,
    stock: 20,
  },
  {
    name: 'Sfera Hëne',
    categories: ['objekte-dekorative'],
    price: 1500,
    images: [196, 198, 197, 200],
    short: 'Sfera me kratere si hëna, kuti me kapak.',
    description: 'Objekt dekorativ në formë hëne me kratere, që hapet si kuti. Në tone gri, rozë dhe bezhë.',
    options: [{ name: 'Ngjyra', required: true, values: [['Gri', 0], ['Rozë', 0], ['Bezhë', 0]] }],
    isNew: true,
    stock: 10,
  },
  {
    name: 'Kuti Bubble',
    categories: ['mbajtese-bizhuterish', 'ene-dekorative'],
    price: 1300,
    images: [205, 203, 204, 211],
    short: 'Kuti katrore me flluska, trend dhe e butë.',
    description: 'Kuti dekorative me kapak dhe dizajn me flluska, për bizhuteri ose gjëra të vogla.',
    options: [{ name: 'Ngjyra', required: true, values: [['Krem', 0], ['Gri', 0], ['E verdhë e çelur', 0]] }],
    isNew: true,
    stock: 15,
  },
  {
    name: 'Sirena Dekorative',
    categories: ['objekte-dekorative'],
    price: 1400,
    images: [193, 191],
    short: 'Sirenë e ulur me detaje të imta.',
    description: 'Figurë dekorative sirene prej gipsi, me detaje të imta, për rafte dhe tavolina.',
    stock: 8,
  },
  {
    name: 'Pllakë Dekorative Poseidon',
    categories: ['objekte-dekorative'],
    price: 1600,
    images: [190],
    short: 'Reliev mitologjik me kalë deti.',
    description: 'Pllakë dekorative me reliev të Poseidonit, me mbajtëse për ta vendosur në raft.',
    stock: 5,
  },
]

/** Photos used on the homepage. */
export const HOME_IMAGES = {
  hero: 237,
  seasonal: [24, 36, 156, 183],
  story: 112,
  instagram: [237, 183, 194, 271, 110, 44, 160, 203],
}

export const SHIPPING_ZONES = [
  { name: 'Tiranë', country: 'AL', cities: ['Tiranë', 'Tirana'], rate: 200, freeOver: null, etaText: '1 ditë pune', sort: 0 },
  { name: 'Shqipëri', country: 'AL', cities: [], rate: 400, freeOver: null, etaText: '1–3 ditë pune', sort: 1 },
  { name: 'Kosovë', country: 'XK', cities: [], rate: 800, freeOver: 10000, etaText: '2–4 ditë pune', sort: 2 },
  { name: 'Maqedoni e Veriut', country: 'MK', cities: [], rate: 900, freeOver: 10000, etaText: '3–5 ditë pune', sort: 3 },
] as const

const REVIEW_NOTE = '> Ky tekst është draft. Ju lutemi rishikojeni dhe përshtateni para publikimit përfundimtar.\n\n'

export const PAGES = [
  {
    slug: 'rreth-nesh',
    title: 'Rreth nesh',
    body: `Pure & Sunny lindi nga dashuria për bimët, aromat dhe gjërat që bëhen ngadalë, me dorë.

## Si punojmë
Çdo sapun piqet për javë të tëra që të jetë i butë dhe i qëndrueshëm. Qirinjtë derdhen një nga një, dhe çdo objekt dekorativ prej jesmoniti lëmohet me dorë. Përdorim vajra bimorë, argjila natyrale dhe vajra esencialë.

## Pse “handmade with love”
Sepse çdo produkt kalon nëpër duart tona disa herë, nga receta te paketimi. Kjo do të thotë seri të vogla, cilësi e kontrolluar dhe pak ndryshime të bukura nga një copë te tjetra.

## Workshops
Organizojmë workshop-e për sapunë dhe qirinj, ku mësoni të krijoni produktin tuaj. Shikoni datat e ardhshme te faqja Workshops.`,
  },
  {
    slug: 'dergesa',
    title: 'Dërgesa',
    body: `${REVIEW_NOTE}## Ku dërgojmë
Dërgojmë në të gjithë Shqipërinë, në Kosovë dhe në Maqedoninë e Veriut.

## Kostoja dhe afatet
Kostoja e dërgesës llogaritet automatikisht në arkë sipas qytetit dhe shtetit. Për porosi mbi pragun e treguar në faqe, transporti është falas.

- Tiranë: zakonisht 1 ditë pune
- Pjesa tjetër e Shqipërisë: 1–3 ditë pune
- Kosovë dhe Maqedoni e Veriut: 2–5 ditë pune

Produktet e personalizuara mund të kërkojnë 2–3 ditë shtesë.

## Pagesa
Pagesa bëhet me para në dorë në momentin e dorëzimit. Korrieri do t’ju telefonojë para se të vijë.`,
  },
  {
    slug: 'kthimet',
    title: 'Kthimet dhe rimbursimet',
    body: `${REVIEW_NOTE}Nëse nuk jeni të kënaqur me produktin, mund ta ktheni brenda 14 ditëve nga marrja, në gjendjen dhe paketimin origjinal.

## Përjashtime
Për arsye higjiene, produktet kozmetike të hapura dhe produktet e personalizuara (me emër ose etiketë të veçantë) nuk mund të kthehen, përveç rasteve kur janë të dëmtuara.

## Si të ktheni një produkt
Na kontaktoni me telefon ose WhatsApp duke na dhënë numrin e porosisë. Do t’ju udhëzojmë për hapat e mëtejshëm.

## Produkt i dëmtuar
Nëse produkti mbërrin i dëmtuar, na dërgoni një foto brenda 48 orëve dhe do ta zëvendësojmë pa kosto shtesë.`,
  },
  {
    slug: 'kushtet',
    title: 'Kushtet e shitjes',
    body: `${REVIEW_NOTE}## Shitësi
Pure & Sunny · NIPT: [për t’u plotësuar] · Adresa: [për t’u plotësuar] · Tel: +355 67 556 2444

## Porosia
Porosia konsiderohet e kryer kur merrni numrin e porosisë në faqe. Mund të ndiqni statusin te “Gjurmo porosinë”. Na rezervohet e drejta të anulojmë porosi në rast gabimi të dukshëm çmimi ose mungese stoku, duke ju njoftuar me telefon.

## Çmimet
Të gjitha çmimet janë në Lekë (ALL). Kostoja e dërgesës shfaqet para konfirmimit të porosisë.

## Pagesa
Pagesa bëhet me para në dorë në momentin e dorëzimit.

## Produktet artizanale
Meqë produktet tona bëhen me dorë, mund të ketë ndryshime të vogla në ngjyrë, formë ose teksturë nga fotot. Këto janë pjesë e karakterit të tyre.

## Kartat dhuratë
Kartat dhuratë aktivizohen pasi paguhen dhe mund të përdoren për blerje në faqe deri në shterimin e bilancit. Nuk këmbehen me para.`,
  },
  {
    slug: 'privatesia',
    title: 'Politika e privatësisë',
    body: `${REVIEW_NOTE}Ne mbledhim vetëm të dhënat që na duhen për të përpunuar dhe dërguar porosinë tuaj: emrin, numrin e telefonit, adresën dhe, nëse e jepni, email-in.

## Si i përdorim
- Për të përgatitur dhe dërguar porosinë
- Për t’ju kontaktuar në lidhje me porosinë ose rezervimin e workshop-it

Nuk i shesim dhe nuk i ndajmë të dhënat tuaja me palë të treta, përveç kompanisë së korrierit për dorëzimin.

## Cookies
Faqja nuk përdor cookies për reklama apo gjurmim. Shporta dhe lista e të preferuarave ruhen vetëm në shfletuesin tuaj.

## Të drejtat tuaja
Mund të kërkoni në çdo kohë të shihni, korrigjoni ose fshini të dhënat tuaja duke na kontaktuar.`,
  },
]
