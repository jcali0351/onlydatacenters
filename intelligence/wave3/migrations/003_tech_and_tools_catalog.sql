PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;
BEGIN IMMEDIATE;
CREATE TABLE IF NOT EXISTS hardware_systems (
 slug TEXT PRIMARY KEY, vendor TEXT NOT NULL, name TEXT NOT NULL, status TEXT NOT NULL,
 scope TEXT NOT NULL, cooling TEXT NOT NULL, rack_kw REAL NOT NULL CHECK(rack_kw>0),
 bus TEXT NOT NULL, rack_lb REAL, modes TEXT NOT NULL CHECK(json_valid(modes)),
 spec TEXT NOT NULL, source TEXT NOT NULL, model_note TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS ix_hw_facet ON hardware_systems(vendor,cooling,status);
CREATE INDEX IF NOT EXISTS ix_hw_kw ON hardware_systems(rack_kw);
CREATE TABLE IF NOT EXISTS hardware_interconnects(
 system_id TEXT NOT NULL REFERENCES hardware_systems(slug),
 fabric TEXT NOT NULL, PRIMARY KEY(system_id,fabric));
CREATE INDEX IF NOT EXISTS ix_hw_link ON hardware_interconnects(fabric);
CREATE TABLE IF NOT EXISTS tech_components(
 slug TEXT PRIMARY KEY, category TEXT NOT NULL, name TEXT NOT NULL,
 public TEXT NOT NULL, engineer TEXT NOT NULL, related TEXT NOT NULL, source TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS ix_w3_topic ON tech_components(category,name);
CREATE TABLE IF NOT EXISTS metrics_glossary(
 slug TEXT PRIMARY KEY, category TEXT NOT NULL, name TEXT NOT NULL,
 public TEXT NOT NULL, engineer TEXT NOT NULL, related TEXT NOT NULL, source TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS ix_w3_term ON metrics_glossary(name);
CREATE INDEX IF NOT EXISTS ix_w3_towns ON facilities(town COLLATE NOCASE);
INSERT OR IGNORE INTO schema_migrations(version,description) VALUES('003','003_tech_and_tools_catalog');
COMMIT;
