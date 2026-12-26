import { datastoreSearch } from '../datagov';
import { RESOURCES } from '../resources';
import { TTL } from '../cache';

export interface FlightRecord {
	id: string;
	flightCode: string;
	carrier: string;
	flightNumber: string;
	airline: string;
	direction: 'A' | 'D';
	airportCode: string;
	cityEn: string;
	cityHe: string;
	countryEn: string;
	countryHe: string;
	scheduledTime: string;
	estimatedTime: string;
	terminal: string;
	counter: string;
	zone: string;
	statusEn: string;
	statusHe: string;
	raw: Record<string, unknown>;
}

export interface LandBorderCrossing {
	id: string;
	nameHe: string;
	nameEn: string;
	nameAr: string;
	counterpartHe: string;
	counterpartEn: string;
	counterpartAr: string;
	officialUrl: string;
}

export const LAND_BORDER_CROSSINGS: LandBorderCrossing[] = [
	{
		id: 'taba',
		nameHe: 'מעבר מנחם בגין (טאבה)',
		nameEn: 'Menachem Begin (Taba)',
		nameAr: 'معبر مناحيم بيغن (طابا)',
		counterpartHe: 'ישראל ↔ מצרים (אילת / סיני)',
		counterpartEn: 'Israel ↔ Egypt (Eilat / Sinai)',
		counterpartAr: 'إسرائيل ↔ مصر (إيلات / سيناء)',
		officialUrl: 'https://www.iaa.gov.il/en/land-border-crossings/menachem-begin/'
	},
	{
		id: 'rabin',
		nameHe: 'מעבר יצחק רבין (ערבה)',
		nameEn: 'Yitzhak Rabin (Arava)',
		nameAr: 'معبر إسحاق رابين (العربة)',
		counterpartHe: 'ישראל ↔ ירדן (אילת / עקבה)',
		counterpartEn: 'Israel ↔ Jordan (Eilat / Aqaba)',
		counterpartAr: 'إسرائيل ↔ الأردن (إيلات / العقبة)',
		officialUrl: 'https://www.iaa.gov.il/en/land-border-crossings/yitzhak-rabin/'
	},
	{
		id: 'jordan-river',
		nameHe: 'מעבר נהר הירדן (שייח חוסיין)',
		nameEn: 'Jordan River (Sheikh Hussein)',
		nameAr: 'معبر نهر الأردن (الشيخ حسين)',
		counterpartHe: 'ישראל ↔ ירדן (בית שאן)',
		counterpartEn: 'Israel ↔ Jordan (Beit She’an)',
		counterpartAr: 'إسرائيل ↔ الأردن (بيسان)',
		officialUrl: 'https://www.iaa.gov.il/en/land-border-crossings/jordan-river/'
	},
	{
		id: 'allenby',
		nameHe: 'מעבר אלנבי (גשר המלך חוסיין)',
		nameEn: 'Allenby Bridge (King Hussein)',
		nameAr: 'جسر ألنبي (جسر الملك حسين)',
		counterpartHe: 'ישראל ↔ ירדן (בקעת הירדן)',
		counterpartEn: 'Israel ↔ Jordan (Jordan Valley)',
		counterpartAr: 'إسرائيل ↔ الأردن (غور الأردن)',
		officialUrl: 'https://www.iaa.gov.il/en/land-border-crossings/alenbi/'
	}
];

function asStr(v: unknown): string {
	if (v === null || v === undefined) return '';
	return String(v).trim();
}

/**
 * Fetch live Ben Gurion Airport (TLV) arrivals and departures from IAA data.gov.il feed.
 * Cached for 3 minutes in the bounded LRU cache.
 */
export async function getLiveFlights(opts?: {
	direction?: 'A' | 'D' | 'all';
	query?: string;
	limit?: number;
}): Promise<{ flights: FlightRecord[]; total: number; cached: boolean; fetchedAt: string }> {
	const res = await datastoreSearch({
		resourceId: RESOURCES.IAA_FLIGHTS,
		limit: 1200,
		timeoutMs: 8500,
		cacheTtlMs: TTL.FLIGHTS
	});

	let flights: FlightRecord[] = res.records.map((r) => {
		const carrier = asStr(r.CHOPER);
		const flightNumber = asStr(r.CHFLTN);
		return {
			id: `${carrier}${flightNumber}-${asStr(r.CHSTOL)}`,
			flightCode: `${carrier} ${flightNumber}`.trim(),
			carrier,
			flightNumber,
			airline: asStr(r.CHOPERD),
			direction: asStr(r.CHAORD) === 'D' ? 'D' : 'A',
			airportCode: asStr(r.CHLOC1),
			cityEn: asStr(r.CHLOC1T) || asStr(r.CHLOC1D),
			cityHe: asStr(r.CHLOC1TH),
			countryEn: asStr(r.CHLOCCT),
			countryHe: asStr(r.CHLOC1CH),
			scheduledTime: asStr(r.CHSTOL),
			estimatedTime: asStr(r.CHPTOL),
			terminal: asStr(r.CHTERM),
			counter: asStr(r.CHCINT),
			zone: asStr(r.CHCKZN),
			statusEn: asStr(r.CHRMINE),
			statusHe: asStr(r.CHRMINH),
			raw: r
		};
	});

	if (opts?.direction && opts.direction !== 'all') {
		flights = flights.filter((f) => f.direction === opts.direction);
	}

	if (opts?.query && opts.query.trim()) {
		const q = opts.query.trim().toLowerCase();
		const qCompact = q.replace(/\s+/g, '');
		flights = flights.filter(
			(f) =>
				f.flightCode.toLowerCase().includes(q) ||
				`${f.carrier}${f.flightNumber}`.toLowerCase().includes(qCompact) ||
				f.airline.toLowerCase().includes(q) ||
				f.airportCode.toLowerCase().includes(q) ||
				f.cityEn.toLowerCase().includes(q) ||
				f.cityHe.toLowerCase().includes(q) ||
				f.countryHe.toLowerCase().includes(q) ||
				f.countryEn.toLowerCase().includes(q)
		);
	}

	// Sort by scheduled time ascending
	flights.sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));

	const total = flights.length;
	if (opts?.limit && opts.limit > 0) {
		flights = flights.slice(0, opts.limit);
	}

	return {
		flights,
		total,
		cached: res.cached,
		fetchedAt: new Date().toISOString()
	};
}
