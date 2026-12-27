import { datastoreSearch } from '../datagov';
import { RESOURCES } from '../resources';
import { TTL } from '../cache';
import { lookupVehiclePhoto, type ReferencePhoto } from '../wikimedia';
import { extractDigits, formatIsraeliPlate } from '$lib/search/classifier';

export interface VehicleAutocompleteItem {
	plate: string;
	formattedPlate: string;
	make: string;
	model: string;
	trim?: string;
	year?: number;
	color?: string;
	fuel?: string;
	makeKey: string;
}

export interface VehicleRecall {
	recallId: string;
	type: string;
	faultType: string;
	description: string;
	openDate: string;
}

export interface OwnershipEntry {
	date: string;
	type: string;
}

export interface VehicleVerdict {
	testStatus: 'valid' | 'expired' | 'unknown';
	testExpiry?: string;
	openRecallsCount: number;
	hasDisabledTag: boolean;
	isOffRoadOrCancelled: boolean;
	offRoadReason?: string;
	hasFormerRentalOrLeasing: boolean;
	ownershipCount: number;
}

export interface ImporterPriceInfo {
	priceNis: number;
	importerName: string;
	commercialName?: string;
	year?: number;
}

export interface VehicleDossier {
	plate: string;
	formattedPlate: string;
	found: boolean;
	source: string;
	sourceResourceId: string;
	core: {
		make: string;
		model: string;
		commercialName: string;
		year?: number;
		trim?: string;
		color?: string;
		fuel?: string;
		ownership?: string;
		lastTestDate?: string;
		testExpiryDate?: string;
		onRoadDate?: string;
		vin?: string;
		engineModel?: string;
		frontTire?: string;
		rearTire?: string;
		safetyScore?: number;
		pollutionGroup?: number;
		tozeretCd?: number;
		degemCd?: number;
		sugDegem?: string;
		vehicleType?: string;
		totalWeightKg?: number;
		engineCc?: number;
		horsepower?: number;
		seats?: number;
		cancelDate?: string;
	};
	wltp?: {
		bodyType?: string;
		horsepower?: number;
		engineCc?: number;
		driveType?: string;
		transmission?: string;
		doors?: number;
		seats?: number;
		airbags?: number;
		co2Wltp?: number;
		greenScore?: number;
		safetyScore?: number;
		towingWithBrakesKg?: number;
		towingWithoutBrakesKg?: number;
		originCountry?: string;
		propulsionTech?: string;
		abs?: boolean;
		laneAssist?: boolean;
		adaptiveCruise?: boolean;
		blindSpot?: boolean;
		rearCamera?: boolean;
	};
	continuation?: {
		towingNote?: string;
		frontTireLoad?: number;
		rearTireLoad?: number;
		frontTireSpeed?: string;
		rearTireSpeed?: string;
	};
	privateHistory?: {
		lastTestKm?: number;
		firstRegistrationDate?: string;
		originality?: string;
		structureChange?: boolean;
		lpgConversion?: boolean;
		colorChange?: boolean;
		tireChange?: boolean;
	};
	ownershipHistory: OwnershipEntry[];
	recalls: VehicleRecall[];
	/**
	 * Disabled parking tag (MoT registry c8b9f9c8-...). Always populated by lookupVehicleCore.
	 * `unavailable` means the registry could not be checked and must never be shown as "no tag".
	 */
	disabledTag?: DisabledTagInfo;
	/** True when the plate was found only in the disabled-tag registry, not in any MoT vehicle table. */
	disabledTagOnly?: boolean;
	importerPrice?: ImporterPriceInfo;
	photo?: ReferencePhoto | null;
	verdict: VehicleVerdict;
	sourcesChecked: Array<{
		id: string;
		label: string;
		status: 'ok' | 'empty' | 'error';
		latencyMs: number;
	}>;
	rawRecords: Record<string, unknown>;
}

export type DisabledTagStatus = 'active' | 'none' | 'unavailable';

export interface DisabledTagInfo {
	status: DisabledTagStatus;
	/** Issue date (TAARICH HAFAKAT TAG) formatted as YYYY-MM-DD. */
	issueDate?: string;
	/** Raw SUG TAV code: 1 = Regular, 2 = Wheelchair. */
	tagType?: number;
}

export interface PledgeRecord {
	pledgeId: string;
	registrationDate: string;
	status: string;
	statusReason: string;
	statusDate: string;
	assetRegistrationDate: string;
	assetRemovalDate: string;
	isActive: boolean;
	raw: Record<string, unknown>;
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

function asBoolInd(v: unknown): boolean | undefined {
	if (v === null || v === undefined || v === '') return undefined;
	const n = Number(v);
	if (n === 1) return true;
	if (n === 0) return false;
	return undefined;
}

export function detectMakeKey(tozeretNm: string): string {
	const s = (tozeretNm ?? '').toLowerCase();
	if (s.includes('קיה') || s.includes('kia')) return 'kia';
	if (s.includes('טויוטה') || s.includes('toyota')) return 'toyota';
	if (s.includes('יונדאי') || s.includes('hyundai')) return 'hyundai';
	if (s.includes('טסלה') || s.includes('tesla')) return 'tesla';
	if (s.includes('byd') || s.includes('בי ווי די')) return 'byd';
	if (s.includes('מאזדה') || s.includes('mazda')) return 'mazda';
	if (s.includes('סקודה') || s.includes('skoda')) return 'skoda';
	if (s.includes('פולקסווגן') || s.includes('volkswagen')) return 'vw';
	if (s.includes('מרצדס') || s.includes('mercedes')) return 'mercedes';
	if (s.includes('ב.מ.וו') || s.includes('bmw')) return 'bmw';
	if (s.includes('אאודי') || s.includes('audi')) return 'audi';
	if (s.includes('ניסאן') || s.includes('nissan')) return 'nissan';
	if (s.includes('הונדה') || s.includes('honda')) return 'honda';
	if (s.includes('סובארו') || s.includes('subaru')) return 'subaru';
	if (s.includes('סוזוקי') || s.includes('suzuki')) return 'suzuki';
	if (s.includes('מיצובישי') || s.includes('mitsubishi')) return 'mitsubishi';
	if (s.includes('פורד') || s.includes('ford')) return 'ford';
	if (s.includes('רנו') || s.includes('renault')) return 'renault';
	if (s.includes('פיג') || s.includes('peugeot')) return 'peugeot';
	if (s.includes('וולוו') || s.includes('volvo')) return 'volvo';
	return 'generic';
}

/**
 * Format YYYYMM numeric date from baalut_dt into YYYY-MM.
 */
function formatYearMonth(v: unknown): string {
	const s = asStr(v);
	if (/^\d{6}$/.test(s)) return `${s.slice(0, 4)}-${s.slice(4, 6)}`;
	return s;
}

/**
 * Format YYYYMMDD numeric date into YYYY-MM-DD.
 */
function formatCompactDate(v: unknown): string {
	const s = asStr(v);
	if (/^\d{8}$/.test(s)) return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
	if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
	return s;
}

/** Read a field that may appear with spaces or underscores in its name. */
function pickField(row: Record<string, unknown>, ...names: string[]): unknown {
	for (const name of names) {
		if (row[name] !== undefined && row[name] !== null && row[name] !== '') return row[name];
	}
	return undefined;
}

const DISABLED_TAG_LABEL = 'Disabled Tag';

/**
 * Query the MoT disabled parking tag registry for a plate.
 * Never throws: failures are reported as `unavailable` so callers can distinguish them from "no tag".
 */
async function fetchDisabledTag(numPlate: number): Promise<{
	status: DisabledTagStatus;
	row: Record<string, unknown> | null;
	latencyMs: number;
}> {
	try {
		const res = await datastoreSearch({
			resourceId: RESOURCES.VEHICLE_DISABLED_TAG,
			filters: { 'MISPAR RECHEV': numPlate },
			limit: 1,
			timeoutMs: 6000,
			cacheTtlMs: TTL.VEHICLE,
		});
		const row = res.records[0] ?? null;
		return { status: row ? 'active' : 'none', row, latencyMs: res.latencyMs };
	} catch {
		return { status: 'unavailable', row: null, latencyMs: 0 };
	}
}

function disabledTagInfoFromRow(
	status: DisabledTagStatus,
	row: Record<string, unknown> | null,
): DisabledTagInfo {
	if (status !== 'active' || !row) return { status };
	const issue = pickField(row, 'TAARICH HAFAKAT TAG', 'TAARICH_HAFAKAT_TAG');
	return {
		status: 'active',
		issueDate: formatCompactDate(issue) || undefined,
		tagType: asNum(pickField(row, 'SUG TAV', 'SUG_TAV')),
	};
}

function disabledTagSourceEntry(
	status: DisabledTagStatus,
	latencyMs: number,
): VehicleDossier['sourcesChecked'][number] {
	return {
		id: RESOURCES.VEHICLE_DISABLED_TAG,
		label: DISABLED_TAG_LABEL,
		status: status === 'active' ? 'ok' : status === 'none' ? 'empty' : 'error',
		latencyMs,
	};
}

/**
 * Compute top-level red-flag verdict without mutating source records.
 */
export function computeVehicleVerdict(params: {
	testExpiryDate?: string;
	recalls: VehicleRecall[];
	hasDisabledTag: boolean;
	isOffRoadOrCancelled: boolean;
	offRoadReason?: string;
	ownership?: string;
	originality?: string;
	ownershipHistory: OwnershipEntry[];
	now?: Date;
}): VehicleVerdict {
	const now = params.now ?? new Date();
	let testStatus: 'valid' | 'expired' | 'unknown' = 'unknown';
	const expiryRaw = params.testExpiryDate?.trim();
	if (expiryRaw) {
		const parsed = new Date(expiryRaw.slice(0, 10) + 'T23:59:59Z');
		if (!Number.isNaN(parsed.getTime())) {
			testStatus = parsed.getTime() >= now.getTime() ? 'valid' : 'expired';
		}
	}

	const leasingTokens = ['השכרה', 'החכר', 'ליסינג'];
	const allOwnershipStrings = [
		params.ownership ?? '',
		params.originality ?? '',
		...params.ownershipHistory.map((o) => o.type),
	];
	const hasFormerRentalOrLeasing = allOwnershipStrings.some((s) =>
		leasingTokens.some((tok) => s.includes(tok)),
	);

	// Distinct non-dealer ownership periods
	const nonDealerHistory = params.ownershipHistory.filter((o) => !o.type.includes('סוחר'));

	return {
		testStatus,
		testExpiry: expiryRaw || undefined,
		openRecallsCount: params.recalls.length,
		hasDisabledTag: params.hasDisabledTag,
		isOffRoadOrCancelled: params.isOffRoadOrCancelled,
		offRoadReason: params.offRoadReason,
		hasFormerRentalOrLeasing,
		ownershipCount: nonDealerHistory.length,
	};
}

/**
 * Merge a primary vehicle record + secondary datasets cleanly without Object.assign clobbering.
 */
export function buildVehicleDossier(params: {
	plate: string;
	primary: Record<string, unknown> | null;
	source: string;
	sourceResourceId: string;
	isOffRoadOrCancelled: boolean;
	offRoadReason?: string;
	wltp?: Record<string, unknown> | null;
	continuation?: Record<string, unknown> | null;
	privateHistory?: Record<string, unknown> | null;
	ownershipRows?: Record<string, unknown>[];
	recallRows?: Record<string, unknown>[];
	disabledTagRow?: Record<string, unknown> | null;
	/** Explicit status; inferred from disabledTagRow when omitted. */
	disabledTagStatus?: DisabledTagStatus;
	disabledTagOnly?: boolean;
	importerPriceRow?: Record<string, unknown> | null;
	photo?: ReferencePhoto | null;
	sourcesChecked: VehicleDossier['sourcesChecked'];
	rawRecords: Record<string, unknown>;
	now?: Date;
}): VehicleDossier {
	const p = params.primary ?? {};
	const plate = extractDigits(params.plate);
	const formattedPlate = formatIsraeliPlate(plate);

	const ownershipHistory: OwnershipEntry[] = (params.ownershipRows ?? [])
		.map((r) => ({
			date: formatYearMonth(r.baalut_dt),
			type: asStr(r.baalut),
		}))
		.sort((a, b) => b.date.localeCompare(a.date));

	const recalls: VehicleRecall[] = (params.recallRows ?? []).map((r) => ({
		recallId: asStr(r.RECALL_ID),
		type: asStr(r.SUG_RECALL),
		faultType: asStr(r.SUG_TAKALA),
		description: asStr(r.TEUR_TAKALA),
		openDate: formatCompactDate(r.TAARICH_PTICHA),
	}));

	const testExpiryDate = formatCompactDate(p.tokef_dt) || undefined;
	const ownership = asStr(p.baalut) || undefined;
	const originality = asStr(params.privateHistory?.mkoriut_nm) || asStr(p.mkoriut_nm) || undefined;

	const disabledTagStatus: DisabledTagStatus =
		params.disabledTagStatus ?? (params.disabledTagRow ? 'active' : 'none');

	const verdict = computeVehicleVerdict({
		testExpiryDate,
		recalls,
		hasDisabledTag: disabledTagStatus === 'active',
		isOffRoadOrCancelled: params.isOffRoadOrCancelled,
		offRoadReason: params.offRoadReason,
		ownership,
		originality,
		ownershipHistory,
		now: params.now,
	});

	const w = params.wltp;
	const c = params.continuation;
	const h = params.privateHistory;
	const imp = params.importerPriceRow;

	return {
		plate,
		formattedPlate,
		found: Boolean(params.primary) || Boolean(params.disabledTagOnly),
		disabledTagOnly: params.disabledTagOnly || undefined,
		source: params.source,
		sourceResourceId: params.sourceResourceId,
		core: {
			make: asStr(p.tozeret_nm),
			model: asStr(p.degem_nm),
			commercialName: asStr(p.kinuy_mishari) || asStr(p.degem_nm),
			year: asNum(p.shnat_yitzur),
			trim: asStr(p.ramat_gimur) || undefined,
			color: asStr(p.tzeva_rechev) || undefined,
			fuel: asStr(p.sug_delek_nm) || undefined,
			ownership,
			lastTestDate: formatCompactDate(p.mivchan_acharon_dt) || undefined,
			testExpiryDate,
			onRoadDate: asStr(p.moed_aliya_lakvish) || undefined,
			vin: asStr(p.misgeret) || asStr(p.mispar_shilda) || asStr(p.shilda) || undefined,
			engineModel: asStr(p.degem_manoa) || undefined,
			frontTire: asStr(p.zmig_kidmi) || asStr(p.mida_zmig_kidmi) || undefined,
			rearTire: asStr(p.zmig_ahori) || asStr(p.mida_zmig_ahori) || undefined,
			safetyScore: asNum(p.ramat_eivzur_betihuty),
			pollutionGroup: asNum(p.kvutzat_zihum),
			tozeretCd: asNum(p.tozeret_cd),
			degemCd: asNum(p.degem_cd),
			sugDegem: asStr(p.sug_degem) || undefined,
			vehicleType: asStr(p.sug_rechev_nm) || asStr(p.kvutzat_sug_rechev) || undefined,
			totalWeightKg: asNum(p.mishkal_kolel),
			engineCc: asNum(p.nefach_manoa),
			horsepower: asNum(p.hespek),
			seats: asNum(p.mispar_mekomot),
			cancelDate: formatCompactDate(p.bitul_dt) || undefined,
		},
		wltp: w
			? {
					bodyType: asStr(w.merkav) || undefined,
					horsepower: asNum(w.koah_sus),
					engineCc: asNum(w.nefah_manoa),
					driveType: asStr(w.hanaa_nm) || undefined,
					transmission:
						w.automatic_ind === 1 ? 'Automatic' : w.automatic_ind === 0 ? 'Manual' : undefined,
					doors: asNum(w.mispar_dlatot),
					seats: asNum(w.mispar_moshavim),
					airbags: asNum(w.mispar_kariot_avir),
					co2Wltp: asNum(w.CO2_WLTP) ?? asNum(w.kamut_CO2),
					greenScore: asNum(w.madad_yarok),
					safetyScore: asNum(w.ramat_eivzur_betihuty),
					towingWithBrakesKg: asNum(w.kosher_grira_im_blamim),
					towingWithoutBrakesKg: asNum(w.kosher_grira_bli_blamim),
					originCountry: asStr(w.tozeret_eretz_nm) || undefined,
					propulsionTech: asStr(w.technologiat_hanaa_nm) || undefined,
					abs: asBoolInd(w.abs_ind),
					laneAssist: asBoolInd(w.bakarat_stiya_menativ_ind),
					adaptiveCruise: asBoolInd(w.bakarat_shyut_adaptivit_ind),
					blindSpot: asBoolInd(w.zihuy_beshetah_nistar_ind),
					rearCamera: asBoolInd(w.matzlemat_reverse_ind),
				}
			: undefined,
		continuation: c
			? {
					towingNote: asStr(c.grira_nm) || undefined,
					frontTireLoad: asNum(c.kod_omes_tzmig_kidmi),
					rearTireLoad: asNum(c.kod_omes_tzmig_ahori),
					frontTireSpeed: asStr(c.kod_mehirut_tzmig_kidmi) || undefined,
					rearTireSpeed: asStr(c.kod_mehirut_tzmig_ahori) || undefined,
				}
			: undefined,
		privateHistory: h
			? {
					lastTestKm: asNum(h.kilometer_test_aharon),
					firstRegistrationDate: formatCompactDate(h.rishum_rishon_dt) || undefined,
					originality,
					structureChange: asBoolInd(h.shinui_mivne_ind),
					lpgConversion: asBoolInd(h.gapam_ind),
					colorChange: asBoolInd(h.shnui_zeva_ind),
					tireChange: asBoolInd(h.shinui_zmig_ind),
				}
			: undefined,
		ownershipHistory,
		recalls,
		disabledTag: disabledTagInfoFromRow(disabledTagStatus, params.disabledTagRow ?? null),
		importerPrice:
			imp && asNum(imp.mehir)
				? {
						priceNis: asNum(imp.mehir)!,
						importerName: asStr(imp.shem_yevuan),
						commercialName: asStr(imp.kinuy_mishari) || undefined,
						year: asNum(imp.shnat_yitzur),
					}
				: undefined,
		photo: params.photo ?? null,
		verdict,
		sourcesChecked: params.sourcesChecked,
		rawRecords: params.rawRecords,
	};
}

/**
 * Fast single-resource autocomplete lookup for a 7–8 digit plate (<300ms warm).
 */
export async function autocompleteVehiclePlate(
	rawPlate: string,
): Promise<VehicleAutocompleteItem | null> {
	const digits = extractDigits(rawPlate);
	if (digits.length < 7 || digits.length > 8) return null;

	try {
		const res = await datastoreSearch({
			resourceId: RESOURCES.VEHICLE_MAIN,
			filters: { mispar_rechev: Number(digits) },
			limit: 1,
			timeoutMs: 4000,
			cacheTtlMs: TTL.AUTOCOMPLETE,
		});
		const r = res.records[0];
		if (!r) return null;
		const make = asStr(r.tozeret_nm);
		return {
			plate: digits,
			formattedPlate: formatIsraeliPlate(digits),
			make,
			model: asStr(r.kinuy_mishari) || asStr(r.degem_nm),
			trim: asStr(r.ramat_gimur) || undefined,
			year: asNum(r.shnat_yitzur),
			color: asStr(r.tzeva_rechev) || undefined,
			fuel: asStr(r.sug_delek_nm) || undefined,
			makeKey: detectMakeKey(make),
		};
	} catch {
		return null;
	}
}

/**
 * Fast primary lookup across active vehicle registries (Main first, then Motorcycles / Public / Import / Heavy / Off-road).
 */
export async function lookupVehicleCore(rawPlate: string): Promise<VehicleDossier> {
	const digits = extractDigits(rawPlate);
	const numPlate = Number(digits);
	const sourcesChecked: VehicleDossier['sourcesChecked'] = [];
	const rawRecords: Record<string, unknown> = {};

	if (digits.length < 5 || digits.length > 8 || !Number.isFinite(numPlate)) {
		return buildVehicleDossier({
			plate: digits,
			primary: null,
			source: 'none',
			sourceResourceId: RESOURCES.VEHICLE_MAIN,
			isOffRoadOrCancelled: false,
			sourcesChecked,
			rawRecords,
		});
	}

	// Disabled parking tag registry runs in parallel with the vehicle registries so it is
	// available on the SSR first paint. fetchDisabledTag never rejects.
	const disabledPromise = fetchDisabledTag(numPlate);

	const withDisabledTag = async (
		base: Parameters<typeof buildVehicleDossier>[0],
	): Promise<VehicleDossier> => {
		const tag = await disabledPromise;
		sourcesChecked.push(disabledTagSourceEntry(tag.status, tag.latencyMs));
		if (tag.row) rawRecords[DISABLED_TAG_LABEL] = tag.row;
		const disabledTagOnly = !base.primary && tag.status === 'active';
		return buildVehicleDossier({
			...base,
			source: disabledTagOnly ? 'Disabled Tag Registry' : base.source,
			sourceResourceId: disabledTagOnly ? RESOURCES.VEHICLE_DISABLED_TAG : base.sourceResourceId,
			disabledTagRow: tag.row,
			disabledTagStatus: tag.status,
			disabledTagOnly,
			sourcesChecked,
			rawRecords,
		});
	};

	// Step 1: Try Main Private/Commercial first (covers ~90% of lookups in 1 hop)
	try {
		const mainRes = await datastoreSearch({
			resourceId: RESOURCES.VEHICLE_MAIN,
			filters: { mispar_rechev: numPlate },
			limit: 1,
			timeoutMs: 6000,
			cacheTtlMs: TTL.VEHICLE,
		});
		sourcesChecked.push({
			id: RESOURCES.VEHICLE_MAIN,
			label: 'MoT Main',
			status: mainRes.records.length > 0 ? 'ok' : 'empty',
			latencyMs: mainRes.latencyMs,
		});
		if (mainRes.records[0]) {
			rawRecords.main = mainRes.records[0];
			return withDisabledTag({
				plate: digits,
				primary: mainRes.records[0],
				source: 'MoT Private & Commercial',
				sourceResourceId: RESOURCES.VEHICLE_MAIN,
				isOffRoadOrCancelled: false,
				sourcesChecked,
				rawRecords,
			});
		}
	} catch {
		sourcesChecked.push({
			id: RESOURCES.VEHICLE_MAIN,
			label: 'MoT Main',
			status: 'error',
			latencyMs: 0,
		});
	}

	// Step 2: Parallel fan-out to Motorcycles, Public, Personal Import, Heavy, and Off-road/Cancelled/Inactive
	const fallbackSpecs: Array<{
		id: string;
		label: string;
		filterVal: number | string;
		offRoad: boolean;
		reason?: string;
	}> = [
		{
			id: RESOURCES.VEHICLE_MOTORCYCLES,
			label: 'Motorcycles',
			filterVal: numPlate,
			offRoad: false,
		},
		{
			id: RESOURCES.VEHICLE_PUBLIC,
			label: 'Public Transport',
			filterVal: numPlate,
			offRoad: false,
		},
		{
			id: RESOURCES.VEHICLE_PERSONAL_IMPORT,
			label: 'Personal Import',
			filterVal: numPlate,
			offRoad: false,
		},
		{
			id: RESOURCES.VEHICLE_HEAVY,
			label: 'Heavy Vehicles',
			filterVal: numPlate,
			offRoad: false,
		},
		{
			id: RESOURCES.VEHICLE_OFFROAD_FINAL,
			label: 'Off-Road (Final)',
			filterVal: numPlate,
			offRoad: true,
			reason: 'ביטול סופי',
		},
		{
			id: RESOURCES.VEHICLE_OFFROAD_1016,
			label: 'Off-Road (2010–2016)',
			filterVal: digits,
			offRoad: true,
			reason: 'ביטול סופי (2010–2016)',
		},
		{
			id: RESOURCES.VEHICLE_OFFROAD_0009,
			label: 'Off-Road (2000–2009)',
			filterVal: digits,
			offRoad: true,
			reason: 'ביטול סופי (2000–2009)',
		},
		{
			id: RESOURCES.VEHICLE_INACTIVE_DEGEM,
			label: 'Inactive (With Model)',
			filterVal: numPlate,
			offRoad: true,
			reason: 'לא פעיל',
		},
		{
			id: RESOURCES.VEHICLE_INACTIVE_NODEGEM,
			label: 'Inactive (No Model)',
			filterVal: numPlate,
			offRoad: true,
			reason: 'לא פעיל',
		},
	];

	const results = await Promise.allSettled(
		fallbackSpecs.map((spec) =>
			datastoreSearch({
				resourceId: spec.id,
				filters: { mispar_rechev: spec.filterVal },
				limit: 1,
				timeoutMs: 6000,
				cacheTtlMs: TTL.VEHICLE,
			}).then((r) => ({ spec, res: r })),
		),
	);

	for (let i = 0; i < results.length; i++) {
		const outcome = results[i];
		const spec = fallbackSpecs[i];
		if (outcome.status === 'fulfilled') {
			const rec = outcome.value.res.records[0];
			sourcesChecked.push({
				id: spec.id,
				label: spec.label,
				status: rec ? 'ok' : 'empty',
				latencyMs: outcome.value.res.latencyMs,
			});
			if (rec) {
				rawRecords[spec.label] = rec;
				return withDisabledTag({
					plate: digits,
					primary: rec,
					source: spec.label,
					sourceResourceId: spec.id,
					isOffRoadOrCancelled: spec.offRoad || Boolean(rec.bitul_dt),
					offRoadReason: spec.reason || asStr(rec.bitul_nm) || undefined,
					sourcesChecked,
					rawRecords,
				});
			}
		} else {
			sourcesChecked.push({
				id: spec.id,
				label: spec.label,
				status: 'error',
				latencyMs: 0,
			});
		}
	}

	// Not in any MoT vehicle table: still report the plate if it holds a disabled tag.
	return withDisabledTag({
		plate: digits,
		primary: null,
		source: 'not_found',
		sourceResourceId: RESOURCES.VEHICLE_MAIN,
		isOffRoadOrCancelled: false,
		sourcesChecked,
		rawRecords,
	});
}

/**
 * Fetch secondary enrichment sources (WLTP, recalls, ownership history, private history, disabled tag,
 * continuation, importer new-car price, Wikimedia reference photo) in parallel and merge cleanly.
 */
export async function enrichVehicleDossier(coreDossier: VehicleDossier): Promise<VehicleDossier> {
	if (!coreDossier.found) return coreDossier;
	// The disabled tag was already resolved by lookupVehicleCore; only retry if that check failed.
	const coreTag = coreDossier.disabledTag;
	const refetchDisabledTag = !coreTag || coreTag.status === 'unavailable';
	const numPlate = Number(coreDossier.plate);
	const { tozeretCd, degemCd, year, sugDegem, make, commercialName, model } = coreDossier.core;

	const hasModelKeys = Boolean(tozeretCd && degemCd && year);
	const modelFilters: Record<string, string | number> = hasModelKeys
		? {
				tozeret_cd: tozeretCd!,
				degem_cd: degemCd!,
				shnat_yitzur: year!,
				...(sugDegem ? { sug_degem: sugDegem } : {}),
			}
		: {};

	const [
		wltpOutcome,
		recallsOutcome,
		disabledOutcome,
		privHistOutcome,
		ownerHistOutcome,
		contOutcome,
		priceOutcome,
		photoOutcome,
	] = await Promise.allSettled([
		hasModelKeys
			? datastoreSearch({
					resourceId: RESOURCES.VEHICLE_WLTP,
					filters: modelFilters,
					limit: 1,
					timeoutMs: 6500,
					cacheTtlMs: TTL.VEHICLE,
				})
			: Promise.resolve(null),
		datastoreSearch({
			resourceId: RESOURCES.VEHICLE_RECALLS,
			filters: { MISPAR_RECHEV: numPlate },
			limit: 20,
			timeoutMs: 6500,
			cacheTtlMs: TTL.VEHICLE,
		}),
		refetchDisabledTag
			? datastoreSearch({
					resourceId: RESOURCES.VEHICLE_DISABLED_TAG,
					filters: { 'MISPAR RECHEV': numPlate },
					limit: 1,
					timeoutMs: 6500,
					cacheTtlMs: TTL.VEHICLE,
				})
			: Promise.resolve(null),
		datastoreSearch({
			resourceId: RESOURCES.VEHICLE_PRIVATE_HISTORY,
			filters: { mispar_rechev: numPlate },
			limit: 1,
			timeoutMs: 6500,
			cacheTtlMs: TTL.VEHICLE,
		}),
		datastoreSearch({
			resourceId: RESOURCES.VEHICLE_OWNERSHIP_HISTORY,
			filters: { mispar_rechev: numPlate },
			limit: 30,
			timeoutMs: 6500,
			cacheTtlMs: TTL.VEHICLE,
		}),
		datastoreSearch({
			resourceId: RESOURCES.VEHICLE_CONTINUATION,
			filters: { mispar_rechev: numPlate },
			limit: 1,
			timeoutMs: 6500,
			cacheTtlMs: TTL.VEHICLE,
		}),
		hasModelKeys
			? datastoreSearch({
					resourceId: RESOURCES.VEHICLE_IMPORTER_PRICE,
					filters: modelFilters,
					limit: 1,
					timeoutMs: 6500,
					cacheTtlMs: TTL.VEHICLE,
				})
			: Promise.resolve(null),
		lookupVehiclePhoto(make, commercialName, model, year),
	]);

	// Drop the failed core disabled-tag entry when retrying so the source pills don't show it twice.
	const sourcesChecked = coreDossier.sourcesChecked.filter(
		(src) => !(refetchDisabledTag && src.id === RESOURCES.VEHICLE_DISABLED_TAG),
	);
	const rawRecords = { ...coreDossier.rawRecords };

	const track = (
		id: string,
		label: string,
		outcome: PromiseSettledResult<Awaited<
			ReturnType<typeof datastoreSearch<Record<string, unknown>>>
		> | null>,
	): Record<string, unknown>[] => {
		if (outcome.status === 'fulfilled') {
			if (!outcome.value) return [];
			const recs = outcome.value.records;
			sourcesChecked.push({
				id,
				label,
				status: recs.length > 0 ? 'ok' : 'empty',
				latencyMs: outcome.value.latencyMs,
			});
			if (recs.length > 0) {
				rawRecords[label] = recs.length === 1 ? recs[0] : recs;
			}
			return recs;
		}
		sourcesChecked.push({ id, label, status: 'error', latencyMs: 0 });
		return [];
	};

	const wltpRows = track(RESOURCES.VEHICLE_WLTP, 'WLTP', wltpOutcome);
	const recallRows = track(RESOURCES.VEHICLE_RECALLS, 'Recalls', recallsOutcome);
	let disabledRows: Record<string, unknown>[];
	let disabledStatus: DisabledTagStatus;
	if (refetchDisabledTag) {
		disabledRows = track(RESOURCES.VEHICLE_DISABLED_TAG, DISABLED_TAG_LABEL, disabledOutcome);
		disabledStatus =
			disabledOutcome.status === 'rejected'
				? 'unavailable'
				: disabledRows.length > 0
					? 'active'
					: 'none';
	} else {
		// Keep the core result (and its raw record / source entry) untouched.
		disabledRows = [];
		disabledStatus = coreTag!.status;
	}
	const privHistRows = track(RESOURCES.VEHICLE_PRIVATE_HISTORY, 'Private History', privHistOutcome);
	const ownerHistRows = track(
		RESOURCES.VEHICLE_OWNERSHIP_HISTORY,
		'Ownership History',
		ownerHistOutcome,
	);
	const contRows = track(RESOURCES.VEHICLE_CONTINUATION, 'Continuation', contOutcome);
	const priceRows = track(RESOURCES.VEHICLE_IMPORTER_PRICE, 'Importer Price', priceOutcome);

	const photo = photoOutcome.status === 'fulfilled' ? photoOutcome.value : null;

	// Pick the primary vehicle record by its source label; never fall back to a secondary
	// record such as the disabled tag (which may be the only raw record for tag-only plates).
	const primaryKey =
		coreDossier.source === 'MoT Private & Commercial' ? 'main' : coreDossier.source;
	const primaryCandidate = coreDossier.disabledTagOnly
		? undefined
		: coreDossier.rawRecords[primaryKey];
	const primaryRaw =
		primaryCandidate && !Array.isArray(primaryCandidate)
			? (primaryCandidate as Record<string, unknown>)
			: undefined;

	return buildVehicleDossier({
		plate: coreDossier.plate,
		primary: primaryRaw ?? null,
		source: coreDossier.source,
		sourceResourceId: coreDossier.sourceResourceId,
		isOffRoadOrCancelled: coreDossier.verdict.isOffRoadOrCancelled,
		offRoadReason: coreDossier.verdict.offRoadReason,
		wltp: wltpRows[0] ?? null,
		continuation: contRows[0] ?? null,
		privateHistory: privHistRows[0] ?? null,
		ownershipRows: ownerHistRows,
		recallRows,
		disabledTagRow: refetchDisabledTag
			? (disabledRows[0] ?? null)
			: ((coreDossier.rawRecords[DISABLED_TAG_LABEL] as Record<string, unknown> | undefined) ??
				null),
		disabledTagStatus: disabledStatus,
		disabledTagOnly: coreDossier.disabledTagOnly,
		importerPriceRow: priceRows[0] ?? null,
		photo,
		sourcesChecked,
		rawRecords,
	});
}

/**
 * Look up a specific Pledge ID (מזהה משכון) in the public data.gov.il Pledges registry (e7266a9c-...).
 * Note: The public datastore does NOT index license plates or VINs for privacy.
 */
export async function lookupPledgeById(rawId: string): Promise<PledgeRecord | null> {
	const digits = extractDigits(rawId);
	if (!digits || digits.length < 4 || digits.length > 15) return null;

	const res = await datastoreSearch({
		resourceId: RESOURCES.PLEDGES_MASHKONOT,
		filters: { 'מזהה משכון': Number(digits) },
		limit: 1,
		timeoutMs: 7000,
		cacheTtlMs: TTL.VEHICLE,
	});

	const r = res.records[0];
	if (!r) return null;

	const status = asStr(r['סטטוס רישום']);
	return {
		pledgeId: asStr(r['מזהה משכון']),
		registrationDate: asStr(r['תאריך רישום']),
		status,
		statusReason: asStr(r['תאריך סיבת סטטוס']),
		statusDate: asStr(r['תאריך סטטוס']),
		assetRegistrationDate: asStr(r['תאריך רישום נכס']),
		assetRemovalDate: asStr(r['תאריך הסרת הנכס']),
		isActive: status === 'פעיל',
		raw: r,
	};
}
