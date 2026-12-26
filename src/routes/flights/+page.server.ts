import type { PageServerLoad } from './$types';
import { getLiveFlights, LAND_BORDER_CROSSINGS } from '$lib/server/verticals/flights';

export const load: PageServerLoad = async ({ url }) => {
	const q = url.searchParams.get('q') ?? '';
	const dirParam = url.searchParams.get('dir');
	const direction: 'A' | 'D' | 'all' = dirParam === 'A' || dirParam === 'D' ? dirParam : 'all';

	try {
		const data = await getLiveFlights({ direction, query: q || undefined, limit: 150 });
		return {
			flights: data.flights,
			total: data.total,
			fetchedAt: data.fetchedAt,
			initialQuery: q,
			borders: LAND_BORDER_CROSSINGS,
			error: null
		};
	} catch (err) {
		return {
			flights: [],
			total: 0,
			fetchedAt: new Date().toISOString(),
			initialQuery: q,
			borders: LAND_BORDER_CROSSINGS,
			error: err instanceof Error ? err.message : 'Unable to fetch live flights'
		};
	}
};
