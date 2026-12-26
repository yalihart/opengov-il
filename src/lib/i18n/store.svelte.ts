import { browser } from '$app/environment';
import { getDir, normalizeLang, t, type Lang, type UiStrings } from './index';

const STORAGE_KEY = 'opengov_il_lang';

class LangStore {
	current = $state<Lang>('he');

	init(ssrLang: Lang) {
		this.current = ssrLang;
		if (!browser) return;

		const urlLang = normalizeLang(new URLSearchParams(window.location.search).get('lang'));
		const saved = normalizeLang(localStorage.getItem(STORAGE_KEY));
		let detected: Lang = ssrLang;

		if (urlLang) {
			detected = urlLang;
			localStorage.setItem(STORAGE_KEY, urlLang);
		} else if (saved) {
			detected = saved;
		} else if (navigator.languages?.length) {
			for (const l of navigator.languages) {
				const n = normalizeLang(l);
				if (n) {
					detected = n;
					break;
				}
			}
		}

		this.set(detected, false);
	}

	set(lang: Lang, persist = true) {
		this.current = lang;
		if (!browser) return;
		document.documentElement.lang = lang;
		document.documentElement.dir = getDir(lang);
		if (persist) {
			try {
				localStorage.setItem(STORAGE_KEY, lang);
			} catch {
				// Ignore storage quota errors
			}
		}
	}

	get dir(): 'rtl' | 'ltr' {
		return getDir(this.current);
	}

	get strings(): UiStrings {
		return t(this.current);
	}
}

export const langStore = new LangStore();
