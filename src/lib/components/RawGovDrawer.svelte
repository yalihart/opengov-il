<script lang="ts">
	import { langStore } from '$lib/i18n/store.svelte';

	let {
		data,
		resourceId
	}: {
		data: unknown;
		resourceId?: string;
	} = $props();

	const shortId = $derived(resourceId ? resourceId.slice(0, 8) : '');
</script>

<details
	class="group rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-colors open:border-[var(--border-default)]"
>
	<summary
		class="flex min-h-[44px] cursor-pointer list-none items-center justify-between px-4 py-2.5 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
	>
		<span class="flex items-center gap-2">
			<svg
				class="h-3.5 w-3.5 text-[var(--text-muted)] transition-transform group-open:rotate-90 rtl-flip"
				viewBox="0 0 16 16"
				fill="none"
				stroke="currentColor"
				stroke-width="1.8"
				aria-hidden="true"
			>
				<path d="M6 4l4 4-4 4" stroke-linecap="round" stroke-linejoin="round" />
			</svg>
			{langStore.strings.rawGovRecord}
		</span>
		{#if shortId}
			<span class="tabular text-[11px] text-[var(--text-muted)]">JSON · {shortId}</span>
		{/if}
	</summary>
	<div class="border-t border-[var(--border-subtle)] p-4">
		<pre
			dir="ltr"
			class="max-h-80 overflow-auto rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-[11.5px] leading-relaxed text-[var(--text-secondary)]">{JSON.stringify(
				data,
				null,
				2
			)}</pre>
	</div>
</details>
