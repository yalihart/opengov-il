import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getLiveFlights } from '$lib/server/verticals/flights';

export const GET: RequestHandler = async ({ url }) => {
	const direction = (url.searchParams.get('dir') ?? 'all') as 'A' | 'D' | 'all';
	const q = url.searchParams.get('q') ?? undefined;
	const limit = Math.min(Math.max(Number(url.searchParams.get('limit') ?? 120), 1), 500);
	try {
		const result = await getLiveFlights({ direction, query: q, limit });
		return json(result);
	} catch (err) {
		return json(
			{ flights: [], total: 0, error: err instanceof Error ? err.message : 'Upstream lookup failed' },
			{ status: 502 }
		);
	}
};
