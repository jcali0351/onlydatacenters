-- Apply on an isolated copy, after checking that the new names are free.
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;
BEGIN IMMEDIATE;
CREATE TABLE IF NOT EXISTS utility_large_load_tariffs (
    slug TEXT PRIMARY KEY NOT NULL, utility TEXT NOT NULL, jurisdiction TEXT NOT NULL,
    schedule TEXT NOT NULL, docket TEXT NOT NULL, effective_on TEXT,
    trigger_basis TEXT NOT NULL CHECK(trigger_basis IN ('meter_mw','meter_mva','it_mw')),
    min_trigger REAL NOT NULL CHECK(min_trigger>0),
    trigger_operator TEXT NOT NULL CHECK(trigger_operator IN ('>','>=')),
    min_load_factor REAL CHECK(min_load_factor BETWEEN 0 AND 1),
    min_demand_ratchet_td REAL CHECK(min_demand_ratchet_td BETWEEN 0 AND 1),
    min_demand_ratchet_gen REAL CHECK(min_demand_ratchet_gen BETWEEN 0 AND 1),
    ratchet_resets_on_peak INTEGER CHECK(ratchet_resets_on_peak IN (0,1)),
    allows_bess_1cp_shave INTEGER CHECK(allows_bess_1cp_shave IN (0,1)),
    term_years INTEGER CHECK(term_years BETWEEN 1 AND 50),
    ramp_years INTEGER CHECK(ramp_years BETWEEN 0 AND term_years),
    upfront_fee_per_mw_usd REAL CHECK(upfront_fee_per_mw_usd>=0),
    upfront_fee_exempt_mw REAL CHECK(upfront_fee_exempt_mw>=0),
    collateral_per_mw_usd REAL CHECK(collateral_per_mw_usd>=0),
    non_ig_collateral_per_mw_usd REAL CHECK(non_ig_collateral_per_mw_usd>=0),
    collateral_months INTEGER CHECK(collateral_months>=0),
    exit_fee_rule TEXT CHECK(exit_fee_rule IN ('capped_months','full_remaining_term','unamortized_ciac','none')),
    exit_fee_cap_months INTEGER CHECK(exit_fee_cap_months>=0),
    fixed_kw_mo_charge_usd REAL CHECK(fixed_kw_mo_charge_usd>=0),
    requires_ups_ridethrough INTEGER CHECK(requires_ups_ridethrough IN (0,1)),
    baaja_sec229_compliant INTEGER CHECK(baaja_sec229_compliant IN (0,1)),
    ratepayer_shield_grade TEXT CHECK(ratepayer_shield_grade IN ('A','B','C','D','E','F')),
    contract_traps_json TEXT NOT NULL CHECK(json_valid(contract_traps_json)),
    summary_public TEXT NOT NULL, summary_counsel TEXT NOT NULL,
    source_url TEXT NOT NULL CHECK (source_url LIKE 'https://%' AND substr(source_url,1,8)='https://' AND length(source_url)>10 AND instr(source_url,' ')=0 AND instr(source_url,'@')=0), record_status TEXT NOT NULL CHECK(record_status IN ('study','reviewed')), verified_at TEXT,
    CHECK(record_status='study' OR verified_at IS NOT NULL),
    CHECK(exit_fee_rule!='capped_months' OR exit_fee_cap_months IS NOT NULL)
);
CREATE TABLE IF NOT EXISTS ordinance_covenant_clauses (
    slug TEXT PRIMARY KEY NOT NULL, pillar INTEGER NOT NULL CHECK(pillar BETWEEN 1 AND 10),
    posture TEXT NOT NULL CHECK(posture IN ('expedited','balanced','protective')),
    binding_level TEXT NOT NULL CHECK(binding_level IN ('mandatory','conditional','advisory')),
    model_legal_text TEXT NOT NULL CHECK(length(model_legal_text)>60), plain_english_brief TEXT NOT NULL,
    capex_delta_per_mw_usd REAL NOT NULL, opex_delta_pct REAL NOT NULL, schedule_weeks_delta REAL NOT NULL,
    precedent_jurisdiction TEXT NOT NULL, precedent_citation TEXT NOT NULL,
    source_url TEXT NOT NULL CHECK (source_url LIKE 'https://%' AND substr(source_url,1,8)='https://' AND length(source_url)>10 AND instr(source_url,' ')=0 AND instr(source_url,'@')=0), record_status TEXT NOT NULL CHECK(record_status IN ('study','reviewed')), verified_at TEXT,
    CHECK(record_status='study' OR verified_at IS NOT NULL), UNIQUE(pillar,posture)
);
CREATE TABLE IF NOT EXISTS entity_docket_links (
    slug TEXT PRIMARY KEY NOT NULL, docket_id TEXT NOT NULL, project TEXT NOT NULL,
    jurisdiction TEXT NOT NULL, county TEXT, applicant TEXT, parent_operator TEXT,
    docket_type TEXT NOT NULL CHECK(docket_type IN ('rezoning_pud','air_permit','water_permit','utility_esa',
      'tax_abatement','wetlands_corps','referendum','tariff_order','statute','report','interconnection')),
    confidence_tier TEXT NOT NULL CHECK(confidence_tier IN ('confirmed_filing','likely_linkage','unverified_applicant')),
    evidence_note TEXT NOT NULL, source_url TEXT NOT NULL CHECK (source_url LIKE 'https://%' AND substr(source_url,1,8)='https://' AND length(source_url)>10 AND instr(source_url,' ')=0 AND instr(source_url,'@')=0), record_status TEXT NOT NULL CHECK(record_status IN ('study','reviewed')), verified_at TEXT,
    CHECK(record_status='study' OR verified_at IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS wave7_docket_search ON entity_docket_links(jurisdiction,docket_type,confidence_tier);
CREATE TABLE IF NOT EXISTS statutory_regimes (
    slug TEXT PRIMARY KEY NOT NULL, jurisdiction TEXT NOT NULL, regime_kind TEXT NOT NULL,
    citation TEXT NOT NULL, summary TEXT NOT NULL, response_rule TEXT, fee_rule TEXT, disclosure_rule TEXT,
    source_url TEXT NOT NULL CHECK (source_url LIKE 'https://%' AND substr(source_url,1,8)='https://' AND length(source_url)>10 AND instr(source_url,' ')=0 AND instr(source_url,'@')=0), record_status TEXT NOT NULL CHECK(record_status IN ('study','reviewed')), verified_at TEXT,
    CHECK(record_status='study' OR verified_at IS NOT NULL), UNIQUE(jurisdiction,regime_kind)
);
CREATE TABLE IF NOT EXISTS legal_exhibit_ledger (
    exhibit_hash TEXT PRIMARY KEY NOT NULL CHECK(length(exhibit_hash)=64 AND exhibit_hash NOT GLOB '*[^0-9a-f]*'),
    module_slug TEXT NOT NULL, parameters_json TEXT NOT NULL CHECK(json_valid(parameters_json)),
    summary_text TEXT NOT NULL, citation_line TEXT NOT NULL, data_timestamp TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, source_url TEXT NOT NULL CHECK (source_url LIKE 'https://%' AND substr(source_url,1,8)='https://' AND length(source_url)>10 AND instr(source_url,' ')=0 AND instr(source_url,'@')=0)
);
CREATE TABLE IF NOT EXISTS staging_legal_candidates (
    candidate_id TEXT PRIMARY KEY NOT NULL, target_table TEXT NOT NULL CHECK(target_table IN
       ('utility_large_load_tariffs','ordinance_covenant_clauses','entity_docket_links','statutory_regimes')),
    payload_json TEXT NOT NULL CHECK(json_valid(payload_json)),
    source_url TEXT, http_status INTEGER, fetched_at TEXT, document_sha256 TEXT,
    review_note TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','checked','rejected','promoted')),
    CHECK(state NOT IN ('checked','promoted') OR (source_url IS NOT NULL AND substr(source_url,1,8)='https://'
        AND http_status IS 200 AND fetched_at IS NOT NULL AND length(coalesce(document_sha256,''))=64))
);
COMMIT;
