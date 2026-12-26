import { browser } from '$app/environment';

export interface SavedItem {
	id: string;
	kind: 'vehicle' | 'pet' | 'entity' | 'flight' | 'infra';
	label: string;
	sublabel?: string;
	href: string;
	pinned: boolean;
	updatedAt: number;
}

const ITEMS_KEY = 'opengov_il_recent_v1';
const MAX_ITEMS = 12;

class LocalItemsStore {
	items = $state<SavedItem[]>([]);
	toastMessage = $state<string | null>(null);
	private toastTimer: ReturnType<typeof setTimeout> | null = null;

	init() {
		if (!browser) return;
		try {
			const raw = localStorage.getItem(ITEMS_KEY);
			if (raw) {
				const parsed = JSON.parse(raw) as SavedItem[];
				if (Array.isArray(parsed)) {
					this.items = this.sort(parsed).slice(0, MAX_ITEMS);
				}
			}
		} catch {
			this.items = [];
		}
	}

	private sort(list: SavedItem[]): SavedItem[] {
		return [...list].sort((a, b) => {
			if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
			return b.updatedAt - a.updatedAt;
		});
	}

	private persist() {
		if (!browser) return;
		try {
			localStorage.setItem(ITEMS_KEY, JSON.stringify(this.items));
		} catch {
			// Ignore storage quota errors
		}
	}

	record(entry: Omit<SavedItem, 'pinned' | 'updatedAt'>) {
		const existing = this.items.find((i) => i.id === entry.id && i.kind === entry.kind);
		const pinned = existing?.pinned ?? false;
		const filtered = this.items.filter((i) => !(i.id === entry.id && i.kind === entry.kind));
		this.items = this.sort([
			{ ...entry, pinned, updatedAt: Date.now() },
			...filtered
		]).slice(0, MAX_ITEMS);
		this.persist();
	}

	togglePin(id: string, kind: SavedItem['kind']) {
		this.items = this.sort(
			this.items.map((i) => (i.id === id && i.kind === kind ? { ...i, pinned: !i.pinned } : i))
		);
		this.persist();
	}

	clearUnpinned() {
		this.items = this.items.filter((i) => i.pinned);
		this.persist();
	}

	clearAll() {
		this.items = [];
		this.persist();
	}

	toast(message: string) {
		this.toastMessage = message;
		if (this.toastTimer) clearTimeout(this.toastTimer);
		this.toastTimer = setTimeout(() => {
			this.toastMessage = null;
		}, 2600);
	}
}

export const localStore = new LocalItemsStore();
