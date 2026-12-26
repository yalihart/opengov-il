import type { PageServerLoad } from './$types';
import { lookupEntityById } from '$lib/server/verticals/entities';

export const load: PageServerLoad = async ({ params }) => {
	const entity = await lookupEntityById(params.id);
	return { entity };
};
