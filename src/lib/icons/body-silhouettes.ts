/**
 * Minimal dark SVG body-type silhouettes used as clean fallback when no Wikimedia Commons photo is found.
 */
export function getBodySilhouetteSvg(bodyTypeHe?: string, vehicleTypeHe?: string): string {
	const s = `${bodyTypeHe ?? ''} ${vehicleTypeHe ?? ''}`.toLowerCase();

	if (s.includes('אופנוע') || s.includes('קטנוע') || s.includes('דו גלגלי')) {
		return '<svg viewBox="0 0 180 76" class="w-40 h-20 text-[var(--text-muted)]" fill="none" aria-hidden="true"><circle cx="44" cy="54" r="14" stroke="currentColor" stroke-width="3"/><circle cx="136" cy="54" r="14" stroke="currentColor" stroke-width="3"/><path d="M44 54h28l22-24h20l10 10m-52 14 14-26-10-4m38 6 22 24" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
	}

	if (s.includes('פנאי') || s.includes('שטח') || s.includes('סטיישן') || s.includes('מיניוואן')) {
		return '<svg viewBox="0 0 180 76" class="w-44 h-20 text-[var(--text-muted)]" fill="none" aria-hidden="true"><path d="M22 52h12a12 12 0 0 1 24 0h64a12 12 0 0 1 24 0h14V36l-18-4-18-16H52L34 32 22 36v16Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M56 22h62l13 12H44l12-12Z" fill="#0B0C0E" stroke="currentColor" stroke-width="1.5"/><circle cx="46" cy="54" r="10" fill="#0B0C0E" stroke="currentColor" stroke-width="2.5"/><circle cx="134" cy="54" r="10" fill="#0B0C0E" stroke="currentColor" stroke-width="2.5"/></svg>';
	}

	if (s.includes('טנדר') || s.includes('משא') || s.includes('מסחרי')) {
		return '<svg viewBox="0 0 180 76" class="w-44 h-20 text-[var(--text-muted)]" fill="none" aria-hidden="true"><path d="M18 52h16a12 12 0 0 1 24 0h64a12 12 0 0 1 24 0h16V34h-54V18H60L42 34H18v18Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="46" cy="54" r="10" fill="#0B0C0E" stroke="currentColor" stroke-width="2.5"/><circle cx="134" cy="54" r="10" fill="#0B0C0E" stroke="currentColor" stroke-width="2.5"/></svg>';
	}

	// Default clean sedan silhouette (matching Designer's vehicle render)
	return '<svg viewBox="0 0 180 76" class="w-44 h-20 text-[var(--text-muted)]" fill="none" aria-hidden="true"><path d="M20 52h14a12 12 0 0 1 24 0h64a12 12 0 0 1 24 0h16V39l-22-5-22-16H64L42 34 20 38v14Z" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M67 23h46l16 11H50l17-11Z" fill="#0B0C0E" stroke="currentColor" stroke-width="1.5"/><circle cx="46" cy="54" r="10" fill="#0B0C0E" stroke="currentColor" stroke-width="2.5"/><circle cx="134" cy="54" r="10" fill="#0B0C0E" stroke="currentColor" stroke-width="2.5"/></svg>';
}
