import { extractDigits, formatMicrochip } from '$lib/search/classifier';

export interface PetRecord {
	chip: string;
	formattedChip: string;
	name?: string;
	breed?: string;
	color?: string;
	sex?: string;
	birthYear?: string;
	municipality?: string;
	rabiesVaccineDate?: string;
	rabiesValidUntil?: string;
	rabiesValid?: boolean;
	raw?: Record<string, unknown>;
}

export interface PetLookupResult {
	chip: string;
	formattedChip: string;
	validChipFormat: boolean;
	status: 'found' | 'not_found' | 'unavailable';
	adapterName: string;
	record?: PetRecord;
	officialPortalUrl: string;
	note?: string;
}

/**
 * Pluggable server adapter interface for Israeli 15-digit pet microchip lookups.
 * Swap in a live implementation via setDogsAdapter() once an official endpoint is verified.
 */
export interface DogsAdapter {
	readonly name: string;
	lookupByChip(chip15: string): Promise<PetLookupResult>;
}

export const MOAG_OFFICIAL_PORTAL_URL = 'https://dogsearch.moag.gov.il/#/pages/pets';

export class MoagPortalFallbackAdapter implements DogsAdapter {
	readonly name = 'moag-portal-fallback';

	async lookupByChip(rawChip: string): Promise<PetLookupResult> {
		const chip = extractDigits(rawChip);
		const validChipFormat = chip.length === 15;
		return {
			chip,
			formattedChip: formatMicrochip(chip),
			validChipFormat,
			status: 'unavailable',
			adapterName: this.name,
			officialPortalUrl: MOAG_OFFICIAL_PORTAL_URL,
			note: 'Live upstream MoAG dog registry endpoint is not currently published on data.gov.il; use the official Ministry of Agriculture portal.'
		};
	}
}

let activeAdapter: DogsAdapter = new MoagPortalFallbackAdapter();

export function setDogsAdapter(adapter: DogsAdapter): void {
	activeAdapter = adapter;
}

export function getDogsAdapter(): DogsAdapter {
	return activeAdapter;
}

export async function lookupPetMicrochip(rawChip: string): Promise<PetLookupResult> {
	return activeAdapter.lookupByChip(rawChip);
}
