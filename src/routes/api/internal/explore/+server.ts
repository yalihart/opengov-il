import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { datastoreSearch } from '$lib/server/datagov';
import { RESOURCES } from '$lib/server/resources';
import { TTL } from '$lib/server/cache';

const EXPLORE_DATASETS: Record<
	string,
	{ resourceId: string; labelHe: string; labelEn: string; labelAr: string; ttl: number }
> = {
	flights: {
		resourceId: RESOURCES.IAA_FLIGHTS,
		labelHe: 'לוח טיסות נתב״ג',
		labelEn: 'Ben Gurion Live Flights',
		labelAr: 'رحلات مطار بن غوريون',
		ttl: TTL.FLIGHTS
	},
	ev: {
		resourceId: RESOURCES.EV_CHARGERS,
		labelHe: 'עמדות טעינה לרכב חשמלי',
		labelEn: 'EV Charging Stations',
		labelAr: 'محطات شحن السيارات الكهربائية',
		ttl: TTL.INFRA_LAYER
	},
	shelters_bs: {
		resourceId: RESOURCES.SHELTERS_BEER_SHEVA,
		labelHe: 'מקלטים ציבוריים — באר שבע',
		labelEn: 'Public Shelters — Be’er Sheva',
		labelAr: 'الملاجئ العامة — بئر السبع',
		ttl: TTL.INFRA_LAYER
	},
	shelters_ma: {
		resourceId: RESOURCES.SHELTERS_MAALE_ADUMIM,
		labelHe: 'מקלטים ציבוריים — מעלה אדומים',
		labelEn: 'Public Shelters — Ma’ale Adumim',
		labelAr: 'الملاجئ العامة — معاليه أدوميم',
		ttl: TTL.INFRA_LAYER
	},
	antennas: {
		resourceId: RESOURCES.ANTENNAS_ACTIVE,
		labelHe: 'אנטנות סלולריות פעילות',
		labelEn: 'Active Cellular Antennas',
		labelAr: 'الهوائيات الخلوية النشطة',
		ttl: TTL.INFRA_LAYER
	},
	recalls: {
		resourceId: RESOURCES.VEHICLE_RECALLS,
		labelHe: 'כלי רכב שלא ביצעו ריקול',
		labelEn: 'Open Vehicle Recalls',
		labelAr: 'استدعاءات المركبات المفتوحة',
		ttl: TTL.VEHICLE
	},
	companies: {
		resourceId: RESOURCES.ICA_COMPANIES,
		labelHe: 'רשם החברות',
		labelEn: 'Registrar of Companies',
		labelAr: 'مسجل الشركات',
		ttl: TTL.ENTITY
	},
	amutot: {
		resourceId: RESOURCES.MOJ_AMUTOT,
		labelHe: 'רשם העמותות',
		labelEn: 'Registrar of Nonprofits (Amutot)',
		labelAr: 'مسجل الجمعيات',
		ttl: TTL.ENTITY
	}
};

export const GET: RequestHandler = async ({ url }) => {
	const dsKey = url.searchParams.get('dataset') ?? 'flights';
	const ds = EXPLORE_DATASETS[dsKey] ?? EXPLORE_DATASETS.flights;
	const q = (url.searchParams.get('q') ?? '').trim();
	const limit = Math.min(Math.max(Number(url.searchParams.get('limit') ?? 60), 1), 150);

	try {
		const res = await datastoreSearch({
			resourceId: ds.resourceId,
			...(q ? { q } : {}),
			limit,
			timeoutMs: 8500,
			cacheTtlMs: ds.ttl
		});
		return json({
			dataset: dsKey,
			resourceId: ds.resourceId,
			total: res.total,
			records: res.records,
			cached: res.cached
		});
	} catch (err) {
		return json(
			{
				dataset: dsKey,
				resourceId: ds.resourceId,
				total: 0,
				records: [],
				error: err instanceof Error ? err.message : 'Upstream lookup failed'
			},
			{ status: 502 }
		);
	}
};
