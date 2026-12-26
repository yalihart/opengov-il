<script lang="ts">
	import { onMount } from 'svelte';
	import { langStore } from '$lib/i18n/store.svelte';
	import { downloadTextFile, toCsv, toPrettyJson } from '$lib/export/serialize';

	const DATASETS = [
		{ id: 'flights', label: 'Ben Gurion Flights' },
		{ id: 'ev', label: 'EV Chargers' },
		{ id: 'shelters_bs', label: 'Shelters (Be’er Sheva)' },
		{ id: 'shelters_ma', label: 'Shelters (Ma’ale Adumim)' },
		{ id: 'antennas', label: 'Cellular Antennas' },
		{ id: 'recalls', label: 'Open Vehicle Recalls' },
		{ id: 'companies', label: 'Companies' },
		{ id: 'amutot', label: 'Nonprofits (Amutot)' }
	];

	let selectedDataset = $state('flights');
	let search = $state('');
	let loading = $state(false);
	let records = $state<Record<string, unknown>[]>([]);
	let total = $state(0);
	let resourceId = $state('');
	let sortCol = $state('');
	let sortAsc = $state(true);

	const columns = $derived.by(() => {
		if (records.length === 0) return [];
		return Object.keys(records[0])
			.filter((k) => k !== '_id' && k !== 'rank')
			.slice(0, 8);
	});

	const sortedRecords = $derived.by(() => {
		if (!sortCol) return records;
		const col = sortCol;
		const dir = sortAsc ? 1 : -1;
		return [...records].sort((a, b) => {
			const av = String(a[col] ?? '');
			const bv = String(b[col] ?? '');
			return av.localeCompare(bv, undefined, { numeric: true }) * dir;
		});
	});

	async function loadDataset(ds = selectedDataset, q = search) {
		loading = true;
		try {
			const params = new URLSearchParams({ dataset: ds, limit: '60' });
			if (q.trim()) params.set('q', q.trim());
			const res = await fetch(`/api/internal/explore?${params.toString()}`);
			if (res.ok) {
				const data = (await res.json()) as {
					records?: Record<string, unknown>[];
					total?: number;
					resourceId?: string;
				};
				records = data.records ?? [];
				total = data.total ?? records.length;
				resourceId = data.resourceId ?? '';
				sortCol = '';
			}
		} finally {
			loading = false;
		}
	}

	function toggleSort(col: string) {
		if (sortCol === col) sortAsc = !sortAsc;
		else {
			sortCol = col;
			sortAsc = true;
		}
	}

	onMount(() => {
		loadDataset();
	});
</script>

<svelte:head>
	<title>{langStore.strings.vExploreTitle} — OpenGov IL</title>
</svelte:head>

<div class="flex flex-col gap-5">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<h1 class="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
				{langStore.strings.vExploreTitle}
			</h1>
			<p class="mt-1 text-[13.5px] text-[var(--text-secondary)]">
				{langStore.strings.vExploreSub}
			</p>
		</div>
		{#if sortedRecords.length > 0}
			<div class="flex gap-2">
				<button
					type="button"
					onclick={() =>
						downloadTextFile(
							`opengov-${selectedDataset}.csv`,
							toCsv(sortedRecords, undefined, { bom: true }),
							'text/csv;charset=utf-8'
						)}
					class="min-h-[38px] cursor-pointer rounded-[6px] bg-[var(--accent)] px-3.5 text-[12.5px] font-semibold text-[var(--text-inverse)] hover:bg-[var(--accent-hover)]"
				>
					{langStore.strings.exportCsv}
				</button>
				<button
					type="button"
					onclick={() =>
						downloadTextFile(
							`opengov-${selectedDataset}.json`,
							toPrettyJson(sortedRecords),
							'application/json'
						)}
					class="min-h-[38px] cursor-pointer rounded-[6px] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 text-[12.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
				>
					{langStore.strings.exportJson}
				</button>
			</div>
		{/if}
	</div>

	<!-- Dataset Selector Chips -->
	<div class="flex flex-wrap gap-1.5">
		{#each DATASETS as ds}
			<button
				type="button"
				onclick={() => {
					selectedDataset = ds.id;
					loadDataset(ds.id, search);
				}}
				class="min-h-[34px] cursor-pointer rounded-[6px] border px-3 text-[12px] font-medium transition-colors {selectedDataset === ds.id
					? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent)]'
					: 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-default)]'}"
			>
				{ds.label}
			</button>
		{/each}
	</div>

	<form
		onsubmit={(e) => {
			e.preventDefault();
			loadDataset();
		}}
		class="flex flex-wrap items-center justify-between gap-2"
	>
		<div class="flex flex-1 gap-2 sm:max-w-md">
			<input
				bind:value={search}
				type="search"
				placeholder="Filter dataset rows..."
				class="min-h-[40px] flex-1 rounded-[7px] border border-[var(--border-default)] bg-[var(--bg-input)] px-3 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-focus)] focus:outline-none"
			/>
			<button
				type="submit"
				class="min-h-[40px] cursor-pointer rounded-[7px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-[12.5px] font-medium text-[var(--text-primary)]"
			>
				Query
			</button>
		</div>
		<span class="tabular text-[12px] text-[var(--text-muted)]">
			{sortedRecords.length} / {total.toLocaleString('en-US')} rows · {resourceId.slice(0, 8)}
		</span>
	</form>

	<div class="overflow-x-auto rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
		<table class="w-full border-collapse text-start text-[12.5px]">
			<thead>
				<tr class="border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-muted)]">
					{#each columns as col}
						<th class="px-3 py-2.5 text-start whitespace-nowrap">
							<button
								type="button"
								onclick={() => toggleSort(col)}
								class="cursor-pointer font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
							>
								{col}
								{#if sortCol === col}
									<span>{sortAsc ? ' ↑' : ' ↓'}</span>
								{/if}
							</button>
						</th>
					{/each}
				</tr>
			</thead>
			<tbody class="divide-y divide-[var(--border-subtle)]">
				{#each sortedRecords as row}
					<tr class="hover:bg-[var(--bg-hover)]">
						{#each columns as col}
							<td class="max-w-[220px] truncate px-3 py-2 text-[var(--text-secondary)]">
								{row[col] ?? '—'}
							</td>
						{/each}
					</tr>
				{:else}
					<tr>
						<td colspan={Math.max(columns.length, 1)} class="px-4 py-8 text-center text-[var(--text-muted)]">
							{loading ? langStore.strings.loading : langStore.strings.notFound}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>
