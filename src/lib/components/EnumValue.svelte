<script lang="ts">
	import { translateGovEnum } from '$lib/i18n/gov-enums';
	import { langStore } from '$lib/i18n/store.svelte';

	let { value }: { value: string | null | undefined } = $props();

	const translated = $derived(translateGovEnum(value, langStore.current));
</script>

<span class="inline-flex flex-col">
	<span class="text-[var(--text-primary)]">{translated.label}</span>
	{#if translated.isTranslated && translated.rawHe}
		<span dir="rtl" class="text-[11px] leading-tight text-[var(--text-muted)]">
			{translated.rawHe}
		</span>
	{/if}
</span>
