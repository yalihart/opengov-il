<script lang="ts">
	import { page } from '$app/state';
	import { langStore } from '$lib/i18n/store.svelte';
	import { localStore } from '$lib/storage/local.svelte';
	import { downloadTextFile, toPrettyJson } from '$lib/export/serialize';
	import EnumValue from '$lib/components/EnumValue.svelte';
	import RawGovDrawer from '$lib/components/RawGovDrawer.svelte';

	let { data } = $props();
	const entity = $derived(data.entity);

	$effect(() => {
		if (entity.found) {
			localStore.record({
				id: entity.id,
				kind: 'entity',
				label: entity.id,
				sublabel: entity.nameHe,
				href: `/entities/${entity.id}`
			});
		}
	});

	async function shareEntity() {
		const summary = `${entity.nameHe} (${entity.id}) — ${entity.statusHe ?? ''}
${page.url.href}`;
		try {
			await navigator.clipboard.writeText(summary);
			localStore.toast(langStore.strings.copiedLink);
		} catch {
			window.open(`https://wa.me/?text=${encodeURIComponent(summary)}`, '_blank', 'noopener,noreferrer');
		}
	}
</script>

<svelte:head>
	<title>{entity.found ? `${entity.nameHe} (${entity.id})` : entity.id} — OpenGov IL</title>
	<meta property="og:title" content={entity.found ? `${entity.nameHe} (${entity.id})` : entity.id} />
	<meta property="og:description" content={entity.found ? `${entity.typeHe ?? ''} · ${entity.statusHe ?? ''}` : langStore.strings.notFound} />
</svelte:head>

{#if !entity.found}
	<div class="rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
		<span class="tabular text-[14px] text-[var(--text-muted)]">{entity.id}</span>
		<h1 class="mt-1 text-[18px] font-semibold text-[var(--text-primary)]">{langStore.strings.notFound}</h1>
	</div>
{:else}
	<div class="flex flex-col gap-5">
		<div class="flex flex-col gap-2">
			<div class="flex flex-wrap items-center gap-2">
				<span class="tabular rounded border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[13px] font-semibold text-[var(--text-primary)]">
					{entity.id}
				</span>
				{#if entity.typeHe}
					<span class="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11.5px] text-[var(--text-secondary)]">
						<EnumValue value={entity.typeHe} />
					</span>
				{/if}
			</div>

			<h1 class="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
				{entity.nameHe}
			</h1>
			{#if entity.nameEn}
				<p dir="ltr" class="text-[13.5px] text-[var(--text-secondary)]">{entity.nameEn}</p>
			{/if}

			<!-- Verdict Badges -->
			<div class="mt-1 flex flex-wrap gap-2">
				{#if entity.statusHe}
					<span
						class="inline-flex items-center rounded-[6px] border px-2.5 py-1 text-[12px] font-medium {entity.statusHe.includes('פעיל')
							? 'border-[var(--valid-border)] bg-[var(--valid-bg)] text-[var(--valid)]'
							: 'border-[var(--caution-border)] bg-[var(--caution-bg)] text-[var(--caution)]'}"
					>
						<EnumValue value={entity.statusHe} />
					</span>
				{/if}

				{#if entity.isLawViolating}
					<span role="alert" class="inline-flex items-center rounded-[6px] border border-[var(--danger-border)] bg-[var(--danger-bg)] px-2.5 py-1 text-[12px] font-semibold text-[var(--danger)]">
						{langStore.strings.lawViolating}
					</span>
				{/if}

				{#if entity.isSlatedForDeletion}
					<span role="alert" class="inline-flex items-center rounded-[6px] border border-[var(--danger-border)] bg-[var(--danger-bg)] px-2.5 py-1 text-[12px] font-semibold text-[var(--danger)]">
						{langStore.strings.slatedForDeletion}
					</span>
				{/if}

				{#if entity.hasCurrentNihulTakin}
					<span class="inline-flex items-center rounded-[6px] border border-[var(--valid-border)] bg-[var(--valid-bg)] px-2.5 py-1 text-[12px] font-medium text-[var(--valid)]">
						{langStore.strings.properManagement}
					</span>
				{/if}
			</div>

			<div class="mt-2 flex flex-wrap gap-2">
				<button
					type="button"
					onclick={shareEntity}
					class="min-h-[40px] cursor-pointer rounded-[7px] bg-[var(--accent)] px-3.5 text-[13px] font-semibold text-[var(--text-inverse)] hover:bg-[var(--accent-hover)]"
				>
					{langStore.strings.shareWhatsapp}
				</button>
				<button
					type="button"
					onclick={() => downloadTextFile(`entity-${entity.id}.json`, toPrettyJson(entity), 'application/json')}
					class="min-h-[40px] cursor-pointer rounded-[7px] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-[12.5px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
				>
					{langStore.strings.exportJson}
				</button>
			</div>
		</div>

		<!-- Details Grid -->
		<div class="grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--border-subtle)] sm:grid-cols-3">
			{#each [
				{ k: 'Registration Date / התאגדות', v: entity.incorporationDate ?? '—', mono: true },
				{ k: 'City / עיר', v: entity.city ?? '—' },
				{ k: 'Address / כתובת', v: [entity.street, entity.houseNumber].filter(Boolean).join(' ') || '—' },
				{ k: 'Postal / מיקוד', v: entity.postalCode ?? '—', mono: true },
				...(entity.kind === 'company'
					? [{ k: 'Last Annual Report / דוח אחרון', v: entity.lastAnnualReportYear ? String(entity.lastAnnualReportYear) : '—', mono: true }]
					: [
							{ k: 'Turnover / מחזור (₪)', v: entity.turnoverNis !== undefined ? `₪${entity.turnoverNis.toLocaleString('en-US')}` : '—', mono: true },
							{ k: 'Employees / עובדים', v: entity.employees !== undefined ? String(entity.employees) : '—', mono: true },
							{ k: 'Volunteers / מתנדבים', v: entity.volunteers !== undefined ? String(entity.volunteers) : '—', mono: true }
						])
			] as cell}
				<div class="flex flex-col gap-1 bg-[var(--bg-surface)] p-3">
					<span class="text-[11px] text-[var(--text-muted)]">{cell.k}</span>
					<span class="text-[13.5px] font-medium text-[var(--text-primary)] {cell.mono ? 'tabular' : ''}">
						{cell.v}
					</span>
				</div>
			{/each}
		</div>

		{#if entity.purpose}
			<section class="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
				<h2 class="text-[11.5px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
					Purpose / מטרות
				</h2>
				<p class="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
					{entity.purpose}
				</p>
			</section>
		{/if}

		{#if entity.nihulTakinYears.length > 0}
			<section class="flex flex-col gap-2">
				<h2 class="text-[12px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
					{langStore.strings.properManagement} (ניהול תקין)
				</h2>
				<div class="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
					{#each entity.nihulTakinYears as row}
						<div class="flex items-center justify-between px-4 py-2.5 text-[13px]">
							<span class="tabular font-semibold text-[var(--text-primary)]">{row.year}</span>
							<span class={row.approved ? 'text-[var(--valid)]' : 'text-[var(--text-muted)]'}>
								<EnumValue value={row.approvedText} />
							</span>
						</div>
					{/each}
				</div>
			</section>
		{/if}

		<RawGovDrawer data={entity.rawRecords} />
	</div>
{/if}
