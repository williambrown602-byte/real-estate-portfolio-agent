export type PropertyStrategy = 'BTL' | 'HMO' | 'SA' | 'Other';

export type SourceType = 'RSS' | 'API' | 'Email' | 'PDF' | 'Other';

export type Category =
  | 'rates_finance'
  | 'regulation_tax'
  | 'planning_development'
  | 'infrastructure_transport'
  | 'local_economy_jobs'
  | 'environment_risk'
  | 'crime_safety'
  | 'market_rents_prices'
  | 'other';

export type Confidence = 'high' | 'medium' | 'low';

export type Status = 'new' | 'triaged' | 'dismissed' | 'actioned';

export type NotificationType = 'alert' | 'digest_daily' | 'digest_weekly';

export interface Property {
  id: string;
  nickname: string;
  postcode?: string;
  town?: string;
  county?: string;
  strategy?: PropertyStrategy;
  tenant_name?: string;
  tenant_type?: string;
  notes?: string;
  lender?: string;
  mortgage_type?: string;
  renewal_date?: string;
  created_at: string;
  updated_at: string;
}

export interface Source {
  id: string;
  name: string;
  type: SourceType;
  url?: string;
  enabled: boolean;
  config?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface RawItem {
  id: string;
  source_id: string;
  url: string;
  title: string;
  snippet?: string;
  published_at?: string;
  fetched_at: string;
  hash: string;
  raw_data?: Record<string, any>;
}

export interface CanonicalItem {
  id: string;
  raw_item_id: string;
  canonical_url: string;
  title: string;
  published_at: string;
  source_name: string;
  duplicate_of?: string;
  created_at: string;
}

export interface Enrichment {
  id: string;
  canonical_item_id: string;
  category: Category;
  entities_json: Record<string, any>;
  locations_json: string[];
  summary: string;
  why_it_matters: string;
  suggested_action?: string;
  confidence: Confidence;
  created_at: string;
}

export interface Score {
  id: string;
  canonical_item_id: string;
  relevance_score: number;
  impact_score: number;
  urgency_score: number;
  matched_property_ids: string[];
  match_reasons: string[];
  created_at: string;
}

export interface StatusRecord {
  id: string;
  canonical_item_id: string;
  status: Status;
  notes?: string;
  updated_at: string;
  updated_by?: string;
}

export interface Notification {
  id: string;
  canonical_item_id: string;
  type: NotificationType;
  sent_at: string;
  channel: string;
  recipient_email?: string;
  subject?: string;
  body_text?: string;
  metadata?: Record<string, any>;
}
