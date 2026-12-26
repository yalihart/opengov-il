<script lang="ts">
	import { goto } from '$app/navigation';
	import { langStore } from '$lib/i18n/store.svelte';
	import { extractDigits } from '$lib/search/classifier';

	let plateInput = $state('');

	function submit(e: Event) {
		e.preventDefault();
		const digits = extractDigits(plateInput);
		if (digits.length >= 5) {
			goto(`/vehicles/${digits}`);
		}
	}
</script>

<svelte:head>
	<title>{langStore.strings.vVehiclesTitle} — OpenGov IL</title>
</svelte:head>

<div class="flex flex-col gap-6">
	<div>
		<h1 class="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
			{langStore.strings.vVehiclesTitle}
		</h1>
		<p class="mt-1 text-[13.5px] text-[var(--text-secondary)]">
			{langStore.strings.vVehiclesSub}
		</p>
	</div>

	<form onsubmit={submit} class="flex flex-col gap-2 sm:flex-row">
		<input
			bind:value={plateInput}
			type="text"
			inputmode="numeric"
			placeholder="123-45-678"
			aria-label={langStore.strings.vVehiclesTitle}
			class="tabular min-h-[46px] flex-1 rounded-[8px] border border-[var(--border-default)] bg-[var(--bg-input)] px-3.5 text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-focus)] focus:outline-none"
		/>
		<button
			type="submit"
			class="min-h-[46px] cursor-pointer rounded-[8px] bg-[var(--accent)] px-5 text-[13.5px] font-semibold text-[var(--text-inverse)] hover:bg-[var(--accent-hover)]"
		>
			{langStore.strings.scopeVehicles} ↵
		</button>
	</form>

	<div class="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-[13px] text-[var(--text-secondary)]">
		<p class="leading-relaxed">
			Checks 16 official Ministry of Transport <span class="tabular">data.gov.il</span> datastores in parallel: Main &amp; Continuation registries, Motorcycles, Public Transport, Personal Imports, Heavy Vehicles, Off-Road/Cancelled registries, WLTP specs, Safety Recalls, Ownership History, Disabled Parking Tags, and Original Importer List Prices — plus live Pledge ID verification.
		</p>
	</div>
</div>
