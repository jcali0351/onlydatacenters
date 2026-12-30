-- migrations/009_wave9_planetary_twin.sql
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;
PRAGMA mmap_size = 2147483648;
BEGIN IMMEDIATE;
-- Keep the public site slug intact. The GPU and R-tree use one stable 32-bit key.
CREATE TABLE IF NOT EXISTS twin_facility_keys (
    node_id INTEGER PRIMARY KEY AUTOINCREMENT CHECK(node_id BETWEEN 1 AND 4294967295),
    facility_id TEXT NOT NULL UNIQUE REFERENCES facilities(id) ON UPDATE CASCADE ON DELETE CASCADE
);
CREATE VIRTUAL TABLE IF NOT EXISTS facility_rtree USING rtree(
    node_id, min_lat, max_lat, min_lon, max_lon
);
CREATE INDEX IF NOT EXISTS twin_coords ON facilities(id,lat,lon);
CREATE VIEW IF NOT EXISTS twin_located AS
    SELECT k.node_id, f.id AS facility_id, f.lat, f.lon
    FROM facilities f JOIN twin_facility_keys k ON k.facility_id=f.id
    WHERE typeof(f.lat) IN ('integer','real') AND typeof(f.lon) IN ('integer','real')
      AND f.lat BETWEEN -90 AND 90 AND f.lon BETWEEN -180 AND 180;
INSERT INTO twin_facility_keys(facility_id)
    SELECT id FROM facilities f WHERE id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM twin_facility_keys k WHERE k.facility_id=f.id) ORDER BY id;
DELETE FROM facility_rtree;
INSERT INTO facility_rtree SELECT node_id, lat, lat, lon, lon FROM twin_located;
CREATE TRIGGER IF NOT EXISTS twin_insert AFTER INSERT ON facilities WHEN new.id IS NOT NULL BEGIN
    INSERT OR IGNORE INTO twin_facility_keys(facility_id) VALUES(new.id);
    INSERT OR REPLACE INTO facility_rtree SELECT node_id,lat,lat,lon,lon FROM twin_located WHERE facility_id=new.id;
END;
CREATE TRIGGER IF NOT EXISTS twin_move AFTER UPDATE OF lat,lon,id ON facilities BEGIN
    UPDATE twin_facility_keys SET facility_id=new.id WHERE facility_id=old.id AND old.id IS NOT new.id;
    DELETE FROM facility_rtree WHERE node_id=(SELECT node_id FROM twin_facility_keys WHERE facility_id=new.id);
    INSERT OR REPLACE INTO facility_rtree SELECT node_id,lat,lat,lon,lon FROM twin_located WHERE facility_id=new.id;
END;
CREATE TRIGGER IF NOT EXISTS twin_drop BEFORE DELETE ON facilities BEGIN
    DELETE FROM facility_rtree WHERE node_id=(SELECT node_id FROM twin_facility_keys WHERE facility_id=old.id);
    DELETE FROM twin_facility_keys WHERE facility_id=old.id;
END;
-- 2. ESA Sentinel-1D / 1C SAR + Sentinel-2 Optical + Landsat-9 Nocturnal Thermal Time Series
CREATE TABLE IF NOT EXISTS sentinel_sar_observations (
    obs_id                  TEXT PRIMARY KEY NOT NULL,          -- Deterministic hash(facility_id || stac_item_id)
    facility_id             TEXT NOT NULL,
    mission                 TEXT NOT NULL CHECK (mission IN ('S1D','S1C','S1A','S2A','S2B','S2C','L9_TIRS','S3_SLSTR')),
    orbit_direction         TEXT CHECK (orbit_direction IN ('ASCENDING','DESCENDING')),
    relative_orbit          INTEGER,
    incidence_angle_deg     REAL,
    captured_at_utc         TEXT NOT NULL,
    gamma0_vv_db            REAL,                      -- Incidence-normalized VV backscatter (dB)
    gamma0_vh_db            REAL,                      -- Cross-pol VH backscatter (dB)
    delta_vv_180d_db        REAL,                      -- Matched-orbit 180-day delta (dB)
    rvi_index               REAL,                      -- 4*VH / (VV + VH) linear
    bdr_db                  REAL,                      -- Building Dihedral Ratio 10*log10(VV/VH)
    s2_ndvi_mean            REAL,                      -- Optical vegetation index
    s2_swir_bare_idx        REAL,                      -- B11/B12 bare soil / concrete roof index
    l9_night_lst_delta_k    REAL,                      -- Nocturnal thermal plume vs 2km rural annulus (K)
    insar_coherence         REAL,                      -- Optional SLC coherence [0..1]
    inferred_stage          INTEGER NOT NULL CHECK (inferred_stage BETWEEN 0 AND 4),
    chip_webp_path          TEXT,                      -- Local 256x256 grayscale radar chip (~18 KB)
    stac_item_id            TEXT NOT NULL,
    source_url              TEXT NOT NULL CHECK(substr(source_url,1,8)='https://' AND length(source_url)>10 AND instr(source_url,'@')=0 AND instr(source_url,' ')=0)              -- CDSE STAC canonical item URL
);
-- 3. FAA 14 CFR Part 77 (Form 7460-1 / 7460-2) Crane & Met-Tower Pre-Construction Signals
CREATE TABLE IF NOT EXISTS faa_obstruction_notices (
    asn_code                TEXT PRIMARY KEY NOT NULL,          -- e.g. '2026-AEA-14982-OE'
    linked_facility_id      TEXT,
    linked_docket_id        TEXT,                      -- Links to Wave 7 entity_docket_links(docket_id)
    structure_type          TEXT NOT NULL CHECK (structure_type IN ('CRANE','MET_TOWER','BUILDING','EXHAUST_STACK','MICROWAVE_TOWER','TRANSMISSION_POLE','OTHER')),
    lat_nad83               REAL NOT NULL,
    lon_nad83               REAL NOT NULL,
    height_agl_ft           INTEGER NOT NULL,
    elevation_amsl_ft       INTEGER NOT NULL,
    status                  TEXT NOT NULL CHECK (status IN ('WORK_IN_PROGRESS','DETERMINATION_NO_HAZARD','NOTICE_PRESUMED_HAZARD','EXPIRED','BUILT_7460_2')),
    filing_date             TEXT NOT NULL,
    determination_date      TEXT,
    expiration_date         TEXT,
    sponsor_name            TEXT,
    distance_to_facility_m  REAL,
    source_url              TEXT NOT NULL CHECK(substr(source_url,1,8)='https://' AND length(source_url)>10 AND instr(source_url,'@')=0 AND instr(source_url,' ')=0)
);
-- 4. 12-Sensor Bayesian Ground-Truth Convergence & Steel-vs-Hype Scores
CREATE TABLE IF NOT EXISTS forensic_convergence_scores (
    facility_id             TEXT PRIMARY KEY NOT NULL,
    sensor_bitmask          INTEGER NOT NULL CHECK(sensor_bitmask BETWEEN 0 AND 4095),          -- 12-bit mask (bits 0..11 = S01..S12 active)
    active_sensor_count     INTEGER NOT NULL CHECK(active_sensor_count BETWEEN 0 AND 12),
    prior_prob              REAL NOT NULL DEFAULT 0.15,
    log_odds                REAL NOT NULL,
    posterior_truth_prob    REAL NOT NULL CHECK (posterior_truth_prob BETWEEN 0.0 AND 1.0),
    press_claim_index       REAL NOT NULL CHECK (press_claim_index IN (0.0, 0.5, 1.0)),
    steel_vs_hype_index     REAL NOT NULL CHECK (steel_vs_hype_index BETWEEN -1.0 AND 1.0),
    classification          TEXT NOT NULL CHECK (classification IN ('STEALTH_CONFIRMED','VERIFIED_ACTIVE','VERIFIED_BUILDING','EARLY_PIPELINE','STALLED_SUSPECT','VAPORWARE_FLAG')),
    evidence_graph_json     TEXT NOT NULL CHECK(json_valid(evidence_graph_json)),             -- Nodes + weighted log-odds edges + primary URLs
    sha256_stamp            TEXT NOT NULL,             -- Deterministic cryptographic verification hash
    computed_at_utc         TEXT NOT NULL
);
-- 5. Scale-Across Multi-Campus Dark-Fiber Optical Corridors
CREATE TABLE IF NOT EXISTS optical_corridors (
    corridor_id             TEXT PRIMARY KEY NOT NULL,
    src_facility_id         TEXT NOT NULL,
    dst_facility_id         TEXT NOT NULL,
    corridor_name           TEXT NOT NULL,
    fiber_km                REAL NOT NULL,
    fiber_grade             TEXT NOT NULL DEFAULT 'G652D' CHECK (fiber_grade IN ('G652D','G654E_ULL','HOLLOW_CORE')),
    dark_fiber_pairs        INTEGER NOT NULL DEFAULT 12,
    optic_class             TEXT NOT NULL DEFAULT '800G_ZR_PLUS' CHECK (optic_class IN ('400G_ZR','800G_ZR_PLUS','1600G_COHERENT')),
    estimated_rtt_ms        REAL NOT NULL,
    estimated_tbps_cap      REAL NOT NULL,
    osnr_margin_db          REAL NOT NULL,
    route_geojson           TEXT,                      -- Simplified polyline coordinates
    verification_tier       TEXT NOT NULL CHECK (verification_tier IN ('operator_confirmed','fcc_row_filing','modeled_corridor')),
    source_url              TEXT NOT NULL CHECK(substr(source_url,1,8)='https://' AND length(source_url)>10 AND instr(source_url,'@')=0 AND instr(source_url,' ')=0)
);
-- 6. Bulk-Power Grid Disturbance Presets & NERC 2026-03 / NOGRR 282 Compliance Curves
CREATE TABLE IF NOT EXISTS grid_disturbance_presets (
    preset_id               TEXT PRIMARY KEY NOT NULL,          -- e.g. 'PJM-2026-07-22-3.9GW', 'VA-2024-07-10-82S'
    event_title             TEXT NOT NULL,
    iso_rto                 TEXT NOT NULL,
    event_date              TEXT NOT NULL,
    observed_mw_drop        REAL NOT NULL,
    wave1_lv_drop_mw        REAL NOT NULL,
    wave2_hv_drop_mw        REAL NOT NULL DEFAULT 0.0,
    sites_monitored         INTEGER,
    sites_rode_through      INTEGER,
    sag_count               INTEGER NOT NULL,
    window_seconds          REAL NOT NULL,
    min_voltage_pu          REAL NOT NULL,
    peak_rebound_pu         REAL NOT NULL,
    peak_freq_hz            REAL NOT NULL,
    fault_sequence_json     TEXT NOT NULL CHECK(json_valid(fault_sequence_json)),             -- Millisecond fault timeline array for RK4 worker
    regulatory_docket       TEXT NOT NULL,             -- e.g. 'NERC Project 2026-03 / PJM ER27-522 / ERCOT NOGRR 282'
    source_url              TEXT NOT NULL CHECK(substr(source_url,1,8)='https://' AND length(source_url)>10 AND instr(source_url,'@')=0 AND instr(source_url,' ')=0)
);
-- 7. Live Planetary Nerve Telemetry (BGP/RPKI, NOAA Kp/GIC, USGS Seismic, NHC Cyclones)
CREATE TABLE IF NOT EXISTS live_nerve_events (
    event_id                TEXT PRIMARY KEY NOT NULL,
    domain                  TEXT NOT NULL CHECK (domain IN ('BGP_WITHDRAWAL','RPKI_INVALID','NOAA_GIC_STORM','USGS_SEISMIC','NHC_CYCLONE','EIA_GRID_ALERT')),
    severity                TEXT NOT NULL CHECK (severity IN ('INFO','WATCH','ELEVATED','CRITICAL')),
    lat                     REAL CHECK(lat BETWEEN -90 AND 90),
    lon                     REAL CHECK(lon BETWEEN -180 AND 180),
    radius_km               REAL,
    asn_or_region           TEXT NOT NULL,
    metric_value            REAL,                      -- e.g. Kp=7.3, Mag=5.4, PrefixDropPct=38.2
    metric_unit             TEXT,
    affected_facility_ids   TEXT,                      -- JSON array from R-Tree spatial intersect
    affected_mw_total       REAL DEFAULT 0.0,
    summary_public          TEXT NOT NULL,
    summary_engineer        TEXT NOT NULL,
    payload_json            TEXT NOT NULL CHECK(json_valid(payload_json)),
    source_url              TEXT NOT NULL CHECK(substr(source_url,1,8)='https://' AND length(source_url)>10 AND instr(source_url,'@')=0 AND instr(source_url,' ')=0),
    observed_at_utc         TEXT NOT NULL,
    expires_at_utc          TEXT NOT NULL
);
-- 8. Atomic Binary Snapshot Registry for Zero-Query Cloudflare Edge Serving
CREATE TABLE IF NOT EXISTS twin_binary_snapshots (
    snapshot_id             INTEGER PRIMARY KEY AUTOINCREMENT,
    file_path               TEXT NOT NULL,
    node_count              INTEGER NOT NULL,
    raw_bytes               INTEGER NOT NULL CHECK(raw_bytes =32*(node_count+1)),
    brotli_bytes            INTEGER NOT NULL,
    etag_sha256             TEXT NOT NULL UNIQUE,
    built_ms                INTEGER NOT NULL,
    created_at_utc          TEXT NOT NULL
);
-- 9. Module 8.9 — Curated Public ATS Employer Feeds & Direct-Verified Job Postings (Sensor S12)
CREATE TABLE IF NOT EXISTS ats_company_feeds (
    feed_id                 TEXT PRIMARY KEY NOT NULL,          -- e.g. 'gh-coreweave', 'ashby-crusoe', 'usajobs-ferc'
    employer_name           TEXT NOT NULL,
    employer_sector         TEXT NOT NULL CHECK (employer_sector IN ('HYPERSCALER','COLOCATION','NEOCLOUD','OEM_POWER_COOLING','EPC_BUILDER','UTILITY_ISO','GOV_REGULATOR','UNION_APPRENTICE')),
    ats_provider            TEXT NOT NULL CHECK (ats_provider IN ('greenhouse','ashby','lever_us','lever_eu','smartrecruiters','workable','recruitee','usajobs','jsonld_sitemap','direct_verified')),
    board_token_or_url      TEXT NOT NULL,
    source_url              TEXT NOT NULL CHECK(substr(source_url,1,8)='https://' AND instr(source_url,'@')=0 AND length(source_url)>10),
    last_etag               TEXT,
    last_polled_utc         TEXT,
    active_job_count        INTEGER NOT NULL DEFAULT 0,
    enabled                 INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1))
);
CREATE TABLE IF NOT EXISTS job_postings (
    job_id                  TEXT PRIMARY KEY NOT NULL,          -- Deterministic sha256(feed_id || external_id)
    feed_id                 TEXT NOT NULL REFERENCES ats_company_feeds(feed_id),
    employer_name           TEXT NOT NULL,
    title                   TEXT NOT NULL,
    department              TEXT,
    role_category           TEXT NOT NULL CHECK (role_category IN ('DCEO_CRITICAL_OPS','MV_HV_ELECTRICAL','LIQUID_COOLING_MEP','COMMISSIONING_CXA','OPTICAL_NETWORK','SILICON_CLUSTER','SITE_ACQ_DEV','LEGAL_TARIFF_REG','UNION_TRADE','FEDERAL_PUC')),
    phase_signal            TEXT NOT NULL CHECK (phase_signal IN ('PHASE_A_SITE_ACQ','PHASE_B_CIVIL_MEP','PHASE_C_CX_TESTING','PHASE_D_LIVE_OPS','PHASE_R_REGULATORY','GENERAL')),
    workplace_type          TEXT NOT NULL DEFAULT 'onsite' CHECK (workplace_type IN ('onsite','hybrid','remote','travel_field')),
    location_raw            TEXT NOT NULL,
    city                    TEXT,
    state_or_region         TEXT,
    country_iso2            TEXT NOT NULL,
    lat                     REAL CHECK(lat BETWEEN -90 AND 90),
    lon                     REAL CHECK(lon BETWEEN -180 AND 180),
    matched_facility_id     TEXT,                   -- Spatial match <= 35 km via facility_rtree
    distance_to_facility_km REAL CHECK(distance_to_facility_km BETWEEN 0 AND 35),
    salary_min_usd          INTEGER CHECK(salary_min_usd >=0),
    salary_max_usd          INTEGER CHECK(salary_max_usd >=coalesce(salary_min_usd,0)),
    salary_currency         TEXT DEFAULT 'USD',
    extracted_skills_json   TEXT NOT NULL CHECK(json_valid(extracted_skills_json)),             -- e.g. ["800V DC","CDU","NERC CLO-003","SEL Relays"]
    linked_sim_routes_json  TEXT NOT NULL CHECK(json_valid(linked_sim_routes_json)),             -- Auto-links to Wave 3/7/8 simulators!
    description_snippet     TEXT NOT NULL,
    direct_apply_url        TEXT NOT NULL CHECK(substr(direct_apply_url,1,8)='https://' AND length(direct_apply_url)>10 AND instr(direct_apply_url,'@')=0 AND instr(direct_apply_url,' ')=0),             -- Strictly employer ATS URL, never broker proxy
    verification_badge      TEXT NOT NULL DEFAULT 'ats_direct' CHECK (verification_badge IN ('ats_direct','employer_dns_verified','gov_usajobs','union_jatc')),
    published_date          TEXT,
    first_seen_utc          TEXT NOT NULL,
    last_seen_utc           TEXT NOT NULL,
    is_active               INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
    CHECK ((matched_facility_id IS NULL)=(distance_to_facility_km IS NULL)),
    CHECK ((lat IS NULL)=(lon IS NULL))
);
CREATE VIRTUAL TABLE IF NOT EXISTS job_postings_fts USING fts5(
    job_id UNINDEXED,
    title, employer_name, location_raw, extracted_skills_json, description_snippet,
    tokenize = 'porter unicode61'
);
-- 10. Module 8.10 — Evidence-Bound Public Forum (WebAuthn/Magic-Link + Entity Anchors + FTS5 + Audit)
CREATE TABLE IF NOT EXISTS forum_users (
    user_id                 TEXT PRIMARY KEY NOT NULL,          -- UUIDv7
    handle                  TEXT NOT NULL UNIQUE,      -- Public pseudonymous handle (3..28 chars)
    email_sha256            TEXT UNIQUE,               -- Salted SHA-256 only; zero plaintext PII stored
    webauthn_cred_id        TEXT UNIQUE,               -- FIDO2 Passkey credential ID
    webauthn_pubkey_cbor    BLOB,                      -- Public key for passwordless login
    role_badge              TEXT NOT NULL DEFAULT 'CITIZEN' CHECK (role_badge IN ('CITIZEN','FIELD_SPOTTER','ENGINEER_VERIFIED','GOV_COUNSEL_VERIFIED','OPERATOR_VERIFIED','MODERATOR')),
    verified_domain_class   TEXT,                      -- e.g. 'UTILITY_ENG', 'MUNICIPAL_GOV', 'IBEW_TRADE' (no employer leak)
    reputation_score        INTEGER NOT NULL DEFAULT 0,
    primary_citations_count INTEGER NOT NULL DEFAULT 0,
    is_shadow_throttled     INTEGER NOT NULL DEFAULT 0 CHECK(is_shadow_throttled IN (0,1)),
    created_at_utc          TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS forum_threads (
    thread_id               TEXT PRIMARY KEY NOT NULL,
    channel_slug            TEXT NOT NULL CHECK (channel_slug IN ('field-intel','grid-silicon','law-civic','careers-trades')),
    anchor_type             TEXT NOT NULL DEFAULT 'general' CHECK (anchor_type IN ('general','facility','tariff','docket','faa_asn','sar_obs','corridor','grid_preset','job')),
    anchor_id               TEXT,                      -- e.g. facility_id or 'dominion-va-gs5-2027'
    author_user_id          TEXT NOT NULL REFERENCES forum_users(user_id),
    title                   TEXT NOT NULL,
    is_live_hearing         INTEGER NOT NULL DEFAULT 0 CHECK(is_live_hearing IN (0,1)), -- Enables SSE live-stream push mode
    is_locked               INTEGER NOT NULL DEFAULT 0 CHECK(is_locked IN (0,1)),
    citation_count          INTEGER NOT NULL DEFAULT 0,
    reply_count             INTEGER NOT NULL DEFAULT 0,
    vote_net                INTEGER NOT NULL DEFAULT 0,
    evidence_rank_score     REAL NOT NULL DEFAULT 0.0,
    created_at_utc          TEXT NOT NULL,
    last_activity_utc       TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS forum_posts (
    post_id                 TEXT PRIMARY KEY NOT NULL,
    thread_id               TEXT NOT NULL REFERENCES forum_threads(thread_id),
    parent_post_id          TEXT REFERENCES forum_posts(post_id),
    author_user_id          TEXT NOT NULL REFERENCES forum_users(user_id),
    body_markdown           TEXT NOT NULL,
    body_rendered_html      TEXT NOT NULL,             -- Server-sanitized strict allowlist HTML + shortcode cards
    citations_json          TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(citations_json)),-- Array of verified primary URLs (.gov, ESA, IEEE, /verify)
    sim_shortcodes_json     TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(sim_shortcodes_json)),-- Extracted executable [[sim:...]] / [[facility:...]] refs
    pow_difficulty          INTEGER NOT NULL CHECK(pow_difficulty BETWEEN 16 AND 256),          -- Verified SHA-256 Hashcash leading zero bits (>= 16)
    pow_nonce               TEXT NOT NULL,
    content_sha256          TEXT NOT NULL,             -- Tamper-evident hash for legal/civic archive citation
    vote_net                INTEGER NOT NULL DEFAULT 0,
    status                  TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published','held_review','removed_policy')),
    created_at_utc          TEXT NOT NULL,
    edited_at_utc           TEXT
);
CREATE TABLE IF NOT EXISTS forum_post_revisions (
    revision_id             INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id                 TEXT NOT NULL REFERENCES forum_posts(post_id),
    prior_body_markdown     TEXT NOT NULL,
    prior_content_sha256    TEXT NOT NULL,
    edited_at_utc           TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS forum_votes (
    post_id                 TEXT NOT NULL REFERENCES forum_posts(post_id),
    user_id                 TEXT NOT NULL REFERENCES forum_users(user_id),
    vote_value              INTEGER NOT NULL CHECK (vote_value IN (-1, 1)),
    created_at_utc          TEXT NOT NULL,
    PRIMARY KEY (post_id, user_id)
);
CREATE TABLE IF NOT EXISTS forum_mod_audit (
    audit_id                INTEGER PRIMARY KEY AUTOINCREMENT,
    actor_user_id           TEXT NOT NULL,
    target_type             TEXT NOT NULL CHECK (target_type IN ('thread','post','user')),
    target_id               TEXT NOT NULL,
    action_code             TEXT NOT NULL CHECK (action_code IN ('BROKER_SPAM_BLOCK','PII_REDACT','LOCK_THREAD','VERIFY_FIELD_INTEL','PROMOTE_TO_S11','RESTORE')),
    reason_public           TEXT NOT NULL,
    created_at_utc          TEXT NOT NULL
);
CREATE VIRTUAL TABLE IF NOT EXISTS forum_fts USING fts5(
    post_id UNINDEXED,
    thread_id UNINDEXED,
    channel_slug UNINDEXED,
    title, body_markdown, citations_json,
    tokenize = 'porter unicode61'
);
CREATE INDEX IF NOT EXISTS idx_sar_fac_time ON sentinel_sar_observations(facility_id, mission, captured_at_utc DESC);
CREATE INDEX IF NOT EXISTS idx_faa_fac_date ON faa_obstruction_notices(linked_facility_id, filing_date DESC);
CREATE INDEX IF NOT EXISTS idx_conv_class ON forensic_convergence_scores(classification, steel_vs_hype_index DESC);
CREATE INDEX IF NOT EXISTS idx_nerve_active ON live_nerve_events(domain, expires_at_utc DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_active_fac ON job_postings(is_active, matched_facility_id, phase_signal, last_seen_utc DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_role_sal ON job_postings(is_active, role_category, salary_max_usd DESC);
CREATE INDEX IF NOT EXISTS idx_forum_anchor ON forum_threads(anchor_type, anchor_id, last_activity_utc DESC);
CREATE INDEX IF NOT EXISTS idx_forum_channel_rank ON forum_threads(channel_slug, evidence_rank_score DESC);


DELETE FROM job_postings_fts;
INSERT INTO job_postings_fts SELECT p.job_id,p.title,p.employer_name,p.location_raw,p.extracted_skills_json,p.description_snippet FROM job_postings p WHERE p.is_active=1;
CREATE TRIGGER IF NOT EXISTS twin_job_postings_insert AFTER INSERT ON job_postings BEGIN
    INSERT INTO job_postings_fts SELECT p.job_id,p.title,p.employer_name,p.location_raw,p.extracted_skills_json,p.description_snippet FROM job_postings p WHERE p.is_active=1 AND p.job_id=new.job_id;
END;
CREATE TRIGGER IF NOT EXISTS twin_job_postings_update AFTER UPDATE ON job_postings BEGIN
    DELETE FROM job_postings_fts WHERE job_id=old.job_id;
    INSERT INTO job_postings_fts SELECT p.job_id,p.title,p.employer_name,p.location_raw,p.extracted_skills_json,p.description_snippet FROM job_postings p WHERE p.is_active=1 AND p.job_id=new.job_id;
END;
CREATE TRIGGER IF NOT EXISTS twin_job_postings_delete AFTER DELETE ON job_postings BEGIN
    DELETE FROM job_postings_fts WHERE job_id=old.job_id;
END;

DELETE FROM forum_fts;
INSERT INTO forum_fts SELECT p.post_id,p.thread_id,t.channel_slug,t.title,p.body_markdown,p.citations_json FROM forum_posts p JOIN forum_threads t USING(thread_id) WHERE p.status='published';
CREATE TRIGGER IF NOT EXISTS twin_forum_posts_insert AFTER INSERT ON forum_posts BEGIN
    INSERT INTO forum_fts SELECT p.post_id,p.thread_id,t.channel_slug,t.title,p.body_markdown,p.citations_json FROM forum_posts p JOIN forum_threads t USING(thread_id) WHERE p.status='published' AND p.post_id=new.post_id;
END;
CREATE TRIGGER IF NOT EXISTS twin_forum_posts_update AFTER UPDATE ON forum_posts BEGIN
    DELETE FROM forum_fts WHERE post_id=old.post_id;
    INSERT INTO forum_fts SELECT p.post_id,p.thread_id,t.channel_slug,t.title,p.body_markdown,p.citations_json FROM forum_posts p JOIN forum_threads t USING(thread_id) WHERE p.status='published' AND p.post_id=new.post_id;
END;
CREATE TRIGGER IF NOT EXISTS twin_forum_posts_delete AFTER DELETE ON forum_posts BEGIN
    DELETE FROM forum_fts WHERE post_id=old.post_id;
END;
CREATE TRIGGER IF NOT EXISTS twin_thread_rename AFTER UPDATE OF title,channel_slug ON forum_threads BEGIN
    DELETE FROM forum_fts WHERE thread_id=old.thread_id;
    INSERT INTO forum_fts SELECT p.post_id,p.thread_id,t.channel_slug,t.title,p.body_markdown,p.citations_json FROM forum_posts p JOIN forum_threads t USING(thread_id) WHERE p.status='published' AND p.thread_id=new.thread_id;
END;
COMMIT;
