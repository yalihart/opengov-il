<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { langStore } from '$lib/i18n/store.svelte';
	import { localStore } from '$lib/storage/local.svelte';
	import type { PledgeRecord, VehicleDossier } from '$lib/server/verticals/vehicles';
	import { detectMakeKey, getCarMakeSvg } from '$lib/icons/car-makes';
	import { getBodySilhouetteSvg } from '$lib/icons/body-silhouettes';
	import { motColorToHex } from '$lib/i18n/gov-enums';
	import { downloadTextFile, toCsv, toPrettyJson } from '$lib/export/serialize';
	import PlateBadge from '$lib/components/PlateBadge.svelte';
	import EnumValue from '$lib/components/EnumValue.svelte';
	import RawGovDrawer from '$lib/components/RawGovDrawer.svelte';
	import { disabledTagTypeLabel } from '$lib/i18n';

	let { data } = $props();

	let enriched = $state<VehicleDossier | null>(null);
	const dossier = $derived(enriched ?? data.core);
	let enriching = $state(false);
	let showPhoto = $state(true);

	// Pledge ID live checker
	let pledgeInput = $state('');
	let pledgeLoading = $state(false);
	let pledgeResult = $state<{ found: boolean; record?: PledgeRecord | null; error?: string } | null>(null);

	async function loadSecondary(plate: string) {
		if (!data.core.found) return;
		enriching = true;
		try {
			const res = await fetch(`/api/internal/vehicles/${encodeURIComponent(plate)}`);
			if (res.ok) {
				enriched = (await res.json()) as VehicleDossier;
			}
		} catch {
			// Keep core dossier intact
		} finally {
			enriching = false;
		}
	}

	$effect(() => {
		enriched = null;
		pledgeResult = null;
		if (data.core.found) {
			localStore.record({
				id: data.core.plate,
				kind: 'vehicle',
				label: data.core.formattedPlate,
				sublabel: `${data.core.core.make} ${data.core.core.commercialName}`.trim(),
				href: `/vehicles/${data.core.plate}`
			});
			loadSecondary(data.core.plate);
		}
	});

	onMount(() => {
		if (data.core.found && !dossier.wltp && !enriching) {
			loadSecondary(data.core.plate);
		}
	});

	// Resolved during SSR by lookupVehicleCore; fall back to the verdict flag for older payloads.
	const disabledTagStatus = $derived(
		dossier.disabledTag?.status ?? (dossier.verdict.hasDisabledTag ? 'active' : 'none')
	);

	const makeKey = $derived(detectMakeKey(dossier.core.make));
	const colorHex = $derived(motColorToHex(dossier.core.color));
	const ogTitle = $derived(
		dossier.found
			? `${dossier.formattedPlate} · ${dossier.core.year ?? ''} ${dossier.core.make} ${dossier.core.commercialName}`.trim()
			: `${dossier.formattedPlate} — OpenGov IL`
	);
	const ogDesc = $derived(
		dossier.found
			? `Test: ${dossier.verdict.testExpiry ?? '—'} · Fuel: ${dossier.core.fuel ?? '—'} · Ownership: ${dossier.core.ownership ?? '—'}`
			: langStore.strings.notFound
	);

	async function shareWhatsapp() {
		const url = page.url.href;
		const lines = [
			`${dossier.formattedPlate} — ${dossier.core.make} ${dossier.core.commercialName} (${dossier.core.year ?? ''})`,
			`Test: ${dossier.verdict.testStatus === 'valid' ? 'Valid' : dossier.verdict.testStatus === 'expired' ? 'EXPIRED' : 'Unknown'} (${dossier.verdict.testExpiry ?? '—'})`,
			`Recalls: ${dossier.verdict.openRecallsCount}`,
			url
		].join('\n');
		try {
			await navigator.clipboard.writeText(lines);
			localStore.toast(langStore.strings.copiedLink);
		} catch {
			window.open(`https://wa.me/?text=${encodeURIComponent(lines)}`, '_blank', 'noopener,noreferrer');
		}
	}

	function exportCsv() {
		const row: Record<string, unknown> = {
			plate: dossier.plate,
			make: dossier.core.make,
			model: dossier.core.commercialName,
			year: dossier.core.year ?? '',
			trim: dossier.core.trim ?? '',
			color: dossier.core.color ?? '',
			fuel: dossier.core.fuel ?? '',
			ownership: dossier.core.ownership ?? '',
			test_expiry: dossier.core.testExpiryDate ?? '',
			open_recalls: dossier.verdict.openRecallsCount,
			disabled_tag:
				disabledTagStatus === 'active' ? 'yes' : disabledTagStatus === 'unavailable' ? 'unavailable' : 'no',
			disabled_tag_issue_date: dossier.disabledTag?.issueDate ?? '',
			disabled_tag_type: dossier.disabledTag?.tagType ?? '',
			importer_price_nis: dossier.importerPrice?.priceNis ?? ''
		};
		downloadTextFile(`vehicle-${dossier.plate}.csv`, toCsv([row], undefined, { bom: true }), 'text/csv;charset=utf-8');
	}

	function exportJson() {
		downloadTextFile(`vehicle-${dossier.plate}.json`, toPrettyJson(dossier), 'application/json;charset=utf-8');
	}

	async function checkPledge(e: Event) {
		e.preventDefault();
		if (!pledgeInput.trim()) return;
		pledgeLoading = true;
		pledgeResult = null;
		try {
			const res = await fetch(`/api/internal/vehicles/pledge/${encodeURIComponent(pledgeInput.trim())}`);
			pledgeResult = await res.json();
		} catch {
			pledgeResult = { found: false, error: 'Network error' };
		} finally {
			pledgeLoading = false;
		}
	}
</script>

<svelte:head>
	<title>{ogTitle} — OpenGov IL</title>
	<meta name="description" content={ogDesc} />
	<meta property="og:title" content={ogTitle} />
	<meta property="og:description" content={ogDesc} />
	<meta property="og:type" content="article" />
</svelte:head>

{#if !dossier.found}
	<div class="rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
		<div class="mb-3">
			<PlateBadge plate={dossier.plate} size="lg" />
		</div>
		<h1 class="text-[18px] font-semibold text-[var(--text-primary)]">{langStore.strings.notFound}</h1>
		<p class="mt-2 text-[13px] text-[var(--text-secondary)]">
			Checked active, motorcycle, public, personal import, heavy, and off-road MoT registries. Verify the 7–8 digit plate number and try again.
		</p>
	</div>
{:else}
	<div class="flex flex-col gap-5">
		<!-- Top Header + Reference Photo / Silhouette -->
		<div class="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_220px]">
			<div class="flex flex-col gap-3">
				<div class="flex flex-wrap items-center gap-2.5">
					<PlateBadge plate={dossier.plate} size="lg" />
					<span
						class="inline-flex h-9 w-9 items-center justify-center rounded-[7px] border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
					>
						{@html getCarMakeSvg(makeKey)}
					</span>
					<span class="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]">
						{dossier.source}
					</span>
				</div>

				<div>
					<h1 class="text-[22px] font-semibold tracking-tight text-[var(--text-primary)] sm:text-[26px]">
						{dossier.core.make} {dossier.core.commercialName}
					</h1>
					<p class="mt-0.5 text-[13.5px] text-[var(--text-secondary)]">
						<span class="tabular">{dossier.core.year ?? ''}</span>
						{#if dossier.core.fuel} · {dossier.core.fuel}{/if}
						{#if dossier.core.trim} · {dossier.core.trim}{/if}
					</p>
				</div>

				<!-- Top Red-Flag Verdict Strip -->
				<div class="flex flex-wrap gap-2">
					{#if dossier.verdict.testStatus === 'valid'}
						<span class="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--valid-border)] bg-[var(--valid-bg)] px-2.5 py-1 text-[12px] font-medium text-[var(--valid)]">
							{langStore.strings.testValid} · <span class="tabular">{dossier.verdict.testExpiry}</span>
						</span>
					{:else if dossier.verdict.testStatus === 'expired'}
						<span class="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--danger-border)] bg-[var(--danger-bg)] px-2.5 py-1 text-[12px] font-medium text-[var(--danger)]">
							{langStore.strings.testExpired} · <span class="tabular">{dossier.verdict.testExpiry}</span>
						</span>
					{/if}

					{#if dossier.verdict.openRecallsCount > 0}
						<span class="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--danger-border)] bg-[var(--danger-bg)] px-2.5 py-1 text-[12px] font-semibold text-[var(--danger)]">
							<span class="tabular">{dossier.verdict.openRecallsCount}</span> {langStore.strings.openRecalls}
						</span>
					{:else if !enriching}
						<span class="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--valid-border)] bg-[var(--valid-bg)] px-2.5 py-1 text-[12px] font-medium text-[var(--valid)]">
							{langStore.strings.noOpenRecalls}
						</span>
					{/if}

					{#if dossier.verdict.isOffRoadOrCancelled}
						<span class="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--danger-border)] bg-[var(--danger-bg)] px-2.5 py-1 text-[12px] font-semibold text-[var(--danger)]">
							{langStore.strings.offRoadScrapped}
						</span>
					{:else}
						<span class="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-[12px] text-[var(--text-secondary)]">
							{langStore.strings.activeOnRoad}
						</span>
					{/if}

					{#if dossier.verdict.hasFormerRentalOrLeasing}
						<span class="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--caution-border)] bg-[var(--caution-bg)] px-2.5 py-1 text-[12px] font-medium text-[var(--caution)]">
							{langStore.strings.formerLeasing}
						</span>
					{:else if !enriching}
						<span class="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--valid-border)] bg-[var(--valid-bg)] px-2.5 py-1 text-[12px] font-medium text-[var(--valid)]">
							{langStore.strings.privateOnly}
						</span>
					{/if}

					{#if disabledTagStatus === 'active'}
						<span class="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--info-border)] bg-[var(--info-bg)] px-2.5 py-1 text-[12px] font-semibold text-[var(--info)]">
							{langStore.strings.disabledTagActive}
						</span>
					{:else if disabledTagStatus === 'unavailable'}
						<span class="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--caution-border)] bg-[var(--caution-bg)] px-2.5 py-1 text-[12px] font-medium text-[var(--caution)]">
							{langStore.strings.disabledTagUnavailable}
						</span>
					{:else}
						<span class="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-[12px] text-[var(--text-muted)]">
							{langStore.strings.noDisabledTag}
						</span>
					{/if}

					{#if dossier.verdict.ownershipCount > 0}
						<span class="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-[12px] text-[var(--text-secondary)]">
							<span class="tabular">{dossier.verdict.ownershipCount}</span> {langStore.strings.ownershipChanges}
						</span>
					{/if}
				</div>

				<!-- Progressive Streaming Source Pills -->
				<div class="flex flex-wrap items-center gap-1.5 text-[11px]">
					{#each dossier.sourcesChecked as src}
						<span
							class="inline-flex items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[var(--text-muted)]"
						>
							<span
								class="h-1.5 w-1.5 rounded-full {src.status === 'ok'
									? 'bg-[var(--valid)]'
									: src.status === 'error'
										? 'bg-[var(--danger)]'
										: 'bg-[var(--text-muted)]/50'}"
							></span>
							{src.label}
						</span>
					{/each}
					{#if enriching}
						<span class="inline-flex items-center gap-1.5 rounded border border-[var(--accent-border)] bg-[var(--accent-subtle)] px-2 py-0.5 text-[var(--accent)]">
							<span class="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent)]"></span>
							WLTP · Recalls · History · Price…
						</span>
					{/if}
				</div>

				<!-- Actions Bar -->
				<div class="flex flex-wrap gap-2 pt-1">
					<button
						type="button"
						onclick={shareWhatsapp}
						class="min-h-[40px] cursor-pointer rounded-[7px] bg-[var(--accent)] px-3.5 text-[13px] font-semibold text-[var(--text-inverse)] hover:bg-[var(--accent-hover)]"
					>
						{langStore.strings.shareWhatsapp}
					</button>
					<button
						type="button"
						onclick={exportCsv}
						class="min-h-[40px] cursor-pointer rounded-[7px] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-[12.5px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
					>
						{langStore.strings.exportCsv}
					</button>
					<button
						type="button"
						onclick={exportJson}
						class="min-h-[40px] cursor-pointer rounded-[7px] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-[12.5px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
					>
						{langStore.strings.exportJson}
					</button>
				</div>
			</div>

			<!-- Reference Model Photo / Silhouette Fallback Card -->
			<div class="flex flex-col justify-between overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
				<div class="flex h-36 items-center justify-center bg-[var(--bg-canvas)]/60 p-3">
					{#if dossier.photo && showPhoto}
						<img
							src={dossier.photo.thumbUrl}
							alt={dossier.photo.title}
							loading="lazy"
							onerror={() => (showPhoto = false)}
							class="h-full w-full rounded object-cover"
						/>
					{:else}
						{@html getBodySilhouetteSvg(dossier.wltp?.bodyType, dossier.core.vehicleType)}
					{/if}
				</div>
				<div class="flex flex-col gap-1 border-t border-[var(--border-subtle)] p-2.5 text-[11px] text-[var(--text-muted)]">
					{#if dossier.photo && showPhoto}
						<a
							href={dossier.photo.pageUrl}
							target="_blank"
							rel="noopener noreferrer"
							class="truncate text-[var(--text-secondary)] hover:text-[var(--accent)]"
						>
							{langStore.strings.refPhotoAttribution}
						</a>
						{#if dossier.photo.license}
							<span class="truncate text-[10.5px]">{dossier.photo.license}</span>
						{/if}
					{:else}
						<span>{dossier.wltp?.bodyType || dossier.core.vehicleType || 'Reference silhouette'}</span>
					{/if}
					{#if dossier.core.color}
						<div class="mt-0.5 flex items-center gap-1.5 text-[var(--text-secondary)]">
							<span
								class="h-2.5 w-2.5 rounded-full border border-white/20"
								style="background-color: {colorHex};"
							></span>
							<EnumValue value={dossier.core.color} />
						</div>
					{/if}
				</div>
			</div>
		</div>

		{#if dossier.disabledTagOnly}
			<p class="rounded-[8px] border border-[var(--caution-border)] bg-[var(--caution-bg)] px-4 py-3 text-[13px] text-[var(--caution)]">
				{langStore.strings.disabledTagOnlyNote}
			</p>
		{/if}

		<!-- Disabled Parking Tag (MoT registry c8b9f9c8-...), resolved on SSR -->
		<section
			aria-labelledby="disabled-tag-heading"
			class="flex flex-col gap-3 rounded-[10px] border p-4 {disabledTagStatus === 'active'
				? 'border-[var(--info-border)] bg-[var(--info-bg)]'
				: 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'}"
		>
			<div class="flex flex-wrap items-center justify-between gap-2">
				<h2 id="disabled-tag-heading" class="text-[15px] font-semibold text-[var(--text-primary)]">
					{langStore.strings.disabledTagSection}
				</h2>
				{#if disabledTagStatus === 'active'}
					<span class="inline-flex items-center rounded-[6px] border border-[var(--info-border)] bg-[var(--bg-canvas)]/50 px-2.5 py-1 text-[12px] font-semibold text-[var(--info)]">
						{langStore.strings.disabledTagStatusActive}
					</span>
				{:else if disabledTagStatus === 'unavailable'}
					<span class="inline-flex items-center rounded-[6px] border border-[var(--caution-border)] bg-[var(--caution-bg)] px-2.5 py-1 text-[12px] font-medium text-[var(--caution)]">
						{langStore.strings.disabledTagUnavailable}
					</span>
				{:else}
					<span class="inline-flex items-center rounded-[6px] border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[12px] text-[var(--text-secondary)]">
						{langStore.strings.disabledTagStatusNone}
					</span>
				{/if}
			</div>
			<dl class="grid grid-cols-2 gap-px overflow-hidden rounded-[8px] border border-[var(--border-subtle)] bg-[var(--border-subtle)] sm:grid-cols-3">
				<div class="flex flex-col gap-1 bg-[var(--bg-surface)] p-3">
					<dt class="text-[11px] text-[var(--text-muted)]">{langStore.strings.disabledTagStatus}</dt>
					<dd class="text-[14px] font-semibold {disabledTagStatus === 'active' ? 'text-[var(--info)]' : 'text-[var(--text-primary)]'}">
						{disabledTagStatus === 'active'
							? langStore.strings.disabledTagStatusActive
							: disabledTagStatus === 'unavailable'
								? langStore.strings.disabledTagUnavailable
								: langStore.strings.disabledTagStatusNone}
					</dd>
				</div>
				<div class="flex flex-col gap-1 bg-[var(--bg-surface)] p-3">
					<dt class="text-[11px] text-[var(--text-muted)]">{langStore.strings.disabledTagIssueDate}</dt>
					<dd class="tabular text-[14px] font-semibold text-[var(--text-primary)]">
						{dossier.disabledTag?.issueDate ?? '—'}
					</dd>
				</div>
				<div class="flex flex-col gap-1 bg-[var(--bg-surface)] p-3">
					<dt class="text-[11px] text-[var(--text-muted)]">{langStore.strings.disabledTagType}</dt>
					<dd class="text-[14px] font-semibold text-[var(--text-primary)]">
						{disabledTagStatus === 'active' ? disabledTagTypeLabel(dossier.disabledTag?.tagType, langStore.current) : '—'}
					</dd>
				</div>
			</dl>
		</section>

		<!-- High-Contrast Open Recalls Alert Block -->
		{#if dossier.recalls.length > 0}
			<section
				role="alert"
				class="rounded-[10px] border border-[var(--danger-border)] bg-[var(--danger-bg)] p-4"
			>
				<h2 class="text-[14px] font-semibold text-[var(--danger)]">
					{dossier.recalls.length} {langStore.strings.openRecalls}
				</h2>
				<ul class="mt-2 flex flex-col gap-2">
					{#each dossier.recalls as rec}
						<li class="rounded-[6px] border border-[var(--danger-border)]/60 bg-[var(--bg-canvas)]/60 p-3 text-[13px]">
							<div class="flex flex-wrap items-center justify-between gap-2">
								<span class="font-medium text-[var(--text-primary)]">{rec.faultType || rec.type}</span>
								<span class="tabular text-[11.5px] text-[var(--text-muted)]">
									#{rec.recallId} · {rec.openDate}
								</span>
							</div>
							{#if rec.description}
								<p class="mt-1 text-[12.5px] text-[var(--text-secondary)]">{rec.description}</p>
							{/if}
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		<!-- Merged Specs Grid -->
		<section class="flex flex-col gap-2.5">
			<h2 class="text-[12px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
				{langStore.strings.mergedSpecs}
			</h2>
			<div
				class="grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--border-subtle)] sm:grid-cols-3 lg:grid-cols-4"
			>
				{#each [
					{ k: 'Plate / רישוי', v: dossier.formattedPlate, mono: true },
					{ k: 'Year / שנה', v: dossier.core.year ? String(dossier.core.year) : '—', mono: true },
					{ k: 'Ownership / בעלות', enumVal: dossier.core.ownership },
					{ k: 'Fuel / דלק', enumVal: dossier.core.fuel },
					{ k: 'Test Expiry / תוקף טסט', v: dossier.core.testExpiryDate ?? '—', mono: true },
					{ k: 'Last Test / טסט אחרון', v: dossier.core.lastTestDate ?? '—', mono: true },
					{ k: 'On Road / עלייה לכביש', v: dossier.core.onRoadDate ?? '—', mono: true },
					{ k: 'Color / צבע', enumVal: dossier.core.color },
					{ k: 'Importer List Price / מחירון יבואן', v: dossier.importerPrice ? `₪${dossier.importerPrice.priceNis.toLocaleString('en-US')}` : (enriching ? '…' : '—'), mono: true },
					{ k: 'Power / כ״ס', v: (dossier.wltp?.horsepower ?? dossier.core.horsepower) ? `${dossier.wltp?.horsepower ?? dossier.core.horsepower} hp` : (enriching ? '…' : '—'), mono: true },
					{ k: 'Engine / נפח מנוע', v: (dossier.wltp?.engineCc ?? dossier.core.engineCc) ? `${dossier.wltp?.engineCc ?? dossier.core.engineCc} cc` : (enriching ? '…' : '—'), mono: true },
					{ k: 'Body / מרכב', enumVal: dossier.wltp?.bodyType },
					{ k: 'Last Test KM / ק״מ בטסט', v: dossier.privateHistory?.lastTestKm ? `${dossier.privateHistory.lastTestKm.toLocaleString('en-US')} km` : (enriching ? '…' : '—'), mono: true },
					{ k: 'Safety / בטיחות', v: (dossier.wltp?.safetyScore ?? dossier.core.safetyScore) !== undefined ? `${dossier.wltp?.safetyScore ?? dossier.core.safetyScore} / 8` : '—', mono: true },
					{ k: 'Pollution / זיהום', v: dossier.core.pollutionGroup !== undefined ? String(dossier.core.pollutionGroup) : '—', mono: true },
					{ k: 'Tires / צמיגים', v: dossier.core.frontTire ?? '—', mono: true },
					{ k: 'VIN / שלדה', v: dossier.core.vin ?? '—', mono: true },
					{ k: 'CO₂ (WLTP)', v: dossier.wltp?.co2Wltp !== undefined ? `${dossier.wltp.co2Wltp} g/km` : '—', mono: true },
					{ k: 'Towing (Braked)', v: dossier.wltp?.towingWithBrakesKg ? `${dossier.wltp.towingWithBrakesKg} kg` : '—', mono: true },
					{ k: 'Seats / מושבים', v: (dossier.wltp?.seats ?? dossier.core.seats) ? String(dossier.wltp?.seats ?? dossier.core.seats) : '—', mono: true }
				] as cell}
					<div class="flex flex-col gap-1 bg-[var(--bg-surface)] p-3">
						<span class="text-[11px] text-[var(--text-muted)]">{cell.k}</span>
						{#if cell.enumVal !== undefined}
							<div class="text-[13.5px] font-medium">
								<EnumValue value={cell.enumVal} />
							</div>
						{:else}
							<span class="text-[13.5px] font-medium text-[var(--text-primary)] {cell.mono ? 'tabular' : ''}">
								{cell.v}
							</span>
						{/if}
					</div>
				{/each}
			</div>
		</section>

		<!-- Ownership History Timeline -->
		{#if dossier.ownershipHistory.length > 0}
			<section class="flex flex-col gap-2.5">
				<h2 class="text-[12px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
					{langStore.strings.ownershipHistory}
				</h2>
				<div class="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
					{#each dossier.ownershipHistory as entry}
						<div class="flex items-center justify-between px-4 py-2.5 text-[13px]">
							<EnumValue value={entry.type} />
							<span class="tabular text-[var(--text-muted)]">{entry.date}</span>
						</div>
					{/each}
				</div>
			</section>
		{/if}

		<!-- Pledges / Liens Check (mashkonot e7266a9c-...) -->
		<section class="flex flex-col gap-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<h2 class="text-[14px] font-semibold text-[var(--text-primary)]">
					{langStore.strings.pledgeCheckTitle}
				</h2>
				<a
					href="https://ica.justice.gov.il/Mashkonot"
					target="_blank"
					rel="noopener noreferrer"
					class="text-[12px] font-medium text-[var(--accent)] hover:underline"
				>
					{langStore.strings.pledgeOfficialLink}
				</a>
			</div>
			<p class="text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
				{langStore.strings.pledgeCheckDesc}
			</p>
			<form onsubmit={checkPledge} class="flex flex-col gap-2 sm:flex-row">
				<input
					bind:value={pledgeInput}
					type="text"
					inputmode="numeric"
					placeholder={langStore.strings.pledgePlaceholder}
					class="tabular min-h-[42px] flex-1 rounded-[7px] border border-[var(--border-default)] bg-[var(--bg-input)] px-3 text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-focus)] focus:outline-none"
				/>
				<button
					type="submit"
					disabled={pledgeLoading}
					class="min-h-[42px] cursor-pointer rounded-[7px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-50"
				>
					{pledgeLoading ? langStore.strings.loading : langStore.strings.pledgeCheckBtn}
				</button>
			</form>
			{#if pledgeResult}
				{#if pledgeResult.found && pledgeResult.record}
					<div
						class="rounded-[7px] border p-3 text-[12.5px] {pledgeResult.record.isActive
							? 'border-[var(--danger-border)] bg-[var(--danger-bg)]'
							: 'border-[var(--valid-border)] bg-[var(--valid-bg)]'}"
					>
						<div class="flex flex-wrap items-center justify-between gap-2">
							<span class="tabular font-semibold text-[var(--text-primary)]">
								#{pledgeResult.record.pledgeId}
							</span>
							<EnumValue value={pledgeResult.record.status} />
						</div>
						<div class="mt-1 text-[var(--text-secondary)]">
							Registered: <span class="tabular">{pledgeResult.record.registrationDate}</span> · Status date: <span class="tabular">{pledgeResult.record.statusDate}</span>
							{#if pledgeResult.record.statusReason} · {pledgeResult.record.statusReason}{/if}
						</div>
					</div>
				{:else}
					<p class="text-[12.5px] text-[var(--text-muted)]">
						{pledgeResult.error ?? langStore.strings.notFound}
					</p>
				{/if}
			{/if}
		</section>

		<!-- Expandable Raw Gov Record -->
		<RawGovDrawer data={dossier.rawRecords} resourceId={dossier.sourceResourceId} />
	</div>
{/if}
