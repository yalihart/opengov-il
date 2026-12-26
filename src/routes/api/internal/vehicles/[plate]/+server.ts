import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { enrichVehicleDossier, lookupVehicleCore } from '$lib/server/verticals/vehicles';

export const GET: RequestHandler = async ({ params }) => {
	const core = await lookupVehicleCore(params.plate);
	if (!core.found) {
		return json(core);
	}
	const enriched = await enrichVehicleDossier(core);
	return json(enriched);
};
