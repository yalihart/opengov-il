import { describe, expect, it } from 'vitest';
import {
	lookupPetMicrochip,
	MOAG_OFFICIAL_PORTAL_URL,
	MoagPortalFallbackAdapter,
	setDogsAdapter,
	type DogsAdapter
} from '$lib/server/verticals/pets';

describe('Pluggable DogsAdapter', () => {
	it('returns graceful fallback to MoAG official portal by default', async () => {
		setDogsAdapter(new MoagPortalFallbackAdapter());
		const res = await lookupPetMicrochip('985112003456789');
		expect(res.validChipFormat).toBe(true);
		expect(res.status).toBe('unavailable');
		expect(res.officialPortalUrl).toBe(MOAG_OFFICIAL_PORTAL_URL);
		expect(res.formattedChip).toBe('985 112 003456789');
	});

	it('supports swapping in a custom live DogsAdapter', async () => {
		const mockAdapter: DogsAdapter = {
			name: 'mock-live',
			async lookupByChip(chip) {
				return {
					chip,
					formattedChip: chip,
					validChipFormat: chip.length === 15,
					status: 'found',
					adapterName: 'mock-live',
					officialPortalUrl: MOAG_OFFICIAL_PORTAL_URL,
					record: {
						chip,
						formattedChip: chip,
						name: 'Rex',
						breed: 'Canaan Dog',
						rabiesValid: true
					}
				};
			}
		};
		setDogsAdapter(mockAdapter);
		const res = await lookupPetMicrochip('985112003456789');
		expect(res.status).toBe('found');
		expect(res.record?.name).toBe('Rex');
		// Restore default
		setDogsAdapter(new MoagPortalFallbackAdapter());
	});
});
