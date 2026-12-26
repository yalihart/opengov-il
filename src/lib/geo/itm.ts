/**
 * Accurate EPSG:2039 (Israel Transverse Mercator / Israel 1993) to WGS84 (EPSG:4326) conversion.
 *
 * Parameters from Survey of Israel / EPSG:2039:
 * - Ellipsoid: GRS80 (a = 6378137.0, 1/f = 298.257222101)
 * - Projection: Transverse Mercator
 *   - Origin latitude:  31°44'03.8170" N (31.73439361111111°)
 *   - Origin longitude: 35°12'16.2610" E (35.20451694444445°)
 *   - Scale factor k0:  1.0000067
 *   - False easting:    219529.584 m
 *   - False northing:   626907.390 m
 * Note: Israel 1993 (GRS80) and WGS84 agree to <1m across Israel.
 */

export interface Wgs84Point {
	lat: number;
	lon: number;
}

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

const GRS80_A = 6378137.0;
const GRS80_F = 1 / 298.257222101;
const GRS80_E2 = 2 * GRS80_F - GRS80_F * GRS80_F;
const GRS80_EP2 = GRS80_E2 / (1 - GRS80_E2);

const LAT0 = (31 + 44 / 60 + 3.817 / 3600) * DEG2RAD;
const LON0 = (35 + 12 / 60 + 16.261 / 3600) * DEG2RAD;
const K0 = 1.0000067;
const FE = 219529.584;
const FN = 626907.39;

function meridionalArc(phi: number, a: number, e2: number): number {
	const e4 = e2 * e2;
	const e6 = e4 * e2;
	return (
		a *
		((1 - e2 / 4 - (3 * e4) / 64 - (5 * e6) / 256) * phi -
			((3 * e2) / 8 + (3 * e4) / 32 + (45 * e6) / 1024) * Math.sin(2 * phi) +
			((15 * e4) / 256 + (45 * e6) / 1024) * Math.sin(4 * phi) -
			((35 * e6) / 3072) * Math.sin(6 * phi))
	);
}

const M0 = meridionalArc(LAT0, GRS80_A, GRS80_E2);

export function itmToWgs84(x: number, y: number): Wgs84Point | null {
	if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
	if (x < 80_000 || x > 400_000 || y < 300_000 || y > 900_000) return null;

	const dx = x - FE;
	const dy = y - FN;
	const m = M0 + dy / K0;

	const e2 = GRS80_E2;
	const e4 = e2 * e2;
	const e6 = e4 * e2;
	const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
	const mu = m / (GRS80_A * (1 - e2 / 4 - (3 * e4) / 64 - (5 * e6) / 256));

	const phi1 =
		mu +
		((3 * e1) / 2 - (27 * Math.pow(e1, 3)) / 32) * Math.sin(2 * mu) +
		((21 * e1 * e1) / 16 - (55 * Math.pow(e1, 4)) / 32) * Math.sin(4 * mu) +
		((151 * Math.pow(e1, 3)) / 96) * Math.sin(6 * mu) +
		((1097 * Math.pow(e1, 4)) / 512) * Math.sin(8 * mu);

	const sinPhi1 = Math.sin(phi1);
	const cosPhi1 = Math.cos(phi1);
	const tanPhi1 = Math.tan(phi1);

	const n1 = GRS80_A / Math.sqrt(1 - e2 * sinPhi1 * sinPhi1);
	const r1 = (GRS80_A * (1 - e2)) / Math.pow(1 - e2 * sinPhi1 * sinPhi1, 1.5);
	const t1 = tanPhi1 * tanPhi1;
	const c1 = GRS80_EP2 * cosPhi1 * cosPhi1;
	const d = dx / (n1 * K0);

	const d2 = d * d;
	const d3 = d2 * d;
	const d4 = d2 * d2;
	const d5 = d4 * d;
	const d6 = d4 * d2;

	const lat =
		phi1 -
		((n1 * tanPhi1) / r1) *
			(d2 / 2 -
				((5 + 3 * t1 + 10 * c1 - 4 * c1 * c1 - 9 * GRS80_EP2) * d4) / 24 +
				((61 + 90 * t1 + 298 * c1 + 45 * t1 * t1 - 252 * GRS80_EP2 - 3 * c1 * c1) * d6) / 720);

	const lon =
		LON0 +
		(d -
			((1 + 2 * t1 + c1) * d3) / 6 +
			((5 - 2 * c1 + 28 * t1 - 3 * c1 * c1 + 8 * GRS80_EP2 + 24 * t1 * t1) * d5) / 120) /
			cosPhi1;

	return {
		lat: Number((lat * RAD2DEG).toFixed(6)),
		lon: Number((lon * RAD2DEG).toFixed(6))
	};
}

export function haversineKm(a: Wgs84Point, b: Wgs84Point): number {
	const r = 6371;
	const dLat = (b.lat - a.lat) * DEG2RAD;
	const dLon = (b.lon - a.lon) * DEG2RAD;
	const lat1 = a.lat * DEG2RAD;
	const lat2 = b.lat * DEG2RAD;
	const h =
		Math.sin(dLat / 2) * Math.sin(dLat / 2) +
		Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
	return 2 * r * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}
