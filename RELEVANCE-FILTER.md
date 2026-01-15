# Real Estate Relevance Filter

## What Gets Through (Relevant Content)

The filter looks for content that could actually affect your commercial property portfolio. Articles need a **minimum score of 3 points** to pass.

### High Priority Topics (automatically scored higher):

#### 1. **Planning & Development** (Critical - affects property values)
- Planning permission applications/approvals/appeals
- Change of use applications
- Local development plans
- Regeneration schemes
- Demolition/construction permits
- Planning enforcement actions

#### 2. **Financial & Taxation** (Affects cash flow)
- Business rates changes/revaluations/relief
- Stamp duty changes
- Property tax updates
- Rent review mechanisms
- Service charge disputes
- Valuation changes

#### 3. **Regulatory & Legal** (Compliance requirements)
- Building regulations updates
- Fire safety requirements
- EPC/MEES (energy efficiency) changes
- Health & safety regulations
- Licensing changes
- Lease/tenancy law changes
- Dilapidations

#### 4. **Infrastructure** (Affects accessibility & value)
- New transport links (HS2, Crossrail, metro, tram)
- Road improvements/closures
- Station openings
- Parking changes
- Broadband/utilities upgrades

#### 5. **Economic Indicators** (Market conditions)
- Retail sales trends
- Footfall data
- Vacancy rates
- Business insolvencies/closures
- Employment changes
- Sector-specific news (retail/industrial/office)

#### 6. **Environmental & Risk**
- Flood risk zones
- Contamination issues
- Air quality restrictions
- Net zero/sustainability requirements
- Climate change impacts

#### 7. **Crime & Safety** (Tenant desirability)
- Local crime statistics
- Antisocial behaviour trends
- Security issues affecting commercial areas

#### 8. **Market Activity**
- Rent increases/decreases
- Property transactions in your areas
- Tenant demand changes
- Occupancy rates

#### 9. **Tenant/Sector Risks**
- Major retailer collapses
- CVAs (Company Voluntary Arrangements)
- Lease surrenders
- Store closure programs

#### 10. **Government/Council Actions**
- Council decisions affecting town centres
- New legislation
- Policy changes
- Local authority strategies

### Location Bonuses

Articles get **bonus points** if they mention:
- Your specific property locations (Manchester, Birmingham, Bristol, etc.)
- Postcodes, town centres, boroughs, districts
- "High street", "city centre", "business park"

### Authority Bonuses

Content from **official sources** gets extra points:
- .gov.uk domains
- Council announcements
- Government news

## What Gets Filtered Out (Irrelevant)

### Automatically Excluded Topics:
- Cryptocurrency, Bitcoin, NFT, blockchain
- Gaming, esports, console news
- Celebrity & entertainment news
- Sports (football, cricket, rugby)
- Fashion, beauty, cosmetics
- Consumer tech products (iPhone, iPad, etc.)
- AI products (unless property-related)
- Foreign politics (unless UK impact)
- Generic crime (murder, assault) unless property-connected

### Examples of Filtered Content:
❌ "Boeing knew of 737 Max flaw" - Aviation safety, not property-related
❌ "X to stop Grok AI training" - Tech product news
❌ "Serial rail fare evader sentenced" - Generic crime, no property impact
❌ "UK economy grew 0.3%" - Too generic, no property specifics

### Examples of Relevant Content:
✅ "Manchester council approves £50m retail regeneration"
✅ "Business rates relief extended for high street shops"
✅ "New Crossrail station opens in Birmingham"
✅ "Debenhams enters administration affecting 20 stores"
✅ "Flood risk zone expanded in Bristol city centre"
✅ "Planning permission approved for 200-unit warehouse"
✅ "EPC regulations tightened for commercial properties"
✅ "Retail footfall drops 15% in Leeds"

## How Scoring Works

Each keyword match adds points:
- **Core property terms**: 3 points each (property, commercial, retail unit, etc.)
- **Planning keywords**: 2.5 points each
- **Financial/regulatory**: 2 points each
- **Other categories**: 1 point each
- **Location mention**: +2 bonus
- **Government source**: +1 bonus

**Threshold**: Must score ≥3 to be processed

## Benefits

1. **Saves Money**: No OpenAI API calls for irrelevant content
2. **Reduces Noise**: Only see news that matters to your portfolio
3. **Faster Processing**: Skip junk articles immediately
4. **Better Alerts**: Only get notified about real risks/opportunities

## Technical Details

Filter runs during the **deduplication phase** (after RSS ingestion, before AI enrichment).

**Location**: `lib/services/relevance-filter.ts`
**Applied in**: `lib/services/deduplication.ts`

Filtered items are marked with `duplicate_of: 'filtered'` and skipped for AI enrichment.
