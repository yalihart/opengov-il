import { describe, expect, it } from 'vitest';
import { BoundedLruCache } from '$lib/server/cache';

describe('BoundedLruCache', () => {
	it('stores and retrieves values until TTL expiry', () => {
		let clock = 1_000_000;
		const cache = new BoundedLruCache<string>({ maxBytes: 1024 * 1024, maxEntries: 10, now: () => clock });
		cache.set('k1', 'hello', 5000);
		expect(cache.get('k1')).toBe('hello');
		clock += 5001;
		expect(cache.get('k1')).toBeUndefined();
	});

	it('evicts least-recently-used entry when maxEntries is reached', () => {
		const cache = new BoundedLruCache<string>({ maxBytes: 1024 * 1024, maxEntries: 2 });
		cache.set('a', '1', 60_000);
		cache.set('b', '2', 60_000);
		// Touch 'a' so 'b' becomes LRU
		expect(cache.get('a')).toBe('1');
		cache.set('c', '3', 60_000);
		expect(cache.get('a')).toBe('1');
		expect(cache.get('b')).toBeUndefined();
		expect(cache.get('c')).toBe('3');
		expect(cache.stats().evictions).toBeGreaterThanOrEqual(1);
	});

	it('enforces byte-budget ceiling and rejects oversized single items', () => {
		const cache = new BoundedLruCache<string>({ maxBytes: 2000, maxEntries: 100 });
		const huge = 'x'.repeat(2000); // > 40% of 2000 bytes
		expect(cache.set('huge', huge, 60_000)).toBe(false);

		for (let i = 0; i < 20; i++) {
			cache.set(`k${i}`, 'a'.repeat(120), 60_000);
		}
		expect(cache.stats().bytes).toBeLessThanOrEqual(2000);
		expect(cache.stats().evictions).toBeGreaterThan(0);
	});
});
