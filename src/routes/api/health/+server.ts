import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { appCache } from '$lib/server/cache';

export const GET: RequestHandler = () => {
	const mem = process.memoryUsage();
	const cache = appCache.stats();
	return json({
		status: 'ok',
		service: 'opengov-il',
		uptimeSec: Math.round(process.uptime()),
		memory: {
			rssMb: Number((mem.rss / (1024 * 1024)).toFixed(1)),
			heapUsedMb: Number((mem.heapUsed / (1024 * 1024)).toFixed(1)),
			heapTotalMb: Number((mem.heapTotal / (1024 * 1024)).toFixed(1))
		},
		cache: {
			entries: cache.entries,
			bytes: cache.bytes,
			mb: Number((cache.bytes / (1024 * 1024)).toFixed(2)),
			maxMb: Number((cache.maxBytes / (1024 * 1024)).toFixed(1)),
			hits: cache.hits,
			misses: cache.misses,
			evictions: cache.evictions
		},
		timestamp: new Date().toISOString()
	});
};
