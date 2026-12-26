import { datastoreSearch } from '../datagov';
import { RESOURCES } from '../resources';
import { TTL } from '../cache';
import { extractDigits } from '$lib/search/classifier';

export interface EntitySummary {
	id: string;
	kind: 'company' | 'amuta';
	nameHe: string;
	nameEn?: string;
	typeHe?: string;
	statusHe?: string;
	city?: string;
	isLawViolating?: boolean;
	isSlatedForDeletion?: boolean;
}

export interface NihulTakinYear {
	year: number;
	approved: boolean;
	approvedText: string;
	requested: string;
	updatedAt: string;
}

export interface EntityDossier {
	id: string;
	found: boolean;
	kind: 'company' | 'amuta' | 'unknown';
	nameHe: string;
	nameEn?: string;
	typeHe?: string;
	statusHe?: string;
	subStatusHe?: string;
	incorporationDate?: string;
	city?: string;
	street?: string;
	houseNumber?: string;
	postalCode?: string;
	purpose?: string;
	isLawViolating: boolean;
	violatingText?: string;
	isGovOwned?: boolean;
	lastAnnualReportYear?: number;
	isSlatedForDeletion: boolean;
	deletionNoticeDate?: string;
	expectedDeletionDate?: string;
	// Amuta-specific
	activityCategory?: string;
	turnoverNis?: number;
	volunteers?: number;
	employees?: number;
	nihulTakinYears: NihulTakinYear[];
	hasCurrentNihulTakin: boolean;
	rawRecords: Record<string, unknown>;
}

function asStr(v: unknown): string {
	if (v === null || v === undefined) return '';
	return String(v).trim();
}

function asNum(v: unknown): number | undefined {
	if (v === null || v === undefined || v === '') return undefined;
	const n = Number(v);
	return Number.isFinite(n) ? n : undefined;
}

/**
 * Search Companies (ica_companies) and Nonprofits (moj-amutot) by exact 9-digit ID or name query.
 */
export async function searchEntities(query: string, limit = 15): Promise<EntitySummary[]> {
	const trimmed = query.trim();
	if (!trimmed) return [];
	const digits = extractDigits(trimmed);
	const isId = /^[\d\s\-]+$/.test(trimmed) && digits.length >= 7 && digits.length <= 10;

	const [compOutcome, amutaOutcome] = await Promise.allSettled([
		datastoreSearch({
			resourceId: RESOURCES.ICA_COMPANIES,
			...(isId ? { filters: { 'מספר חברה': Number(digits) } } : { q: trimmed }),
			limit,
			timeoutMs: 7000,
			cacheTtlMs: TTL.ENTITY
		}),
		datastoreSearch({
			resourceId: RESOURCES.MOJ_AMUTOT,
			...(isId ? { filters: { 'מספר עמותה': Number(digits) } } : { q: trimmed }),
			limit,
			timeoutMs: 7000,
			cacheTtlMs: TTL.ENTITY
		})
	]);

	const results: EntitySummary[] = [];

	if (compOutcome.status === 'fulfilled') {
		for (const r of compOutcome.value.records) {
			const violating = asStr(r['מפרה']);
			results.push({
				id: asStr(r['מספר חברה']),
				kind: 'company',
				nameHe: asStr(r['שם חברה']),
				nameEn: asStr(r['שם באנגלית']) || undefined,
				typeHe: asStr(r['סוג תאגיד']) || undefined,
				statusHe: asStr(r['סטטוס חברה']) || undefined,
				city: asStr(r['שם עיר']) || undefined,
				isLawViolating: violating === 'מפרה' || violating.includes('מפרת חוק')
			});
		}
	}

	if (amutaOutcome.status === 'fulfilled') {
		for (const r of amutaOutcome.value.records) {
			results.push({
				id: asStr(r['מספר עמותה']),
				kind: 'amuta',
				nameHe: asStr(r['שם עמותה בעברית']),
				nameEn: asStr(r['שם עמותה באנגלית']) || undefined,
				typeHe: 'עמותה רשומה',
				statusHe: asStr(r['סטטוס עמותה']) || undefined,
				city: asStr(r['כתובת - ישוב']) || undefined
			});
		}
	}

	return results;
}

/**
 * Full Company / Nonprofit dossier lookup by registration number (ח.פ. / ע.ר.).
 */
export async function lookupEntityById(rawId: string): Promise<EntityDossier> {
	const digits = extractDigits(rawId);
	const numId = Number(digits);
	const rawRecords: Record<string, unknown> = {};

	if (!digits || digits.length < 7 || digits.length > 10 || !Number.isFinite(numId)) {
		return {
			id: digits,
			found: false,
			kind: 'unknown',
			nameHe: '',
			isLawViolating: false,
			isSlatedForDeletion: false,
			nihulTakinYears: [],
			hasCurrentNihulTakin: false,
			rawRecords
		};
	}

	const [compRes, delRes, amutaRes, nihulRes] = await Promise.allSettled([
		datastoreSearch({
			resourceId: RESOURCES.ICA_COMPANIES,
			filters: { 'מספר חברה': numId },
			limit: 1,
			timeoutMs: 7000,
			cacheTtlMs: TTL.ENTITY
		}),
		datastoreSearch({
			resourceId: RESOURCES.ICA_DELETION,
			filters: { 'מספר התאגיד': numId },
			limit: 1,
			timeoutMs: 6500,
			cacheTtlMs: TTL.ENTITY
		}),
		datastoreSearch({
			resourceId: RESOURCES.MOJ_AMUTOT,
			filters: { 'מספר עמותה': numId },
			limit: 1,
			timeoutMs: 7000,
			cacheTtlMs: TTL.ENTITY
		}),
		datastoreSearch({
			resourceId: RESOURCES.MOJ_NIHUL_TAKIN,
			filters: { 'מספר עמותה': digits },
			limit: 15,
			timeoutMs: 6500,
			cacheTtlMs: TTL.ENTITY
		})
	]);

	const comp = compRes.status === 'fulfilled' ? compRes.value.records[0] : undefined;
	const del = delRes.status === 'fulfilled' ? delRes.value.records[0] : undefined;
	const amuta = amutaRes.status === 'fulfilled' ? amutaRes.value.records[0] : undefined;
	const nihulRows = nihulRes.status === 'fulfilled' ? nihulRes.value.records : [];

	if (comp) rawRecords.ica_companies = comp;
	if (del) rawRecords.ica_deletion = del;
	if (amuta) rawRecords.moj_amutot = amuta;
	if (nihulRows.length > 0) rawRecords.nihul_takin = nihulRows;

	const nihulTakinYears: NihulTakinYear[] = nihulRows
		.map((r) => {
			const approvedText = asStr(r['האם יש אישור']);
			return {
				year: asNum(r['שנת האישור']) ?? 0,
				approved: approvedText === 'כן' || approvedText.includes('יש אישור'),
				approvedText,
				requested: asStr(r['הגשת בקשה']),
				updatedAt: asStr(r['תאריך עדכון אחרון של רשומה'])
			};
		})
		.filter((y) => y.year > 0)
		.sort((a, b) => b.year - a.year);

	const currentYear = new Date().getFullYear();
	const hasCurrentNihulTakin = nihulTakinYears.some(
		(y) => y.approved && y.year >= currentYear - 1
	);

	if (comp) {
		const violatingText = asStr(comp['מפרה']);
		return {
			id: digits,
			found: true,
			kind: 'company',
			nameHe: asStr(comp['שם חברה']),
			nameEn: asStr(comp['שם באנגלית']) || undefined,
			typeHe: asStr(comp['סוג תאגיד']) || undefined,
			statusHe: asStr(comp['סטטוס חברה']) || undefined,
			subStatusHe: asStr(comp['תת סטטוס']) || undefined,
			incorporationDate: asStr(comp['תאריך התאגדות']) || undefined,
			city: asStr(comp['שם עיר']) || undefined,
			street: asStr(comp['שם רחוב']) || undefined,
			houseNumber: asStr(comp['מספר בית']) || undefined,
			postalCode: asStr(comp['מיקוד']) || undefined,
			purpose: asStr(comp['מטרת החברה']) || asStr(comp['תאור חברה']) || undefined,
			isLawViolating: violatingText === 'מפרה' || violatingText.includes('מפרת חוק'),
			violatingText: violatingText || undefined,
			isGovOwned: asStr(comp['חברה ממשלתית']) === 'כן',
			lastAnnualReportYear: asNum(comp['שנה אחרונה של דוח שנתי (שהוגש)']),
			isSlatedForDeletion: Boolean(del),
			deletionNoticeDate: del ? asStr(del['מועד פרסום סטטוס ~מיועדת למחיקה~']) || undefined : undefined,
			expectedDeletionDate: del ? asStr(del['מועד המחיקה הצפוי אם לא תוגש התנגד']) || undefined : undefined,
			nihulTakinYears,
			hasCurrentNihulTakin,
			rawRecords
		};
	}

	if (amuta) {
		return {
			id: digits,
			found: true,
			kind: 'amuta',
			nameHe: asStr(amuta['שם עמותה בעברית']),
			nameEn: asStr(amuta['שם עמותה באנגלית']) || undefined,
			typeHe: 'עמותה רשומה',
			statusHe: asStr(amuta['סטטוס עמותה']) || undefined,
			incorporationDate: asStr(amuta['תאריך רישום עמותה']) || undefined,
			city: asStr(amuta['כתובת - ישוב']) || undefined,
			street: asStr(amuta['כתובת - רחוב']) || undefined,
			houseNumber: asStr(amuta['כתובת - מספר דירה']) || undefined,
			postalCode: asStr(amuta['כתובת - מיקוד']) || undefined,
			purpose: asStr(amuta['מטרות עמותה']) || undefined,
			isLawViolating: false,
			isSlatedForDeletion: Boolean(del),
			deletionNoticeDate: del ? asStr(del['מועד פרסום סטטוס ~מיועדת למחיקה~']) || undefined : undefined,
			expectedDeletionDate: del ? asStr(del['מועד המחיקה הצפוי אם לא תוגש התנגד']) || undefined : undefined,
			activityCategory: asStr(amuta['סיווג פעילות ענפי']) || undefined,
			turnoverNis: asNum(amuta['מחזור כספי (הכנסות)']),
			volunteers: asNum(amuta['כמות מתנדבים']),
			employees: asNum(amuta['כמות עובדים']),
			nihulTakinYears,
			hasCurrentNihulTakin,
			rawRecords
		};
	}

	return {
		id: digits,
		found: false,
		kind: 'unknown',
		nameHe: '',
		isLawViolating: false,
		isSlatedForDeletion: Boolean(del),
		nihulTakinYears,
		hasCurrentNihulTakin,
		rawRecords
	};
}
