import { appCache, TTL } from './cache';

export interface ReferencePhoto {
	url: string;
	thumbUrl: string;
	title: string;
	author?: string;
	license?: string;
	pageUrl: string;
}

const USER_AGENT = 'OpenGov-IL/1.0 (+https://opengov.yalihart.com; CC photo attribution)';

/**
 * Clean common Hebrew manufacturer names to English equivalents for Wikimedia Commons queries.
 */
const HE_MAKE_TO_EN: Record<string, string> = {
	'טויוטה': 'Toyota',
	'יונדאי': 'Hyundai',
	'קיה': 'Kia',
	'מאזדה': 'Mazda',
	'סקודה': 'Skoda',
	'פולקסווגן': 'Volkswagen',
	'טסלה': 'Tesla',
	'בי ווי די': 'BYD',
	'BYD': 'BYD',
	'ניסאן': 'Nissan',
	'מיצובישי': 'Mitsubishi',
	'סוזוקי': 'Suzuki',
	'הונדה': 'Honda',
	'סובארו': 'Subaru',
	'שברולט': 'Chevrolet',
	'פורד': 'Ford',
	'רנו': 'Renault',
	"פיג'ו": 'Peugeot',
	'סיטרואן': 'Citroen',
	'אופל': 'Opel',
	'פיאט': 'Fiat',
	'סיאט': 'SEAT',
	'קופרה': 'Cupra',
	'מרצדס': 'Mercedes-Benz',
	'ב.מ.וו': 'BMW',
	'אאודי': 'Audi',
	'וולוו': 'Volvo',
	'לקסוס': 'Lexus',
	"ג'יפ": 'Jeep',
	'לנד רובר': 'Land Rover',
	'פורשה': 'Porsche',
	"צ'רי": 'Chery',
	"ג'ילי": 'Geely',
	"אם ג'י": 'MG',
	'MG': 'MG',
	"דאצ'יה": 'Dacia',
	'איסוזו': 'Isuzu'
};

export function normalizeMakeForWiki(tozeretNm: string): string {
	const raw = (tozeretNm ?? '').trim();
	for (const [he, en] of Object.entries(HE_MAKE_TO_EN)) {
		if (raw.includes(he)) return en;
	}
	// Strip Hebrew words and keep Latin make tokens if present
	const latin = raw.replace(/[^A-Za-z0-9\-\s]/g, '').trim();
	return latin || raw;
}

function cleanModelForWiki(kinuy: string, degemNm: string): string {
	const src = (kinuy || degemNm || '').trim();
	// Strip Hebrew tokens, trim codes, and keep first 2 meaningful words
	const cleaned = src
		.replace(/[\u0590-\u05FF]+/g, ' ')
		.replace(/\b(EX|LX|SX|GL|GLS|GT|LIMITED|PREMIUM|HYBRID|EV|AWD|FWD|4X4|5D|4D)\b/gi, '')
		.replace(/\s+/g, ' ')
		.trim();
	return cleaned.split(' ').slice(0, 2).join(' ').trim();
}

/**
 * Look up a free CC-licensed reference vehicle model photo via Wikipedia pageimages -> Wikimedia Commons.
 * Results are cached for 7 days in the bounded LRU cache.
 */
export async function lookupVehiclePhoto(
	tozeretNm: string,
	kinuyMishari: string,
	degemNm: string,
	year?: number
): Promise<ReferencePhoto | null> {
	const make = normalizeMakeForWiki(tozeretNm);
	const model = cleanModelForWiki(kinuyMishari, degemNm);
	if (!make || !model) return null;

	const cacheKey = `wiki:car:${make.toLowerCase()}:${model.toLowerCase()}:${year ?? ''}`;
	const cached = appCache.get<ReferencePhoto | null>(cacheKey);
	if (cached !== undefined) return cached;

	const query = `${make} ${model}`.trim();

	try {
		// Step 1: Wikipedia search + pageimages (fast, high relevance for car models)
		const wpUrl = new URL('https://en.wikipedia.org/w/api.php');
		wpUrl.searchParams.set('action', 'query');
		wpUrl.searchParams.set('generator', 'search');
		wpUrl.searchParams.set('gsrsearch', query);
		wpUrl.searchParams.set('gsrlimit', '3');
		wpUrl.searchParams.set('prop', 'pageimages|info');
		wpUrl.searchParams.set('piprop', 'thumbnail|name');
		wpUrl.searchParams.set('pithumbsize', '640');
		wpUrl.searchParams.set('inprop', 'url');
		wpUrl.searchParams.set('format', 'json');

		const wpRes = await fetch(wpUrl.toString(), {
			headers: { 'User-Agent': USER_AGENT },
			signal: AbortSignal.timeout(4500)
		});

		if (wpRes.ok) {
			const wpJson = (await wpRes.json()) as {
				query?: {
					pages?: Record<
						string,
						{
							title?: string;
							fullurl?: string;
							pageimage?: string;
							thumbnail?: { source?: string };
						}
					>;
				};
			};
			const pages = Object.values(wpJson.query?.pages ?? {});
			const match = pages.find(
				(p) =>
					p.thumbnail?.source &&
					p.title &&
					(p.title.toLowerCase().includes(make.toLowerCase()) ||
						p.title.toLowerCase().includes(model.toLowerCase()))
			);

			if (match?.thumbnail?.source) {
				let license = 'CC / Wikimedia Commons';
				let author: string | undefined;

				// Step 2: Best-effort Commons metadata for attribution
				if (match.pageimage) {
					try {
						const metaUrl = new URL('https://commons.wikimedia.org/w/api.php');
						metaUrl.searchParams.set('action', 'query');
						metaUrl.searchParams.set('titles', `File:${match.pageimage}`);
						metaUrl.searchParams.set('prop', 'imageinfo');
						metaUrl.searchParams.set('iiprop', 'extmetadata');
						metaUrl.searchParams.set('format', 'json');
						const metaRes = await fetch(metaUrl.toString(), {
							headers: { 'User-Agent': USER_AGENT },
							signal: AbortSignal.timeout(2500)
						});
						if (metaRes.ok) {
							const metaJson = (await metaRes.json()) as {
								query?: {
									pages?: Record<
										string,
										{
											imageinfo?: Array<{
												extmetadata?: {
													LicenseShortName?: { value?: string };
													Artist?: { value?: string };
												};
											}>;
										}
									>;
								};
							};
							const info = Object.values(metaJson.query?.pages ?? {})[0]?.imageinfo?.[0]?.extmetadata;
							if (info?.LicenseShortName?.value) license = info.LicenseShortName.value;
							if (info?.Artist?.value) {
								author = info.Artist.value.replace(/<[^>]+>/g, '').trim().slice(0, 60);
							}
						}
					} catch {
						// Attribution fallback already set
					}
				}

				const photo: ReferencePhoto = {
					url: match.thumbnail.source,
					thumbUrl: match.thumbnail.source,
					title: match.title ?? query,
					author,
					license,
					pageUrl: match.fullurl ?? `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(match.pageimage ?? '')}`
				};
				appCache.set(cacheKey, photo, TTL.WIKIMEDIA);
				return photo;
			}
		}
	} catch {
		// Fall through to null (silhouette fallback)
	}

	appCache.set(cacheKey, null, TTL.WIKIMEDIA);
	return null;
}
