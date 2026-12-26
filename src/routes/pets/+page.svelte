<script lang="ts">
	import { goto } from '$app/navigation';
	import { langStore } from '$lib/i18n/store.svelte';
	import { extractDigits } from '$lib/search/classifier';

	let chipInput = $state('');

	function submit(e: Event) {
		e.preventDefault();
		const d = extractDigits(chipInput);
		if (d.length >= 8) {
			goto(`/pets/${d}`);
		}
	}
</script>

<svelte:head>
	<title>{langStore.strings.vPetsTitle} — OpenGov IL</title>
</svelte:head>

<div class="flex flex-col gap-5">
	<div>
		<h1 class="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
			{langStore.strings.vPetsTitle}
		</h1>
		<p class="mt-1 text-[13.5px] text-[var(--text-secondary)]">
			{langStore.strings.vPetsSub}
		</p>
	</div>

	<form onsubmit={submit} class="flex flex-col gap-2 sm:flex-row">
		<input
			bind:value={chipInput}
			type="text"
			inputmode="numeric"
			placeholder={langStore.strings.petSearchPlaceholder}
			class="tabular min-h-[46px] flex-1 rounded-[8px] border border-[var(--border-default)] bg-[var(--bg-input)] px-3.5 text-[14.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-focus)] focus:outline-none"
		/>
		<button
			type="submit"
			class="min-h-[46px] cursor-pointer rounded-[8px] bg-[var(--accent)] px-5 text-[13.5px] font-semibold text-[var(--text-inverse)] hover:bg-[var(--accent-hover)]"
		>
			{langStore.strings.scopePets} ↵
		</button>
	</form>
</div>
