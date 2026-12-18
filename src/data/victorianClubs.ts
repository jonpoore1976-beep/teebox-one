import type { AccessType, Club, Course, VictorianRegion } from '../types/teebox';

export const VICTORIAN_REGIONS: VictorianRegion[] = [
  'Melbourne Sandbelt',
  'Metro Melbourne',
  'Mornington Peninsula',
  'Bellarine & Surf Coast',
  'Yarra Valley & Dandenongs',
  'Gippsland',
  'Central Victoria & Murray',
  'Western & Grampians',
];

type CourseInput = {
  slug?: string;
  name: string;
  holes?: 9 | 18 | 27;
  par?: number;
  lengthMetres?: number;
};

type ClubInput = {
  id: string;
  name: string;
  region: VictorianRegion;
  suburb: string;
  postcode: string;
  accessType: AccessType;
  verified?: boolean;
  tagline?: string;
  description?: string;
  reciprocalClubIds?: string[];
  courses: CourseInput[];
};

function makeClub(input: ClubInput): Club {
  const courses: Course[] = input.courses.map((c, idx) => {
    const slug =
      c.slug ||
      c.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') ||
      `course-${idx + 1}`;
    return {
      id: `${input.id}__${slug}`,
      clubId: input.id,
      name: c.name,
      holes: c.holes ?? 18,
      par: c.par ?? (c.holes === 9 ? 35 : 72),
      lengthMetres: c.lengthMetres ?? (c.holes === 9 ? 2950 : 6150),
    };
  });

  return {
    id: input.id,
    name: input.name,
    region: input.region,
    suburb: input.suburb,
    postcode: input.postcode,
    accessType: input.accessType,
    verified: Boolean(input.verified),
    tagline: input.tagline,
    description: input.description,
    reciprocalClubIds: input.reciprocalClubIds,
    courses,
  };
}

const RAW_CLUBS: ClubInput[] = [
  // =========================================================
  // 1. MELBOURNE SANDBELT (19 clubs)
  // =========================================================
  {
    id: 'sandhurst-club',
    name: 'Sandhurst Club',
    region: 'Melbourne Sandbelt',
    suburb: 'Sandhurst',
    postcode: '3977',
    accessType: 'Semi-Private',
    verified: true,
    tagline: 'Home of the PGA of Australia & Two Championship Courses',
    description:
      'Premier 36-hole championship golf facility in Melbourne’s south-east featuring the open links-style North Course and the tree-lined Champions Course, alongside the Sandhurst Golf Academy.',
    reciprocalClubIds: [
      'barwon-heads-gc',
      '13th-beach-golf-links',
      'portsea-gc',
      'black-bull-gc',
      'ballarat-gc',
      'sandy-golf-links',
    ],
    courses: [
      { slug: 'north', name: 'North Course', holes: 18, par: 72, lengthMetres: 6412 },
      { slug: 'champions', name: 'Champions Course', holes: 18, par: 72, lengthMetres: 6448 },
    ],
  },
  {
    id: 'royal-melbourne-gc',
    name: 'Royal Melbourne Golf Club',
    region: 'Melbourne Sandbelt',
    suburb: 'Black Rock',
    postcode: '3193',
    accessType: 'Private',
    courses: [
      { slug: 'west', name: 'West Course', holes: 18, par: 72, lengthMetres: 6075 },
      { slug: 'east', name: 'East Course', holes: 18, par: 72, lengthMetres: 6012 },
      { slug: 'composite', name: 'Composite Course', holes: 18, par: 72, lengthMetres: 6380 },
    ],
  },
  {
    id: 'kingston-heath-gc',
    name: 'Kingston Heath Golf Club',
    region: 'Melbourne Sandbelt',
    suburb: 'Cheltenham',
    postcode: '3192',
    accessType: 'Private',
    courses: [{ slug: 'championship', name: 'Championship Course', holes: 18, par: 72, lengthMetres: 6437 }],
  },
  {
    id: 'the-victoria-gc',
    name: 'The Victoria Golf Club',
    region: 'Melbourne Sandbelt',
    suburb: 'Cheltenham',
    postcode: '3192',
    accessType: 'Private',
    courses: [{ slug: 'championship', name: 'Championship Course', holes: 18, par: 72, lengthMetres: 6278 }],
  },
  {
    id: 'the-metropolitan-gc',
    name: 'The Metropolitan Golf Club',
    region: 'Melbourne Sandbelt',
    suburb: 'Oakleigh South',
    postcode: '3167',
    accessType: 'Private',
    courses: [{ slug: 'championship', name: 'Championship Course', holes: 18, par: 72, lengthMetres: 6515 }],
  },
  {
    id: 'the-commonwealth-gc',
    name: 'The Commonwealth Golf Club',
    region: 'Melbourne Sandbelt',
    suburb: 'Oakleigh South',
    postcode: '3167',
    accessType: 'Private',
    courses: [{ slug: 'championship', name: 'Championship Course', holes: 18, par: 73, lengthMetres: 6391 }],
  },
  {
    id: 'huntingdale-gc',
    name: 'Huntingdale Golf Club',
    region: 'Melbourne Sandbelt',
    suburb: 'Oakleigh South',
    postcode: '3167',
    accessType: 'Private',
    courses: [{ slug: 'championship', name: 'Championship Course', holes: 18, par: 72, lengthMetres: 6365 }],
  },
  {
    id: 'yarra-yarra-gc',
    name: 'Yarra Yarra Golf Club',
    region: 'Melbourne Sandbelt',
    suburb: 'Bentleigh East',
    postcode: '3165',
    accessType: 'Private',
    courses: [{ slug: 'championship', name: 'Championship Course', holes: 18, par: 72, lengthMetres: 6162 }],
  },
  {
    id: 'woodlands-gc',
    name: 'Woodlands Golf Club',
    region: 'Melbourne Sandbelt',
    suburb: 'Mordialloc',
    postcode: '3195',
    accessType: 'Private',
    courses: [{ slug: 'championship', name: 'Championship Course', holes: 18, par: 72, lengthMetres: 6110 }],
  },
  {
    id: 'spring-valley-gc',
    name: 'Spring Valley Golf Club',
    region: 'Melbourne Sandbelt',
    suburb: 'Clayton South',
    postcode: '3169',
    accessType: 'Private',
    courses: [{ slug: 'championship', name: 'Championship Course', holes: 18, par: 71, lengthMetres: 6188 }],
  },
  {
    id: 'peninsula-kingswood-cgc',
    name: 'Peninsula Kingswood Country Golf Club',
    region: 'Melbourne Sandbelt',
    suburb: 'Frankston',
    postcode: '3199',
    accessType: 'Private',
    courses: [
      { slug: 'north', name: 'North Course', holes: 18, par: 72, lengthMetres: 6321 },
      { slug: 'south', name: 'South Course', holes: 18, par: 72, lengthMetres: 6265 },
    ],
  },
  {
    id: 'southern-gc',
    name: 'Southern Golf Club',
    region: 'Melbourne Sandbelt',
    suburb: 'Keysborough',
    postcode: '3173',
    accessType: 'Private',
    courses: [{ slug: 'championship', name: 'Championship Course', holes: 18, par: 72, lengthMetres: 6314 }],
  },
  {
    id: 'keysborough-gc',
    name: 'Keysborough Golf Club',
    region: 'Melbourne Sandbelt',
    suburb: 'Keysborough',
    postcode: '3173',
    accessType: 'Private',
    courses: [{ slug: 'championship', name: 'Championship Course', holes: 18, par: 73, lengthMetres: 6312 }],
  },
  {
    id: 'rossdale-gc',
    name: 'Rossdale Golf Club',
    region: 'Melbourne Sandbelt',
    suburb: 'Aspendale',
    postcode: '3195',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6045 }],
  },
  {
    id: 'patterson-river-gc',
    name: 'Patterson River Golf Club',
    region: 'Melbourne Sandbelt',
    suburb: 'Bonbeach',
    postcode: '3196',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6180 }],
  },
  {
    id: 'sandy-golf-links',
    name: 'Sandy Golf Links',
    region: 'Melbourne Sandbelt',
    suburb: 'Cheltenham',
    postcode: '3192',
    accessType: 'Public',
    verified: true,
    tagline: 'Pure Sandbelt Public Golf — Welcoming Every Golfer',
    description:
      'Redesigned by Ogilvy Cocking Mead right in the heart of Melbourne’s Sandbelt, Sandy Golf Links pairs championship-grade conditioning with a relaxed, public-access clubhouse and practice range.',
    reciprocalClubIds: ['sandhurst-club', '13th-beach-golf-links', 'curlewis-gc'],
    courses: [{ slug: 'links', name: '18-Hole Links', holes: 18, par: 65, lengthMetres: 4685 }],
  },
  {
    id: 'cheltenham-gc',
    name: 'Cheltenham Golf Club',
    region: 'Melbourne Sandbelt',
    suburb: 'Cheltenham',
    postcode: '3192',
    accessType: 'Semi-Private',
    courses: [{ slug: 'nine', name: '9-Hole Sandbelt Course', holes: 9, par: 35, lengthMetres: 2810 }],
  },
  {
    id: 'brighton-gc',
    name: 'Brighton Golf Course',
    region: 'Melbourne Sandbelt',
    suburb: 'Brighton East',
    postcode: '3187',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Public Course', holes: 18, par: 68, lengthMetres: 5210 }],
  },
  {
    id: 'centenary-park-gc',
    name: 'Centenary Park Golf Course',
    region: 'Melbourne Sandbelt',
    suburb: 'Frankston',
    postcode: '3199',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Public Course', holes: 18, par: 72, lengthMetres: 6018 }],
  },

  // =========================================================
  // 2. METRO MELBOURNE (24 clubs)
  // =========================================================
  {
    id: 'yarra-bend-gc',
    name: 'Yarra Bend Golf Course',
    region: 'Metro Melbourne',
    suburb: 'Fairfield',
    postcode: '3078',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 70, lengthMetres: 5620 }],
  },
  {
    id: 'albert-park-gc',
    name: 'Albert Park Golf Course',
    region: 'Metro Melbourne',
    suburb: 'Melbourne',
    postcode: '3004',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 5718 }],
  },
  {
    id: 'royal-park-gc',
    name: 'Royal Park Golf Course',
    region: 'Metro Melbourne',
    suburb: 'Parkville',
    postcode: '3052',
    accessType: 'Public',
    courses: [{ slug: 'nine', name: '9-Hole Course', holes: 9, par: 35, lengthMetres: 2645 }],
  },
  {
    id: 'the-kew-gc',
    name: 'The Kew Golf Club',
    region: 'Metro Melbourne',
    suburb: 'Kew East',
    postcode: '3102',
    accessType: 'Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6186 }],
  },
  {
    id: 'green-acres-gc',
    name: 'Green Acres Golf Club',
    region: 'Metro Melbourne',
    suburb: 'Kew East',
    postcode: '3102',
    accessType: 'Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 71, lengthMetres: 5980 }],
  },
  {
    id: 'latrobe-gc',
    name: 'Latrobe Golf Club',
    region: 'Metro Melbourne',
    suburb: 'Alphington',
    postcode: '3078',
    accessType: 'Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6044 }],
  },
  {
    id: 'riversdale-gc',
    name: 'Riversdale Golf Club',
    region: 'Metro Melbourne',
    suburb: 'Mount Waverley',
    postcode: '3149',
    accessType: 'Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6250 }],
  },
  {
    id: 'box-hill-gc',
    name: 'Box Hill Golf Club',
    region: 'Metro Melbourne',
    suburb: 'Box Hill South',
    postcode: '3128',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 70, lengthMetres: 5640 }],
  },
  {
    id: 'heidelberg-gc',
    name: 'Heidelberg Golf Club',
    region: 'Metro Melbourne',
    suburb: 'Lower Plenty',
    postcode: '3093',
    accessType: 'Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6088 }],
  },
  {
    id: 'the-rosanna-gc',
    name: 'The Rosanna Golf Club',
    region: 'Metro Melbourne',
    suburb: 'Lower Plenty',
    postcode: '3093',
    accessType: 'Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6072 }],
  },
  {
    id: 'northern-gc',
    name: 'Northern Golf Club',
    region: 'Metro Melbourne',
    suburb: 'Glenroy',
    postcode: '3046',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6095 }],
  },
  {
    id: 'kooringal-gc',
    name: 'Kooringal Golf Club',
    region: 'Metro Melbourne',
    suburb: 'Altona',
    postcode: '3018',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 71, lengthMetres: 6062 }],
  },
  {
    id: 'sanctuary-lakes-club',
    name: 'Sanctuary Lakes Club',
    region: 'Metro Melbourne',
    suburb: 'Sanctuary Lakes',
    postcode: '3030',
    accessType: 'Semi-Private',
    courses: [{ slug: 'championship', name: 'Greg Norman Championship Course', holes: 18, par: 72, lengthMetres: 6435 }],
  },
  {
    id: 'werribee-park-gc',
    name: 'Werribee Park Golf Club',
    region: 'Metro Melbourne',
    suburb: 'Werribee South',
    postcode: '3030',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6145 }],
  },
  {
    id: 'malvern-valley-gc',
    name: 'Malvern Valley Public Golf Course',
    region: 'Metro Melbourne',
    suburb: 'Malvern East',
    postcode: '3145',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Public Course', holes: 18, par: 66, lengthMetres: 4840 }],
  },
  {
    id: 'glen-waverley-gc',
    name: 'Glen Waverley Golf Course',
    region: 'Metro Melbourne',
    suburb: 'Wheelers Hill',
    postcode: '3150',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Public Course', holes: 18, par: 71, lengthMetres: 5625 }],
  },
  {
    id: 'morack-public-gc',
    name: 'Morack Public Golf Course',
    region: 'Metro Melbourne',
    suburb: 'Vermont South',
    postcode: '3133',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Public Course', holes: 18, par: 72, lengthMetres: 5830 }],
  },
  {
    id: 'ivanhoe-public-gc',
    name: 'Ivanhoe Public Golf Course',
    region: 'Metro Melbourne',
    suburb: 'Ivanhoe',
    postcode: '3079',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Public Course', holes: 18, par: 68, lengthMetres: 5112 }],
  },
  {
    id: 'bundoora-park-gc',
    name: 'Bundoora Park Public Golf Course',
    region: 'Metro Melbourne',
    suburb: 'Bundoora',
    postcode: '3083',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Public Course', holes: 18, par: 71, lengthMetres: 5720 }],
  },
  {
    id: 'yarrambat-park-gc',
    name: 'Yarrambat Park Golf Course',
    region: 'Metro Melbourne',
    suburb: 'Yarrambat',
    postcode: '3091',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Public Course', holes: 18, par: 72, lengthMetres: 6015 }],
  },
  {
    id: 'gardiners-run-gc',
    name: 'Gardiners Run Golf Course',
    region: 'Metro Melbourne',
    suburb: 'Lilydale',
    postcode: '3140',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6160 }],
  },
  {
    id: 'cranbourne-gc',
    name: 'Cranbourne Golf Club',
    region: 'Metro Melbourne',
    suburb: 'Cranbourne North',
    postcode: '3977',
    accessType: 'Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6328 }],
  },
  {
    id: 'settlers-run-gcc',
    name: 'Settlers Run Golf & Country Club',
    region: 'Metro Melbourne',
    suburb: 'Botanic Ridge',
    postcode: '3977',
    accessType: 'Semi-Private',
    courses: [{ slug: 'championship', name: 'Championship Course', holes: 18, par: 72, lengthMetres: 6490 }],
  },
  {
    id: 'ranfurlie-gc',
    name: 'Ranfurlie Golf Club',
    region: 'Metro Melbourne',
    suburb: 'Cranbourne West',
    postcode: '3977',
    accessType: 'Semi-Private',
    courses: [{ slug: 'championship', name: '18-Hole Course', holes: 18, par: 71, lengthMetres: 6160 }],
  },

  // =========================================================
  // 3. MORNINGTON PENINSULA (12 clubs)
  // =========================================================
  {
    id: 'the-national-gc',
    name: 'The National Golf Club',
    region: 'Mornington Peninsula',
    suburb: 'Cape Schanck',
    postcode: '3939',
    accessType: 'Private',
    courses: [
      { slug: 'old', name: 'Old Course', holes: 18, par: 72, lengthMetres: 6385 },
      { slug: 'moonah', name: 'Moonah Course', holes: 18, par: 72, lengthMetres: 6410 },
      { slug: 'gunnamatta', name: 'Gunnamatta Course', holes: 18, par: 72, lengthMetres: 6250 },
      { slug: 'long-island', name: 'Long Island Course', holes: 18, par: 72, lengthMetres: 6065 },
    ],
  },
  {
    id: 'moonah-links',
    name: 'Moonah Links',
    region: 'Mornington Peninsula',
    suburb: 'Fingal',
    postcode: '3939',
    accessType: 'Public',
    courses: [
      { slug: 'open', name: 'Open Course', holes: 18, par: 72, lengthMetres: 6783 },
      { slug: 'legends', name: 'Legends Course', holes: 18, par: 72, lengthMetres: 6315 },
    ],
  },
  {
    id: 'st-andrews-beach-gc',
    name: 'St Andrews Beach Golf Course',
    region: 'Mornington Peninsula',
    suburb: 'Fingal',
    postcode: '3939',
    accessType: 'Public',
    courses: [{ slug: 'championship', name: 'Tom Doak Championship Course', holes: 18, par: 70, lengthMetres: 6145 }],
  },
  {
    id: 'the-dunes-golf-links',
    name: 'The Dunes Golf Links',
    region: 'Mornington Peninsula',
    suburb: 'Rye',
    postcode: '3941',
    accessType: 'Public',
    courses: [
      { slug: 'championship', name: 'Championship Course', holes: 18, par: 72, lengthMetres: 6425 },
      { slug: 'the-cups', name: 'The Cups 9-Hole', holes: 9, par: 35, lengthMetres: 2860 },
    ],
  },
  {
    id: 'portsea-gc',
    name: 'Portsea Golf Club',
    region: 'Mornington Peninsula',
    suburb: 'Portsea',
    postcode: '3944',
    accessType: 'Semi-Private',
    reciprocalClubIds: ['sandhurst-club', 'barwon-heads-gc'],
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 71, lengthMetres: 5835 }],
  },
  {
    id: 'sorrento-gc',
    name: 'Sorrento Golf Club',
    region: 'Mornington Peninsula',
    suburb: 'Sorrento',
    postcode: '3943',
    accessType: 'Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 70, lengthMetres: 5790 }],
  },
  {
    id: 'flinders-gc',
    name: 'Flinders Golf Club',
    region: 'Mornington Peninsula',
    suburb: 'Flinders',
    postcode: '3929',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Clifftop Course', holes: 18, par: 69, lengthMetres: 5390 }],
  },
  {
    id: 'rosebud-cc',
    name: 'Rosebud Country Club',
    region: 'Mornington Peninsula',
    suburb: 'Rosebud',
    postcode: '3939',
    accessType: 'Semi-Private',
    courses: [
      { slug: 'north', name: 'North Course', holes: 18, par: 71, lengthMetres: 6224 },
      { slug: 'south', name: 'South Course', holes: 18, par: 72, lengthMetres: 6012 },
    ],
  },
  {
    id: 'eagle-ridge-gc',
    name: 'Eagle Ridge Golf Course',
    region: 'Mornington Peninsula',
    suburb: 'Boneo',
    postcode: '3939',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6155 }],
  },
  {
    id: 'mornington-gc',
    name: 'Mornington Golf Club',
    region: 'Mornington Peninsula',
    suburb: 'Mornington',
    postcode: '3931',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6080 }],
  },
  {
    id: 'mount-martha-public-gc',
    name: 'Mount Martha Public Golf Course',
    region: 'Mornington Peninsula',
    suburb: 'Mount Martha',
    postcode: '3934',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Public Course', holes: 18, par: 70, lengthMetres: 5365 }],
  },
  {
    id: 'devilbend-gc',
    name: 'Devilbend Golf Club',
    region: 'Mornington Peninsula',
    suburb: 'Moorooduc',
    postcode: '3933',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6025 }],
  },

  // =========================================================
  // 4. BELLARINE & SURF COAST (10 clubs)
  // =========================================================
  {
    id: 'barwon-heads-gc',
    name: 'Barwon Heads Golf Club',
    region: 'Bellarine & Surf Coast',
    suburb: 'Barwon Heads',
    postcode: '3227',
    accessType: 'Private',
    reciprocalClubIds: ['sandhurst-club', 'portsea-gc', 'ballarat-gc'],
    courses: [{ slug: 'championship', name: '18-Hole Links Course', holes: 18, par: 70, lengthMetres: 5845 }],
  },
  {
    id: '13th-beach-golf-links',
    name: '13th Beach Golf Links',
    region: 'Bellarine & Surf Coast',
    suburb: 'Barwon Heads',
    postcode: '3227',
    accessType: 'Public',
    reciprocalClubIds: ['sandhurst-club', 'sandy-golf-links', 'black-bull-gc'],
    courses: [
      { slug: 'beach', name: 'Beach Course', holes: 18, par: 72, lengthMetres: 6260 },
      { slug: 'creek', name: 'Creek Course', holes: 18, par: 72, lengthMetres: 6415 },
    ],
  },
  {
    id: 'lonsdale-links',
    name: 'Lonsdale Links',
    region: 'Bellarine & Surf Coast',
    suburb: 'Point Lonsdale',
    postcode: '3225',
    accessType: 'Semi-Private',
    courses: [{ slug: 'links', name: '18-Hole Links Course', holes: 18, par: 70, lengthMetres: 5765 }],
  },
  {
    id: 'curlewis-gc',
    name: 'Curlewis Golf Club',
    region: 'Bellarine & Surf Coast',
    suburb: 'Curlewis',
    postcode: '3222',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6180 }],
  },
  {
    id: 'racv-torquay-gc',
    name: 'RACV Torquay Golf Club',
    region: 'Bellarine & Surf Coast',
    suburb: 'Torquay',
    postcode: '3228',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 71, lengthMetres: 6045 }],
  },
  {
    id: 'the-sands-torquay',
    name: 'The Sands Torquay',
    region: 'Bellarine & Surf Coast',
    suburb: 'Torquay',
    postcode: '3228',
    accessType: 'Semi-Private',
    courses: [{ slug: 'championship', name: 'Championship Links Course', holes: 18, par: 72, lengthMetres: 6240 }],
  },
  {
    id: 'anglesea-gc',
    name: 'Anglesea Golf Club',
    region: 'Bellarine & Surf Coast',
    suburb: 'Anglesea',
    postcode: '3230',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 73, lengthMetres: 5985 }],
  },
  {
    id: 'geelong-gc',
    name: 'Geelong Golf Club',
    region: 'Bellarine & Surf Coast',
    suburb: 'North Geelong',
    postcode: '3215',
    accessType: 'Public',
    courses: [{ slug: 'nine', name: '9-Hole Course', holes: 9, par: 35, lengthMetres: 2890 }],
  },
  {
    id: 'portarlington-gc',
    name: 'Portarlington Golf Club',
    region: 'Bellarine & Surf Coast',
    suburb: 'Portarlington',
    postcode: '3223',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6070 }],
  },
  {
    id: 'clifton-springs-gc',
    name: 'Clifton Springs Golf Club',
    region: 'Bellarine & Surf Coast',
    suburb: 'Clifton Springs',
    postcode: '3222',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 71, lengthMetres: 5940 }],
  },

  // =========================================================
  // 5. YARRA VALLEY & DANDENONGS (6 clubs)
  // =========================================================
  {
    id: 'the-eastern-gc',
    name: 'The Eastern Golf Club',
    region: 'Yarra Valley & Dandenongs',
    suburb: 'Yering',
    postcode: '3770',
    accessType: 'Private',
    courses: [
      { slug: 'north-south', name: 'North/South Course', holes: 18, par: 72, lengthMetres: 6390 },
      { slug: 'east-west', name: 'East/West Course', holes: 18, par: 72, lengthMetres: 6310 },
      { slug: 'shark-waters', name: 'Shark Waters 9-Hole', holes: 9, par: 27, lengthMetres: 1320 },
    ],
  },
  {
    id: 'the-heritage-gcc',
    name: 'The Heritage Golf & Country Club',
    region: 'Yarra Valley & Dandenongs',
    suburb: 'Chirnside Park',
    postcode: '3116',
    accessType: 'Semi-Private',
    courses: [
      { slug: 'st-john', name: 'St John Course', holes: 18, par: 72, lengthMetres: 6415 },
      { slug: 'henley', name: 'Henley Course', holes: 18, par: 72, lengthMetres: 6360 },
    ],
  },
  {
    id: 'yering-meadows-gc',
    name: 'Yering Meadows Golf Club',
    region: 'Yarra Valley & Dandenongs',
    suburb: 'Yering',
    postcode: '3770',
    accessType: 'Semi-Private',
    courses: [
      { slug: 'homestead-nursery', name: 'Homestead/Nursery Course', holes: 18, par: 72, lengthMetres: 6180 },
      { slug: 'valley-nine', name: 'Valley Nine', holes: 9, par: 36, lengthMetres: 3040 },
    ],
  },
  {
    id: 'racv-healesville-cc',
    name: 'RACV Healesville Country Club',
    region: 'Yarra Valley & Dandenongs',
    suburb: 'Healesville',
    postcode: '3777',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Resort Course', holes: 18, par: 70, lengthMetres: 5640 }],
  },
  {
    id: 'eastwood-gc',
    name: 'Eastwood Golf Club',
    region: 'Yarra Valley & Dandenongs',
    suburb: 'Kilsyth',
    postcode: '3137',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6085 }],
  },
  {
    id: 'berwick-montuna-gc',
    name: 'Berwick Montuna Golf Club',
    region: 'Yarra Valley & Dandenongs',
    suburb: 'Guys Hill',
    postcode: '3807',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 70, lengthMetres: 5495 }],
  },

  // =========================================================
  // 6. GIPPSLAND (7 clubs)
  // =========================================================
  {
    id: 'leongatha-gc',
    name: 'Leongatha Golf Club',
    region: 'Gippsland',
    suburb: 'Leongatha South',
    postcode: '3953',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 71, lengthMetres: 5915 }],
  },
  {
    id: 'warragul-cc',
    name: 'Warragul Country Club',
    region: 'Gippsland',
    suburb: 'Warragul',
    postcode: '3820',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 5990 }],
  },
  {
    id: 'traralgon-gc',
    name: 'Traralgon Golf Club',
    region: 'Gippsland',
    suburb: 'Traralgon',
    postcode: '3844',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6075 }],
  },
  {
    id: 'sale-gc',
    name: 'Sale Golf Club',
    region: 'Gippsland',
    suburb: 'Longford',
    postcode: '3851',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6160 }],
  },
  {
    id: 'bairnsdale-gc',
    name: 'Bairnsdale Golf Club',
    region: 'Gippsland',
    suburb: 'Eagle Point',
    postcode: '3878',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6145 }],
  },
  {
    id: 'lakes-entrance-gc',
    name: 'Lakes Entrance Golf Club',
    region: 'Gippsland',
    suburb: 'Lakes Entrance',
    postcode: '3909',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Coastal Course', holes: 18, par: 72, lengthMetres: 6088 }],
  },
  {
    id: 'phillip-island-gc',
    name: 'Phillip Island Golf Club',
    region: 'Gippsland',
    suburb: 'Cowes',
    postcode: '3922',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 5980 }],
  },

  // =========================================================
  // 7. CENTRAL VICTORIA & MURRAY (14 clubs)
  // =========================================================
  {
    id: 'bendigo-gc',
    name: 'Bendigo Golf Club',
    region: 'Central Victoria & Murray',
    suburb: 'Epsom',
    postcode: '3551',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6132 }],
  },
  {
    id: 'neangar-park-gc',
    name: 'Neangar Park Golf Club',
    region: 'Central Victoria & Murray',
    suburb: 'Eaglehawk',
    postcode: '3556',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6025 }],
  },
  {
    id: 'belvoir-park-gc',
    name: 'Belvoir Park Golf Club',
    region: 'Central Victoria & Murray',
    suburb: 'Big Hill',
    postcode: '3555',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6060 }],
  },
  {
    id: 'gisborne-gc',
    name: 'Gisborne Golf Club',
    region: 'Central Victoria & Murray',
    suburb: 'Gisborne',
    postcode: '3437',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6028 }],
  },
  {
    id: 'kyneton-gc',
    name: 'Kyneton Golf Club',
    region: 'Central Victoria & Murray',
    suburb: 'Kyneton',
    postcode: '3444',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 5895 }],
  },
  {
    id: 'castlemaine-gc',
    name: 'Castlemaine Golf Club',
    region: 'Central Victoria & Murray',
    suburb: 'Muckleford',
    postcode: '3451',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 5910 }],
  },
  {
    id: 'shepparton-gc',
    name: 'Shepparton Golf Club',
    region: 'Central Victoria & Murray',
    suburb: 'Shepparton',
    postcode: '3630',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6220 }],
  },
  {
    id: 'rich-river-gc',
    name: 'Rich River Golf Club',
    region: 'Central Victoria & Murray',
    suburb: 'Moama / Echuca',
    postcode: '3564',
    accessType: 'Public',
    courses: [
      { slug: 'east', name: 'East Course', holes: 18, par: 72, lengthMetres: 6295 },
      { slug: 'west', name: 'West Course', holes: 18, par: 72, lengthMetres: 6210 },
    ],
  },
  {
    id: 'black-bull-gc',
    name: 'Black Bull Golf Club',
    region: 'Central Victoria & Murray',
    suburb: 'Yarrawonga',
    postcode: '3730',
    accessType: 'Public',
    reciprocalClubIds: ['sandhurst-club', '13th-beach-golf-links'],
    courses: [{ slug: 'championship', name: 'Championship Course', holes: 18, par: 72, lengthMetres: 6415 }],
  },
  {
    id: 'yarrawonga-mulwala-gcr',
    name: 'Yarrawonga Mulwala Golf Club Resort',
    region: 'Central Victoria & Murray',
    suburb: 'Yarrawonga / Mulwala',
    postcode: '3730',
    accessType: 'Public',
    courses: [
      { slug: 'lake', name: 'Lake Course', holes: 18, par: 72, lengthMetres: 6280 },
      { slug: 'murray', name: 'Murray Course', holes: 18, par: 72, lengthMetres: 6165 },
      { slug: 'executive', name: 'Executive 9-Hole', holes: 9, par: 33, lengthMetres: 2150 },
    ],
  },
  {
    id: 'murray-downs-gcc',
    name: 'Murray Downs Golf & Country Club',
    region: 'Central Victoria & Murray',
    suburb: 'Swan Hill',
    postcode: '3585',
    accessType: 'Public',
    courses: [{ slug: 'championship', name: 'Championship Course', holes: 18, par: 72, lengthMetres: 6368 }],
  },
  {
    id: 'howlong-golf-resort',
    name: 'Howlong Golf Resort',
    region: 'Central Victoria & Murray',
    suburb: 'Howlong / Murray',
    postcode: '3685',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6120 }],
  },
  {
    id: 'wangaratta-gc',
    name: 'Wangaratta Golf Club',
    region: 'Central Victoria & Murray',
    suburb: 'Waldara',
    postcode: '3678',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 71, lengthMetres: 5890 }],
  },
  {
    id: 'bright-country-gc',
    name: 'Bright Country Golf Club',
    region: 'Central Victoria & Murray',
    suburb: 'Bright',
    postcode: '3741',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Alpine Course', holes: 18, par: 72, lengthMetres: 5975 }],
  },

  // =========================================================
  // 8. WESTERN & GRAMPIANS (8 clubs)
  // =========================================================
  {
    id: 'ballarat-gc',
    name: 'Ballarat Golf Club',
    region: 'Western & Grampians',
    suburb: 'Alfredton',
    postcode: '3350',
    accessType: 'Semi-Private',
    reciprocalClubIds: ['sandhurst-club', 'barwon-heads-gc'],
    courses: [{ slug: 'championship', name: 'Thomson Perrett Championship Course', holes: 18, par: 72, lengthMetres: 6310 }],
  },
  {
    id: 'midlands-gc',
    name: 'Midlands Golf Club',
    region: 'Western & Grampians',
    suburb: 'Invermay Park',
    postcode: '3350',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6045 }],
  },
  {
    id: 'buninyong-gc',
    name: 'Buninyong Golf Club',
    region: 'Western & Grampians',
    suburb: 'Buninyong',
    postcode: '3357',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6012 }],
  },
  {
    id: 'racv-goldfields-resort',
    name: 'RACV Goldfields Resort',
    region: 'Western & Grampians',
    suburb: 'Creswick',
    postcode: '3363',
    accessType: 'Public',
    courses: [{ slug: 'main', name: '18-Hole Forest Course', holes: 18, par: 72, lengthMetres: 6188 }],
  },
  {
    id: 'warrnambool-gc',
    name: 'Warrnambool Golf Club',
    region: 'Western & Grampians',
    suburb: 'Warrnambool',
    postcode: '3280',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Coastal Course', holes: 18, par: 72, lengthMetres: 6145 }],
  },
  {
    id: 'port-fairy-golf-links',
    name: 'Port Fairy Golf Links',
    region: 'Western & Grampians',
    suburb: 'Port Fairy',
    postcode: '3284',
    accessType: 'Public',
    courses: [{ slug: 'links', name: '18-Hole Links Course', holes: 18, par: 72, lengthMetres: 6122 }],
  },
  {
    id: 'horsham-gc',
    name: 'Horsham Golf Club',
    region: 'Western & Grampians',
    suburb: 'Haven',
    postcode: '3401',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Sandbelt-Style Course', holes: 18, par: 72, lengthMetres: 6180 }],
  },
  {
    id: 'hamilton-gc',
    name: 'Hamilton Golf Club',
    region: 'Western & Grampians',
    suburb: 'Hamilton',
    postcode: '3300',
    accessType: 'Semi-Private',
    courses: [{ slug: 'main', name: '18-Hole Course', holes: 18, par: 72, lengthMetres: 6045 }],
  },
];

export const SEEDED_VICTORIAN_CLUBS: Club[] = RAW_CLUBS.map(makeClub);

export function findClubById(clubs: Club[], clubId?: string): Club | undefined {
  if (!clubId) return undefined;
  return clubs.find((c) => c.id === clubId);
}

export function findCourseById(
  clubs: Club[],
  courseId?: string
): { club: Club; course: Course } | undefined {
  if (!courseId) return undefined;
  for (const club of clubs) {
    const course = club.courses.find((c) => c.id === courseId);
    if (course) return { club, course };
  }
  return undefined;
}

export function formatCourseFullName(clubs: Club[], courseId?: string): string {
  const found = findCourseById(clubs, courseId);
  if (!found) return 'Unknown Course';
  if (found.club.courses.length === 1) return found.club.name;
  return `${found.club.name} — ${found.course.name}`;
}
