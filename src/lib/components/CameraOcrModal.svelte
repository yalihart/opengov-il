<script lang="ts">
	import { onDestroy } from 'svelte';
	import { langStore } from '$lib/i18n/store.svelte';
	import { extractDigits } from '$lib/search/classifier';

	let {
		open = $bindable(false),
		onDetected
	}: {
		open: boolean;
		onDetected: (digits: string) => void;
	} = $props();

	let videoEl = $state<HTMLVideoElement | null>(null);
	let stream = $state<MediaStream | null>(null);
	let statusMsg = $state<string>('');
	let scanning = $state(false);
	let errorMsg = $state<string | null>(null);

	function stopCamera() {
		if (stream) {
			for (const track of stream.getTracks()) track.stop();
			stream = null;
		}
	}

	async function startCamera() {
		errorMsg = null;
		statusMsg = '';
		try {
			stream = await navigator.mediaDevices.getUserMedia({
				video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
				audio: false
			});
			if (videoEl) {
				videoEl.srcObject = stream;
				await videoEl.play();
			}
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : 'Camera permission denied or unavailable.';
		}
	}

	async function captureAndScan() {
		if (!videoEl || videoEl.readyState < 2 || scanning) return;
		scanning = true;
		errorMsg = null;
		statusMsg = 'Scanning locally on device...';

		try {
			const vw = videoEl.videoWidth || 640;
			const vh = videoEl.videoHeight || 360;

			// Crop central ROI band (license plate or microchip barcode area)
			const roiW = Math.round(vw * 0.8);
			const roiH = Math.round(vh * 0.36);
			const roiX = Math.round((vw - roiW) / 2);
			const roiY = Math.round((vh - roiH) / 2);

			const canvas = document.createElement('canvas');
			canvas.width = roiW;
			canvas.height = roiH;
			const ctx = canvas.getContext('2d');
			if (!ctx) throw new Error('Canvas unavailable');
			ctx.drawImage(videoEl, roiX, roiY, roiW, roiH, 0, 0, roiW, roiH);

			// 1. Try native BarcodeDetector first for 15-digit microchip stickers
			if ('BarcodeDetector' in window) {
				try {
					const Detector = (window as unknown as { BarcodeDetector: new (opts: { formats: string[] }) => { detect: (src: HTMLCanvasElement) => Promise<Array<{ rawValue: string }>> } }).BarcodeDetector;
					const detector = new Detector({ formats: ['code_128', 'code_39', 'ean_13', 'itf', 'qr_code'] });
					const codes = await detector.detect(canvas);
					for (const c of codes) {
						const d = extractDigits(c.rawValue);
						if (d.length === 15 || d.length === 7 || d.length === 8) {
							finishWith(d);
							return;
						}
					}
				} catch {
					// Continue to zxing-wasm / Tesseract fallback
				}
			}

			// 2. Try lazy-loaded zxing-wasm for 15-digit barcodes when BarcodeDetector is absent
			try {
				const zxing = await import('zxing-wasm/reader');
				const imgData = ctx.getImageData(0, 0, roiW, roiH);
				const barcodes = await zxing.readBarcodes(imgData, { tryHarder: false, maxNumberOfSymbols: 2 });
				for (const b of barcodes) {
					const d = extractDigits(b.text);
					if (d.length === 15 || d.length === 7 || d.length === 8) {
						finishWith(d);
						return;
					}
				}
			} catch {
				// Proceed to Tesseract digit OCR
			}

			// 3. Grayscale + contrast threshold for crisp plate/chip digit OCR
			const img = ctx.getImageData(0, 0, roiW, roiH);
			const data = img.data;
			for (let i = 0; i < data.length; i += 4) {
				const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
				const bin = gray > 125 ? 255 : 0;
				data[i] = bin;
				data[i + 1] = bin;
				data[i + 2] = bin;
			}
			ctx.putImageData(img, 0, 0);

			// Lazy-load tesseract.js ONLY when user taps scan
			statusMsg = 'Running on-device OCR...';
			const Tesseract = await import('tesseract.js');
			const worker = await Tesseract.createWorker('eng');
			await worker.setParameters({
				tessedit_char_whitelist: '0123456789'
			});
			const {
				data: { text }
			} = await worker.recognize(canvas);
			await worker.terminate();

			const digits = extractDigits(text);
			const match15 = digits.match(/\d{15}/);
			const matchPlate = digits.match(/\d{7,8}/);
			const best = match15?.[0] ?? matchPlate?.[0] ?? (digits.length >= 6 ? digits.slice(0, 8) : '');

			if (best) {
				finishWith(best);
			} else {
				errorMsg = 'No 7–8 digit plate or 15-digit microchip detected. Move closer and retry.';
			}
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : 'Local OCR failed.';
		} finally {
			scanning = false;
			statusMsg = '';
		}
	}

	function finishWith(digits: string) {
		stopCamera();
		open = false;
		onDetected(digits);
	}

	function close() {
		stopCamera();
		open = false;
	}

	$effect(() => {
		if (!open) {
			stopCamera();
		}
	});

	onDestroy(() => {
		stopCamera();
	});
</script>

{#if open}
	<div
		class="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-4"
		role="dialog"
		aria-modal="true"
		aria-label={langStore.strings.ocrTitle}
	>
		<div
			class="w-full max-w-md rounded-t-[14px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 sm:rounded-[12px]"
		>
			<div class="mb-3 flex items-center justify-between">
				<h2 class="text-[15px] font-semibold text-[var(--text-primary)]">
					{langStore.strings.ocrTitle}
				</h2>
				<button
					type="button"
					onclick={close}
					class="min-h-[36px] cursor-pointer rounded-[6px] border border-[var(--border-default)] px-2.5 text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
				>
					{langStore.strings.ocrClose}
				</button>
			</div>

			<div
				class="mb-3 flex items-center gap-2 rounded-[6px] border border-[var(--valid-border)] bg-[var(--valid-bg)] px-3 py-2 text-[12px] text-[var(--valid)]"
			>
				<span class="h-2 w-2 shrink-0 rounded-full bg-[var(--valid)]"></span>
				<span>{langStore.strings.ocrPrivacy}</span>
			</div>

			<div
				class="relative mb-3 flex aspect-video w-full items-center justify-center overflow-hidden rounded-[8px] border border-[var(--border-default)] bg-[var(--bg-canvas)]"
			>
				<video
					bind:this={videoEl}
					playsinline
					muted
					class="h-full w-full object-cover {stream ? 'opacity-100' : 'opacity-0'}"
				></video>
				{#if !stream}
					<div class="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center">
						<p class="text-[12.5px] text-[var(--text-secondary)]">{langStore.strings.ocrHint}</p>
						<button
							type="button"
							onclick={startCamera}
							class="min-h-[44px] cursor-pointer rounded-[8px] bg-[var(--accent)] px-4 text-[13px] font-semibold text-[var(--text-inverse)] hover:bg-[var(--accent-hover)]"
						>
							{langStore.strings.ocrStartCamera}
						</button>
					</div>
				{:else}
					<div
						class="pointer-events-none absolute inset-x-[10%] top-[32%] bottom-[32%] rounded-[6px] border-2 border-[var(--accent)]/80"
					></div>
				{/if}
			</div>

			{#if statusMsg}
				<p class="mb-2 text-[12px] text-[var(--accent)]">{statusMsg}</p>
			{/if}
			{#if errorMsg}
				<p class="mb-2 text-[12px] text-[var(--danger)]">{errorMsg}</p>
			{/if}

			{#if stream}
				<button
					type="button"
					disabled={scanning}
					onclick={captureAndScan}
					class="min-h-[44px] w-full cursor-pointer rounded-[8px] bg-[var(--accent)] px-4 text-[13.5px] font-semibold text-[var(--text-inverse)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
				>
					{scanning ? langStore.strings.loading : langStore.strings.ocrCapture}
				</button>
			{/if}
		</div>
	</div>
{/if}
