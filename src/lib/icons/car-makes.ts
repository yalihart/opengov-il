/**
 * Minimal monochrome car-make SVG badges for instant vehicle autocomplete and dossier headers.
 */
export function getCarMakeLabel(makeKey: string): string {
	const map: Record<string, string> = {
		kia: 'KIA',
		toyota: 'TOY',
		hyundai: 'HYU',
		tesla: 'TSL',
		byd: 'BYD',
		mazda: 'MZD',
		skoda: 'SKD',
		vw: 'VW',
		mercedes: 'MB',
		bmw: 'BMW',
		audi: 'AUD',
		nissan: 'NSN',
		honda: 'HND',
		subaru: 'SBR',
		suzuki: 'SZK',
		mitsubishi: 'MTB',
		ford: 'FRD',
		renault: 'RNL',
		peugeot: 'PGT',
		volvo: 'VLV',
		generic: 'IL'
	};
	return map[makeKey] ?? 'IL';
}

export function getCarMakeSvg(makeKey: string): string {
	switch (makeKey) {
		case 'tesla':
			return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 6.5c5.5-2 12.5-2 18 0"/><path d="M12 6.2V20"/><path d="M7.5 8.5h9l-4.5 3-4.5-3Z"/></svg>';
		case 'toyota':
			return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><ellipse cx="12" cy="12" rx="9" ry="6"/><ellipse cx="12" cy="12" rx="3" ry="6"/><ellipse cx="12" cy="9.5" rx="6.5" ry="2.2"/></svg>';
		case 'vw':
			return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M7.5 6.5 11 13l1-2 1 2 3.5-6.5"/><path d="M6.5 10.5 10.5 18l1.5-3 1.5 3 4-7.5"/></svg>';
		case 'audi':
			return '<svg viewBox="0 0 24 24" width="22" height="20" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><circle cx="6" cy="12" r="3"/><circle cx="10" cy="12" r="3"/><circle cx="14" cy="12" r="3"/><circle cx="18" cy="12" r="3"/></svg>';
		case 'mercedes':
			return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3v9m0 0-7 5m7-5 7 5"/></svg>';
		case 'bmw':
			return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><path d="M12 6.5v11M6.5 12h11"/></svg>';
		default: {
			const lbl = getCarMakeLabel(makeKey);
			return `<svg viewBox="0 0 36 24" width="28" height="18" aria-hidden="true"><text x="18" y="15.5" text-anchor="middle" fill="currentColor" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" letter-spacing="0.06em">${lbl}</text></svg>`;
		}
	}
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
