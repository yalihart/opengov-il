<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { langStore } from '$lib/i18n/store.svelte';
	import SpatialMap from '$lib/components/SpatialMap.svelte';
	import type {
		EvChargerRow,
		GeoLayerKind,
		MaaleAdumimShelterRow,
		SpatialPoint
	} from '$lib/server/verticals/infra';

	let activeTab = $state<'map' | 'ev' | 'ma-shelters'>('map');
	let cityQuery = $state(page.url.searchParams.get('q') ?? '');
	let enabledLayers = $state<Record<GeoLayerKind, boolean>>({
		shelters: true,
		antennas: true,
		transit: false
	});
	let points = $state<SpatialPoint[]>([]);
	let evRows = $state<EvChargerRow[]>([]);
	let maRows = $state<MaaleAdumimShelterRow[]>([]);
	let loading = $state(false);
	let userCoords = $state<{ lat: number; lon: number } | null>(null);
	let mapCenter = $state({ lat: 31.78, lon: 34.85 });
	let mapZoom = $state(8);

	async function loadSpatial() {
		loading = true;
		try {
			const layers = (Object.entries(enabledLayers) as Array<[GeoLayerKind, boolean]>)
				.filter(([, on]) => on)
				.map(([k]) => k);
			const params = new URLSearchParams({
				mode: 'spatial',
				layers: layers.join(',') || 'shelters'
			});
			if (cityQuery.trim()) params.set('q', cityQuery.trim());
			if (userCoords) {
				params.set('lat', String(userCoords.lat));
				params.set('lon', String(userCoords.lon));
				params.set('radius', '15');
			}
			const res = await fetch(`/api/internal/infra?${params.toString()}`);
			if (res.ok) {
				const data = (await res.json()) as { points?: SpatialPoint[] };
				points = data.points ?? [];
			}
		} finally {
			loading = false;
		}
	}

	async function loadEv() {
		loading = true;
		try {
			const params = new URLSearchParams({ mode: 'ev' });
			if (cityQuery.trim()) params.set('q', cityQuery.trim());
			const res = await fetch(`/api/internal/infra?${params.toString()}`);
			if (res.ok) {
				const data = (await res.json()) as { rows?: EvChargerRow[] };
				evRows = data.rows ?? [];
			}
		} finally {
			loading = false;
		}
	}

	async function loadMaShelters() {
		loading = true;
		try {
			const params = new URLSearchParams({ mode: 'ma-shelters' });
			if (cityQuery.trim()) params.set('q', cityQuery.trim());
			const res = await fetch(`/api/internal/infra?${params.toString()}`);
			if (res.ok) {
				const data = (await res.json()) as { rows?: MaaleAdumimShelterRow[] };
				maRows = data.rows ?? [];
			}
		} finally {
			loading = false;
		}
	}

	function toggleLayer(layer: GeoLayerKind) {
		enabledLayers = { ...enabledLayers, [layer]: !enabledLayers[layer] };
		loadSpatial();
	}

	function locateMe() {
		if (!('geolocation' in navigator)) return;
		navigator.geolocation.getCurrentPosition(
			(pos) => {
				userCoords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
				mapCenter = userCoords;
				mapZoom = 13;
				loadSpatial();
			},
			() => {}
		);
	}

	function runFilter(e: Event) {
		e.preventDefault();
		if (activeTab === 'map') loadSpatial();
		else if (activeTab === 'ev') loadEv();
		else loadMaShelters();
	}

	function switchTab(next: 'map' | 'ev' | 'ma-shelters') {
		activeTab = next;
		if (next === 'map') loadSpatial();
		else if (next === 'ev') loadEv();
		else loadMaShelters();
	}

	onMount(() => {
		loadSpatial();
	});
</script>

<svelte:head>
	<title>{langStore.strings.vInfraTitle} — OpenGov IL</title>
</svelte:head>

<div class="flex flex-col gap-5">
	<div>
		<h1 class="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
			{langStore.strings.vInfraTitle}
		</h1>
		<p class="mt-1 text-[13.5px] text-[var(--text-secondary)]">
			{langStore.strings.vInfraSub}
		</p>
	</div>

	<!-- View Switcher: Geo Map vs Address Tables (EV Chargers & Ma'ale Adumim Shelters) -->
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="inline-flex rounded-[8px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-1" role="tablist">
			<button
				type="button"
				role="tab"
				aria-selected={activeTab === 'map'}
				onclick={() => switchTab('map')}
				class="min-h-[36px] cursor-pointer rounded-[6px] px-3 text-[12.5px] font-medium {activeTab === 'map'
					? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
					: 'text-[var(--text-muted)]'}"
			>
				Spatial Map (GPS)
			</button>
			<button
				type="button"
				role="tab"
				aria-selected={activeTab === 'ev'}
				onclick={() => switchTab('ev')}
				class="min-h-[36px] cursor-pointer rounded-[6px] px-3 text-[12.5px] font-medium {activeTab === 'ev'
					? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
					: 'text-[var(--text-muted)]'}"
			>
				{langStore.strings.layerEv}
			</button>
			<button
				type="button"
				role="tab"
				aria-selected={activeTab === 'ma-shelters'}
				onclick={() => switchTab('ma-shelters')}
				class="min-h-[36px] cursor-pointer rounded-[6px] px-3 text-[12.5px] font-medium {activeTab === 'ma-shelters'
					? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
					: 'text-[var(--text-muted)]'}"
			>
				Ma’ale Adumim Shelters
			</button>
		</div>

		<form onsubmit={runFilter} class="flex flex-1 gap-2 sm:max-w-sm">
			<input
				bind:value={cityQuery}
				type="search"
				placeholder="Filter by city / address..."
				class="min-h-[40px] flex-1 rounded-[7px] border border-[var(--border-default)] bg-[var(--bg-input)] px-3 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-focus)] focus:outline-none"
			/>
			<button
				type="submit"
				class="min-h-[40px] cursor-pointer rounded-[7px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[12.5px] font-medium text-[var(--text-primary)]"
			>
				Filter
			</button>
		</form>
	</div>

	{#if activeTab === 'map'}
		<!-- Layer Toggles & Near Me -->
		<div class="flex flex-wrap items-center gap-2">
			<button
				type="button"
				onclick={locateMe}
				class="min-h-[36px] cursor-pointer rounded-[6px] bg-[var(--accent)] px-3 text-[12.5px] font-semibold text-[var(--text-inverse)] hover:bg-[var(--accent-hover)]"
			>
				{langStore.strings.nearMe}
			</button>

			{#each [
				{ id: 'shelters' as const, label: `${langStore.strings.layerShelters} (Be’er Sheva)`, color: '#5B9AFF' },
				{ id: 'antennas' as const, label: langStore.strings.layerAntennas, color: '#F5B841' },
				{ id: 'transit' as const, label: langStore.strings.layerTransit, color: '#C084FC' }
			] as layer}
				<button
					type="button"
					onclick={() => toggleLayer(layer.id)}
					aria-pressed={enabledLayers[layer.id]}
					class="inline-flex min-h-[36px] cursor-pointer items-center gap-2 rounded-[6px] border px-3 text-[12.5px] font-medium transition-colors {enabledLayers[layer.id]
						? 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
						: 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'}"
				>
					<span class="h-2.5 w-2.5 rounded-full" style="background-color: {layer.color};"></span>
					{layer.label}
				</button>
			{/each}

			{#if loading}
				<span class="text-[12px] text-[var(--text-muted)]">{langStore.strings.loading}</span>
			{/if}
		</div>

		<SpatialMap {points} center={mapCenter} zoom={mapZoom} />

		<!-- Distance / Result List with 1-tap Waze / Google / Apple Maps -->
		<div class="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
			{#each points.slice(0, 40) as p}
				<div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
					<div class="min-w-0">
						<div class="text-[13.5px] font-medium text-[var(--text-primary)]">{p.title}</div>
						<div class="text-[12px] text-[var(--text-muted)]">
							{p.subtitle}
							{#if p.distanceKm !== undefined}
								· <span class="tabular text-[var(--accent)]">{p.distanceKm} km</span>
							{/if}
						</div>
					</div>
					<div class="flex items-center gap-2 text-[12px]">
						<a
							href="https://waze.com/ul?ll={p.lat},{p.lon}&navigate=yes"
							target="_blank"
							rel="noopener noreferrer"
							class="rounded border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[var(--text-secondary)] no-underline hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
						>
							Waze
						</a>
						<a
							href="https://www.google.com/maps/search/?api=1&query={p.lat},{p.lon}"
							target="_blank"
							rel="noopener noreferrer"
							class="rounded border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[var(--text-secondary)] no-underline hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
						>
							Google
						</a>
						<a
							href="https://maps.apple.com/?daddr={p.lat},{p.lon}"
							target="_blank"
							rel="noopener noreferrer"
							class="rounded border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[var(--text-secondary)] no-underline hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
						>
							Apple
						</a>
					</div>
				</div>
			{:else}
				<div class="px-4 py-6 text-center text-[13px] text-[var(--text-muted)]">
					{loading ? langStore.strings.loading : langStore.strings.notFound}
				</div>
			{/each}
		</div>
	{:else if activeTab === 'ev'}
		<div class="rounded-[8px] border border-[var(--info-border)] bg-[var(--info-bg)] px-3.5 py-2.5 text-[12.5px] text-[var(--info)]">
			{langStore.strings.evNoCoordsNote}
		</div>

		<div class="overflow-x-auto rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
			<table class="w-full border-collapse text-start text-[13px]">
				<thead>
					<tr class="border-b border-[var(--border-subtle)] text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
						<th class="px-3.5 py-2.5 text-start">Operator / Name</th>
						<th class="px-3.5 py-2.5 text-start">Address</th>
						<th class="px-3.5 py-2.5 text-start">Sockets (Fast / Slow)</th>
						<th class="px-3.5 py-2.5 text-start">Navigate</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-[var(--border-subtle)]">
					{#each evRows as r}
						<tr class="hover:bg-[var(--bg-hover)]">
							<td class="px-3.5 py-2.5">
								<div class="font-medium text-[var(--text-primary)]">{r.operator || '—'}</div>
								<div class="text-[11.5px] text-[var(--text-muted)]">{r.name}</div>
							</td>
							<td class="px-3.5 py-2.5 text-[var(--text-secondary)]">{r.address}</td>
							<td class="tabular px-3.5 py-2.5 text-[var(--text-primary)]">
								{r.totalSockets} ({r.fastSockets}⚡ / {r.slowSockets})
							</td>
							<td class="px-3.5 py-2.5">
								<a
									href="https://waze.com/ul?q={encodeURIComponent(r.address)}&navigate=yes"
									target="_blank"
									rel="noopener noreferrer"
									class="text-[12px] font-medium text-[var(--accent)] hover:underline"
								>
									Waze ↗
								</a>
							</td>
						</tr>
					{:else}
						<tr>
							<td colspan="4" class="px-4 py-6 text-center text-[var(--text-muted)]">
								{loading ? langStore.strings.loading : langStore.strings.notFound}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<div class="rounded-[8px] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-[12.5px] text-[var(--text-secondary)]">
			Municipality: <strong>Ma’ale Adumim (מעלה אדומים)</strong> — official address-based shelter registry.
		</div>
		<div class="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
			{#each maRows as r}
				<div class="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[13px]">
					<div>
						<div class="font-medium text-[var(--text-primary)]">{r.address}</div>
						<div class="text-[12px] text-[var(--text-muted)]">{r.neighborhood} {r.forAddress ? `· ${r.forAddress}` : ''}</div>
					</div>
					<a
						href="https://www.google.com/maps/search/?api=1&query={encodeURIComponent(`${r.address}, מעלה אדומים`)}"
						target="_blank"
						rel="noopener noreferrer"
						class="text-[12px] font-medium text-[var(--accent)] hover:underline"
					>
						Maps ↗
					</a>
				</div>
			{:else}
				<div class="px-4 py-6 text-center text-[var(--text-muted)]">
					{loading ? langStore.strings.loading : langStore.strings.notFound}
				</div>
			{/each}
		</div>
	{/if}
</div>
