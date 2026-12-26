export type Lang = 'he' | 'en' | 'ar';

export interface TranslatedEnum {
	label: string;
	rawHe: string;
	isTranslated: boolean;
}

interface EnumEntry {
	en: string;
	ar: string;
}

/**
 * Static dictionary translating common Hebrew data.gov.il enum/status tokens into clean EN & AR.
 * Raw Hebrew is always preserved for display underneath and inside the Raw Gov Record drawer.
 */
const GOV_ENUM_MAP: Record<string, EnumEntry> = {
	// Vehicle ownership (baalut / mkoriut)
	'פרטי': { en: 'Private', ar: 'خاص' },
	'פרטית': { en: 'Private', ar: 'خاص' },
	'השכרה': { en: 'Rental', ar: 'تأجير' },
	'החכר': { en: 'Leasing', ar: 'ليسينغ' },
	'השכרה/החכר': { en: 'Rental / Leasing', ar: 'تأجير / ليسينغ' },
	'ליסינג': { en: 'Leasing', ar: 'ليسينغ' },
	'חברה': { en: 'Company', ar: 'شركة' },
	'סוחר': { en: 'Dealer', ar: 'تاجر سيارات' },
	'מונית': { en: 'Taxi', ar: 'سيارة أجرة' },
	'ממשלתי': { en: 'Government', ar: 'حكومي' },
	'דיפלומטי': { en: 'Diplomatic', ar: 'دبلوماسي' },
	'לימוד נהיגה': { en: 'Driving School', ar: 'تعليم قيادة' },
	'רכב סיור': { en: 'Tour Vehicle', ar: 'مركبة سياحية' },
	'אוטובוס': { en: 'Bus', ar: 'حافلة' },
	'עצמאי': { en: 'Self-Employed', ar: 'عمل حر' },

	// Fuel & propulsion (sug_delek_nm / technologiat_hanaa_nm)
	'בנזין': { en: 'Petrol (Gasoline)', ar: 'بنزين' },
	'דיזל': { en: 'Diesel', ar: 'ديزل' },
	'סולר': { en: 'Diesel', ar: 'ديزل' },
	'חשמל': { en: 'Electric (BEV)', ar: 'كهربائي بالكامل' },
	'חשמלי': { en: 'Electric (BEV)', ar: 'كهربائي بالكامل' },
	'חשמל/בנזין': { en: 'Hybrid (Petrol/Electric)', ar: 'هجين (بنزين/كهرباء)' },
	'בנזין/חשמל': { en: 'Hybrid (Petrol/Electric)', ar: 'هجين (بنزين/كهرباء)' },
	'היברידי': { en: 'Hybrid', ar: 'هجين' },
	'פלאג אין': { en: 'Plug-in Hybrid (PHEV)', ar: 'هجين قابل للشحن' },
	'גפ"מ': { en: 'LPG (Autogas)', ar: 'غاز مسال' },
	'גז': { en: 'Gas / LPG', ar: 'غاز' },
	'מימן': { en: 'Hydrogen', ar: 'هيدروجين' },
	'הנעה רגילה': { en: 'Conventional ICE', ar: 'محرك تقليدي' },
	'הנעה חשמלית': { en: 'Full Electric (BEV)', ar: 'دفع كهربائي' },
	'הנעה היברידית': { en: 'Hybrid Drive', ar: 'دفع هجين' },
	'היברידי נטען': { en: 'Plug-in Hybrid (PHEV)', ar: 'هجين قابل للشحن' },

	// Vehicle colors (tzeva_rechev)
	'לבן': { en: 'White', ar: 'أبيض' },
	'לבן שנהב': { en: 'Ivory White', ar: 'أبيض عاجي' },
	'לבן מטאלי': { en: 'Metallic White', ar: 'أبيض ميتاليك' },
	'לבן פנינה': { en: 'Pearl White', ar: 'أبيض لؤلؤي' },
	'שחור': { en: 'Black', ar: 'أسود' },
	'שחור מטאלי': { en: 'Metallic Black', ar: 'أسود ميتاليك' },
	'אפור': { en: 'Gray', ar: 'رمادي' },
	'אפור מטאלי': { en: 'Metallic Gray', ar: 'رمادي ميتاليك' },
	'אפור כהה': { en: 'Dark Gray', ar: 'رمادي داكن' },
	'אפור בהיר': { en: 'Light Gray', ar: 'رمادي فاتح' },
	'כסף': { en: 'Silver', ar: 'فضي' },
	'כסף מטאלי': { en: 'Metallic Silver', ar: 'فضي ميتاليك' },
	'כחול': { en: 'Blue', ar: 'أزرق' },
	'כחול כהה': { en: 'Dark Blue', ar: 'أزرق داكن' },
	'כחול מטאלי': { en: 'Metallic Blue', ar: 'أزرق ميتاليك' },
	'תכלת': { en: 'Light Blue', ar: 'أزرق فاتح' },
	'אדום': { en: 'Red', ar: 'أحمر' },
	'אדום מטאלי': { en: 'Metallic Red', ar: 'أحمر ميتاليك' },
	'בורדו': { en: 'Burgundy', ar: 'عنابي' },
	'ירוק': { en: 'Green', ar: 'أخضر' },
	'ירוק כהה': { en: 'Dark Green', ar: 'أخضر داكن' },
	'חום': { en: 'Brown', ar: 'بني' },
	"בז'": { en: 'Beige', ar: 'بيج' },
	'שמפניה': { en: 'Champagne', ar: 'شامبين' },
	'זהב': { en: 'Gold', ar: 'ذهبي' },
	'צהוב': { en: 'Yellow', ar: 'أصفر' },
	'כתום': { en: 'Orange', ar: 'برتقالي' },
	'סגול': { en: 'Purple', ar: 'بنفسجي' },

	// Body types (merkav)
	'פנאי-שטח': { en: 'SUV / Crossover', ar: 'دفع رباعي / كروس أوفر' },
	'סטיישן': { en: 'Station Wagon', ar: 'ستيشن واجن' },
	'סדאן': { en: 'Sedan', ar: 'سيدان' },
	"האצ'בק": { en: 'Hatchback', ar: 'هاتشباك' },
	'קופה': { en: 'Coupe', ar: 'كوبيه' },
	'קבריולה': { en: 'Convertible', ar: 'مكشوفة' },
	'מסחרי': { en: 'Commercial Van', ar: 'فان تجاري' },
	'טנדר': { en: 'Pickup Truck', ar: 'بيك أب' },
	'מיניוואן': { en: 'Minivan', ar: 'ميني فان' },
	'מרכב אחוד': { en: 'Closed Body / Sedan', ar: 'هيكل مغلق / سيدان' },
	'מרכב בלתי אחוד': { en: 'Open / Utility Body', ar: 'هيكل مفتوح' },
	'אופנוע': { en: 'Motorcycle', ar: 'دراجة نارية' },

	// Companies & Nonprofits (ica_companies / moj-amutot / nihul_takin)
	'פעילה': { en: 'Active', ar: 'نشطة' },
	'פעיל': { en: 'Active', ar: 'نشط' },
	'לא פעיל': { en: 'Inactive', ar: 'غير نشط' },
	'לא פעילה': { en: 'Inactive', ar: 'غير نشطة' },
	'מחוסלת': { en: 'Dissolved', ar: 'منحلة' },
	'מחוקה': { en: 'Struck Off / Deleted', ar: 'مشطوبة' },
	'בפירוק': { en: 'In Liquidation', ar: 'قيد التصفية' },
	'בפירוק מרצון': { en: 'Voluntary Liquidation', ar: 'تصفية طوعية' },
	'בפירוק ע"י בית משפט': { en: 'Court-Ordered Liquidation', ar: 'تصفية بأمر محكمة' },
	'רשומה': { en: 'Registered', ar: 'مسجلة' },
	'חברה פרטית': { en: 'Private Company (Ltd)', ar: 'شركة خاصة' },
	'חברה ציבורית': { en: 'Public Company', ar: 'شركة عامة' },
	'חברה לתועלת הציבור': { en: 'Public Benefit Company (PBC)', ar: 'شركة للمنفعة العامة' },
	'חברה חוץ': { en: 'Foreign Company', ar: 'شركة أجنبية' },
	'מפרה': { en: 'Law-Violating Company', ar: 'شركة مخالفة للقانون' },
	'חברה מפרת חוק': { en: 'Law-Violating Company', ar: 'شركة مخالفة للقانون' },
	'התראה לפני רישום כמפרה': { en: 'Warning Before Violation Status', ar: 'إنذار قبل التسجيل كمخالفة' },
	'ניהול תקין': { en: 'Proper Management Certified', ar: 'شهادة إدارة سليمة' },
	'יש אישור': { en: 'Approved', ar: 'معتمد' },
	'אין אישור': { en: 'Not Approved', ar: 'غير معتمد' },
	'כן': { en: 'Yes', ar: 'نعم' },
	'לא': { en: 'No', ar: 'لا' },

	// Pledges (mashkonot)
	'בוטל': { en: 'Cancelled', ar: 'ملغى' },
	'תום תוקף': { en: 'Expired', ar: 'انتهت الصلاحية' },
	'ביוזמת צד': { en: 'Released by Party', ar: 'أُلغي بطلب طرف' },

	// Flights (flydata CHRMINH / CHRMINE)
	'נחתה': { en: 'Landed', ar: 'هبطت' },
	'המריאה': { en: 'Departed', ar: 'أقلعت' },
	'בזמן': { en: 'On Time', ar: 'في الموعد' },
	'לא סופי': { en: 'Not Final', ar: 'غير نهائي' },
	'עיכוב': { en: 'Delayed', ar: 'متأخرة' },
	'מבוטלת': { en: 'Cancelled', ar: 'ملغاة' },
	'בוטלה': { en: 'Cancelled', ar: 'ملغاة' },
	'בעליה למטוס': { en: 'Boarding', ar: 'صعود للطائرة' },
	'סופי': { en: 'Final', ar: 'نهائي' },
	'LANDED': { en: 'Landed', ar: 'هبطت' },
	'DEPARTED': { en: 'Departed', ar: 'أقلعت' },
	'ON TIME': { en: 'On Time', ar: 'في الموعد' },
	'NOT FINAL': { en: 'Not Final', ar: 'غير نهائي' },
	'DELAYED': { en: 'Delayed', ar: 'متأخرة' },
	'CANCELED': { en: 'Cancelled', ar: 'ملغاة' },
	'CANCELLED': { en: 'Cancelled', ar: 'ملغاة' },
	'BOARDING': { en: 'Boarding', ar: 'صعود للطائرة' },
	'FINAL': { en: 'Final', ar: 'نهائي' },

	// Recalls
	'בטיחותי': { en: 'Safety Recall', ar: 'استدعاء للسلامة' },
	'קריאת שירות': { en: 'Service Campaign', ar: 'حملة صيانة' },
	'זיהום אוויר': { en: 'Emissions Recall', ar: 'استدعاء للانبعاثات' }
};

/**
 * Translate a Hebrew government enum token into the target language while retaining the raw Hebrew.
 */
export function translateGovEnum(rawValue: string | null | undefined, lang: Lang): TranslatedEnum {
	const raw = (rawValue ?? '').trim();
	if (!raw) {
		return { label: '—', rawHe: '', isTranslated: false };
	}
	if (lang === 'he') {
		return { label: raw, rawHe: raw, isTranslated: false };
	}

	const exact = GOV_ENUM_MAP[raw] ?? GOV_ENUM_MAP[raw.toUpperCase()];
	if (exact) {
		return {
			label: lang === 'ar' ? exact.ar : exact.en,
			rawHe: raw,
			isTranslated: true
		};
	}

	// Partial match for compound Hebrew strings like "לבן מטאלי" or "בנזין/חשמל"
	for (const [key, entry] of Object.entries(GOV_ENUM_MAP)) {
		if (key.length >= 3 && raw.includes(key)) {
			return {
				label: lang === 'ar' ? entry.ar : entry.en,
				rawHe: raw,
				isTranslated: true
			};
		}
	}

	return { label: raw, rawHe: raw, isTranslated: false };
}

/**
 * Map Hebrew MoT vehicle color string to a subtle CSS swatch hex for visual preview fallback.
 */
export function motColorToHex(colorHe: string | null | undefined): string {
	const c = (colorHe ?? '').trim();
	if (c.includes('לבן')) return '#E5E7EB';
	if (c.includes('שחור')) return '#1F242D';
	if (c.includes('כסף')) return '#9CA3AF';
	if (c.includes('אפור')) return '#6B7280';
	if (c.includes('כחול') || c.includes('תכלת')) return '#3B82F6';
	if (c.includes('אדום') || c.includes('בורדו')) return '#DC2626';
	if (c.includes('ירוק')) return '#16A34A';
	if (c.includes('צהוב') || c.includes('זהב')) return '#EAB308';
	if (c.includes('כתום')) return '#EA580C';
	if (c.includes('חום') || c.includes('בז') || c.includes('שמפניה')) return '#A16207';
	if (c.includes('סגול')) return '#7C3AED';
	return '#64748B';
}
