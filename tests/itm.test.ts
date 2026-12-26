import { describe, expect, it } from 'vitest';
import { haversineKm, itmToWgs84 } from '$lib/geo/itm';

describe('EPSG:2039 ITM -> WGS84 conversion', () => {
	it('converts Survey of Israel EPSG:2039 coordinates to WGS84 within < 5 meters', () => {
		const cases = [
			{
				name: 'EPSG:2039 Origin (Jerusalem)',
				x: 219529.584,
				y: 626907.39,
				expected: { lat: 31.734394, lon: 35.204517 }
			},
			{
				name: 'Tel Aviv Azrieli Center',
				x: 180594.81,
				y: 664679.26,
				expected: { lat: 32.07436, lon: 34.79215 }
			},
			{
				name: 'Jerusalem Western Wall',
				x: 222369.64,
				y: 631598.85,
				expected: { lat: 31.7767, lon: 35.2345 }
			},
			{
				name: "Be'er Sheva Central",
				x: 180172.58,
				y: 573339.71,
				expected: { lat: 31.25061, lon: 34.79134 }
			}
		];

		for (const c of cases) {
			const res = itmToWgs84(c.x, c.y);
			expect(res).not.toBeNull();
			const distMeters = haversineKm(res!, c.expected) * 1000;
			expect(distMeters, c.name + ' error was ' + distMeters.toFixed(2) + 'm').toBeLessThan(5);
		}
	});

	it('returns null for out-of-bounds or NaN coordinates', () => {
		expect(itmToWgs84(Number.NaN, 650000)).toBeNull();
		expect(itmToWgs84(0, 0)).toBeNull();
		expect(itmToWgs84(999999, 999999)).toBeNull();
	});
});
