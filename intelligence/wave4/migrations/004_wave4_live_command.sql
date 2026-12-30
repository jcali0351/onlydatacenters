PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;
BEGIN IMMEDIATE;
CREATE TABLE IF NOT EXISTS grid_telemetry_snapshots(
    id INTEGER PRIMARY KEY AUTOINCREMENT, region_code TEXT NOT NULL
        CHECK(region_code IN ('PJM','ERCO','MISO','CISO','SWPP','AZPS','SOCO')),
    region_label TEXT NOT NULL, demand_mw REAL NOT NULL CHECK(demand_mw>=0),
    forecast_mw REAL, net_generation_mw REAL, reserve_margin_pct REAL,
    strain_level TEXT NOT NULL CHECK(strain_level IN ('NORMAL','ELEVATED','TIGHT','PEAK_STRESS')),
    fuel_mix_json TEXT NOT NULL CHECK(json_valid(fuel_mix_json)),
    source_name TEXT NOT NULL CHECK(source_name IN ('EIA-930','BASELINE_MODEL')),
    as_of_utc TEXT NOT NULL, ingested_utc TEXT NOT NULL, UNIQUE(region_code,as_of_utc)
);
CREATE INDEX IF NOT EXISTS w4_latest ON grid_telemetry_snapshots(region_code,as_of_utc DESC);
CREATE TABLE IF NOT EXISTS network_nodes(
    slug TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL,
    lat REAL NOT NULL CHECK(lat BETWEEN -90 AND 90), lon REAL NOT NULL CHECK(lon BETWEEN -180 AND 180)
);
CREATE TABLE IF NOT EXISTS network_corridors(
    corridor_id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL,
    node_a TEXT NOT NULL REFERENCES network_nodes(slug), node_b TEXT NOT NULL REFERENCES network_nodes(slug),
    distance_km REAL NOT NULL CHECK(distance_km>0), design_tbps REAL CHECK(design_tbps>0),
    baseline_rtt_ms REAL NOT NULL CHECK(baseline_rtt_ms>0),
    corridor_type TEXT NOT NULL CHECK(corridor_type IN ('land','sea')), chokepoint_tag TEXT,
    source_url TEXT CHECK(substr(source_url,1,8)='https://'),
    CHECK(node_a<>node_b),UNIQUE(node_a,node_b)
);
CREATE TABLE IF NOT EXISTS hardware_teardown_layers(
    linked_hardware_slug TEXT NOT NULL REFERENCES hardware_systems(slug),
    layer_index INTEGER NOT NULL CHECK(layer_index BETWEEN 0 AND 6),
    name TEXT NOT NULL, weight_kg REAL, power_share_pct REAL CHECK(power_share_pct BETWEEN 0 AND 100),
    thermal_share_pct REAL CHECK(thermal_share_pct BETWEEN 0 AND 100),
    public_summary TEXT NOT NULL, engineer_spec TEXT NOT NULL,
    linked_catalog_slug TEXT NOT NULL REFERENCES tech_components(slug),
    source_url TEXT NOT NULL CHECK(substr(source_url,1,8)='https://'),
    PRIMARY KEY(linked_hardware_slug,layer_index)
);
CREATE TABLE IF NOT EXISTS metro_power_rates(
    slug TEXT PRIMARY KEY NOT NULL,name TEXT NOT NULL,industrial_kwh_usd REAL CHECK(industrial_kwh_usd>=0),
    carbon_g_per_kwh REAL,avg_grid_wait_months INTEGER NOT NULL CHECK(avg_grid_wait_months>=0),
    dominant_iso TEXT NOT NULL,water_stress_index REAL,source_url TEXT NOT NULL CHECK(substr(source_url,1,8)='https://'),
    note TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS change_events(
    id INTEGER PRIMARY KEY AUTOINCREMENT,event_type TEXT NOT NULL,entity_type TEXT NOT NULL,entity_slug TEXT NOT NULL,
    metro TEXT,iso_rto TEXT,headline TEXT NOT NULL,before_json TEXT CHECK(json_valid(before_json)),after_json TEXT NOT NULL CHECK(json_valid(after_json)),
    source_url TEXT NOT NULL CHECK(substr(source_url,1,8)='https://'),detected_utc TEXT NOT NULL,
    UNIQUE(event_type,entity_slug,detected_utc)
);
CREATE INDEX IF NOT EXISTS w4_events ON change_events(detected_utc DESC);
CREATE TABLE IF NOT EXISTS api_keys(
    id INTEGER PRIMARY KEY AUTOINCREMENT,key_prefix TEXT UNIQUE NOT NULL,key_hash TEXT NOT NULL CHECK(length(key_hash)=64),
    salt TEXT NOT NULL CHECK(length(salt)=32),tier TEXT NOT NULL CHECK(tier IN ('pro_export','intel_api')),
    daily_limit INTEGER NOT NULL CHECK(daily_limit>0),created_utc TEXT NOT NULL,revoked_utc TEXT
);
CREATE TABLE IF NOT EXISTS w4_api_usage(
    key_id INTEGER NOT NULL REFERENCES api_keys(id),day TEXT NOT NULL,calls INTEGER NOT NULL CHECK(calls>0),
    PRIMARY KEY(key_id,day)
);
CREATE TABLE IF NOT EXISTS w4_pipeline(
    facility_id TEXT NOT NULL REFERENCES facilities(id),year INTEGER NOT NULL CHECK(year BETWEEN 2022 AND 2030),
    operating REAL NOT NULL CHECK(operating>=0),building REAL NOT NULL CHECK(building>=0),
    prospective REAL NOT NULL CHECK(prospective>=0),source_url TEXT NOT NULL CHECK(substr(source_url,1,8)='https://'),
    PRIMARY KEY(facility_id,year)
);
INSERT INTO schema_migrations(version,description,applied_at)
    VALUES('004','Public engineering studies and dated grid telemetry',datetime('now'))
    ON CONFLICT(version) DO NOTHING;
COMMIT;
