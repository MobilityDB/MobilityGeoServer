import { defineConfig } from 'vite';

// The page calls a MobilityAPI tier same-origin when ?cid= names a collection;
// the dev server proxies its paths to the tier (default http://localhost:8088,
// override with MFAPI_ORIGIN). It asks GeoServer for the paths of the trips the same way
// (default http://localhost:8080, override with GEOSERVER_ORIGIN).
const origin = process.env.MFAPI_ORIGIN ?? 'http://localhost:8088';
const geoserver = process.env.GEOSERVER_ORIGIN ?? 'http://localhost:8080';
const proxy = {
	'/collections': { target: origin, changeOrigin: true },
	'/geoserver': { target: geoserver, changeOrigin: true },
};

export default defineConfig({
	server: { proxy },
	preview: { proxy },
	// meos.js ships its own wasm, resolved at runtime
	optimizeDeps: { exclude: ['meos.js'] },
});
