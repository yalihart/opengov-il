<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { langStore } from '$lib/i18n/store.svelte';
	import { localStore } from '$lib/storage/local.svelte';
	import { classifyQuery, formatIsraeliPlate, type SearchScope } from '$lib/search/classifier';
	import { getCarMakeSvg } from '$lib/icons/car-makes';
	import PlateBadge from './PlateBadge.svelte';
	import CameraOcrModal from './CameraOcrModal.svelte';

	let query = $state('');
	let scope = $state<SearchScope>('all');
	let inputEl = $state<HTMLInputElement | null>(null);
	let dropdownOpen = $state(false);
	let loadingAutocomplete = $state(false);
	let activeIdx = $state(-1);
	let ocrOpen = $state(false);
	let suggestions = $state<Array<Record<string, unknown>>>([]);
	let debounceTimer: ReturnType<typeof setTimeout> | null = null;

	const intent = $derived(classifyQuery(query, scope));

	const intentLabel = $derived.by(() => {
		const s = langStore.strings;
		switch (intent.kind) {
			case 'vehicle':
				return s.intentVehicle;
			case 'pet':
				return s.intentPet;
			case 'entity':
				return s.intentEntity;
			case 'flight':
				return s.intentFlight;
			default:
				return s.intentGeneral;
		}
	});

	const scopes = $derived<Array<{ id: SearchScope; label: string }>>([
		{ id: 'all', label: langStore.strings.scopeAll },
		{ id: 'vehicles', label: langStore.strings.scopeVehicles },
		{ id: 'pets', label: langStore.strings.scopePets },
		{ id: 'entities', label: langStore.strings.scopeEntities },
		{ id: 'flights', label: langStore.strings.scopeFlights },
		{ id: 'infra', label: langStore.strings.scopeInfra },
		{ id: 'explore', label: langStore.strings.scopeExplore }
	]);

	const verticals = $derived([
		{
			href: '/vehicles',
			title: langStore.strings.vVehiclesTitle,
			sub: langStore.strings.vVehiclesSub,
			icon: 'car'
		},
		{
			href: '/pets',
			title: langStore.strings.vPetsTitle,
			sub: langStore.strings.vPetsSub,
			icon: 'pet'
		},
		{
			href: '/entities',
			title: langStore.strings.vEntitiesTitle,
			sub: langStore.strings.vEntitiesSub,
			icon: 'building'
		},
		{
			href: '/map',
			title: langStore.strings.vInfraTitle,
			sub: langStore.strings.vInfraSub,
			icon: 'pin'
		},
		{
			href: '/flights',
			title: langStore.strings.vFlightsTitle,
			sub: langStore.strings.vFlightsSub,
			icon: 'plane'
		},
		{
			href: '/explore',
			title: langStore.strings.vExploreTitle,
			sub: langStore.strings.vExploreSub,
			icon: 'table'
		}
	]);

	function triggerAutocomplete(val: string, sc: SearchScope) {
		if (debounceTimer) clearTimeout(debounceTimer);
		const trimmed = val.trim();
		if (!trimmed || trimmed.length < 2) {
			suggestions = [];
			dropdownOpen = false;
			loadingAutocomplete = false;
			return;
		}
		loadingAutocomplete = true;
		dropdownOpen = true;
		debounceTimer = setTimeout(async () => {
			try {
				const res = await fetch(
					`/api/internal/autocomplete?q=${encodeURIComponent(trimmed)}&scope=${encodeURIComponent(sc)}`
				);
				if (res.ok) {
					const data = (await res.json()) as { items?: Array<Record<string, unknown>> };
					suggestions = data.items ?? [];
					activeIdx = suggestions.length > 0 ? 0 : -1;
				}
			} catch {
				suggestions = [];
			} finally {
				loadingAutocomplete = false;
			}
		}, 180);
	}

	function handleInput() {
		triggerAutocomplete(query, scope);
	}

	function navigateDirect() {
		const q = query.trim();
		if (!q) return;
		dropdownOpen = false;
		if (intent.kind === 'vehicle') {
			goto(`/vehicles/${encodeURIComponent(intent.normalized)}`);
		} else if (intent.kind === 'pet') {
			goto(`/pets/${encodeURIComponent(intent.normalized)}`);
		} else if (intent.kind === 'entity') {
			if (intent.byId) {
				goto(`/entities/${encodeURIComponent(intent.normalized)}`);
			} else {
				goto(`/entities?q=${encodeURIComponent(intent.normalized)}`);
			}
		} else if (intent.kind === 'flight') {
			goto(`/flights?q=${encodeURIComponent(intent.normalized)}`);
		} else if (intent.kind === 'infra' || scope === 'infra') {
			goto(`/map?q=${encodeURIComponent(q)}`);
		} else if (scope === 'explore') {
			goto(`/explore?q=${encodeURIComponent(q)}`);
		} else {
			goto(`/entities?q=${encodeURIComponent(q)}`);
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			dropdownOpen = false;
			activeIdx = -1;
			return;
		}
		if (dropdownOpen && suggestions.length > 0) {
			if (e.key === 'ArrowDown') {
				e.preventDefault();
				activeIdx = (activeIdx + 1) % suggestions.length;
				return;
			}
			if (e.key === 'ArrowUp') {
				e.preventDefault();
				activeIdx = (activeIdx - 1 + suggestions.length) % suggestions.length;
				return;
			}
			if (e.key === 'Enter' && activeIdx >= 0) {
				e.preventDefault();
				const item = suggestions[activeIdx];
				if (item?.href && typeof item.href === 'string') {
					dropdownOpen = false;
					goto(item.href);
					return;
				}
			}
		}
		if (e.key === 'Enter') {
			e.preventDefault();
			navigateDirect();
		}
	}

	function handleOcrDetected(digits: string) {
		query = digits;
		const detected = classifyQuery(digits, 'all');
		if (detected.kind === 'vehicle') {
			goto(`/vehicles/${digits}`);
		} else if (detected.kind === 'pet') {
			goto(`/pets/${digits}`);
		} else {
			triggerAutocomplete(digits, scope);
		}
	}

	function setScope(next: SearchScope) {
		scope = next;
		if (query.trim().length >= 2) {
			triggerAutocomplete(query, next);
		}
	}

	onMount(() => {
		const onGlobalKey = (e: KeyboardEvent) => {
			const tag = (document.activeElement?.tagName ?? '').toLowerCase();
			if (
				((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') ||
				(e.key === '/' && tag !== 'input' && tag !== 'textarea' && tag !== 'select')
			) {
				e.preventDefault();
				inputEl?.focus();
				inputEl?.select();
			}
		};
		window.addEventListener('keydown', onGlobalKey);
		return () => window.removeEventListener('keydown', onGlobalKey);
	});
</script>

<div class="flex flex-col gap-4 p-4">
	<p class="text-[13px] leading-relaxed text-[var(--text-secondary)]">
		{langStore.strings.tagline}
	</p>

	<!-- Universal Smart Search Bar -->
	<div class="relative">
		<div
			class="flex h-12 items-center gap-2 rounded-[8px] border border-[var(--border-default)] bg-[var(--bg-input)] px-3 transition-colors focus-within:border-[var(--border-focus)]"
		>
			<svg
				class="h-4 w-4 shrink-0 text-[var(--text-muted)]"
				viewBox="0 0 20 20"
				fill="none"
				stroke="currentColor"
				stroke-width="1.8"
				aria-hidden="true"
			>
				<circle cx="9" cy="9" r="6" />
				<path d="M13.5 13.5L17 17" stroke-linecap="round" />
			</svg>

			<input
				bind:this={inputEl}
				bind:value={query}
				oninput={handleInput}
				onkeydown={handleKeydown}
				onfocus={() => {
					if (suggestions.length > 0) dropdownOpen = true;
				}}
				type="search"
				autocomplete="off"
				spellcheck="false"
				role="combobox"
				aria-expanded={dropdownOpen}
				aria-controls="universal-autocomplete-list"
				aria-label={langStore.strings.searchPlaceholder}
				placeholder={langStore.strings.searchPlaceholder}
				class="min-w-0 flex-1 bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
			/>

			<span class="kbd-cue" aria-hidden="true">/</span>

			<button
				type="button"
				onclick={() => (ocrOpen = true)}
				title={langStore.strings.scanCamera}
				aria-label={langStore.strings.scanCamera}
				class="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
			>
				<svg
					class="h-4 w-4"
					viewBox="0 0 20 20"
					fill="none"
					stroke="currentColor"
					stroke-width="1.6"
					aria-hidden="true"
				>
					<path d="M3 7a2 2 0 0 1 2-2h1.5l1-1.5h5L13.5 5H15a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
					<circle cx="10" cy="10.5" r="2.75" />
				</svg>
			</button>
		</div>

		{#if query.trim().length > 0}
			<div class="mt-1.5 flex items-center justify-between text-[11px]">
				<span class="inline-flex items-center gap-1.5 text-[var(--accent)]">
					<span class="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"></span>
					{intentLabel}
				</span>
				<button
					type="button"
					onclick={navigateDirect}
					class="cursor-pointer text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
				>
					Enter ↵
				</button>
			</div>
		{/if}

		<!-- Live Instant Autocomplete Dropdown -->
		{#if dropdownOpen && (loadingAutocomplete || suggestions.length > 0)}
			<div
				id="universal-autocomplete-list"
				role="listbox"
				class="absolute inset-x-0 top-[54px] z-30 overflow-hidden rounded-[8px] border border-[var(--border-default)] bg-[var(--bg-elevated)] shadow-xl"
			>
				{#if loadingAutocomplete && suggestions.length === 0}
					<div class="px-3 py-3 text-[12.5px] text-[var(--text-muted)]">
						{langStore.strings.loading}
					</div>
				{:else}
					{#each suggestions as item, idx}
						<a
							href={String(item.href ?? '/')}
							role="option"
							aria-selected={idx === activeIdx}
							onclick={() => (dropdownOpen = false)}
							class="flex min-h-[44px] items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-3 py-2 text-start no-underline last:border-b-0 {idx ===
							activeIdx
								? 'bg-[var(--bg-active)]'
								: 'hover:bg-[var(--bg-hover)]'}"
						>
							{#if item.kind === 'vehicle'}
								<div class="flex min-w-0 items-center gap-2.5">
									<span
										class="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
									>
										{@html getCarMakeSvg(String(item.makeKey ?? 'generic'))}
									</span>
									<div class="min-w-0">
										<div class="truncate text-[13px] font-medium text-[var(--text-primary)]">
											{item.make} {item.model}
										</div>
										<div class="truncate text-[11.5px] text-[var(--text-muted)]">
											{item.year ?? ''} · {item.color ?? ''} · {item.fuel ?? ''}
										</div>
									</div>
								</div>
								<PlateBadge plate={String(item.plate ?? '')} size="sm" />
							{:else if item.kind === 'vehicle_direct'}
								<div class="flex items-center gap-2">
									<PlateBadge plate={String(item.plate ?? '')} size="sm" />
									<span class="text-[12.5px] text-[var(--text-secondary)]">
										{langStore.strings.vVehiclesTitle}
									</span>
								</div>
								<span class="text-[11px] text-[var(--accent)]">↵</span>
							{:else if item.kind === 'pet'}
								<div class="min-w-0">
									<div class="tabular text-[13px] font-medium text-[var(--text-primary)]">
										{item.chip}
									</div>
									<div class="text-[11.5px] text-[var(--text-muted)]">
										{langStore.strings.intentPet}
									</div>
								</div>
								<span class="text-[11px] text-[var(--accent)]">↵</span>
							{:else if item.kind === 'entity'}
								<div class="min-w-0">
									<div class="truncate text-[13px] font-medium text-[var(--text-primary)]">
										{item.nameHe}
									</div>
									<div class="tabular text-[11.5px] text-[var(--text-muted)]">
										{item.id} · {item.city ?? ''}
									</div>
								</div>
								{#if item.isLawViolating}
									<span class="rounded bg-[var(--danger-bg)] px-1.5 py-0.5 text-[10.5px] text-[var(--danger)]">
										מפרה
									</span>
								{/if}
							{:else if item.kind === 'flight'}
								<div class="min-w-0">
									<div class="tabular text-[13px] font-medium text-[var(--text-primary)]">
										{item.flightCode} · {item.airportCode}
									</div>
									<div class="truncate text-[11.5px] text-[var(--text-muted)]">
										{item.airline} · {item.cityEn}
									</div>
								</div>
								<span class="text-[11px] text-[var(--text-secondary)]">{item.statusEn}</span>
							{/if}
						</a>
					{/each}
				{/if}
			</div>
		{/if}
	</div>

	<!-- Scope Override Chips -->
	<div class="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5" role="tablist" aria-label="Search scope">
		{#each scopes as sc}
			<button
				type="button"
				role="tab"
				aria-selected={scope === sc.id}
				onclick={() => setScope(sc.id)}
				class="min-h-[32px] shrink-0 cursor-pointer rounded-[6px] border px-2.5 text-[12px] font-medium transition-colors {scope ===
				sc.id
					? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent)]'
					: 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-default)] hover:text-[var(--text-primary)]'}"
			>
				{sc.label}
			</button>
		{/each}
	</div>

	<!-- Recent & Pinned Strip (hidden when empty) -->
	{#if localStore.items.length > 0}
		<section aria-label={langStore.strings.recentAndPinned} class="flex flex-col gap-2">
			<div class="flex items-center justify-between">
				<h2 class="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
					{langStore.strings.recentAndPinned}
				</h2>
				<button
					type="button"
					onclick={() => localStore.clearAll()}
					class="cursor-pointer text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
				>
					{langStore.strings.clear}
				</button>
			</div>
			<div class="flex flex-wrap gap-1.5">
				{#each localStore.items.slice(0, 6) as item}
					<div
						class="inline-flex items-center overflow-hidden rounded-[6px] border border-[var(--border-default)] bg-[var(--bg-surface)] text-[12px]"
					>
						<a
							href={item.href}
							class="flex min-h-[30px] items-center gap-1.5 px-2 text-[var(--text-primary)] no-underline hover:bg-[var(--bg-hover)]"
						>
							<span class="tabular font-medium">
								{item.kind === 'vehicle' ? formatIsraeliPlate(item.id) : item.label}
							</span>
							{#if item.sublabel}
								<span class="max-w-[96px] truncate text-[var(--text-muted)]">{item.sublabel}</span>
							{/if}
						</a>
						<button
							type="button"
							onclick={() => localStore.togglePin(item.id, item.kind)}
							aria-label={item.pinned ? 'Unpin' : 'Pin'}
							class="flex min-h-[30px] w-7 cursor-pointer items-center justify-center border-s border-[var(--border-subtle)] text-[11px] hover:bg-[var(--bg-hover)] {item.pinned
								? 'text-[var(--accent)]'
								: 'text-[var(--text-muted)]'}"
						>
							{item.pinned ? '★' : '☆'}
						</button>
					</div>
				{/each}
			</div>
		</section>
	{/if}

	<!-- Datasets Vertical List -->
	<nav aria-label={langStore.strings.datasets} class="flex flex-col gap-2">
		<h2 class="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
			{langStore.strings.datasets}
		</h2>
		<div class="overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
			{#each verticals as v}
				<a
					href={v.href}
					class="flex min-h-[54px] items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-3 py-2.5 no-underline transition-colors last:border-b-0 {page.url.pathname === v.href || (v.href !== '/' && page.url.pathname.startsWith(v.href + '/'))
						? 'bg-[var(--bg-elevated)]'
						: 'hover:bg-[var(--bg-hover)]'}"
				>
					<div class="flex min-w-0 items-center gap-3">
						<span
							class="flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] border {page.url.pathname === v.href || (v.href !== '/' && page.url.pathname.startsWith(v.href + '/'))
								? 'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent)]'
								: 'border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'}"
							aria-hidden="true"
						>
							{#if v.icon === 'car'}
								<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 12h14v3H3v-3Zm1.5 0L6 7.5h8L15.5 12"/><circle cx="6" cy="15" r="1.2"/><circle cx="14" cy="15" r="1.2"/></svg>
							{:else if v.icon === 'pet'}
								<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="7" cy="7.5" r="1.4"/><circle cx="13" cy="7.5" r="1.4"/><circle cx="4.8" cy="10.8" r="1.2"/><circle cx="15.2" cy="10.8" r="1.2"/><path d="M7.2 14.5c0-1.6 1.3-2.8 2.8-2.8s2.8 1.2 2.8 2.8c0 .8-.6 1.5-1.5 1.5H8.7c-.9 0-1.5-.7-1.5-1.5Z"/></svg>
							{:else if v.icon === 'building'}
								<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="4" y="3.5" width="12" height="13" rx="1"/><path d="M7.5 7h1.5m2 0h1.5M7.5 10h1.5m2 0h1.5M8.5 16.5V13h3v3.5"/></svg>
							{:else if v.icon === 'pin'}
								<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M10 17s5-4.4 5-8.5a5 5 0 1 0-10 0C5 12.6 10 17 10 17Z"/><circle cx="10" cy="8.5" r="1.6"/></svg>
							{:else if v.icon === 'plane'}
								<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M16.5 3.5 9.5 10.5m7-7-4.5 13-2.5-5.5L4 8.5l12.5-5Z" stroke-linejoin="round"/></svg>
							{:else}
								<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3.5" y="4" width="13" height="12" rx="1.5"/><path d="M3.5 8h13M8 8v8"/></svg>
							{/if}
						</span>
						<div class="min-w-0">
							<div class="truncate text-[13.5px] font-medium text-[var(--text-primary)]">
								{v.title}
							</div>
							<div class="truncate text-[11.5px] text-[var(--text-muted)]">
								{v.sub}
							</div>
						</div>
					</div>
					<svg
						class="h-4 w-4 shrink-0 text-[var(--text-muted)] rtl-flip"
						viewBox="0 0 16 16"
						fill="none"
						stroke="currentColor"
						stroke-width="1.6"
						aria-hidden="true"
					>
						<path d="M6 4l4 4-4 4" stroke-linecap="round" stroke-linejoin="round" />
					</svg>
				</a>
			{/each}
		</div>
	</nav>
</div>

<CameraOcrModal bind:open={ocrOpen} onDetected={handleOcrDetected} />
