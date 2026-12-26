import type { Handle } from '@sveltejs/kit';
import { detectLangFromHeader, getDir, normalizeLang } from '$lib/i18n';

export const handle: Handle = async ({ event, resolve }) => {
	const queryLang = normalizeLang(event.url.searchParams.get('lang'));
	const lang = queryLang ?? detectLangFromHeader(event.request.headers.get('accept-language'));
	const dir = getDir(lang);

	event.locals.lang = lang;

	const response = await resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%lang%', lang).replace('%dir%', dir)
	});

	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	return response;
};
