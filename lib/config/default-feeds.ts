/**
 * Default RSS feeds for UK real estate monitoring
 * Add these via the Settings page or import directly to the database
 */

export const defaultFeeds = [
  {
    name: 'BBC News - Business',
    type: 'RSS' as const,
    url: 'https://feeds.bbci.co.uk/news/business/rss.xml',
    enabled: true,
  },
  {
    name: 'The Guardian - Property',
    type: 'RSS' as const,
    url: 'https://www.theguardian.com/property/rss',
    enabled: true,
  },
  {
    name: 'Property Week',
    type: 'RSS' as const,
    url: 'https://www.propertyweek.com/rss',
    enabled: true,
  },
  {
    name: 'Gov.uk - Planning and Building',
    type: 'RSS' as const,
    url: 'https://www.gov.uk/government/announcements.atom?departments[]=ministry-of-housing-communities-and-local-government',
    enabled: true,
  },
  {
    name: 'Financial Times - Property',
    type: 'RSS' as const,
    url: 'https://www.ft.com/property?format=rss',
    enabled: true,
  },
];
