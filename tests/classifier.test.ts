import { describe, expect, it } from 'vitest';
import { classifyQuery, formatIsraeliPlate, formatMicrochip } from '$lib/search/classifier';

describe('Universal search query classifier', () => {
	it('classifies 7- and 8-digit plates as vehicles', () => {
		expect(classifyQuery('123-45-678')).toEqual({ kind: 'vehicle', normalized: '12345678', partial: false });
		expect(classifyQuery('12-345-67')).toEqual({ kind: 'vehicle', normalized: '1234567', partial: false });
		expect(classifyQuery('12345')).toEqual({ kind: 'vehicle', normalized: '12345', partial: true });
	});

	it('classifies 15-digit microchips as pets', () => {
		expect(classifyQuery('985 112 003456789')).toEqual({ kind: 'pet', normalized: '985112003456789' });
	});

	it('classifies 9-digit company/amuta IDs starting with 5 as entities', () => {
		expect(classifyQuery('515482910')).toEqual({ kind: 'entity', normalized: '515482910', byId: true });
		expect(classifyQuery('580123456')).toEqual({ kind: 'entity', normalized: '580123456', byId: true });
	});

	it('classifies flight numbers cleanly', () => {
		expect(classifyQuery('LY 001')).toEqual({ kind: 'flight', normalized: 'LY 001' });
		expect(classifyQuery('lh690')).toEqual({ kind: 'flight', normalized: 'LH 690' });
		expect(classifyQuery('U2 2081')).toEqual({ kind: 'flight', normalized: 'U2 2081' });
	});

	it('respects explicit scope override', () => {
		expect(classifyQuery('Tel Aviv', 'infra')).toEqual({ kind: 'infra', normalized: 'Tel Aviv' });
		expect(classifyQuery('Check Point', 'entities')).toEqual({ kind: 'entity', normalized: 'Check Point', byId: false });
	});

	it('formats plates and microchips consistently', () => {
		expect(formatIsraeliPlate('12345678')).toBe('123-45-678');
		expect(formatIsraeliPlate('1234567')).toBe('12-345-67');
		expect(formatMicrochip('985112003456789')).toBe('985 112 003456789');
	});
});
