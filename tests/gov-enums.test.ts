import { describe, expect, it } from 'vitest';
import { motColorToHex, translateGovEnum } from '$lib/i18n/gov-enums';

describe('Static HE -> EN/AR government enum translations', () => {
	it('translates common Hebrew tokens into EN and AR while preserving raw Hebrew', () => {
		const enLeasing = translateGovEnum('השכרה/החכר', 'en');
		expect(enLeasing.label).toBe('Rental / Leasing');
		expect(enLeasing.rawHe).toBe('השכרה/החכר');
		expect(enLeasing.isTranslated).toBe(true);

		const arViolator = translateGovEnum('חברה מפרת חוק', 'ar');
		expect(arViolator.label).toBe('شركة مخالفة للقانون');
		expect(arViolator.rawHe).toBe('חברה מפרת חוק');

		const heDirect = translateGovEnum('חשמל', 'he');
		expect(heDirect.label).toBe('חשמל');
		expect(heDirect.isTranslated).toBe(false);
	});

	it('maps MoT Hebrew colors to sensible CSS swatches', () => {
		expect(motColorToHex('לבן פנינה')).toBe('#E5E7EB');
		expect(motColorToHex('שחור מטאלי')).toBe('#1F242D');
		expect(motColorToHex('כחול')).toBe('#3B82F6');
	});
});
