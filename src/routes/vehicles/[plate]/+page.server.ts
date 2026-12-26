import type { PageServerLoad } from './$types';
import { lookupVehicleCore } from '$lib/server/verticals/vehicles';

export const load: PageServerLoad = async ({ params }) => {
	const core = await lookupVehicleCore(params.plate);
	return {
		core
	};
};
