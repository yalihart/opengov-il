import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { classifyQuery, type SearchScope } from '$lib/search/classifier';
import { autocompleteVehiclePlate } from '$lib/server/verticals/vehicles';
import { searchEntities } from '$lib/server/verticals/entities';
import { getLiveFlights } from '$lib/server/verticals/flights';

export const GET: RequestHandler = async ({ url }) => {
	const q = (url.searchParams.get('q') ?? '').trim();
	const scope = (url.searchParams.get('scope') ?? 'all') as SearchScope;
	if (!q) {
		return json({ intent: { kind: 'general', normalized: '' }, items: [] });
	}

	const intent = classifyQuery(q, scope);
	const items: Array<Record<string, unknown>> = [];

	if (intent.kind === 'vehicle' && !intent.partial) {
		const hit = await autocompleteVehiclePlate(intent.normalized);
		if (hit) {
			items.push({ kind: 'vehicle', ...hit, href: `/vehicles/${hit.plate}` });
		} else {
			items.push({
				kind: 'vehicle_direct',
				plate: intent.normalized,
				href: `/vehicles/${intent.normalized}`
			});
		}
	} else if (intent.kind === 'pet') {
		items.push({
			kind: 'pet',
			chip: intent.normalized,
			href: `/pets/${intent.normalized}`
		});
	} else if (intent.kind === 'entity') {
		const hits = await searchEntities(intent.normalized, 5);
		for (const h of hits) {
			items.push({ ...h, entityKind: h.kind, kind: 'entity', href: `/entities/${h.id}` });
		}
	} else if (intent.kind === 'flight') {
		const res = await getLiveFlights({ query: intent.normalized, limit: 5 });
		for (const f of res.flights) {
			items.push({
				kind: 'flight',
				flightCode: f.flightCode,
				airline: f.airline,
				direction: f.direction,
				airportCode: f.airportCode,
				cityEn: f.cityEn,
				cityHe: f.cityHe,
				statusEn: f.statusEn,
				statusHe: f.statusHe,
				scheduledTime: f.scheduledTime,
				href: `/flights?q=${encodeURIComponent(f.flightCode)}`
			});
		}
	} else if (q.length >= 2) {
		const hits = await searchEntities(q, 5);
		for (const h of hits) {
			items.push({ ...h, entityKind: h.kind, kind: 'entity', href: `/entities/${h.id}` });
		}
	}

	return json({ intent, items });
};
