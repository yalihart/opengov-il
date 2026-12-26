import type { PageServerLoad } from './$types';
import { lookupPetMicrochip } from '$lib/server/verticals/pets';

export const load: PageServerLoad = async ({ params }) => {
	const result = await lookupPetMicrochip(params.chip);
	return { result };
};
