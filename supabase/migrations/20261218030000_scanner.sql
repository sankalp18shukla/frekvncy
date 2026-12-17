CREATE TABLE frekvncy.scanner_limits (bucket INTEGER PRIMARY KEY, window_start INTEGER NOT NULL, attempts INTEGER NOT NULL);
ALTER TABLE frekvncy.scanner_limits ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE ON frekvncy.scanner_limits TO road_app;
CREATE POLICY scanner_access ON frekvncy.scanner_limits FOR ALL TO road_app USING (true) WITH CHECK (true);
