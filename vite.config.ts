import { defineConfig } from 'vite';

// The page calls a MobilityAPI tier same-origin when ?cid= names a collection;
// the dev server proxies its paths to the tier (default http://localhost:8088,
// override with MFAPI_ORIGIN). It asks the map server for the paths of the trips the same
// way, at /ows: OWS_URL is the address where a GeoServer or a MapServer answers the services of the
// OGC (default the workspace tools/publish_paths.mjs makes in the GeoServer of GEOSERVER_ORIGIN).
const origin = process.env.MFAPI_ORIGIN ?? 'http://localhost:8088';
const ows = new URL(process.env.OWS_URL ??
	`${process.env.GEOSERVER_ORIGIN ?? 'http://localhost:8080'}/geoserver/mobility/ows`);
const proxy = {
	'/collections': { target: origin, changeOrigin: true },
	'/ows': {
		target: ows.origin, changeOrigin: true,
		rewrite: (path: string) => path.replace(/^\/ows/, ows.pathname),
	},
};

export default defineConfig({
	server: { proxy },
	preview: { proxy },
	// meos.js ships its own wasm, resolved at runtime
	optimizeDeps: { exclude: ['meos.js'] },
});
