export type SearchScope = 'all' | 'vehicles' | 'pets' | 'entities' | 'flights' | 'infra' | 'explore';

export type DetectedIntent =
	| { kind: 'vehicle'; normalized: string; partial: boolean }
	| { kind: 'pet'; normalized: string }
	| { kind: 'entity'; normalized: string; byId: boolean }
	| { kind: 'flight'; normalized: string }
	| { kind: 'infra'; normalized: string }
	| { kind: 'general'; normalized: string };

const FLIGHT_REGEX = /^[A-Za-z0-9]{2}\s?\d{1,4}$/;

/**
 * Strip dashes, spaces, and LTR/RTL marks to extract pure ASCII digits.
 */
export function extractDigits(raw: string): string {
	return raw.replace(/[^0-9]/g, '');
}

/**
 * Format an Israeli 7- or 8-digit license plate into standard dash groups.
 * 8 digits: 123-45-678
 * 7 digits: 12-345-67
 */
export function formatIsraeliPlate(raw: string | number): string {
	const digits = extractDigits(String(raw));
	if (digits.length === 8) {
		return `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5, 8)}`;
	}
	if (digits.length === 7) {
		return `${digits.slice(0, 2)}-${digits.slice(2, 5)}-${digits.slice(5, 7)}`;
	}
	return digits || String(raw).trim();
}

/**
 * Format a 15-digit ISO 11784/11785 microchip number into readable 3-3-9 blocks.
 */
export function formatMicrochip(raw: string): string {
	const digits = extractDigits(raw);
	if (digits.length === 15) {
		return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
	}
	return digits || raw.trim();
}

/**
 * Classify a universal search input into the most likely Israeli public data vertical.
 */
export function classifyQuery(rawInput: string, scope: SearchScope = 'all'): DetectedIntent {
	const trimmed = rawInput.trim();
	if (!trimmed) {
		return { kind: 'general', normalized: '' };
	}

	const digits = extractDigits(trimmed);
	const onlyDigitsAndPunct = /^[\d\s\-–—.]+$/.test(trimmed);

	// Explicit scope overrides auto-detection
	if (scope === 'vehicles') {
		return { kind: 'vehicle', normalized: digits || trimmed, partial: digits.length < 7 || digits.length > 8 };
	}
	if (scope === 'pets') {
		return { kind: 'pet', normalized: digits || trimmed };
	}
	if (scope === 'entities') {
		return { kind: 'entity', normalized: onlyDigitsAndPunct ? digits : trimmed, byId: onlyDigitsAndPunct && digits.length >= 7 };
	}
	if (scope === 'flights') {
		return { kind: 'flight', normalized: trimmed.toUpperCase().replace(/\s+/g, ' ') };
	}
	if (scope === 'infra') {
		return { kind: 'infra', normalized: trimmed };
	}

	// Auto-detection rules (matching SPEC.md §5.1)
	if (onlyDigitsAndPunct) {
		if (digits.length === 15) {
			return { kind: 'pet', normalized: digits };
		}
		if (digits.length === 9 && digits.startsWith('5')) {
			return { kind: 'entity', normalized: digits, byId: true };
		}
		if (digits.length === 7 || digits.length === 8) {
			return { kind: 'vehicle', normalized: digits, partial: false };
		}
		if (digits.length >= 3 && digits.length <= 6) {
			return { kind: 'vehicle', normalized: digits, partial: true };
		}
		if (digits.length === 9) {
			return { kind: 'entity', normalized: digits, byId: true };
		}
	}

	// Flight code: 2 alphanumeric chars (at least 1 letter) + 1–4 digits (e.g. LY 001, LH690, U2 2081)
	if (FLIGHT_REGEX.test(trimmed) && /[A-Za-z]/.test(trimmed.slice(0, 2))) {
		const compact = trimmed.toUpperCase().replace(/\s+/g, '');
		const carrier = compact.slice(0, 2);
		const num = compact.slice(2);
		return { kind: 'flight', normalized: `${carrier} ${num}` };
	}

	return { kind: 'general', normalized: trimmed };
}
