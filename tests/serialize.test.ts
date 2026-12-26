import { describe, expect, it } from 'vitest';
import { escapeCsvCell, toCsv, toPrettyJson } from '$lib/export/serialize';

describe('CSV & JSON export serialization', () => {
	it('protects against CSV formula injection', () => {
		expect(escapeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
		expect(escapeCsvCell('+1234')).toBe("'+1234");
		expect(escapeCsvCell('-2+3')).toBe("'-2+3");
		expect(escapeCsvCell('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)");
	});

	it('escapes commas, quotes, newlines and supports UTF-8 BOM', () => {
		const csv = toCsv(
			[{ name: 'ACME, "Ltd"', notes: 'line1\nline2', count: 42 }],
			['name', 'notes', 'count'],
			{ bom: true }
		);
		expect(csv.startsWith('\uFEFF')).toBe(true);
		expect(csv).toContain('"ACME, ""Ltd"""');
		expect(csv).toContain('"line1\nline2"');
		expect(csv).toContain(',42');
	});

	it('formats pretty JSON', () => {
		expect(toPrettyJson({ a: 1 })).toBe('{\n  "a": 1\n}');
	});
});
