import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { searchEntities } from '$lib/server/verticals/entities';

export const GET: RequestHandler = async ({ url }) => {
	const q = (url.searchParams.get('q') ?? '').trim();
	const limit = Math.min(Math.max(Number(url.searchParams.get('limit') ?? 20), 1), 50);
	if (!q) return json({ items: [] });
	try {
		const items = await searchEntities(q, limit);
		return json({ items });
	} catch (err) {
		return json(
			{ items: [], error: err instanceof Error ? err.message : 'Upstream lookup failed' },
			{ status: 502 }
		);
	}
};
