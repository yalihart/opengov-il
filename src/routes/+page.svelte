<script lang="ts">
	import { langStore } from '$lib/i18n/store.svelte';
</script>

<svelte:head>
	<title>OpenGov IL — {langStore.strings.heroTitle}</title>
	<meta name="description" content={langStore.strings.tagline} />
	<meta property="og:title" content="OpenGov IL" />
	<meta property="og:description" content={langStore.strings.tagline} />
	<meta property="og:type" content="website" />
</svelte:head>

<div class="flex flex-col gap-6">
	<div>
		<h1 class="text-[22px] font-semibold tracking-tight text-[var(--text-primary)] sm:text-[26px]">
			{langStore.strings.heroTitle}
		</h1>
		<p class="mt-1.5 text-[14px] text-[var(--text-secondary)]">
			{langStore.strings.heroSub}
		</p>
	</div>

	<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
		<a
			href="/vehicles"
			class="group flex flex-col gap-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 no-underline transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
		>
			<span class="text-[11px] font-semibold tracking-wider text-[var(--accent)] uppercase">
				01 · {langStore.strings.scopeVehicles}
			</span>
			<div class="text-[16px] font-semibold text-[var(--text-primary)]">
				{langStore.strings.vVehiclesTitle}
			</div>
			<p class="text-[13px] leading-relaxed text-[var(--text-secondary)]">
				{langStore.strings.vVehiclesSub}
			</p>
		</a>

		<a
			href="/entities"
			class="group flex flex-col gap-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 no-underline transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
		>
			<span class="text-[11px] font-semibold tracking-wider text-[var(--accent)] uppercase">
				02 · {langStore.strings.scopeEntities}
			</span>
			<div class="text-[16px] font-semibold text-[var(--text-primary)]">
				{langStore.strings.vEntitiesTitle}
			</div>
			<p class="text-[13px] leading-relaxed text-[var(--text-secondary)]">
				{langStore.strings.vEntitiesSub}
			</p>
		</a>

		<a
			href="/map"
			class="group flex flex-col gap-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 no-underline transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
		>
			<span class="text-[11px] font-semibold tracking-wider text-[var(--accent)] uppercase">
				03 · {langStore.strings.scopeInfra}
			</span>
			<div class="text-[16px] font-semibold text-[var(--text-primary)]">
				{langStore.strings.vInfraTitle}
			</div>
			<p class="text-[13px] leading-relaxed text-[var(--text-secondary)]">
				{langStore.strings.vInfraSub}
			</p>
		</a>

		<a
			href="/flights"
			class="group flex flex-col gap-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 no-underline transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
		>
			<span class="text-[11px] font-semibold tracking-wider text-[var(--accent)] uppercase">
				04 · {langStore.strings.scopeFlights}
			</span>
			<div class="text-[16px] font-semibold text-[var(--text-primary)]">
				{langStore.strings.vFlightsTitle}
			</div>
			<p class="text-[13px] leading-relaxed text-[var(--text-secondary)]">
				{langStore.strings.vFlightsSub}
			</p>
		</a>

		<a
			href="/pets"
			class="group flex flex-col gap-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 no-underline transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
		>
			<span class="text-[11px] font-semibold tracking-wider text-[var(--accent)] uppercase">
				05 · {langStore.strings.scopePets}
			</span>
			<div class="text-[16px] font-semibold text-[var(--text-primary)]">
				{langStore.strings.vPetsTitle}
			</div>
			<p class="text-[13px] leading-relaxed text-[var(--text-secondary)]">
				{langStore.strings.vPetsSub}
			</p>
		</a>

		<a
			href="/explore"
			class="group flex flex-col gap-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 no-underline transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
		>
			<span class="text-[11px] font-semibold tracking-wider text-[var(--accent)] uppercase">
				06 · {langStore.strings.scopeExplore}
			</span>
			<div class="text-[16px] font-semibold text-[var(--text-primary)]">
				{langStore.strings.vExploreTitle}
			</div>
			<p class="text-[13px] leading-relaxed text-[var(--text-secondary)]">
				{langStore.strings.vExploreSub}
			</p>
		</a>
	</div>
</div>
