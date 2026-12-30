// Publish the table paths of sql/trips.sql in GeoServer through its REST interface: the workspace
// mobility, its PostGIS store on MobilityDB, the layer paths and its style, a line in the color of
// the trips. Running it again replaces the workspace.
//
//   node tools/publish_paths.mjs
//
// GEOSERVER_ORIGIN, GEOSERVER_USER and GEOSERVER_PASSWORD name the GeoServer; PGHOST, PGPORT,
// PGDATABASE, PGUSER and PGPASSWORD the database, as GeoServer reaches it.

const env = process.env;
const ORIGIN = env.GEOSERVER_ORIGIN ?? 'http://localhost:8080';
const LOGIN = `${env.GEOSERVER_USER ?? 'admin'}:${env.GEOSERVER_PASSWORD ?? 'geoserver'}`;
const WORKSPACE = 'mobility';

async function rest(method, path, body, type = 'application/json', allowed = []) {
	const res = await fetch(`${ORIGIN}/geoserver/rest/${path}`, {
		method,
		headers: {
			Authorization: `Basic ${Buffer.from(LOGIN).toString('base64')}`,
			'Content-Type': type,
		},
		body: typeof body === 'object' ? JSON.stringify(body) : body,
	});
	if (!res.ok && !allowed.includes(res.status))
		throw new Error(`${method} ${path}: HTTP ${res.status} ${await res.text()}`);
}

const STYLE = `<StyledLayerDescriptor version="1.0.0" xmlns="http://www.opengis.net/sld">
	<NamedLayer><Name>paths</Name><UserStyle><FeatureTypeStyle><Rule><LineSymbolizer><Stroke>
		<CssParameter name="stroke">#1778BE</CssParameter>
		<CssParameter name="stroke-width">1</CssParameter>
	</Stroke></LineSymbolizer></Rule></FeatureTypeStyle></UserStyle></NamedLayer>
</StyledLayerDescriptor>`;

await rest('DELETE', `workspaces/${WORKSPACE}?recurse=true`, undefined, undefined, [404]);
await rest('POST', 'workspaces', { workspace: { name: WORKSPACE } });
await rest('POST', `workspaces/${WORKSPACE}/styles?name=paths`, STYLE,
	'application/vnd.ogc.sld+xml');
await rest('POST', `workspaces/${WORKSPACE}/datastores`, {
	dataStore: {
		name: 'mobilitydb',
		connectionParameters: {
			entry: Object.entries({
				dbtype: 'postgis',
				host: env.PGHOST ?? 'localhost',
				port: env.PGPORT ?? '5432',
				database: env.PGDATABASE ?? 'trips',
				user: env.PGUSER ?? 'postgres',
				passwd: env.PGPASSWORD ?? '',
				'Expose primary keys': 'true',
			}).map(([key, $]) => ({ '@key': key, $ })),
		},
	},
});
// numDecimals: the digits of a coordinate WFS writes
await rest('POST', `workspaces/${WORKSPACE}/datastores/mobilitydb/featuretypes`, {
	featureType: { name: 'paths', srs: 'EPSG:4326', numDecimals: 9 },
});
await rest('PUT', `layers/${WORKSPACE}:paths`, {
	layer: { defaultStyle: { name: 'paths', workspace: WORKSPACE } },
});
console.log(`paths published in ${ORIGIN}/geoserver/${WORKSPACE}`);
