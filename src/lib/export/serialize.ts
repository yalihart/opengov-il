const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/**
 * Neutralize spreadsheet formula injection and apply RFC 4180 CSV escaping.
 */
export function escapeCsvCell(value: unknown): string {
	if (value === null || value === undefined) return '';
	let str = typeof value === 'object' ? JSON.stringify(value) : String(value);
	if (FORMULA_PREFIX.test(str)) {
		str = "'" + str;
	}
	if (/[",\r\n]/.test(str)) {
		return '"' + str.replace(/"/g, '""') + '"';
	}
	return str;
}

/**
 * Serialize an array of row objects into UTF-8 CSV (with optional UTF-8 BOM for Hebrew/Arabic Excel compatibility).
 */
export function toCsv(
	rows: Record<string, unknown>[],
	columns?: string[],
	options: { bom?: boolean } = {}
): string {
	const cols =
		columns && columns.length > 0
			? columns
			: Array.from(new Set(rows.flatMap((row) => Object.keys(row))));

	if (cols.length === 0) return '';

	const lines: string[] = [cols.map(escapeCsvCell).join(',')];
	for (const row of rows) {
		lines.push(cols.map((col) => escapeCsvCell(row[col])).join(','));
	}
	const body = lines.join('\r\n');
	return options.bom ? '\uFEFF' + body : body;
}

export function toPrettyJson(data: unknown): string {
	return JSON.stringify(data, null, 2);
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
	if (typeof document === 'undefined') return;
	const blob = new Blob([content], { type: mimeType });
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}
