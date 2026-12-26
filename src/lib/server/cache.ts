export interface CacheEntry<T> {
	value: T;
	expiresAt: number;
	bytes: number;
}

export interface CacheStats {
	entries: number;
	bytes: number;
	maxBytes: number;
	maxEntries: number;
	hits: number;
	misses: number;
	evictions: number;
}

export interface BoundedLruOptions {
	maxBytes?: number;
	maxEntries?: number;
	now?: () => number;
}

/**
 * Estimate rough memory footprint in bytes of a JSON-serializable value.
 */
export function estimateBytes(value: unknown): number {
	if (value === null || value === undefined) return 8;
	if (typeof value === 'string') return 32 + value.length * 2;
	if (typeof value === 'number' || typeof value === 'boolean') return 16;
	try {
		const json = JSON.stringify(value);
		return 64 + (json ? json.length * 2 : 0);
	} catch {
		return 256;
	}
}

/**
 * Bounded in-memory LRU cache with strict byte-size and entry-count ceilings + per-entry TTL.
 * Designed for low-RAM VPS deployments (strictly < 60 MiB total budget).
 */
export class BoundedLruCache<T = unknown> {
	private readonly store = new Map<string, CacheEntry<T>>();
	private readonly maxBytes: number;
	private readonly maxEntries: number;
	private readonly now: () => number;
	private totalBytes = 0;
	private hits = 0;
	private misses = 0;
	private evictions = 0;

	constructor(options: BoundedLruOptions = {}) {
		this.maxBytes = Math.min(options.maxBytes ?? 48 * 1024 * 1024, 58 * 1024 * 1024);
		this.maxEntries = options.maxEntries ?? 4000;
		this.now = options.now ?? (() => Date.now());
	}

	get<V extends T = T>(key: string): V | undefined {
		const entry = this.store.get(key);
		if (!entry) {
			this.misses++;
			return undefined;
		}
		if (entry.expiresAt <= this.now()) {
			this.delete(key);
			this.misses++;
			return undefined;
		}
		// Refresh LRU recency by moving to end of Map
		this.store.delete(key);
		this.store.set(key, entry);
		this.hits++;
		return entry.value as V;
	}

	set(key: string, value: T, ttlMs: number): boolean {
		if (ttlMs <= 0) {
			this.delete(key);
			return false;
		}
		const bytes = estimateBytes(key) + estimateBytes(value);
		// Refuse single items larger than 40% of total budget so one huge payload cannot thrash the cache
		if (bytes > this.maxBytes * 0.4) {
			return false;
		}

		if (this.store.has(key)) {
			this.delete(key);
		}

		this.pruneExpired();

		while (
			this.store.size > 0 &&
			(this.totalBytes + bytes > this.maxBytes || this.store.size >= this.maxEntries)
		) {
			const oldestKey = this.store.keys().next().value;
			if (oldestKey === undefined) break;
			this.delete(oldestKey);
			this.evictions++;
		}

		this.store.set(key, {
			value,
			expiresAt: this.now() + ttlMs,
			bytes
		});
		this.totalBytes += bytes;
		return true;
	}

	delete(key: string): boolean {
		const existing = this.store.get(key);
		if (!existing) return false;
		this.store.delete(key);
		this.totalBytes = Math.max(0, this.totalBytes - existing.bytes);
		return true;
	}

	clear(): void {
		this.store.clear();
		this.totalBytes = 0;
	}

	pruneExpired(): number {
		const t = this.now();
		let removed = 0;
		for (const [key, entry] of this.store) {
			if (entry.expiresAt <= t) {
				this.store.delete(key);
				this.totalBytes = Math.max(0, this.totalBytes - entry.bytes);
				removed++;
			}
		}
		return removed;
	}

	stats(): CacheStats {
		return {
			entries: this.store.size,
			bytes: this.totalBytes,
			maxBytes: this.maxBytes,
			maxEntries: this.maxEntries,
			hits: this.hits,
			misses: this.misses,
			evictions: this.evictions
		};
	}
}

/** Shared server-side bounded LRU cache (48 MiB ceiling, 5,000 entries max). */
export const appCache = new BoundedLruCache<unknown>({
	maxBytes: 48 * 1024 * 1024,
	maxEntries: 5000
});

export const TTL = {
	AUTOCOMPLETE: 10 * 60 * 1000, // 10 min
	VEHICLE: 20 * 60 * 1000, // 20 min
	ENTITY: 30 * 60 * 1000, // 30 min
	FLIGHTS: 3 * 60 * 1000, // 3 min
	INFRA_LAYER: 24 * 60 * 60 * 1000, // 24 h
	WIKIMEDIA: 7 * 24 * 60 * 60 * 1000 // 7 d
} as const;
