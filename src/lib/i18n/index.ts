import type { Lang } from './gov-enums';

export type { Lang };

export function getDir(lang: Lang): 'rtl' | 'ltr' {
	return lang === 'en' ? 'ltr' : 'rtl';
}

export function detectLangFromHeader(acceptLang: string | null | undefined): Lang {
	if (!acceptLang) return 'he';
	const parts = acceptLang.toLowerCase().split(',');
	for (const part of parts) {
		const code = part.trim().split(';')[0];
		if (code.startsWith('he') || code.startsWith('iw')) return 'he';
		if (code.startsWith('ar')) return 'ar';
		if (code.startsWith('en')) return 'en';
	}
	return 'he';
}

export function normalizeLang(input: string | null | undefined): Lang | null {
	if (!input) return null;
	const lower = input.toLowerCase().trim();
	if (lower === 'he' || lower.startsWith('he-')) return 'he';
	if (lower === 'en' || lower.startsWith('en-')) return 'en';
	if (lower === 'ar' || lower.startsWith('ar-')) return 'ar';
	return null;
}

export interface UiStrings {
	appName: string;
	tagline: string;
	heroTitle: string;
	heroSub: string;
	searchPlaceholder: string;
	searchHint: string;
	scanCamera: string;
	scopeAll: string;
	scopeVehicles: string;
	scopePets: string;
	scopeEntities: string;
	scopeFlights: string;
	scopeInfra: string;
	scopeExplore: string;
	recentAndPinned: string;
	clear: string;
	datasets: string;
	back: string;
	shareWhatsapp: string;
	copiedLink: string;
	exportCsv: string;
	exportJson: string;
	rawGovRecord: string;
	loading: string;
	notFound: string;
	retry: string;
	openSourceFooter: string;
	shortcutsFooter: string;
	// Verticals
	vVehiclesTitle: string;
	vVehiclesSub: string;
	vPetsTitle: string;
	vPetsSub: string;
	vEntitiesTitle: string;
	vEntitiesSub: string;
	vInfraTitle: string;
	vInfraSub: string;
	vFlightsTitle: string;
	vFlightsSub: string;
	vExploreTitle: string;
	vExploreSub: string;
	// Vehicle dossier
	testValid: string;
	testExpired: string;
	openRecalls: string;
	noOpenRecalls: string;
	disabledTag: string;
	noDisabledTag: string;
	disabledTagActive: string;
	disabledTagUnavailable: string;
	disabledTagSection: string;
	disabledTagStatus: string;
	disabledTagIssueDate: string;
	disabledTagType: string;
	disabledTagStatusActive: string;
	disabledTagStatusNone: string;
	disabledTagTypeRegular: string;
	disabledTagTypeWheelchair: string;
	disabledTagTypeCode: string;
	disabledTagOnlyNote: string;
	offRoadScrapped: string;
	activeOnRoad: string;
	ownershipChanges: string;
	privateOnly: string;
	formerLeasing: string;
	mergedSpecs: string;
	ownershipHistory: string;
	importerPrice: string;
	pledgeCheckTitle: string;
	pledgeCheckDesc: string;
	pledgePlaceholder: string;
	pledgeCheckBtn: string;
	pledgeOfficialLink: string;
	refPhotoAttribution: string;
	// Entities
	lawViolating: string;
	slatedForDeletion: string;
	properManagement: string;
	entitySearchPlaceholder: string;
	// Flights
	departures: string;
	arrivals: string;
	borders: string;
	flightsSearchPlaceholder: string;
	// Infra
	nearMe: string;
	layerShelters: string;
	layerAntennas: string;
	layerTransit: string;
	layerEv: string;
	evNoCoordsNote: string;
	// Pets
	petSearchPlaceholder: string;
	petOfficialFallback: string;
	petOpenMoag: string;
	// Camera OCR
	ocrTitle: string;
	ocrPrivacy: string;
	ocrStartCamera: string;
	ocrCapture: string;
	ocrClose: string;
	ocrHint: string;
	// Intent badges
	intentVehicle: string;
	intentPet: string;
	intentEntity: string;
	intentFlight: string;
	intentGeneral: string;
}

const HE: UiStrings = {
	appName: 'OpenGov IL',
	tagline: 'חיפוש מהיר ברכבים, שבבי כלבים, חברות, טיסות ותשתיות מתוך data.gov.il.',
	heroTitle: 'מאגרי המידע הממשלתיים של ישראל, בלי חיכוך.',
	heroSub: 'הקלידו מספר רישוי, שבב 15 ספרות, ח.פ. או מספר טיסה — או בחרו מאגר.',
	searchPlaceholder: 'מספר רישוי, שבב 15 ספרות, ח.פ., טיסה...',
	searchHint: 'נסו:',
	scanCamera: 'סריקה במצלמה (מקומי במכשיר)',
	scopeAll: 'הכל',
	scopeVehicles: 'רכבים',
	scopePets: 'כלבים',
	scopeEntities: 'חברות',
	scopeFlights: 'טיסות',
	scopeInfra: 'מקומי',
	scopeExplore: 'טבלאות',
	recentAndPinned: 'אחרונים ונעוצים',
	clear: 'נקה',
	datasets: 'מאגרים',
	back: 'חזרה',
	shareWhatsapp: 'שיתוף (WhatsApp)',
	copiedLink: 'הקישור והתקציר הועתקו',
	exportCsv: 'ייצוא CSV',
	exportJson: 'ייצוא JSON',
	rawGovRecord: 'רשומת ממשלה גולמית (data.gov.il)',
	loading: 'טוען נתונים חיים...',
	notFound: 'לא נמצאה רשומה תואמת במאגר הממשלתי.',
	retry: 'נסה שוב',
	openSourceFooter: 'קוד פתוח (MIT) · מבוסס data.gov.il · ללא מעקב וללא פרסומות',
	shortcutsFooter: 'קיצורים: / לחיפוש · ↑ ↓ לבחירה · Enter לפתיחה · Esc לסגירה',
	vVehiclesTitle: 'רכבים',
	vVehiclesSub: 'לוחית רישוי, טסט, ריקולים, היסטוריית בעלות, WLTP ומחיר יבואן',
	vPetsTitle: 'כלבים וחיות מחמד',
	vPetsSub: 'איתור לפי שבב 15 ספרות, חיסון כלבת ורשות מקומית',
	vEntitiesTitle: 'חברות ועמותות',
	vEntitiesSub: 'ח.פ. / ע.ר., חברה מפרת חוק, מיועדות למחיקה וניהול תקין',
	vInfraTitle: 'תשתיות ומקומי',
	vInfraSub: 'מקלטים עירוניים, אנטנות סלולריות, תחנות תחב״צ ועמדות טעינה',
	vFlightsTitle: 'נתב״ג ומעברי גבול',
	vFlightsSub: 'לוח טיסות חי בנתב״ג וקישורים רשמיים למעברי הגבול היבשתיים',
	vExploreTitle: 'סייר טבלאות',
	vExploreSub: 'סינון, מיון וייצוא CSV / JSON ישיר ממאגרי data.gov.il',
	testValid: 'טסט בתוקף',
	testExpired: 'טסט פג תוקף',
	openRecalls: 'ריקולים פתוחים',
	noOpenRecalls: '0 ריקולים פתוחים',
	disabledTag: 'תג חניה לנכה',
	noDisabledTag: 'ללא תג נכה',
	disabledTagActive: 'תג חניה לנכה פעיל',
	disabledTagUnavailable: 'תג נכה: לא ניתן לבדוק',
	disabledTagSection: 'תג חניה לנכה',
	disabledTagStatus: 'סטטוס',
	disabledTagIssueDate: 'תאריך הפקת התג',
	disabledTagType: 'סוג התג',
	disabledTagStatusActive: 'פעיל',
	disabledTagStatusNone: 'אין תג',
	disabledTagTypeRegular: 'רגיל',
	disabledTagTypeWheelchair: 'כיסא גלגלים',
	disabledTagTypeCode: 'קוד',
	disabledTagOnlyNote: 'מספר הרישוי לא נמצא במאגרי הרכב של משרד התחבורה, אך רשום במאגר תגי החניה לנכה.',
	offRoadScrapped: 'ירד מהכביש / מבוטל',
	activeOnRoad: 'פעיל בכביש',
	ownershipChanges: 'ידיים מתועדות',
	privateOnly: 'בעלות פרטית בלבד',
	formerLeasing: 'היסטוריית השכרה / ליסינג',
	mergedSpecs: 'מפרט ורישוי מאוחד',
	ownershipHistory: 'היסטוריית בעלויות (מ-2017)',
	importerPrice: 'מחיר מחירון יבואן מקורי (חדש)',
	pledgeCheckTitle: 'בדיקת משכונות / שעבודים (רשם המשכונות)',
	pledgeCheckDesc: 'המאגר הפתוח ב-data.gov.il מאונדקס לפי מזהה משכון בלבד (אינו כולל מספרי רישוי/שלדה מטעמי פרטיות). ניתן לבדוק כאן סטטוס מזהה משכון, או לעבור לבדיקה רשמית לפי לוחית באתר רשם המשכונות.',
	pledgePlaceholder: 'הקלידו מזהה משכון (למשל 1994000001)',
	pledgeCheckBtn: 'בדוק משכון',
	pledgeOfficialLink: 'בדיקת שעבוד לפי לוחית ברשם המשכונות ↗',
	refPhotoAttribution: 'תמונת דגם להמחשה · Wikimedia Commons',
	lawViolating: 'חברה מפרת חוק',
	slatedForDeletion: 'מיועדת למחיקה',
	properManagement: 'אישור ניהול תקין',
	entitySearchPlaceholder: 'ח.פ. / ע.ר. (9 ספרות) או שם חברה / עמותה...',
	departures: 'המראות',
	arrivals: 'נחיתות',
	borders: 'מעברי גבול',
	flightsSearchPlaceholder: 'סינון לפי מספר טיסה, יעד או חברת תעופה...',
	nearMe: 'קרוב אליי',
	layerShelters: 'מקלטים עירוניים',
	layerAntennas: 'אנטנות סלולריות',
	layerTransit: 'תחנות תחב״צ',
	layerEv: 'עמדות טעינה EV',
	evNoCoordsNote: 'מאגר עמדות הטעינה ב-data.gov.il אינו כולל קואורדינטות GPS — מוצג כטבלה ניתנת לחיפוש עם ניווט מהיר לפי כתובת.',
	petSearchPlaceholder: 'הקלידו מספר שבב בן 15 ספרות (למשל 985112003456789)...',
	petOfficialFallback: 'מאגר השבבים הארצי של משרד החקלאות אינו חשוף ב-data.gov.il. ניתן לפתוח את הבדיקה ישירות במאגר הרשמי בלחיצה אחת.',
	petOpenMoag: 'פתח חיפוש במאגר הכלבים הארצי ↗',
	ocrTitle: 'סריקה מקומית במצלמה',
	ocrPrivacy: 'העיבוד מתבצע 100% במכשיר שלך — שום תמונה לא נשלחת לשרת.',
	ocrStartCamera: 'הפעל מצלמה',
	ocrCapture: 'סרוק עכשיו',
	ocrClose: 'סגור',
	ocrHint: 'כוונו ללוחית רישוי (7–8 ספרות) או ברקוד שבב (15 ספרות)',
	intentVehicle: 'רכב · לוחית',
	intentPet: 'כלב · שבב 15 ספרות',
	intentEntity: 'חברה · ח.פ.',
	intentFlight: 'טיסה · נתב״ג',
	intentGeneral: 'חיפוש כללי'
};

const EN: UiStrings = {
	appName: 'OpenGov IL',
	tagline: 'Instant lookup for vehicles, pet microchips, companies, flights, and local infrastructure from data.gov.il.',
	heroTitle: 'Israeli open government data, without the friction.',
	heroSub: 'Type a license plate, 15-digit dog microchip, company ID, or flight code — or open any vertical.',
	searchPlaceholder: 'License plate, 15-digit chip, company ID, flight...',
	searchHint: 'Try:',
	scanCamera: 'Scan with camera (on-device)',
	scopeAll: 'All',
	scopeVehicles: 'Vehicles',
	scopePets: 'Dogs',
	scopeEntities: 'Companies',
	scopeFlights: 'Flights',
	scopeInfra: 'Local',
	scopeExplore: 'Tables',
	recentAndPinned: 'Recent & Pinned',
	clear: 'Clear',
	datasets: 'Datasets',
	back: 'Back',
	shareWhatsapp: 'Share (WhatsApp)',
	copiedLink: 'Summary & link copied',
	exportCsv: 'Export CSV',
	exportJson: 'Export JSON',
	rawGovRecord: 'Raw Gov Record (data.gov.il)',
	loading: 'Fetching live records...',
	notFound: 'No matching record found in official data.gov.il resources.',
	retry: 'Retry',
	openSourceFooter: 'Open source (MIT) · Powered by data.gov.il · No ads, no tracking',
	shortcutsFooter: 'Shortcuts: / to search · ↑ ↓ to select · Enter to open · Esc to close',
	vVehiclesTitle: 'Vehicles',
	vVehiclesSub: 'License plate, test validity, recalls, ownership history, WLTP & importer price',
	vPetsTitle: 'Dogs & Pets',
	vPetsSub: '15-digit microchip lookup, rabies vaccine status & municipality',
	vEntitiesTitle: 'Companies & Nonprofits',
	vEntitiesSub: 'Company/nonprofit ID, law-violator flag, deletion status & proper management',
	vInfraTitle: 'Infrastructure & Local',
	vInfraSub: 'Municipal shelters, cellular antennas, transit stops & EV chargers',
	vFlightsTitle: 'Ben Gurion & Borders',
	vFlightsSub: 'Live TLV flight board and official land border crossing links',
	vExploreTitle: 'Dataset Table Explorer',
	vExploreSub: 'Filter, sort, and export CSV / JSON directly from data.gov.il',
	testValid: 'Test Valid',
	testExpired: 'Test Expired',
	openRecalls: 'Open Recalls',
	noOpenRecalls: '0 Open Recalls',
	disabledTag: 'Disabled Tag',
	noDisabledTag: 'No Disabled Tag',
	disabledTagActive: 'Active Disabled Tag',
	disabledTagUnavailable: 'Disabled Tag: Unavailable',
	disabledTagSection: 'Disabled Parking Tag',
	disabledTagStatus: 'Status',
	disabledTagIssueDate: 'Issue Date',
	disabledTagType: 'Tag Type',
	disabledTagStatusActive: 'Active',
	disabledTagStatusNone: 'None',
	disabledTagTypeRegular: 'Regular',
	disabledTagTypeWheelchair: 'Wheelchair',
	disabledTagTypeCode: 'Code',
	disabledTagOnlyNote: 'This plate was not found in the Ministry of Transport vehicle registries, but it is registered in the disabled parking tag registry.',
	offRoadScrapped: 'Off-Road / Cancelled',
	activeOnRoad: 'Active on Road',
	ownershipChanges: 'Recorded Owners',
	privateOnly: 'Private Only',
	formerLeasing: 'Former Rental / Leasing',
	mergedSpecs: 'Merged Specs & Licensing',
	ownershipHistory: 'Ownership History (since 2017)',
	importerPrice: 'Original Importer List Price (New)',
	pledgeCheckTitle: 'Pledges / Liens Check (Registrar of Pledges)',
	pledgeCheckDesc: 'The public data.gov.il Pledges dataset is indexed by Pledge ID only (license plates and VINs are omitted for privacy). Verify any Pledge ID live here, or run an official plate lien check at the Ministry of Justice.',
	pledgePlaceholder: 'Enter Pledge ID (e.g. 1994000001)',
	pledgeCheckBtn: 'Check Pledge',
	pledgeOfficialLink: 'Official Plate Lien Check (MoJ) ↗',
	refPhotoAttribution: 'Reference model photo · Wikimedia Commons',
	lawViolating: 'Law-Violating Company',
	slatedForDeletion: 'Slated for Deletion',
	properManagement: 'Proper Management Certified',
	entitySearchPlaceholder: '9-digit Company/Amuta ID or entity name...',
	departures: 'Departures',
	arrivals: 'Arrivals',
	borders: 'Land Borders',
	flightsSearchPlaceholder: 'Filter by flight code, destination, or airline...',
	nearMe: 'Near me',
	layerShelters: 'Municipal Shelters',
	layerAntennas: 'Cellular Antennas',
	layerTransit: 'Transit Stops',
	layerEv: 'EV Chargers',
	evNoCoordsNote: 'The official data.gov.il EV Chargers datastore omits GPS coordinates — shown below as a searchable table with 1-tap Waze/Maps navigation by address.',
	petSearchPlaceholder: 'Enter 15-digit ISO microchip number (e.g. 985112003456789)...',
	petOfficialFallback: 'The Ministry of Agriculture national dog chip registry is not published on data.gov.il. Open your lookup directly on the official portal in one tap.',
	petOpenMoag: 'Open Official MoAG Dog Search ↗',
	ocrTitle: 'On-Device Camera Scan',
	ocrPrivacy: 'Processed 100% on your device — no image is ever uploaded.',
	ocrStartCamera: 'Start Camera',
	ocrCapture: 'Scan Frame',
	ocrClose: 'Close',
	ocrHint: 'Align a 7–8 digit license plate or 15-digit microchip barcode',
	intentVehicle: 'Vehicle · Plate',
	intentPet: 'Dog · 15-digit chip',
	intentEntity: 'Company · ID',
	intentFlight: 'Flight · TLV',
	intentGeneral: 'General search'
};

const AR: UiStrings = {
	appName: 'OpenGov IL',
	tagline: 'بحث فوري في بيانات المركبات، شرائح الكلاب، الشركات، الرحلات والبنية التحتية من data.gov.il.',
	heroTitle: 'البيانات الحكومية المفتوحة في إسرائيل، بلا تعقيد.',
	heroSub: 'أدخل رقم لوحة مركبة، شريحة 15 رقماً، رقم شركة أو رقم رحلة — أو اختر قسماً.',
	searchPlaceholder: 'رقم لوحة، شريحة 15 رقماً، رقم شركة، رحلة...',
	searchHint: 'جرّب:',
	scanCamera: 'مسح بالكاميرا (محلي على الجهاز)',
	scopeAll: 'الكل',
	scopeVehicles: 'مركبات',
	scopePets: 'كلاب',
	scopeEntities: 'شركات',
	scopeFlights: 'رحلات',
	scopeInfra: 'محلي',
	scopeExplore: 'جداول',
	recentAndPinned: 'الأخيرة والمثبتة',
	clear: 'مسح',
	datasets: 'قواعد البيانات',
	back: 'رجوع',
	shareWhatsapp: 'مشاركة (WhatsApp)',
	copiedLink: 'تم نسخ الملخص والرابط',
	exportCsv: 'تصدير CSV',
	exportJson: 'تصدير JSON',
	rawGovRecord: 'السجل الحكومي الخام (data.gov.il)',
	loading: 'جارٍ جلب البيانات المباشرة...',
	notFound: 'لم يتم العثور على سجل مطابق في data.gov.il.',
	retry: 'إعادة المحاولة',
	openSourceFooter: 'مفتوح المصدر (MIT) · مدعوم بـ data.gov.il · بلا تتبع أو إعلانات',
	shortcutsFooter: 'اختصارات: / للبحث · ↑ ↓ للاختيار · Enter للفتح · Esc للإغلاق',
	vVehiclesTitle: 'المركبات',
	vVehiclesSub: 'لوحة الترخيص، الفحص السنوي، الاستدعاءات، سجل الملكية وسعر المستورد',
	vPetsTitle: 'الكلاب والحيوانات الأليفة',
	vPetsSub: 'البحث بشريحة 15 رقماً، تطعيم داء الكلب والسلطة المحلية',
	vEntitiesTitle: 'الشركات والجمعيات',
	vEntitiesSub: 'رقم الشركة/الجمعية، الشركات المخالفة للقانون وشهادة الإدارة السليمة',
	vInfraTitle: 'البنية التحتية والمحلي',
	vInfraSub: 'الملاجئ البلدية، الهوائيات الخلوية، محطات المواصلات وشواحن السيارات الكهربائية',
	vFlightsTitle: 'مطار بن غوريون والمعابر',
	vFlightsSub: 'جدول رحلات مطار بن غوريون المباشر وروابط المعابر البرية الرسمية',
	vExploreTitle: 'مستكشف الجداول',
	vExploreSub: 'تصفية، فرز وتصدير CSV / JSON مباشرة من data.gov.il',
	testValid: 'الفحص ساري',
	testExpired: 'الفحص منتهي',
	openRecalls: 'استدعاءات مفتوحة',
	noOpenRecalls: '0 استدعاءات مفتوحة',
	disabledTag: 'بطاقة موقف لذوي الإعاقة',
	noDisabledTag: 'بدون بطاقة إعاقة',
	disabledTagActive: 'بطاقة موقف لذوي الإعاقة سارية',
	disabledTagUnavailable: 'بطاقة الإعاقة: تعذر التحقق',
	disabledTagSection: 'بطاقة موقف لذوي الإعاقة',
	disabledTagStatus: 'الحالة',
	disabledTagIssueDate: 'تاريخ إصدار البطاقة',
	disabledTagType: 'نوع البطاقة',
	disabledTagStatusActive: 'سارية',
	disabledTagStatusNone: 'لا توجد بطاقة',
	disabledTagTypeRegular: 'عادي',
	disabledTagTypeWheelchair: 'كرسي متحرك',
	disabledTagTypeCode: 'رمز',
	disabledTagOnlyNote: 'لم يتم العثور على رقم اللوحة في سجلات المركبات التابعة لوزارة المواصلات، لكنه مسجل في سجل بطاقات مواقف ذوي الإعاقة.',
	offRoadScrapped: 'خارج الخدمة / ملغاة',
	activeOnRoad: 'نشطة على الطريق',
	ownershipChanges: 'الملاك المسجلون',
	privateOnly: 'ملكية خاصة فقط',
	formerLeasing: 'تأجير / ليسينغ سابق',
	mergedSpecs: 'المواصفات والترخيص المدمج',
	ownershipHistory: 'سجل الملكية (منذ 2017)',
	importerPrice: 'سعر قائمة المستورد الأصلي (جديد)',
	pledgeCheckTitle: 'فحص الرهون (مسجل الرهون)',
	pledgeCheckDesc: 'قاعدة البيانات المفتوحة مفهرسة برقم الرهن فقط (بدون أرقام اللوحات للخصوصية). يمكنك التحقق من حالة رقم الرهن هنا أو الفحص الرسمي باللوحة لدى وزارة العدل.',
	pledgePlaceholder: 'أدخل رقم الرهن (مثلاً 1994000001)',
	pledgeCheckBtn: 'فحص الرهن',
	pledgeOfficialLink: 'فحص رسمي باللوحة لدى وزارة العدل ↗',
	refPhotoAttribution: 'صورة مرجعية للطراز · Wikimedia Commons',
	lawViolating: 'شركة مخالفة للقانون',
	slatedForDeletion: 'مرشحة للشطب',
	properManagement: 'شهادة إدارة سليمة',
	entitySearchPlaceholder: 'رقم شركة/جمعية (9 أرقام) أو الاسم...',
	departures: 'المغادرة',
	arrivals: 'الوصول',
	borders: 'المعابر البرية',
	flightsSearchPlaceholder: 'تصفية حسب رقم الرحلة، الوجهة أو شركة الطيران...',
	nearMe: 'بالقرب مني',
	layerShelters: 'ملاجئ بلدية',
	layerAntennas: 'هوائيات خلوية',
	layerTransit: 'محطات مواصلات',
	layerEv: 'شواحن كهربائية',
	evNoCoordsNote: 'قاعدة بيانات الشواحن الرسمية لا تتضمن إحداثيات GPS — تُعرض كجدول قابل للبحث مع ملاحة سريعة بالعنوان.',
	petSearchPlaceholder: 'أدخل رقم الشريحة المكون من 15 رقماً...',
	petOfficialFallback: 'سجل شرائح الكلاب الوطني لوزارة الزراعة غير منشور في data.gov.il. يمكنك فتح البحث مباشرة في البوابة الرسمية بنقرة واحدة.',
	petOpenMoag: 'فتح بوابة البحث الرسمية للكلاب ↗',
	ocrTitle: 'مسح محلي بالكاميرا',
	ocrPrivacy: 'تتم المعالجة بالكامل على جهازك — لا يتم رفع أي صورة.',
	ocrStartCamera: 'تشغيل الكاميرا',
	ocrCapture: 'مسح الإطار',
	ocrClose: 'إغلاق',
	ocrHint: 'وجّه الكاميرا نحو لوحة ترخيص (7–8 أرقام) أو باركود شريحة (15 رقماً)',
	intentVehicle: 'مركبة · لوحة',
	intentPet: 'كلب · شريحة 15 رقماً',
	intentEntity: 'شركة · رقم',
	intentFlight: 'رحلة · بن غوريون',
	intentGeneral: 'بحث عام'
};

export const UI_STRINGS: Record<Lang, UiStrings> = { he: HE, en: EN, ar: AR };

export function t(lang: Lang): UiStrings {
	return UI_STRINGS[lang] ?? HE;
}

/**
 * Localized label for a disabled parking tag type code (SUG TAV).
 * 1 = Regular, 2 = Wheelchair; any other code falls back to "Code <X>".
 */
export function disabledTagTypeLabel(code: number | undefined, lang: Lang): string {
	const s = t(lang);
	if (code === undefined) return '—';
	if (code === 1) return s.disabledTagTypeRegular;
	if (code === 2) return s.disabledTagTypeWheelchair;
	return `${s.disabledTagTypeCode} ${code}`;
}
