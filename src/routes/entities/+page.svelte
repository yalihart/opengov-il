<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { langStore } from '$lib/i18n/store.svelte';
	import { extractDigits } from '$lib/search/classifier';
	import type { EntitySummary } from '$lib/server/verticals/entities';
	import EnumValue from '$lib/components/EnumValue.svelte';

	let q = $state(page.url.searchParams.get('q') ?? '');
	let loading = $state(false);
	let items = $state<EntitySummary[]>([]);
	let searched = $state(false);

	async function runSearch(e?: Event) {
		e?.preventDefault();
		const trimmed = q.trim();
		if (!trimmed) return;
		const digits = extractDigits(trimmed);
		if (/^[\d\s\-]+$/.test(trimmed) && digits.length === 9) {
			goto(`/entities/${digits}`);
			return;
		}
		loading = true;
		searched = true;
		try {
			const res = await fetch(`/api/internal/entities?q=${encodeURIComponent(trimmed)}&limit=25`);
			if (res.ok) {
				const data = (await res.json()) as { items?: EntitySummary[] };
				items = data.items ?? [];
			}
		} catch {
			items = [];
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		if (q.trim()) runSearch();
	});
</script>

<svelte:head>
	<title>{langStore.strings.vEntitiesTitle} — OpenGov IL</title>
</svelte:head>

<div class="flex flex-col gap-5">
	<div>
		<h1 class="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
			{langStore.strings.vEntitiesTitle}
		</h1>
		<p class="mt-1 text-[13.5px] text-[var(--text-secondary)]">
			{langStore.strings.vEntitiesSub}
		</p>
	</div>

	<form onsubmit={runSearch} class="flex flex-col gap-2 sm:flex-row">
		<input
			bind:value={q}
			type="search"
			placeholder={langStore.strings.entitySearchPlaceholder}
			class="min-h-[46px] flex-1 rounded-[8px] border border-[var(--border-default)] bg-[var(--bg-input)] px-3.5 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-focus)] focus:outline-none"
		/>
		<button
			type="submit"
			disabled={loading}
			class="min-h-[46px] cursor-pointer rounded-[8px] bg-[var(--accent)] px-5 text-[13.5px] font-semibold text-[var(--text-inverse)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
		>
			{loading ? langStore.strings.loading : langStore.strings.scopeEntities}
		</button>
	</form>

	{#if items.length > 0}
		<div class="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
			{#each items as item}
				<a
					href="/entities/{item.id}"
					class="flex min-h-[56px] items-center justify-between gap-3 px-4 py-3 no-underline transition-colors hover:bg-[var(--bg-hover)]"
				>
					<div class="min-w-0">
						<div class="truncate text-[14px] font-medium text-[var(--text-primary)]">
							{item.nameHe}
						</div>
						<div class="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-[var(--text-muted)]">
							<span class="tabular">{item.id}</span>
							{#if item.city}<span>· {item.city}</span>{/if}
							{#if item.statusHe}<span>· <EnumValue value={item.statusHe} /></span>{/if}
						</div>
					</div>
					<div class="flex shrink-0 items-center gap-2">
						{#if item.isLawViolating}
							<span class="rounded border border-[var(--danger-border)] bg-[var(--danger-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--danger)]">
								{langStore.strings.lawViolating}
							</span>
						{/if}
						<span class="rounded border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]">
							{item.kind === 'amuta' ? 'עמותה' : 'חברה'}
						</span>
					</div>
				</a>
			{/each}
		</div>
	{:else if searched && !loading}
		<div class="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-[13.5px] text-[var(--text-secondary)]">
			{langStore.strings.notFound}
		</div>
	{/if}
</div>
