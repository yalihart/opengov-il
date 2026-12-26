import { appCache } from './cache';

const CKAN_BASE = 'https://data.gov.il/api/3/action/datastore_search';
const USER_AGENT = 'OpenGov-IL/1.0 (+https://opengov.yalihart.com; open-source civic explorer)';

export interface DatastoreQueryOptions {
	resourceId: string;
	filters?: Record<string, string | number>;
	q?: string;
	limit?: number;
	offset?: number;
	sort?: string;
	timeoutMs?: number;
	cacheTtlMs?: number;
}

export interface DatastoreResult<T = Record<string, unknown>> {
	records: T[];
	total: number;
	resourceId: string;
	cached: boolean;
	latencyMs: number;
}

function buildCacheKey(opts: DatastoreQueryOptions): string {
	return `dg:${opts.resourceId}:${opts.limit ?? 10}:${opts.offset ?? 0}:${opts.sort ?? ''}:${opts.q ?? ''}:${opts.filters ? JSON.stringify(opts.filters) : ''}`;
}

/**
 * Query a data.gov.il CKAN datastore resource with exact filters, timeout, bounded retry, and LRU caching.
 */
export async function datastoreSearch<T = Record<string, unknown>>(
	opts: DatastoreQueryOptions
): Promise<DatastoreResult<T>> {
	const cacheKey = buildCacheKey(opts);
	if (opts.cacheTtlMs && opts.cacheTtlMs > 0) {
		const cached = appCache.get<{ records: T[]; total: number }>(cacheKey);
		if (cached) {
			return {
				records: cached.records,
				total: cached.total,
				resourceId: opts.resourceId,
				cached: true,
				latencyMs: 0
			};
		}
	}

	const params = new URLSearchParams({
		resource_id: opts.resourceId,
		limit: String(opts.limit ?? 10)
	});
	if (opts.offset) params.set('offset', String(opts.offset));
	if (opts.sort) params.set('sort', opts.sort);
	if (opts.q) params.set('q', opts.q);
	if (opts.filters && Object.keys(opts.filters).length > 0) {
		params.set('filters', JSON.stringify(opts.filters));
	}

	const url = `${CKAN_BASE}?${params.toString()}`;
	const timeoutMs = opts.timeoutMs ?? 8000;
	const started = Date.now();

	let lastErr: unknown;
	for (let attempt = 0; attempt < 2; attempt++) {
		try {
			const res = await fetch(url, {
				headers: {
					Accept: 'application/json',
					'User-Agent': USER_AGENT
				},
				signal: AbortSignal.timeout(timeoutMs)
			});

			if (res.status === 429 || res.status >= 500) {
				lastErr = new Error(`data.gov.il HTTP ${res.status}`);
				if (attempt === 0) {
					await new Promise((r) => setTimeout(r, 350));
					continue;
				}
				throw lastErr;
			}

			if (!res.ok) {
				throw new Error(`data.gov.il HTTP ${res.status} for ${opts.resourceId}`);
			}

			const payload = (await res.json()) as {
				success?: boolean;
				result?: { records?: T[]; total?: number };
			};
			if (!payload.success || !payload.result) {
				throw new Error(`data.gov.il unsuccessful response for ${opts.resourceId}`);
			}

			const records = payload.result.records ?? [];
			const total = payload.result.total ?? records.length;

			if (opts.cacheTtlMs && opts.cacheTtlMs > 0) {
				appCache.set(cacheKey, { records, total }, opts.cacheTtlMs);
			}

			return {
				records,
				total,
				resourceId: opts.resourceId,
				cached: false,
				latencyMs: Date.now() - started
			};
		} catch (err) {
			lastErr = err;
			if (attempt === 0) {
				await new Promise((r) => setTimeout(r, 250));
			}
		}
	}

	throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}
