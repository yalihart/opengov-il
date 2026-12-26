import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { lookupPledgeById } from '$lib/server/verticals/vehicles';

export const GET: RequestHandler = async ({ params }) => {
	try {
		const record = await lookupPledgeById(params.id);
		return json({ found: Boolean(record), record });
	} catch (err) {
		return json(
			{ found: false, error: err instanceof Error ? err.message : 'Upstream lookup failed' },
			{ status: 502 }
		);
	}
};
