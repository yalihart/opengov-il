import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
	queryEvChargers,
	queryMaaleAdumimShelters,
	querySpatialInfra,
	type GeoLayerKind
} from '$lib/server/verticals/infra';

const VALID_LAYERS = new Set<GeoLayerKind>(['shelters', 'antennas', 'transit']);

export const GET: RequestHandler = async ({ url }) => {
	const mode = url.searchParams.get('mode') ?? 'spatial';
	const q = url.searchParams.get('q') ?? undefined;

	try {
		if (mode === 'ev') {
			const rows = await queryEvChargers(q, 150);
			return json({ rows });
		}
		if (mode === 'ma-shelters') {
			const rows = await queryMaaleAdumimShelters(q, 120);
			return json({ rows });
		}

		const layersParam = (url.searchParams.get('layers') ?? 'shelters,antennas').split(',');
		const layers = layersParam.filter((l): l is GeoLayerKind => VALID_LAYERS.has(l as GeoLayerKind));
		const latRaw = url.searchParams.get('lat');
		const lonRaw = url.searchParams.get('lon');
		const lat = latRaw !== null ? Number(latRaw) : undefined;
		const lon = lonRaw !== null ? Number(lonRaw) : undefined;
		const radiusKm = Number(url.searchParams.get('radius') ?? 15);

		const points = await querySpatialInfra({
			layers: layers.length > 0 ? layers : ['shelters', 'antennas'],
			city: q,
			lat: Number.isFinite(lat) ? lat : undefined,
			lon: Number.isFinite(lon) ? lon : undefined,
			radiusKm: Number.isFinite(radiusKm) ? Math.min(Math.max(radiusKm, 1), 100) : 15,
			limit: 250
		});

		return json({ points });
	} catch (err) {
		return json(
			{ points: [], rows: [], error: err instanceof Error ? err.message : 'Upstream lookup failed' },
			{ status: 502 }
		);
	}
};
