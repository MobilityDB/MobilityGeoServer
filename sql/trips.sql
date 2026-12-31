-- The trips of the page in MobilityDB, and the path of each one, which a map server publishes:
--
--   psql -f sql/trips.sql < public/data/trips.hexwkb
--
-- GeoServer and MapServer read a path as an ordinary geometry column and know no temporal type

\set ON_ERROR_STOP on

CREATE EXTENSION IF NOT EXISTS mobilitydb CASCADE;

DROP TABLE IF EXISTS trips, paths;
CREATE TEMP TABLE lines(id serial, hex text);
\copy lines(hex) FROM pstdin

-- In longitude and latitude, as the file states them; the map server projects a path to the map
CREATE TABLE trips AS
  SELECT id, tgeompointFromHexWKB(hex) AS trip FROM lines;
ALTER TABLE trips ADD PRIMARY KEY (id);

CREATE TABLE paths AS
  SELECT id, startTimestamp(trip) AS starts, endTimestamp(trip) AS ends,
    trajectory(trip)::geometry(Geometry, 4326) AS geom
  FROM trips;
ALTER TABLE paths ADD PRIMARY KEY (id);
CREATE INDEX ON paths USING gist (geom);
VACUUM ANALYZE paths;

SELECT count(*) AS trips, sum(numInstants(trip)) AS instants, min(startTimestamp(trip)) AS first,
  max(endTimestamp(trip)) AS last FROM trips;
