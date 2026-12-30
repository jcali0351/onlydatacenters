PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;
PRAGMA mmap_size = 2147483648;
BEGIN IMMEDIATE;

CREATE TABLE IF NOT EXISTS hardware_vendors (
    vendor_id               TEXT PRIMARY KEY,
    vendor_name             TEXT NOT NULL,
    vendor_type             TEXT NOT NULL CHECK (vendor_type IN (
                                'OEM','AUTHORIZED_DISTI','PUBLIC_CONTRACT',
                                'SECONDARY_MARKET','EPC_INTEGRATOR')),
    hq_country_iso2         TEXT NOT NULL,
    mfg_countries_json      TEXT NOT NULL DEFAULT '[]',
    primary_categories_json TEXT NOT NULL,
    official_url            TEXT NOT NULL,
    datasheet_hub_url       TEXT,
    gsa_contract_numbers    TEXT,
    avg_lead_time_weeks     INTEGER,
    ocp_member_tier         TEXT,
    logo_svg_path           TEXT,
    summary_public          TEXT NOT NULL,
    summary_engineer        TEXT NOT NULL,
    verified_at_utc         TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hardware_skus (
    sku_id                  TEXT PRIMARY KEY,
    vendor_id               TEXT NOT NULL REFERENCES hardware_vendors(vendor_id),
    part_number             TEXT,
    sku_name                TEXT NOT NULL,
    category_slug           TEXT NOT NULL CHECK (category_slug IN (
                                'compute_rack','network_optics','liquid_cooling',
                                'power_800v_ups','transformer_substation',
                                'generation_backup','enclosure_floor',
                                'metering_acoustics')),
    release_year            INTEGER,
    lifecycle_status        TEXT NOT NULL CHECK (lifecycle_status IN (
                                'shipping','pre_order','planning_scenario',
                                'eol_secondary')),
    power_kw                REAL,
    cooling_capacity_kw     REAL,
    voltage_bus             TEXT,
    cooling_method          TEXT CHECK (cooling_method IN (
                                'air','rdhx','dlc_45c','dlc_32c','immersion',
                                'evap','dry_cooler','na')),
    weight_kg               REAL,
    width_mm                REAL,
    depth_mm                REAL,
    height_mm               REAL,
    rack_u_height           INTEGER,
    footprint_load_kg_m2    REAL,
    efficiency_pct          REAL,
    lead_time_weeks_low     INTEGER,
    lead_time_weeks_high    INTEGER,
    specs_json              TEXT NOT NULL,
    ports_hotspots_json     TEXT,
    teardown_layers_json    TEXT,
    datasheet_url           TEXT NOT NULL,
    summary_public          TEXT NOT NULL,
    summary_engineer        TEXT NOT NULL,
    updated_at_utc          TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hardware_media_assets (
    media_id                TEXT PRIMARY KEY,
    sku_id                  TEXT NOT NULL REFERENCES hardware_skus(sku_id),
    view_angle              TEXT NOT NULL CHECK (view_angle IN (
                                'hero_front','rear_io','internal_tray',
                                'field_installed','cad_ortho','exploded_svg')),
    local_webp_thumb        TEXT NOT NULL,
    local_webp_stage        TEXT NOT NULL,
    local_webp_loupe        TEXT,
    width_px                INTEGER NOT NULL,
    height_px               INTEGER NOT NULL,
    license_code            TEXT NOT NULL CHECK (license_code IN (
                                'CC0','CC_BY','CC_BY_SA','OEM_PRESS_KIT',
                                'OCP_SPEC','SPOTTER_VERIFIED')),
    attribution_text        TEXT NOT NULL,
    source_url              TEXT NOT NULL,
    exif_scrubbed           INTEGER NOT NULL DEFAULT 1,
    callout_pins_json       TEXT,
    sort_order              INTEGER NOT NULL DEFAULT 0,
    added_at_utc            TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hardware_vendor_listings (
    listing_id              TEXT PRIMARY KEY,
    sku_id                  TEXT NOT NULL REFERENCES hardware_skus(sku_id),
    seller_vendor_id        TEXT NOT NULL REFERENCES hardware_vendors(vendor_id),
    channel_type            TEXT NOT NULL CHECK (channel_type IN (
                                'OEM_DIRECT','AUTHORIZED_DISTI',
                                'GSA_PUBLIC_CONTRACT','SECONDARY_MARKET',
                                'MW_BUDGETARY_BAND')),
    seller_sku_code         TEXT,
    price_low_usd           REAL NOT NULL,
    price_high_usd          REAL,
    price_unit_basis        TEXT NOT NULL DEFAULT 'per_unit' CHECK (
                                price_unit_basis IN (
                                'per_unit','per_rack','per_kw',
                                'per_mva','per_meter')),
    currency_code           TEXT NOT NULL DEFAULT 'USD',
    availability_status     TEXT NOT NULL CHECK (availability_status IN (
                                'in_stock','lead_time_weeks','quote_only_oem',
                                'allocation_constrained','refurbished_stock')),
    est_lead_time_weeks     INTEGER,
    contract_ref            TEXT,
    is_sponsored_label      INTEGER NOT NULL DEFAULT 0,
    outbound_url            TEXT NOT NULL,
    verified_at_utc         TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hardware_compatibility_rules (
    rule_id                 TEXT PRIMARY KEY,
    severity                TEXT NOT NULL CHECK (severity IN (
                                'ERROR_INCOMPATIBLE','WARN_RETROFIT',
                                'INFO_OPTIMIZE')),
    source_category         TEXT NOT NULL,
    target_category         TEXT NOT NULL,
    condition_expr_json     TEXT NOT NULL,
    message_public          TEXT NOT NULL,
    message_engineer        TEXT NOT NULL,
    recommended_sku_ids     TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS hardware_price_history (
    point_id                TEXT PRIMARY KEY,
    sku_id                  TEXT NOT NULL REFERENCES hardware_skus(sku_id),
    channel_type            TEXT NOT NULL,
    observed_month          TEXT NOT NULL,
    median_price_usd        REAL NOT NULL,
    median_lead_weeks       INTEGER,
    source_url              TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bom_configurations (
    bom_slug                TEXT PRIMARY KEY,
    title                   TEXT NOT NULL,
    target_it_mw            REAL,
    line_items_json         TEXT NOT NULL,
    total_capex_low_usd     REAL NOT NULL,
    total_capex_high_usd    REAL NOT NULL,
    critical_path_weeks     INTEGER NOT NULL,
    compat_warnings_count   INTEGER NOT NULL DEFAULT 0,
    sha256_stamp            TEXT NOT NULL,
    created_at_utc          TEXT NOT NULL
);

CREATE VIRTUAL TABLE IF NOT EXISTS hardware_skus_fts USING fts5(
    sku_id UNINDEXED,
    sku_name, part_number, vendor_id, category_slug, summary_public, specs_json,
    tokenize = 'porter unicode61'
);

CREATE INDEX IF NOT EXISTS idx_sku_cat_status ON hardware_skus(category_slug, lifecycle_status, power_kw DESC);
CREATE INDEX IF NOT EXISTS idx_listings_sku_price ON hardware_vendor_listings(sku_id, price_low_usd ASC);
CREATE INDEX IF NOT EXISTS idx_media_sku_order ON hardware_media_assets(sku_id, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_price_hist_sku ON hardware_price_history(sku_id, observed_month DESC);

-- The searchable projection is rebuildable. The source tables are preserved.
DELETE FROM hardware_skus_fts;
INSERT INTO hardware_skus_fts SELECT sku_id,sku_name,part_number,vendor_id,category_slug,summary_public,specs_json FROM hardware_skus;
CREATE TRIGGER IF NOT EXISTS foundry_sku_insert AFTER INSERT ON hardware_skus BEGIN
    INSERT INTO hardware_skus_fts VALUES (new.sku_id,new.sku_name,new.part_number,new.vendor_id,new.category_slug,new.summary_public,new.specs_json);
END;
CREATE TRIGGER IF NOT EXISTS foundry_sku_change AFTER UPDATE ON hardware_skus BEGIN
    DELETE FROM hardware_skus_fts WHERE sku_id=old.sku_id;
    INSERT INTO hardware_skus_fts VALUES (new.sku_id,new.sku_name,new.part_number,new.vendor_id,new.category_slug,new.summary_public,new.specs_json);
END;
CREATE TRIGGER IF NOT EXISTS foundry_sku_remove AFTER DELETE ON hardware_skus BEGIN
    DELETE FROM hardware_skus_fts WHERE sku_id=old.sku_id;
END;
CREATE INDEX IF NOT EXISTS foundry_seller ON hardware_vendor_listings(seller_vendor_id,sku_id);
CREATE INDEX IF NOT EXISTS foundry_vendor ON hardware_skus(vendor_id,sku_id);
COMMIT;
