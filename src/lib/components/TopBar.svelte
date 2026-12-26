<script lang="ts">
	import { langStore } from '$lib/i18n/store.svelte';
	import type { Lang } from '$lib/i18n';

	const langs: Array<{ code: Lang; label: string }> = [
		{ code: 'he', label: 'עב' },
		{ code: 'en', label: 'EN' },
		{ code: 'ar', label: 'عر' }
	];
</script>

<header
	class="sticky top-0 z-40 flex h-[var(--header-h)] items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 px-4 backdrop-blur-sm"
>
	<a
		href="/"
		class="flex items-center gap-2.5 text-[var(--text-primary)] no-underline hover:opacity-90"
	>
		<span
			class="inline-flex h-6 w-6 items-center justify-center rounded-[5px] border border-[var(--border-default)] bg-[var(--bg-surface)]"
			aria-hidden="true"
		>
			<svg viewBox="0 0 20 20" width="14" height="14" fill="none">
				<rect x="3" y="3" width="14" height="14" rx="2.5" stroke="#F3F4F6" stroke-width="1.6" />
				<path d="M7 10h6M10 7v6" stroke="#5B9AFF" stroke-width="1.6" stroke-linecap="round" />
			</svg>
		</span>
		<span class="text-[14px] font-semibold tracking-tight">OpenGov IL</span>
		<span
			class="tabular rounded border border-[var(--border-default)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[11px] text-[var(--text-muted)]"
		>
			data.gov.il
		</span>
	</a>

	<div
		dir="ltr"
		role="group"
		aria-label="Language"
		class="inline-flex items-center rounded-[7px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-0.5"
	>
		{#each langs as item}
			<button
				type="button"
				onclick={() => langStore.set(item.code)}
				aria-pressed={langStore.current === item.code}
				class="min-h-[32px] min-w-[36px] cursor-pointer rounded-[5px] px-2 text-[12px] font-medium transition-colors {langStore.current ===
				item.code
					? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
					: 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'}"
			>
				{item.label}
			</button>
		{/each}
	</div>
</header>
