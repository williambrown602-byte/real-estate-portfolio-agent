/**
 * Pre-filters content to determine if it's relevant to commercial real estate portfolio management
 * This saves AI costs and reduces noise by filtering before OpenAI enrichment
 */

/**
 * Comprehensive keyword lists for commercial real estate relevance
 */
const RELEVANCE_KEYWORDS = {
  // Core property terms
  property: [
    'property', 'properties', 'real estate', 'commercial property',
    'retail unit', 'office space', 'warehouse', 'industrial unit',
    'shopping centre', 'retail park', 'business park', 'logistics',
    'distribution centre', 'mixed-use', 'high street', 'premises',
    'building', 'estate', 'portfolio', 'asset', 'freehold', 'leasehold',
  ],

  // Planning & development (CRITICAL - affects property values)
  planning: [
    'planning permission', 'planning application', 'planning approval',
    'development plan', 'local plan', 'planning committee', 'planning consent',
    'change of use', 'permitted development', 'planning appeal',
    'outline permission', 'full planning', 'planning policy',
    'zoning', 'regeneration', 'redevelopment', 'demolition',
    'construction', 'building permit', 'planning enforcement',
  ],

  // Financial/taxation (affects cash flow & valuations)
  financial: [
    'business rates', 'rates relief', 'rates revaluation', 'rateable value',
    'council tax', 'stamp duty', 'property tax', 'capital gains',
    'vat', 'service charge', 'rent review', 'lease renewal',
    'rental income', 'yield', 'valuation', 'appraisal',
    'mortgage', 'refinance', 'interest rate', 'loan',
  ],

  // Regulatory & legal (compliance requirements)
  regulatory: [
    'building regulations', 'fire safety', 'health and safety',
    'epc', 'energy performance', 'mees', 'minimum energy efficiency',
    'asbestos', 'legionella', 'compliance', 'regulation',
    'licensing', 'lease', 'tenancy', 'landlord', 'tenant',
    'eviction', 'forfeiture', 'dilapidations', 'rent arrears',
    'service charge dispute', 'lease extension',
  ],

  // Infrastructure (affects accessibility & value)
  infrastructure: [
    'transport', 'railway', 'station', 'motorway', 'road',
    'hs2', 'crossrail', 'elizabeth line', 'metro', 'tram',
    'bus route', 'parking', 'car park', 'access', 'junction',
    'cycle lane', 'pedestrian', 'infrastructure project',
    'broadband', 'utilities', 'water supply', 'drainage',
  ],

  // Economic indicators (market conditions)
  economic: [
    'retail sales', 'consumer spending', 'footfall', 'vacancy rate',
    'unemployment', 'employment', 'jobs', 'business closure',
    'business opening', 'insolvency', 'administration', 'bankruptcy',
    'recession', 'inflation', 'interest rate', 'gdp', 'economic growth',
    'retail sector', 'industrial sector', 'office sector',
  ],

  // Environmental/risk factors
  environmental: [
    'flood risk', 'flooding', 'flood zone', 'contamination',
    'pollution', 'air quality', 'noise pollution', 'environmental risk',
    'climate change', 'net zero', 'carbon emissions', 'sustainability',
    'green building', 'breeam', 'well certified',
  ],

  // Crime & safety (affects tenant desirability)
  crime: [
    'crime rate', 'crime statistics', 'antisocial behaviour',
    'burglary', 'theft', 'vandalism', 'security', 'police',
    'cctv', 'safety', 'disorder', 'gang', 'drug dealing',
    'shoplifting', 'retail crime', 'violence', 'assault',
  ],

  // Local area developments (affects foot traffic & desirability)
  localDevelopment: [
    'new development', 'shopping centre', 'retail development',
    'competitor', 'competition', 'new store opening', 'anchor tenant',
    'mall opening', 'outlet', 'leisure centre', 'cinema',
    'restaurant opening', 'nightclub', 'entertainment venue',
    'residential development', 'housing development', 'apartment block',
    'student accommodation', 'office development',
  ],

  // Utilities & services (operational risks)
  utilities: [
    'water supply', 'water main', 'sewage', 'drainage problem',
    'power cut', 'electricity supply', 'gas supply',
    'broadband', 'internet', 'telecoms', 'phone line',
    'waste collection', 'bin collection', 'recycling',
  ],

  // Public services (affects area quality)
  publicServices: [
    'school', 'school rating', 'ofsted', 'education',
    'hospital', 'nhs', 'gp surgery', 'health service',
    'library', 'community centre', 'park', 'green space',
    'police station', 'fire station',
  ],

  // Market activity
  market: [
    'rent increase', 'rent decrease', 'rent freeze', 'rental market',
    'property market', 'market value', 'sale price', 'transaction',
    'investment', 'investor', 'landlord', 'tenant demand',
    'occupancy rate', 'void period', 'letting', 'lease',
  ],

  // Specific tenant/sector risks
  tenants: [
    'retailer', 'retailer collapse', 'store closure', 'cvs', 'cva',
    'company voluntary arrangement', 'rent concession',
    'tenant insolvency', 'lease surrender', 'break clause',
    'assignment', 'subletting', 'guarantor',
    'going into administration', 'profit warning', 'like-for-like sales',
    'store portfolio', 'restructuring', 'creditors', 'debt',
    // Specific retailers/tenants (examples - add your actual tenants)
    'costa', 'costa coffee', 'greggs', 'pret', 'tesco', 'sainsbury',
    'asda', 'waitrose', 'amazon', 'b&q', 'homebase', 'wickes',
    'currys', 'argos', 'next', 'primark', 'sports direct', 'jd sports',
    'boots', 'superdrug', 'wilko', 'poundland', 'b&m',
    'gym group', 'pure gym', 'nuffield health', 'david lloyd',
    'hotel chain', 'travelodge', 'premier inn', 'holiday inn',
    'pub chain', 'wetherspoon', "greene king", 'marston's',
  ],

  // Government/council actions
  government: [
    'council', 'local authority', 'government', 'legislation',
    'law change', 'policy', 'strategy', 'town centre',
    'borough', 'district', 'city council', 'county council',
    'mayor', 'cabinet', 'committee decision',
  ],
};

/**
 * Location-specific indicators (if article mentions specific places, it's more relevant)
 */
const LOCATION_INDICATORS = [
  // UK regions
  'manchester', 'birmingham', 'leeds', 'liverpool', 'bristol',
  'newcastle', 'nottingham', 'sheffield', 'cardiff', 'edinburgh',
  'glasgow', 'london', 'leicester', 'coventry', 'bradford',

  // Generic location terms
  'postcode', 'town centre', 'city centre', 'high street',
  'district', 'borough', 'county', 'region', 'area',
];

/**
 * Exclusion keywords (definitely NOT relevant)
 */
const EXCLUSION_KEYWORDS = [
  // Completely unrelated sectors
  'cryptocurrency', 'bitcoin', 'nft', 'blockchain',
  'gaming', 'esports', 'console', 'playstation', 'xbox',
  'celebrity', 'entertainment', 'movie', 'film', 'music',
  'sports', 'football', 'cricket', 'rugby',
  'fashion', 'beauty', 'cosmetics',

  // Tech products (unless property-related)
  'iphone', 'ipad', 'android', 'samsung', 'google pixel',
  'ai model', 'chatbot', 'grok', 'chatgpt',

  // Foreign news (unless UK impact)
  'trump', 'biden', 'white house', 'washington dc',
  'beijing', 'china trade', 'russia', 'ukraine',

  // Non-property crime
  'murder', 'assault', 'fraud' // unless connected to property
];

/**
 * Check if content is relevant to commercial real estate
 */
export function isRelevantToRealEstate(title: string, snippet: string): {
  isRelevant: boolean;
  score: number;
  matchedCategories: string[];
  reason: string;
} {
  const content = `${title} ${snippet}`.toLowerCase();

  // Quick exclusion check
  for (const keyword of EXCLUSION_KEYWORDS) {
    if (content.includes(keyword.toLowerCase())) {
      // Exception: if it also contains property keywords, it might still be relevant
      const hasPropertyKeyword = RELEVANCE_KEYWORDS.property.some(k =>
        content.includes(k.toLowerCase())
      );

      if (!hasPropertyKeyword) {
        return {
          isRelevant: false,
          score: 0,
          matchedCategories: [],
          reason: `Excluded: contains '${keyword}'`,
        };
      }
    }
  }

  let score = 0;
  const matchedCategories: string[] = [];
  const matchedKeywords: string[] = [];

  // Score each category
  for (const [category, keywords] of Object.entries(RELEVANCE_KEYWORDS)) {
    let categoryMatches = 0;

    for (const keyword of keywords) {
      if (content.includes(keyword.toLowerCase())) {
        categoryMatches++;
        matchedKeywords.push(keyword);
      }
    }

    if (categoryMatches > 0) {
      matchedCategories.push(category);

      // Weight different categories
      if (category === 'property') {
        score += categoryMatches * 3; // Core property terms are highest priority
      } else if (category === 'planning') {
        score += categoryMatches * 2.5; // Planning is critical
      } else if (category === 'financial' || category === 'regulatory') {
        score += categoryMatches * 2;
      } else {
        score += categoryMatches * 1;
      }
    }
  }

  // Bonus for location mentions
  let hasLocation = false;
  for (const location of LOCATION_INDICATORS) {
    if (content.includes(location.toLowerCase())) {
      hasLocation = true;
      score += 2;
      break;
    }
  }

  // Bonus for government/council sources
  if (content.includes('.gov.uk') || content.includes('council') || content.includes('government')) {
    score += 1;
  }

  // Decision thresholds
  const isRelevant = score >= 3; // Need at least 3 points to be relevant

  let reason = '';
  if (!isRelevant) {
    reason = `Score too low (${score}/3 minimum)`;
  } else {
    reason = `Matched: ${matchedCategories.join(', ')}${hasLocation ? ' + location' : ''}`;
  }

  return {
    isRelevant,
    score,
    matchedCategories,
    reason,
  };
}

/**
 * Check if title alone suggests high relevance (quick filter)
 */
export function isHighPriorityTitle(title: string): boolean {
  const lower = title.toLowerCase();

  const highPriorityPhrases = [
    'planning permission',
    'planning application',
    'business rates',
    'rates relief',
    'commercial property',
    'retail unit',
    'office space',
    'development plan',
    'regeneration',
    'flood risk',
    'fire safety',
    'energy performance',
    'lease renewal',
    'rent review',
    'council approves',
    'council rejects',
    'building regulations',
  ];

  return highPriorityPhrases.some(phrase => lower.includes(phrase));
}
