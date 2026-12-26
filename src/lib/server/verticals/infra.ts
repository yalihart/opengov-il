import { datastoreSearch } from '../datagov';
import { RESOURCES } from '../resources';
import { appCache, TTL } from '../cache';
import { haversineKm, itmToWgs84 } from '$lib/geo/itm';

export type GeoLayerKind = 'shelters' | 'antennas' | 'transit';

export interface SpatialPoint {
	id: string;
	layer: GeoLayerKind;
	title: string;
	subtitle: string;
	city: string;
	municipality?: string;
	lat: number;
	lon: number;
	meta?: Record<string, string | number>;
	distanceKm?: number;
}

export interface EvChargerRow {
	id: string;
	operator: string;
	name: string;
	address: string;
	totalSockets: number;
	fastSockets: number;
	slowSockets: number;
}

export interface MaaleAdumimShelterRow {
	id: string;
	neighborhood: string;
	address: string;
	forAddress: string;
	municipality: string;
}

function asStr(v: unknown): string {
	if (v === null || v === undefined) return '';
	return String(v).trim();
}

function asNum(v: unknown): number {
	const n = Number(v);
	return Number.isFinite(n) ? n : 0;
}

/**
 * Load Be'er Sheva public shelters (WGS84), cached for 24h.
 */
async function loadBeerShevaShelters(): Promise<SpatialPoint[]> {
	const key = 'infra:shelters:bs';
	const cached = appCache.get<SpatialPoint[]>(key);
	if (cached) return cached;

	const res = await datastoreSearch({
		resourceId: RESOURCES.SHELTERS_BEER_SHEVA,
		limit: 500,
		timeoutMs: 8000
	});

	const points: SpatialPoint[] = [];
	for (const r of res.records) {
		const lat = asNum(r.lat);
		const lon = asNum(r.lon);
		if (lat > 29 && lat < 34 && lon > 33 && lon < 36) {
			points.push({
				id: `bs-${asStr(r._id)}`,
				layer: 'shelters',
				title: asStr(r.name) || 'מקלט ציבורי',
				subtitle: 'באר שבע · מקלט ציבורי',
				city: 'באר שבע',
				municipality: 'באר שבע (Be’er Sheva)',
				lat,
				lon
			});
		}
	}
	appCache.set(key, points, TTL.INFRA_LAYER);
	return points;
}

/**
 * Load Cellular Antennas (Active + Under Construction) with EPSG:2039 ITM -> WGS84 conversion, cached 24h.
 */
async function loadAntennas(): Promise<SpatialPoint[]> {
	const key = 'infra:antennas:all';
	const cached = appCache.get<SpatialPoint[]>(key);
	if (cached) return cached;

	const [activeRes, buildRes] = await Promise.allSettled([
		datastoreSearch({
			resourceId: RESOURCES.ANTENNAS_ACTIVE,
			limit: 5000,
			timeoutMs: 10000
		}),
		datastoreSearch({
			resourceId: RESOURCES.ANTENNAS_BUILD,
			limit: 500,
			timeoutMs: 8000
		})
	]);

	const points: SpatialPoint[] = [];

	if (activeRes.status === 'fulfilled') {
		for (const r of activeRes.value.records) {
			const x = asNum(r.X_ITM);
			const y = asNum(r.Y_ITM);
			const wgs = itmToWgs84(x, y);
			if (!wgs) continue;
			const city = asStr(r['עיר']) || asStr(r['רשות מקומית']);
			const company = asStr(r['חברה']);
			const tech = asStr(r['טכנולוגיית שידור']);
			points.push({
				id: `ant-${asStr(r.ID || r._id)}`,
				layer: 'antennas',
				title: `${company || 'אנטנה סלולרית'}${tech ? ` · ${tech}` : ''}`,
				subtitle: asStr(r['כתובת האתר']) || city,
				city,
				lat: wgs.lat,
				lon: wgs.lon,
				meta: {
					siteNo: asStr(r["מס' אתר"]),
					permit: asStr(r['היתר קרינה'])
				}
			});
		}
	}

	if (buildRes.status === 'fulfilled') {
		for (const r of buildRes.value.records) {
			const x = asNum(r.X_ITM);
			const y = asNum(r.Y_ITM);
			const wgs = itmToWgs84(x, y);
			if (!wgs) continue;
			const city = asStr(r['ישוב']);
			points.push({
				id: `antb-${asStr(r.ID || r._id)}`,
				layer: 'antennas',
				title: `${asStr(r['חברה']) || 'אתר בהקמה'} (בהקמה)`,
				subtitle: asStr(r['כתובת + תאור']) || city,
				city,
				lat: wgs.lat,
				lon: wgs.lon
			});
		}
	}

	appCache.set(key, points, TTL.INFRA_LAYER);
	return points;
}

/**
 * Load Transit Stops (WGS84), cached 24h (bounded slice for lean RAM on Kamatera).
 */
async function loadTransitStops(cityFilter?: string): Promise<SpatialPoint[]> {
	const cleanCity = cityFilter?.trim();
	const key = cleanCity ? `infra:transit:city:${cleanCity}` : 'infra:transit:sample';
	const cached = appCache.get<SpatialPoint[]>(key);
	if (cached) return cached;

	const res = await datastoreSearch({
		resourceId: RESOURCES.TRANSIT_STOPS,
		...(cleanCity ? { q: cleanCity } : {}),
		limit: cleanCity ? 400 : 1200,
		timeoutMs: 8000
	});

	const points: SpatialPoint[] = [];
	for (const r of res.records) {
		const lat = asNum(r.Lat);
		const lon = asNum(r.Long);
		if (lat > 29 && lat < 34 && lon > 33 && lon < 36) {
			points.push({
				id: `stop-${asStr(r.StationId || r._id)}`,
				layer: 'transit',
				title: `תחנה ${asStr(r.StationId)} · ${asStr(r.CityName)}`,
				subtitle: `${asStr(r.StationTypeName)} · ${asStr(r.MetropolinName)}`,
				city: asStr(r.CityName),
				lat,
				lon,
				meta: {
					stationId: asStr(r.StationId),
					operator: asStr(r.StationOperatorTypeName)
				}
			});
		}
	}
	appCache.set(key, points, TTL.INFRA_LAYER);
	return points;
}

/**
 * Query spatial points filtered by enabled layers, optional city keyword, and optional user lat/lon proximity.
 */
export async function querySpatialInfra(opts: {
	layers: GeoLayerKind[];
	city?: string;
	lat?: number;
	lon?: number;
	radiusKm?: number;
	limit?: number;
}): Promise<SpatialPoint[]> {
	const loaders: Promise<SpatialPoint[]>[] = [];
	if (opts.layers.includes('shelters')) loaders.push(loadBeerShevaShelters());
	if (opts.layers.includes('antennas')) loaders.push(loadAntennas());
	if (opts.layers.includes('transit')) loaders.push(loadTransitStops(opts.city));

	const settled = await Promise.allSettled(loaders);
	let all: SpatialPoint[] = [];
	for (const s of settled) {
		if (s.status === 'fulfilled') all = all.concat(s.value);
	}

	if (opts.city && opts.city.trim()) {
		const q = opts.city.trim().toLowerCase();
		all = all.filter(
			(p) =>
				p.city.toLowerCase().includes(q) ||
				p.title.toLowerCase().includes(q) ||
				p.subtitle.toLowerCase().includes(q)
		);
	}

	if (opts.lat !== undefined && opts.lon !== undefined && Number.isFinite(opts.lat) && Number.isFinite(opts.lon)) {
		const origin = { lat: opts.lat, lon: opts.lon };
		const radius = opts.radiusKm ?? 15;
		all = all
			.map((p) => ({ ...p, distanceKm: Number(haversineKm(origin, { lat: p.lat, lon: p.lon }).toFixed(2)) }))
			.filter((p) => (p.distanceKm ?? 999) <= radius)
			.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
	}

	return all.slice(0, opts.limit ?? 250);
}

/**
 * Search EV Chargers (address-based table; official datastore omits GPS coordinates).
 */
export async function queryEvChargers(query?: string, limit = 100): Promise<EvChargerRow[]> {
	const key = 'infra:ev:all';
	let all = appCache.get<EvChargerRow[]>(key);
	if (!all) {
		const res = await datastoreSearch({
			resourceId: RESOURCES.EV_CHARGERS,
			limit: 3000,
			timeoutMs: 9000
		});
		all = res.records.map((r) => ({
			id: `ev-${asStr(r.OBJECTID || r._id)}`,
			operator: asStr(r.op),
			name: asStr(r.name),
			address: asStr(r.Address),
			totalSockets: asNum(r.count),
			fastSockets: asNum(r.cnt_fast),
			slowSockets: asNum(r.cnt_slow)
		}));
		appCache.set(key, all, TTL.INFRA_LAYER);
	}

	let rows = all;
	if (query && query.trim()) {
		const q = query.trim().toLowerCase();
		rows = rows.filter(
			(r) =>
				r.address.toLowerCase().includes(q) ||
				r.name.toLowerCase().includes(q) ||
				r.operator.toLowerCase().includes(q)
		);
	}
	return rows.slice(0, limit);
}

/**
 * Search Ma'ale Adumim municipal shelters (address list without GPS coordinates).
 */
export async function queryMaaleAdumimShelters(query?: string, limit = 80): Promise<MaaleAdumimShelterRow[]> {
	const key = 'infra:shelters:ma';
	let all = appCache.get<MaaleAdumimShelterRow[]>(key);
	if (!all) {
		const res = await datastoreSearch({
			resourceId: RESOURCES.SHELTERS_MAALE_ADUMIM,
			limit: 600,
			timeoutMs: 8000
		});
		all = res.records.map((r) => ({
			id: `ma-${asStr(r.OBJECTID || r._id)}`,
			neighborhood: asStr(r.Neighborho),
			address: asStr(r.Shelter_Ad),
			forAddress: asStr(r.For_Adress),
			municipality: 'מעלה אדומים (Ma’ale Adumim)'
		}));
		appCache.set(key, all, TTL.INFRA_LAYER);
	}

	let rows = all;
	if (query && query.trim()) {
		const q = query.trim().toLowerCase();
		rows = rows.filter(
			(r) =>
				r.neighborhood.toLowerCase().includes(q) ||
				r.address.toLowerCase().includes(q) ||
				r.forAddress.toLowerCase().includes(q)
		);
	}
	return rows.slice(0, limit);
}
