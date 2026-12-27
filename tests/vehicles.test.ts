import { describe, expect, it } from 'vitest';
import { buildVehicleDossier } from '$lib/server/verticals/vehicles';

describe('Vehicle dossier merger & red-flag verdict', () => {
	it('merges primary + WLTP + recalls + disabled tag + importer price without clobbering primary fields', () => {
		const dossier = buildVehicleDossier({
			plate: '58412903',
			primary: {
				mispar_rechev: 58412903,
				tozeret_nm: 'יונדאי קוריאה',
				degem_nm: 'AE-HEV',
				kinuy_mishari: 'IONIQ',
				shnat_yitzur: 2021,
				baalut: 'פרטי',
				tokef_dt: '2025-05-01',
				sug_delek_nm: 'חשמל/בנזין',
				tzeva_rechev: 'לבן',
			},
			source: 'MoT Private & Commercial',
			sourceResourceId: '053cea08-09bc-40ec-8f7a-156f0677aff3',
			isOffRoadOrCancelled: false,
			wltp: {
				merkav: 'סדאן',
				koah_sus: 141,
				nefah_manoa: 1580,
				CO2_WLTP: 102,
				// Deliberately colliding field name should NOT clobber primary kinuy_mishari
				kinuy_mishari: 'DIFFERENT_WLTP_NAME',
			},
			recallRows: [
				{
					RECALL_ID: 10442,
					SUG_RECALL: 'בטיחותי',
					SUG_TAKALA: 'מערכת בלימה',
					TEUR_TAKALA: 'עדכון תוכנת ABS',
					TAARICH_PTICHA: '2026-01-10',
				},
			],
			ownershipRows: [
				{ baalut_dt: 202104, baalut: 'השכרה/החכר' },
				{ baalut_dt: 202406, baalut: 'סוחר' },
				{ baalut_dt: 202408, baalut: 'פרטי' },
			],
			disabledTagRow: {
				'MISPAR RECHEV': 58412903,
				'TAARICH HAFAKAT TAG': 20240901,
				'SUG TAV': 1,
			},
			importerPriceRow: {
				shem_yevuan: 'כלמוביל בע"מ',
				mehir: 146900,
				shnat_yitzur: 2021,
			},
			sourcesChecked: [{ id: '053cea08', label: 'MoT Main', status: 'ok', latencyMs: 120 }],
			rawRecords: {},
			now: new Date('2026-12-26T12:00:00Z'),
		});

		// Primary commercialName must remain un-clobbered
		expect(dossier.core.commercialName).toBe('IONIQ');
		expect(dossier.wltp?.horsepower).toBe(141);
		expect(dossier.importerPrice?.priceNis).toBe(146900);
		expect(dossier.verdict.testStatus).toBe('expired');
		expect(dossier.verdict.openRecallsCount).toBe(1);
		expect(dossier.verdict.hasDisabledTag).toBe(true);
		expect(dossier.verdict.hasFormerRentalOrLeasing).toBe(true);
		// Dealer ('סוחר') excluded from ownership count
		expect(dossier.verdict.ownershipCount).toBe(2);
	});
});

import { beforeEach, vi } from 'vitest';
import { RESOURCES } from '$lib/server/resources';

vi.mock('$lib/server/datagov', () => ({ datastoreSearch: vi.fn() }));
vi.mock('$lib/server/wikimedia', () => ({
	lookupVehiclePhoto: vi.fn(async () => null),
}));

import { datastoreSearch } from '$lib/server/datagov';
import { enrichVehicleDossier, lookupVehicleCore } from '$lib/server/verticals/vehicles';
import { disabledTagTypeLabel } from '$lib/i18n';

const mockSearch = vi.mocked(datastoreSearch);

const CARNIVAL = {
	mispar_rechev: 81198202,
	tozeret_nm: 'קיה',
	kinuy_mishari: 'CARNIVAL',
	shnat_yitzur: 2022,
};

type Handler = (filters: Record<string, unknown> | undefined) => Record<string, unknown>[] | 'fail';

/** Route mocked datastore calls by resource id. Unlisted resources return no records. */
function routeDatastore(handlers: Record<string, Handler>) {
	mockSearch.mockImplementation(async (opts) => {
		if (!opts)
			return {
				records: [],
				total: 0,
				resourceId: '',
				cached: false,
				latencyMs: 0,
			};
		const handler = handlers[opts.resourceId];
		const out = handler ? handler(opts.filters) : [];
		if (out === 'fail') throw new Error('upstream timeout');
		return {
			records: out,
			total: out.length,
			resourceId: opts.resourceId,
			cached: false,
			latencyMs: 5,
		};
	});
}

const tagRow = (sugTav: number, date: unknown = 20240307) => ({
	'MISPAR RECHEV': 81198202,
	'TAARICH HAFAKAT TAG': date,
	'SUG TAV': sugTav,
});

describe('Disabled parking tag in lookupVehicleCore', () => {
	beforeEach(() => mockSearch.mockReset());

	it('fetches the disabled tag in parallel with the main MoT record and formats the issue date', async () => {
		let releaseMain: () => void = () => {};
		const mainGate = new Promise<void>((resolve) => (releaseMain = resolve));
		let tagRequestedBeforeMainResolved = false;
		mockSearch.mockImplementation(async (opts) => {
			if (!opts)
				return {
					records: [],
					total: 0,
					resourceId: '',
					cached: false,
					latencyMs: 0,
				};
			if (opts.resourceId === RESOURCES.VEHICLE_MAIN) {
				await mainGate;
				return {
					records: [CARNIVAL],
					total: 1,
					resourceId: opts.resourceId,
					cached: false,
					latencyMs: 5,
				};
			}
			if (opts.resourceId === RESOURCES.VEHICLE_DISABLED_TAG) {
				tagRequestedBeforeMainResolved = true;
				expect(opts.filters).toEqual({ 'MISPAR RECHEV': 81198202 });
				return {
					records: [tagRow(1)],
					total: 1,
					resourceId: opts.resourceId,
					cached: false,
					latencyMs: 5,
				};
			}
			return {
				records: [],
				total: 0,
				resourceId: opts.resourceId,
				cached: false,
				latencyMs: 5,
			};
		});

		const pending = lookupVehicleCore('81198202');
		await Promise.resolve();
		releaseMain();
		const core = await pending;

		expect(tagRequestedBeforeMainResolved).toBe(true);
		expect(core.found).toBe(true);
		expect(core.core.commercialName).toBe('CARNIVAL');
		expect(core.disabledTag).toEqual({
			status: 'active',
			issueDate: '2024-03-07',
			tagType: 1,
		});
		expect(core.verdict.hasDisabledTag).toBe(true);
		expect(core.rawRecords['Disabled Tag']).toEqual(tagRow(1));
	});

	it.each([
		[2, '2024-03-07'],
		[7, '2024-03-07'],
	])('keeps tag type code %i and formats date', async (code, date) => {
		routeDatastore({
			[RESOURCES.VEHICLE_MAIN]: () => [CARNIVAL],
			[RESOURCES.VEHICLE_DISABLED_TAG]: () => [tagRow(code)],
		});
		const core = await lookupVehicleCore('81198202');
		expect(core.disabledTag?.tagType).toBe(code);
		expect(core.disabledTag?.issueDate).toBe(date);
	});

	it('accepts an already formatted issue date and snake_case field names', async () => {
		routeDatastore({
			[RESOURCES.VEHICLE_MAIN]: () => [CARNIVAL],
			[RESOURCES.VEHICLE_DISABLED_TAG]: () => [
				{
					MISPAR_RECHEV: 81198202,
					TAARICH_HAFAKAT_TAG: '2024-03-07T00:00:00',
					SUG_TAV: '1',
				},
			],
		});
		const core = await lookupVehicleCore('81198202');
		expect(core.disabledTag).toEqual({
			status: 'active',
			issueDate: '2024-03-07',
			tagType: 1,
		});
	});

	it('reports none when the plate has no disabled tag', async () => {
		routeDatastore({ [RESOURCES.VEHICLE_MAIN]: () => [CARNIVAL] });
		const core = await lookupVehicleCore('81198202');
		expect(core.disabledTag).toEqual({ status: 'none' });
		expect(core.verdict.hasDisabledTag).toBe(false);
	});

	it('returns a found dossier when the plate exists only in the disabled-tag registry', async () => {
		routeDatastore({ [RESOURCES.VEHICLE_DISABLED_TAG]: () => [tagRow(2)] });
		const core = await lookupVehicleCore('81198202');
		expect(core.found).toBe(true);
		expect(core.disabledTagOnly).toBe(true);
		expect(core.disabledTag).toEqual({
			status: 'active',
			issueDate: '2024-03-07',
			tagType: 2,
		});

		const enriched = await enrichVehicleDossier(core);
		expect(enriched.found).toBe(true);
		expect(enriched.disabledTagOnly).toBe(true);
		expect(enriched.disabledTag).toEqual({
			status: 'active',
			issueDate: '2024-03-07',
			tagType: 2,
		});
		expect(enriched.core.make).toBe('');
	});

	it('returns not found when neither the vehicle registries nor the tag registry have the plate', async () => {
		routeDatastore({});
		const core = await lookupVehicleCore('1234567');
		expect(core.found).toBe(false);
		expect(core.disabledTag).toEqual({ status: 'none' });
	});

	it('marks the tag unavailable (not none) when the tag registry fails, keeping the vehicle', async () => {
		routeDatastore({
			[RESOURCES.VEHICLE_MAIN]: () => [CARNIVAL],
			[RESOURCES.VEHICLE_DISABLED_TAG]: () => 'fail',
		});
		const core = await lookupVehicleCore('81198202');
		expect(core.found).toBe(true);
		expect(core.disabledTag).toEqual({ status: 'unavailable' });
		expect(core.verdict.hasDisabledTag).toBe(false);
	});

	it('keeps the core disabled tag through enrichment without querying the tag registry again', async () => {
		routeDatastore({
			[RESOURCES.VEHICLE_MAIN]: () => [CARNIVAL],
			[RESOURCES.VEHICLE_DISABLED_TAG]: () => [tagRow(1)],
		});
		const core = await lookupVehicleCore('81198202');
		mockSearch.mockClear();
		routeDatastore({ [RESOURCES.VEHICLE_DISABLED_TAG]: () => 'fail' });
		const enriched = await enrichVehicleDossier(core);
		expect(
			mockSearch.mock.calls.some(([o]) => o.resourceId === RESOURCES.VEHICLE_DISABLED_TAG),
		).toBe(false);
		expect(enriched.disabledTag).toEqual({
			status: 'active',
			issueDate: '2024-03-07',
			tagType: 1,
		});
		expect(enriched.core.commercialName).toBe('CARNIVAL');
		expect(enriched.rawRecords['Disabled Tag']).toEqual(tagRow(1));
	});

	it('retries the tag registry during enrichment when the core check was unavailable', async () => {
		routeDatastore({
			[RESOURCES.VEHICLE_MAIN]: () => [CARNIVAL],
			[RESOURCES.VEHICLE_DISABLED_TAG]: () => 'fail',
		});
		const core = await lookupVehicleCore('81198202');
		routeDatastore({ [RESOURCES.VEHICLE_DISABLED_TAG]: () => [tagRow(1)] });
		const enriched = await enrichVehicleDossier(core);
		expect(enriched.disabledTag).toEqual({
			status: 'active',
			issueDate: '2024-03-07',
			tagType: 1,
		});
		expect(enriched.sourcesChecked.filter((s) => s.label === 'Disabled Tag')).toHaveLength(1);
	});

	it('stays unavailable through enrichment when the retry also fails', async () => {
		routeDatastore({
			[RESOURCES.VEHICLE_MAIN]: () => [CARNIVAL],
			[RESOURCES.VEHICLE_DISABLED_TAG]: () => 'fail',
		});
		const core = await lookupVehicleCore('81198202');
		const enriched = await enrichVehicleDossier(core);
		expect(enriched.disabledTag).toEqual({ status: 'unavailable' });
	});
});

describe('disabledTagTypeLabel', () => {
	it('maps known codes in HE/EN/AR and falls back for unknown codes', () => {
		expect(disabledTagTypeLabel(1, 'he')).toBe('רגיל');
		expect(disabledTagTypeLabel(1, 'en')).toBe('Regular');
		expect(disabledTagTypeLabel(1, 'ar')).toBe('عادي');
		expect(disabledTagTypeLabel(2, 'he')).toBe('כיסא גלגלים');
		expect(disabledTagTypeLabel(2, 'en')).toBe('Wheelchair');
		expect(disabledTagTypeLabel(2, 'ar')).toBe('كرسي متحرك');
		expect(disabledTagTypeLabel(7, 'en')).toBe('Code 7');
		expect(disabledTagTypeLabel(7, 'he')).toBe('קוד 7');
		expect(disabledTagTypeLabel(7, 'ar')).toBe('رمز 7');
		expect(disabledTagTypeLabel(undefined, 'en')).toBe('—');
	});
});
