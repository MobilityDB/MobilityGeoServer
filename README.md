# MobilityWMS

The viewer for map servers of the MobilityDB ecosystem: moving objects drawn over OpenStreetMap and
over their paths, which [MobilityDB](https://github.com/MobilityDB/MobilityDB) computes and
[GeoServer](https://geoserver.org) or [MapServer](https://mapserver.org) publishes, each position
computed by [MEOS.js](https://github.com/MobilityDB/MEOS.js) at the clock of the page.

A map server reads plain geometries and knows no temporal type, so MobilityDB computes the path of
each trip with `trajectory` and stores it as a geometry (`sql/trips.sql`). The server publishes the
paths as any other layer, to this page as map images (WMS) and to any client as features (WFS).

The page holds every trip as a MEOS.js temporal point and asks MEOS for its position at each tick
of the clock (`positionAt` of `meos.js/viewer`); it computes no position of its own. The trips come
from one of two sources:

- **A file** — `public/data/trips.hexwkb`, one trip per line in hex WKB, SRID 4326.
- **A MobilityAPI collection** — with `?cid=<collection>`, the moving features of that collection of
  [MobilityAPI](https://github.com/MobilityDB/MobilityAPI), read from its `tgsequence` resources and
  drawn without paths.

## Run

It needs MobilityDB and a GeoServer or a MapServer that reaches it. With GeoServer:

```bash
npm run meosjs      # vendor/meos.js, some minutes the first time
npm install
npm run data        # writes public/data/trips.hexwkb from MobilityDB's BerlinMOD trips
createdb trips
psql -d trips -f sql/trips.sql < public/data/trips.hexwkb
npm run paths       # publishes the paths in GeoServer
npm run dev         # serves the page; open the address it prints
```

The page uses a MEOS.js newer than its last release, which `npm run meosjs` builds with Docker into
`vendor/meos.js`, once for each commit `tools/build_meosjs.sh` names.

`npm run data` reads `meos/examples/data/berlinmod_trips.csv` of MobilityDB (SRID 3857) and has
MEOS.js transform it once to SRID 4326. `node tools/prepare_trips.mjs <path-or-url>` reads another
file of the same layout.

`npm run paths` replaces the workspace `mobility` of GeoServer. `GEOSERVER_ORIGIN`
(`http://localhost:8080` by default), `GEOSERVER_USER` and `GEOSERVER_PASSWORD` name the GeoServer,
and `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER` and `PGPASSWORD` the database as GeoServer reaches it.

The dev and preview servers proxy `/ows` to the services of the map server, whose address is
`OWS_URL`, by default the workspace of that GeoServer.

### With MapServer

`mapserver/mapserver.map` declares the layer of the paths, so MapServer takes the place of
`npm run paths`. The variables `PGDATABASE`, `PGUSER` and `PGPASSWORD` name the database:

```bash
docker run -d --name mapserver -p 8081:80 --add-host host.docker.internal:host-gateway \
  -v "$PWD/mapserver:/etc/mapserver:ro" -e MS_MAPFILE=/etc/mapserver/mapserver.map \
  -e PGHOST=host.docker.internal -e PGDATABASE -e PGUSER -e PGPASSWORD \
  camptocamp/mapserver:8.6
OWS_URL=http://localhost:8081/ npm run dev
```

### With a collection of MobilityAPI

To show a MobilityAPI collection, open the page with `?cid=<collection>`. The dev and preview
servers proxy `/collections` to MobilityAPI at `http://localhost:8088`, or at `MFAPI_ORIGIN`:

```bash
MFAPI_ORIGIN=http://localhost:8088 npm run dev
```

## Check

```bash
npm test            # every trip of the file decodes and positionAt answers its first and
                    # last positions as its MF-JSON states them; the same trips, given as
                    # the documents a MobilityAPI collection answers, read back as the same
                    # trips (no server needed)
npm run test:paths  # the path of every trip that the map server of OWS_URL serves is
                    # the one MEOS.js computes from the same trip of the file
npm run build       # type-checks and builds the page into dist/
```
