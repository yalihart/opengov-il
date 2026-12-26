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
				tzeva_rechev: 'לבן'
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
				kinuy_mishari: 'DIFFERENT_WLTP_NAME'
			},
			recallRows: [
				{
					RECALL_ID: 10442,
					SUG_RECALL: 'בטיחותי',
					SUG_TAKALA: 'מערכת בלימה',
					TEUR_TAKALA: 'עדכון תוכנת ABS',
					TAARICH_PTICHA: '2026-01-10'
				}
			],
			ownershipRows: [
				{ baalut_dt: 202104, baalut: 'השכרה/החכר' },
				{ baalut_dt: 202406, baalut: 'סוחר' },
				{ baalut_dt: 202408, baalut: 'פרטי' }
			],
			disabledTagRow: {
				'MISPAR RECHEV': 58412903,
				'TAARICH HAFAKAT TAG': 20240901,
				'SUG TAV': 1
			},
			importerPriceRow: {
				shem_yevuan: 'כלמוביל בע"מ',
				mehir: 146900,
				shnat_yitzur: 2021
			},
			sourcesChecked: [{ id: '053cea08', label: 'MoT Main', status: 'ok', latencyMs: 120 }],
			rawRecords: {},
			now: new Date('2026-12-26T12:00:00Z')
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
