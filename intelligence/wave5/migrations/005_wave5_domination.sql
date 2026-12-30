PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;
BEGIN IMMEDIATE;
CREATE TABLE IF NOT EXISTS policy_moratoriums (
 id TEXT PRIMARY KEY NOT NULL,state_code TEXT NOT NULL CHECK(length(state_code)=2),state_name TEXT NOT NULL,
 county_or_city TEXT,lat REAL NOT NULL,lon REAL NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('ACTIVE_HALT','TAX_FREEZE','CONDITIONAL_RULE','LOCAL_BALLOT','OPEN','PROPOSED','REVIEW')),
 mw_threshold_trigger REAL CHECK(mw_threshold_trigger>0),effective_date TEXT,expiration_date TEXT,
 bill_or_order_ref TEXT NOT NULL,nda_prohibited INTEGER CHECK(nda_prohibited IN(0,1)),
 water_disclosure_req INTEGER CHECK(water_disclosure_req IN(0,1)),
 full_cost_allocation_req INTEGER CHECK(full_cost_allocation_req IN(0,1)),
 source_url TEXT NOT NULL CHECK(source_url LIKE 'https://%'),public_summary TEXT NOT NULL,
 engineer_summary TEXT NOT NULL, updated_utc TEXT NOT NULL,
 CHECK(expiration_date IS NULL OR effective_date IS NULL OR effective_date<=expiration_date)
);
CREATE INDEX IF NOT EXISTS policy5_state ON policy_moratoriums(state_code,status);
CREATE TABLE IF NOT EXISTS power_generation_nodes (
 id TEXT PRIMARY KEY NOT NULL,name TEXT NOT NULL,asset_type TEXT NOT NULL
 CHECK(asset_type IN('NUCLEAR_EXISTING','NUCLEAR_RESTART','SMR_CORRIDOR','BTM_GAS','CURTAILMENT_ZONE')),
 capacity_mw REAL CHECK(capacity_mw>0),lat REAL NOT NULL CHECK(lat BETWEEN -90 AND 90),
 lon REAL NOT NULL CHECK(lon BETWEEN -180 AND 180),state_code TEXT NOT NULL,
 iso_rto TEXT,operator TEXT, partner_or_offtaker TEXT,status TEXT NOT NULL,
 target_year INTEGER,source_url TEXT NOT NULL CHECK(source_url LIKE 'https://%'),location_basis TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS power5_state ON power_generation_nodes(state_code,asset_type);
CREATE TABLE IF NOT EXISTS grid_lmp_snapshots (
 id INTEGER PRIMARY KEY,iso_rto TEXT NOT NULL,pricing_hub TEXT NOT NULL,lmp_usd_mwh REAL NOT NULL,
 energy_usd_mwh REAL,congestion_usd_mwh REAL,loss_usd_mwh REAL,
 source_name TEXT NOT NULL,source_url TEXT NOT NULL,as_of_utc TEXT NOT NULL,ingested_utc TEXT NOT NULL,
 UNIQUE(iso_rto,pricing_hub,source_name,as_of_utc)
);
CREATE INDEX IF NOT EXISTS lmp5_recent ON grid_lmp_snapshots(iso_rto,pricing_hub,as_of_utc DESC);
CREATE TABLE IF NOT EXISTS metro_site_scores (
 slug TEXT PRIMARY KEY NOT NULL,name TEXT NOT NULL,country TEXT NOT NULL,state TEXT,lat REAL NOT NULL,lon REAL NOT NULL,
 iso_rto TEXT,avg_industrial_kwh REAL,grid_wait_months INTEGER,site_count INTEGER NOT NULL,
 speed_to_power REAL CHECK(speed_to_power BETWEEN 0 AND 100),lmp_cost REAL CHECK(lmp_cost BETWEEN 0 AND 100),
 policy_safety REAL CHECK(policy_safety BETWEEN 0 AND 100),fiber_ixp REAL CHECK(fiber_ixp BETWEEN 0 AND 100),
 climate_water REAL CHECK(climate_water BETWEEN 0 AND 100),latency_pop REAL CHECK(latency_pop BETWEEN 0 AND 100),
 basis_json TEXT NOT NULL CHECK(json_valid(basis_json))
);
CREATE TABLE IF NOT EXISTS career_roles_and_pivots (
 slug TEXT PRIMARY KEY NOT NULL,role TEXT NOT NULL,occupation TEXT NOT NULL,annual_low INTEGER,
 annual_high INTEGER,period TEXT NOT NULL,trade_paths TEXT NOT NULL CHECK(json_valid(trade_paths)),
 training TEXT NOT NULL,study_path TEXT NOT NULL,source_url TEXT NOT NULL,scope TEXT NOT NULL,
 CHECK(annual_low>0 AND annual_low<=annual_high)
);
CREATE TABLE IF NOT EXISTS community_evidence_submissions (
 id INTEGER PRIMARY KEY,entity_type TEXT NOT NULL,entity_slug TEXT NOT NULL,
 proposed_field TEXT NOT NULL,proposed_value TEXT NOT NULL CHECK(length(proposed_value) BETWEEN 1 AND 500),
 primary_source_url TEXT NOT NULL CHECK(primary_source_url LIKE 'https://%' OR primary_source_url LIKE 'http://%'),
 submitter_role TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('pending','verified','rejected')),
 submitted_utc TEXT NOT NULL,
 UNIQUE(entity_type,entity_slug,proposed_field,proposed_value,primary_source_url)
);
CREATE INDEX IF NOT EXISTS evidence5_status ON community_evidence_submissions(status,submitted_utc DESC);
CREATE TABLE IF NOT EXISTS mcp_request_log (
 id INTEGER PRIMARY KEY,tool_name TEXT NOT NULL,status_code INTEGER NOT NULL,latency_ms REAL NOT NULL,called_utc TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS mcp5_recent ON mcp_request_log(called_utc);
INSERT INTO schema_migrations(version,description,applied_at)
 VALUES('005','Public evidence, regional planning and workforce guidance',datetime('now'))
 ON CONFLICT(version) DO NOTHING;
COMMIT;
