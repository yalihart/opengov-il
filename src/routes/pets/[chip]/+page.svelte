<script lang="ts">
	import { langStore } from '$lib/i18n/store.svelte';
	import { localStore } from '$lib/storage/local.svelte';
	import RawGovDrawer from '$lib/components/RawGovDrawer.svelte';

	let { data } = $props();
	const res = $derived(data.result);

	$effect(() => {
		if (res.chip) {
			localStore.record({
				id: res.chip,
				kind: 'pet',
				label: res.formattedChip,
				sublabel: res.record?.name ?? 'MoAG',
				href: `/pets/${res.chip}`
			});
		}
	});
</script>

<svelte:head>
	<title>{res.formattedChip} — {langStore.strings.vPetsTitle} — OpenGov IL</title>
</svelte:head>

<div class="flex flex-col gap-5">
	<div class="rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5">
		<div class="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
			ISO 11784 / 11785 MICROCHIP
		</div>
		<div class="tabular mt-1 text-[22px] font-semibold tracking-wide text-[var(--text-primary)]">
			{res.formattedChip}
		</div>

		{#if !res.validChipFormat}
			<p class="mt-2 text-[13px] text-[var(--caution)]">
				Microchip numbers in Israel are 15 digits long (got {res.chip.length} digits).
			</p>
		{/if}

		{#if res.status === 'found' && res.record}
			<div class="mt-4 flex flex-wrap gap-2">
				{#if res.record.rabiesValid}
					<span class="rounded-[6px] border border-[var(--valid-border)] bg-[var(--valid-bg)] px-2.5 py-1 text-[12px] font-medium text-[var(--valid)]">
						Rabies Valid · {res.record.rabiesValidUntil ?? ''}
					</span>
				{:else if res.record.rabiesValid === false}
					<span class="rounded-[6px] border border-[var(--danger-border)] bg-[var(--danger-bg)] px-2.5 py-1 text-[12px] font-medium text-[var(--danger)]">
						Rabies Expired · {res.record.rabiesValidUntil ?? ''}
					</span>
				{/if}
			</div>
			<dl class="mt-4 grid grid-cols-2 gap-3 text-[13px]">
				<div><dt class="text-[var(--text-muted)]">Name</dt><dd class="font-medium">{res.record.name ?? '—'}</dd></div>
				<div><dt class="text-[var(--text-muted)]">Breed</dt><dd class="font-medium">{res.record.breed ?? '—'}</dd></div>
				<div><dt class="text-[var(--text-muted)]">Municipality</dt><dd class="font-medium">{res.record.municipality ?? '—'}</dd></div>
				<div><dt class="text-[var(--text-muted)]">Color</dt><dd class="font-medium">{res.record.color ?? '—'}</dd></div>
			</dl>
		{:else}
			<p class="mt-3 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
				{langStore.strings.petOfficialFallback}
			</p>
			<div class="mt-4 flex flex-wrap gap-2">
				<a
					href={res.officialPortalUrl}
					target="_blank"
					rel="noopener noreferrer"
					class="inline-flex min-h-[44px] items-center rounded-[8px] bg-[var(--accent)] px-4 text-[13.5px] font-semibold text-[var(--text-inverse)] no-underline hover:bg-[var(--accent-hover)]"
				>
					{langStore.strings.petOpenMoag}
				</a>
				<button
					type="button"
					onclick={async () => {
						await navigator.clipboard.writeText(res.chip);
						localStore.toast('Chip number copied');
					}}
					class="min-h-[44px] cursor-pointer rounded-[8px] border border-[var(--border-default)] bg-[var(--bg-elevated)] px-4 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
				>
					Copy 15-digit chip
				</button>
			</div>
		{/if}
	</div>

	{#if res.record?.raw}
		<RawGovDrawer data={res.record.raw} />
	{/if}
</div>
