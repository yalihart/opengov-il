<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import TopBar from '$lib/components/TopBar.svelte';
	import SidebarRail from '$lib/components/SidebarRail.svelte';
	import { langStore } from '$lib/i18n/store.svelte';
	import { localStore } from '$lib/storage/local.svelte';

	let { data, children } = $props();

	$effect.pre(() => {
		langStore.init(data.lang);
	});

	onMount(() => {
		localStore.init();
	});

	const isHome = $derived(page.url.pathname === '/');
</script>

<div class="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)]">
	<TopBar />

	<div class="workbench-grid">
		<!-- Desktop: persistent inline-start rail. Mobile: shown on Home only (subroutes show Back button). -->
		<aside class="workbench-rail {isHome ? 'block' : 'hidden lg:block'}">
			<SidebarRail />
		</aside>

		<!-- Main fluid canvas -->
		<main class="min-w-0 {isHome ? 'hidden lg:block' : 'block'}">
			<div class="mx-auto max-w-[960px] px-4 py-6 lg:px-8">
				{#if !isHome}
					<div class="mb-4 lg:hidden">
						<a
							href="/"
							class="inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-secondary)] no-underline hover:text-[var(--text-primary)]"
						>
							<svg
								class="h-4 w-4 rtl-flip"
								viewBox="0 0 16 16"
								fill="none"
								stroke="currentColor"
								stroke-width="1.6"
								aria-hidden="true"
							>
								<path d="M10 4L6 8l4 4" stroke-linecap="round" stroke-linejoin="round" />
							</svg>
							{langStore.strings.back}
						</a>
					</div>
				{/if}

				{@render children()}

				<footer
					class="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4 text-[11.5px] text-[var(--text-muted)]"
				>
					<span class="hidden sm:inline">{langStore.strings.shortcutsFooter}</span>
					<span>{langStore.strings.openSourceFooter}</span>
				</footer>
			</div>
		</main>
	</div>

	{#if localStore.toastMessage}
		<div
			role="status"
			aria-live="polite"
			class="fixed inset-x-4 bottom-5 z-50 mx-auto max-w-sm rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2.5 text-center text-[13px] font-medium text-[var(--text-primary)] shadow-xl"
		>
			{localStore.toastMessage}
		</div>
	{/if}
</div>
