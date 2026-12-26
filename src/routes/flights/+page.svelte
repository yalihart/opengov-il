<script lang="ts">
	import { langStore } from '$lib/i18n/store.svelte';
	import { downloadTextFile, toCsv, toPrettyJson } from '$lib/export/serialize';
	import EnumValue from '$lib/components/EnumValue.svelte';

	let { data } = $props();

	let tab = $state<'D' | 'A' | 'borders'>('D');
	let filter = $state('');
	$effect(() => {
		filter = data.initialQuery ?? '';
	});

	const filtered = $derived.by(() => {
		if (tab === 'borders') return [];
		const q = filter.trim().toLowerCase();
		return data.flights.filter((f) => {
			if (f.direction !== tab) return false;
			if (!q) return true;
			return (
				f.flightCode.toLowerCase().includes(q) ||
				f.airline.toLowerCase().includes(q) ||
				f.airportCode.toLowerCase().includes(q) ||
				f.cityEn.toLowerCase().includes(q) ||
				f.cityHe.toLowerCase().includes(q)
			);
		});
	});

	function fmtTime(iso: string): string {
		if (!iso) return '—';
		return iso.length >= 16 ? iso.slice(11, 16) : iso;
	}

	function exportFlightsCsv() {
		const rows = filtered.map((f) => ({
			flight: f.flightCode,
			airline: f.airline,
			direction: f.direction,
			airport: f.airportCode,
			city: f.cityEn,
			scheduled: f.scheduledTime,
			estimated: f.estimatedTime,
			terminal: f.terminal,
			status: f.statusEn
		}));
		downloadTextFile('tlv-flights.csv', toCsv(rows, undefined, { bom: true }), 'text/csv;charset=utf-8');
	}
</script>

<svelte:head>
	<title>{langStore.strings.vFlightsTitle} — OpenGov IL</title>
	<meta property="og:title" content="Ben Gurion Live Flights (TLV) — OpenGov IL" />
</svelte:head>

<div class="flex flex-col gap-5">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<h1 class="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
				{langStore.strings.vFlightsTitle}
			</h1>
			<p class="mt-1 text-[13.5px] text-[var(--text-secondary)]">
				{langStore.strings.vFlightsSub}
			</p>
		</div>
		{#if tab !== 'borders' && filtered.length > 0}
			<div class="flex gap-2">
				<button
					type="button"
					onclick={exportFlightsCsv}
					class="min-h-[36px] cursor-pointer rounded-[6px] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
				>
					{langStore.strings.exportCsv}
				</button>
				<button
					type="button"
					onclick={() => downloadTextFile('tlv-flights.json', toPrettyJson(filtered), 'application/json')}
					class="min-h-[36px] cursor-pointer rounded-[6px] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
				>
					{langStore.strings.exportJson}
				</button>
			</div>
		{/if}
	</div>

	<!-- Segmented Tabs -->
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="inline-flex rounded-[8px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-1" role="tablist">
			{#each [
				{ id: 'D' as const, label: langStore.strings.departures },
				{ id: 'A' as const, label: langStore.strings.arrivals },
				{ id: 'borders' as const, label: langStore.strings.borders }
			] as item}
				<button
					type="button"
					role="tab"
					aria-selected={tab === item.id}
					onclick={() => (tab = item.id)}
					class="min-h-[36px] cursor-pointer rounded-[6px] px-3.5 text-[13px] font-medium transition-colors {tab === item.id
						? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
						: 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'}"
				>
					{item.label}
				</button>
			{/each}
		</div>

		{#if tab !== 'borders'}
			<input
				bind:value={filter}
				type="search"
				placeholder={langStore.strings.flightsSearchPlaceholder}
				class="min-h-[40px] w-full rounded-[7px] border border-[var(--border-default)] bg-[var(--bg-input)] px-3 text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-focus)] focus:outline-none sm:w-72"
			/>
		{/if}
	</div>

	{#if data.error}
		<div role="alert" class="rounded-[8px] border border-[var(--danger-border)] bg-[var(--danger-bg)] p-3 text-[13px] text-[var(--danger)]">
			{data.error}
		</div>
	{/if}

	{#if tab === 'borders'}
		<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
			{#each data.borders as b}
				<a
					href={b.officialUrl}
					target="_blank"
					rel="noopener noreferrer"
					class="flex flex-col justify-between gap-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 no-underline transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
				>
					<div>
						<div class="text-[15px] font-semibold text-[var(--text-primary)]">
							{langStore.current === 'he' ? b.nameHe : langStore.current === 'ar' ? b.nameAr : b.nameEn}
						</div>
						<div class="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
							{langStore.current === 'he' ? b.counterpartHe : langStore.current === 'ar' ? b.counterpartAr : b.counterpartEn}
						</div>
					</div>
					<span class="text-[12px] font-medium text-[var(--accent)]">
						Official IAA status &amp; hours ↗
					</span>
				</a>
			{/each}
		</div>
	{:else}
		<div class="overflow-x-auto rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
			<table class="w-full border-collapse text-start text-[13px]">
				<thead>
					<tr class="border-b border-[var(--border-subtle)] text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
						<th class="px-3.5 py-2.5 text-start">Flight</th>
						<th class="px-3.5 py-2.5 text-start">Route</th>
						<th class="px-3.5 py-2.5 text-start">Sched / Est</th>
						<th class="px-3.5 py-2.5 text-start">Term</th>
						<th class="px-3.5 py-2.5 text-start">Status</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-[var(--border-subtle)]">
					{#each filtered as f}
						<tr class="hover:bg-[var(--bg-hover)]">
							<td class="px-3.5 py-2.5">
								<div class="tabular font-semibold text-[var(--text-primary)]">{f.flightCode}</div>
								<div class="text-[11.5px] text-[var(--text-muted)]">{f.airline}</div>
							</td>
							<td class="px-3.5 py-2.5">
								<div class="tabular font-medium text-[var(--text-primary)]">
									{f.direction === 'D' ? `TLV → ${f.airportCode}` : `${f.airportCode} → TLV`}
								</div>
								<div class="text-[11.5px] text-[var(--text-secondary)]">
									{langStore.current === 'he' ? f.cityHe || f.cityEn : f.cityEn}
								</div>
							</td>
							<td class="tabular px-3.5 py-2.5">
								<div class="text-[var(--text-primary)]">{fmtTime(f.scheduledTime)}</div>
								{#if f.estimatedTime && f.estimatedTime !== f.scheduledTime}
									<div class="text-[11.5px] text-[var(--caution)]">{fmtTime(f.estimatedTime)}</div>
								{/if}
							</td>
							<td class="tabular px-3.5 py-2.5 text-[var(--text-secondary)]">
								T{f.terminal || '—'}
							</td>
							<td class="px-3.5 py-2.5">
								<span class="inline-flex rounded border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11.5px]">
									<EnumValue value={f.statusHe || f.statusEn} />
								</span>
							</td>
						</tr>
					{:else}
						<tr>
							<td colspan="5" class="px-4 py-8 text-center text-[var(--text-muted)]">
								{langStore.strings.notFound}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>
