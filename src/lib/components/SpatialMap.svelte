<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import type { SpatialPoint } from '$lib/server/verticals/infra';

	let {
		points = [],
		center = { lat: 32.0853, lon: 34.7818 },
		zoom = 8
	}: {
		points: SpatialPoint[];
		center?: { lat: number; lon: number };
		zoom?: number;
	} = $props();

	let mapEl = $state<HTMLDivElement | null>(null);
	let map: import('leaflet').Map | null = null;
	let markerLayer: import('leaflet').LayerGroup | null = null;
	let LRef: typeof import('leaflet') | null = null;

	const LAYER_COLORS: Record<SpatialPoint['layer'], string> = {
		shelters: '#5B9AFF',
		antennas: '#F5B841',
		transit: '#C084FC'
	};

	function renderMarkers() {
		if (!map || !markerLayer || !LRef) return;
		const L = LRef;
		markerLayer.clearLayers();

		for (const p of points) {
			const color = LAYER_COLORS[p.layer] ?? '#5B9AFF';
			const wazeUrl = `https://waze.com/ul?ll=${p.lat},${p.lon}&navigate=yes`;
			const gmapsUrl = `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lon}`;
			const amapsUrl = `https://maps.apple.com/?daddr=${p.lat},${p.lon}`;

			const marker = L.circleMarker([p.lat, p.lon], {
				radius: 6,
				color,
				weight: 1.5,
				fillColor: color,
				fillOpacity: 0.72
			});

			const popupDiv = document.createElement('div');
			popupDiv.style.fontSize = '12px';
			popupDiv.style.lineHeight = '1.45';

			const strong = document.createElement('strong');
			strong.textContent = p.title;
			popupDiv.appendChild(strong);

			const sub = document.createElement('div');
			sub.style.color = '#A3AAB8';
			sub.textContent = p.subtitle;
			popupDiv.appendChild(sub);

			const links = document.createElement('div');
			links.style.marginTop = '6px';
			links.style.display = 'flex';
			links.style.gap = '8px';

			for (const [label, href] of [
				['Waze', wazeUrl],
				['Google', gmapsUrl],
				['Apple', amapsUrl]
			]) {
				const a = document.createElement('a');
				a.href = href;
				a.target = '_blank';
				a.rel = 'noopener noreferrer';
				a.textContent = label;
				a.style.color = '#5B9AFF';
				links.appendChild(a);
			}
			popupDiv.appendChild(links);

			marker.bindPopup(popupDiv);
			markerLayer.addLayer(marker);
		}
	}

	onMount(async () => {
		if (!mapEl) return;
		const L = await import('leaflet');
		LRef = L;
		map = L.map(mapEl, {
			center: [center.lat, center.lon],
			zoom,
			zoomControl: true
		});

		L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
			attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
			maxZoom: 19
		}).addTo(map);

		markerLayer = L.layerGroup().addTo(map);
		renderMarkers();
	});

	$effect(() => {
		void points;
		renderMarkers();
	});

	$effect(() => {
		if (map && center) {
			map.setView([center.lat, center.lon], zoom, { animate: true });
		}
	});

	onDestroy(() => {
		map?.remove();
		map = null;
	});
</script>

<div
	bind:this={mapEl}
	class="h-[340px] w-full overflow-hidden rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-map)] lg:h-[460px]"
	aria-label="Interactive spatial infrastructure map"
></div>
