// Check the layer the page draws: the path of every trip that the map server serves, computed
// by trajectory in MobilityDB, is the one MEOS.js computes from the same trip of the file, and the
// map image of the layer is drawn.
//
//   node tools/check_paths.ts [path-of-a-trips.hexwkb]
//
// OWS_URL is the address of the services of the map server, as in vite.config.ts.

import { readFileSync } from 'node:fs';
import { initMeos } from 'meos.js';
import { tgeompointsFromHexWKB } from 'meos.js/viewer';

const DATA = process.argv[2] ?? new URL('../public/data/trips.hexwkb', import.meta.url);
const OWS = process.env.OWS_URL ??
	`${process.env.GEOSERVER_ORIGIN ?? 'http://localhost:8080'}/geoserver/mobility/ows`;

await initMeos();
let failures = 0;
const fail = (what: string) => { failures++; console.log(`FAILED: ${what}`); };

/* Equal up to the digits the map server writes */
const same = (a: any, b: any): boolean => Array.isArray(a)
	? Array.isArray(b) && a.length === b.length && a.every((v, i) => same(v, b[i]))
	: Math.abs(a - b) <= 1e-9;

const trips = tgeompointsFromHexWKB(readFileSync(DATA, 'utf8'));
const res = await fetch(`${OWS}?service=WFS&version=2.0.0&request=GetFeature&typeNames=paths` +
	'&outputFormat=application/json&srsName=EPSG:4326');
const { features } = await res.json() as { features: any[] };
const paths = new Map(features.map(f => [Number(f.properties.id), f.geometry]));
if (features.length !== trips.length || paths.size !== trips.length)
	fail(`${features.length} paths served for ${trips.length} trips`);
trips.forEach((trip, i) => {
	const path = JSON.parse(trip.trajectory().asGeoJSON(0, 15, null));
	const served = paths.get(i + 1);
	if (served?.type !== path.type || !same(served.coordinates, path.coordinates))
		fail(`trip ${i}: its path`);
});

const image = await fetch(`${OWS}?service=WMS&version=1.1.1&request=GetMap&layers=paths&styles=` +
	'&srs=EPSG:3857&bbox=473000,6580000,499000,6605000&width=256&height=256&format=image/png');
if (image.headers.get('content-type') !== 'image/png')
	fail(`the map image: ${(await image.text()).slice(0, 200)}`);

console.log(`${trips.length} trips, ${features.length} paths served; ${failures} failed`);
process.exit(failures ? 1 : 0);
