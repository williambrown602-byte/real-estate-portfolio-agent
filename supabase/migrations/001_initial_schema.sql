-- Real Estate Portfolio Intelligence Agent - Database Schema

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Properties table (with tenant info support)
CREATE TABLE properties (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nickname VARCHAR(255) NOT NULL,
    postcode VARCHAR(20),
    town VARCHAR(255),
    county VARCHAR(255),
    strategy VARCHAR(50) CHECK (strategy IN ('BTL', 'HMO', 'SA', 'Other')),
    tenant_name VARCHAR(255),
    tenant_type VARCHAR(100),
    notes TEXT,
    lender VARCHAR(255),
    mortgage_type VARCHAR(100),
    renewal_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Sources table (RSS feeds, APIs, etc.)
CREATE TABLE sources (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('RSS', 'API', 'Email', 'PDF', 'Other')),
    url TEXT,
    enabled BOOLEAN DEFAULT TRUE,
    config JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Raw items from sources
CREATE TABLE raw_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_id UUID REFERENCES sources(id) ON DELETE CASCADE,
    url TEXT NOT NULL,
    title TEXT NOT NULL,
    snippet TEXT,
    published_at TIMESTAMP WITH TIME ZONE,
    fetched_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    hash VARCHAR(64) UNIQUE NOT NULL,
    raw_data JSONB
);

CREATE INDEX idx_raw_items_hash ON raw_items(hash);
CREATE INDEX idx_raw_items_source ON raw_items(source_id);
CREATE INDEX idx_raw_items_published ON raw_items(published_at DESC);

-- Canonical items (deduplicated)
CREATE TABLE canonical_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    raw_item_id UUID REFERENCES raw_items(id) ON DELETE CASCADE,
    canonical_url TEXT NOT NULL,
    title TEXT NOT NULL,
    published_at TIMESTAMP WITH TIME ZONE NOT NULL,
    source_name VARCHAR(255) NOT NULL,
    duplicate_of UUID REFERENCES canonical_items(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_canonical_items_duplicate ON canonical_items(duplicate_of);
CREATE INDEX idx_canonical_items_published ON canonical_items(published_at DESC);
CREATE INDEX idx_canonical_items_url ON canonical_items(canonical_url);

-- AI Enrichments
CREATE TABLE enrichments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    canonical_item_id UUID REFERENCES canonical_items(id) ON DELETE CASCADE UNIQUE,
    category VARCHAR(50) NOT NULL CHECK (category IN (
        'rates_finance', 'regulation_tax', 'planning_development', 
        'infrastructure_transport', 'local_economy_jobs', 'environment_risk', 
        'crime_safety', 'market_rents_prices', 'other'
    )),
    entities_json JSONB DEFAULT '{}',
    locations_json JSONB DEFAULT '[]',
    summary TEXT NOT NULL,
    why_it_matters TEXT NOT NULL,
    suggested_action TEXT,
    confidence VARCHAR(20) CHECK (confidence IN ('high', 'medium', 'low')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_enrichments_category ON enrichments(category);
CREATE INDEX idx_enrichments_canonical ON enrichments(canonical_item_id);

-- Scores and matching
CREATE TABLE scores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    canonical_item_id UUID REFERENCES canonical_items(id) ON DELETE CASCADE UNIQUE,
    relevance_score INTEGER CHECK (relevance_score >= 0 AND relevance_score <= 5),
    impact_score INTEGER CHECK (impact_score >= 0 AND impact_score <= 5),
    urgency_score INTEGER CHECK (urgency_score >= 0 AND urgency_score <= 5),
    matched_property_ids JSONB DEFAULT '[]',
    match_reasons JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_scores_impact ON scores(impact_score DESC);
CREATE INDEX idx_scores_relevance ON scores(relevance_score DESC);
CREATE INDEX idx_scores_urgency ON scores(urgency_score DESC);
CREATE INDEX idx_scores_canonical ON scores(canonical_item_id);

-- Status tracking
CREATE TABLE statuses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    canonical_item_id UUID REFERENCES canonical_items(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL CHECK (status IN ('new', 'triaged', 'dismissed', 'actioned')),
    notes TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_by UUID,
    UNIQUE(canonical_item_id)
);

CREATE INDEX idx_statuses_status ON statuses(status);
CREATE INDEX idx_statuses_canonical ON statuses(canonical_item_id);

-- Notifications sent
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    canonical_item_id UUID REFERENCES canonical_items(id) ON DELETE CASCADE,
    type VARCHAR(20) NOT NULL CHECK (type IN ('alert', 'digest_daily', 'digest_weekly')),
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    channel VARCHAR(50) DEFAULT 'email',
    recipient_email VARCHAR(255),
    subject TEXT,
    body_text TEXT,
    metadata JSONB DEFAULT '{}'
);

CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_sent ON notifications(sent_at DESC);
CREATE INDEX idx_notifications_canonical ON notifications(canonical_item_id);

-- Watchlist keywords for matching
CREATE TABLE watchlist_keywords (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    keyword VARCHAR(255) NOT NULL,
    category VARCHAR(50),
    priority INTEGER DEFAULT 1,
    enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User settings/preferences
CREATE TABLE user_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID,
    alert_threshold_impact INTEGER DEFAULT 4,
    alert_threshold_relevance INTEGER DEFAULT 3,
    alert_threshold_urgency INTEGER DEFAULT 4,
    digest_schedule VARCHAR(20) DEFAULT 'daily',
    email_notifications_enabled BOOLEAN DEFAULT TRUE,
    email_address VARCHAR(255),
    preferences JSONB DEFAULT '{}',
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id)
);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_properties_updated_at BEFORE UPDATE ON properties
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sources_updated_at BEFORE UPDATE ON sources
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_settings_updated_at BEFORE UPDATE ON user_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
