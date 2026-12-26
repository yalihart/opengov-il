<script lang="ts">
	import { formatIsraeliPlate } from '$lib/search/classifier';

	let { plate, size = 'md' }: { plate: string | number; size?: 'sm' | 'md' | 'lg' } = $props();

	const formatted = $derived(formatIsraeliPlate(plate));
</script>

<span
	dir="ltr"
	class="inline-flex items-stretch overflow-hidden rounded-[6px] border border-[var(--plate-border)] bg-[var(--plate-bg)] shadow-xs {size ===
	'lg'
		? 'h-9 text-[16px]'
		: size === 'sm'
			? 'h-6 text-[12px]'
			: 'h-7 text-[13px]'}"
>
	<span
		class="flex flex-col items-center justify-center bg-[var(--plate-il)] px-1.5 font-mono text-[9px] font-semibold leading-none tracking-tight text-white select-none"
	>
		IL
	</span>
	<span
		class="tabular relative flex items-center px-2.5 font-semibold tracking-wider text-[var(--text-primary)]"
		style="border-bottom: 3px solid var(--plate-strip);"
	>
		{formatted}
	</span>
</span>
