'use client';

import { useEffect, useRef } from 'react';

export default function MapCanvas({
  pickup,
  dropoff,
  routeCoords = [],
  cabs = [],
  selectedCabId = null,
  onSelectCab = null,
  className = 'h-[420px] w-full rounded-2xl overflow-hidden',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    let resizeObserver = null;

    async function initMap() {
      const L = (await import('leaflet')).default;
      if (!mounted || !containerRef.current || mapRef.current) return;

      const center = pickup ? [pickup.lat, pickup.lng] : [28.6139, 77.209];
      const map = L.map(containerRef.current, {
        center,
        zoom: 12,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      const group = L.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;

      setTimeout(() => {
        if (mounted && mapRef.current) {
          mapRef.current.invalidateSize();
        }
      }, 200);

      if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
        resizeObserver = new ResizeObserver(() => {
          mapRef.current?.invalidateSize();
        });
        resizeObserver.observe(containerRef.current);
      }
    }

    initMap();

    return () => {
      mounted = false;
      resizeObserver?.disconnect();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    async function updateLayers() {
      const map = mapRef.current;
      const group = layerGroupRef.current;
      if (!map || !group) return;

      const L = (await import('leaflet')).default;
      group.clearLayers();

      const bounds = [];

      if (pickup) {
        const pickupIcon = L.divIcon({
          className: '',
          html: '<div style="width:14px;height:14px;background:#000;border:3px solid #fff;border-radius:999px;box-shadow:0 2px 6px rgba(0,0,0,0.4)"></div>',
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });
        L.marker([pickup.lat, pickup.lng], { icon: pickupIcon })
          .bindPopup(`<b>Pickup</b><br/>${pickup.label}`)
          .addTo(group);
        bounds.push([pickup.lat, pickup.lng]);
      }

      if (dropoff) {
        const dropIcon = L.divIcon({
          className: '',
          html: '<div style="width:14px;height:14px;background:#000;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.4)"></div>',
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });
        L.marker([dropoff.lat, dropoff.lng], { icon: dropIcon })
          .bindPopup(`<b>Dropoff</b><br/>${dropoff.label}`)
          .addTo(group);
        bounds.push([dropoff.lat, dropoff.lng]);
      }

      if (routeCoords.length > 1) {
        L.polyline(routeCoords, {
          color: '#000000',
          weight: 4,
          opacity: 0.9,
        }).addTo(group);
      }

      if (pickup && cabs.length > 0) {
        const offsets = [
          [0.0045, 0.0055],
          [-0.005, 0.004],
          [0.006, -0.0045],
          [-0.004, -0.006],
          [0.0025, 0.0085],
          [-0.007, 0.0015],
          [0.0075, 0.0022],
          [-0.0022, 0.0078],
          [0.0018, -0.0082],
          [-0.0078, -0.0028],
        ];
        const emojiByType = {
          MOTO: '🏍️',
          AUTO: '🛺',
          GO: '🚗',
          PREMIER: '🚘',
          XL: '🚙',
        };

        const selectedCab = cabs.find((c) => c.id === selectedCabId) || cabs[0];
        const activeType = selectedCab?.cabType;

        // Show ONLY vehicles matching the selected option on the map (up to 8 markers)
        const matchingCabs = activeType
          ? cabs.filter((c) => c.cabType === activeType)
          : cabs;

        const markers = matchingCabs.map((cab, idx) => ({
          cab,
          isPrimary: true,
          offset: offsets[idx % offsets.length],
        }));

        const targetCount = 8;
        if (selectedCab && markers.length < targetCount) {
          for (let i = markers.length; i < targetCount; i += 1) {
            markers.push({
              cab: selectedCab,
              isPrimary: false,
              offset: offsets[i % offsets.length],
            });
          }
        }

        markers.forEach(({ cab, isPrimary, offset }) => {
          const [dLat, dLng] = offset;
          const lat = (isPrimary && cab.lat) ? cab.lat : pickup.lat + dLat;
          const lng = (isPrimary && cab.lng) ? cab.lng : pickup.lng + dLng;
          const isSelected = isPrimary && cab.id === selectedCabId;
          const displayType = isPrimary ? cab.cabType : activeType;
          const badge = emojiByType[displayType] || '🚗';

          const html = isPrimary
            ? `<div style="display:flex;align-items:center;gap:4px;padding:4px 8px;border-radius:999px;background:${
                isSelected ? '#000' : '#fff'
              };color:${isSelected ? '#fff' : '#000'};border:2px solid #000;font-size:11px;font-weight:700;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,0.28);cursor:pointer;"><span>${badge}</span><span>₹${
                cab.estimatedFare ?? ''
              }</span></div>`
            : `<div style="width:30px;height:30px;border-radius:999px;background:#fff;border:2px solid #000;display:flex;align-items:center;justify-content:center;font-size:15px;box-shadow:0 2px 8px rgba(0,0,0,0.25);cursor:pointer;">${badge}</div>`;

          const cabIcon = L.divIcon({
            className: '',
            html,
            iconSize: isPrimary ? [72, 28] : [30, 30],
            iconAnchor: isPrimary ? [36, 14] : [15, 15],
          });

          const marker = L.marker([lat, lng], { icon: cabIcon }).bindPopup(
            `<b>${cab.tierLabel || cab.cabType}</b><br/>${cab.model} · ${cab.etaMin || 4} min away<br/><b>₹${cab.estimatedFare}</b>`
          );

          if (onSelectCab) {
            marker.on('click', () => onSelectCab(cab.id));
          }
          marker.addTo(group);
        });
      }

      if (bounds.length === 2) {
        map.fitBounds(bounds, { padding: [50, 50] });
      } else if (bounds.length === 1) {
        map.setView(bounds[0], 13);
      }
    }

    updateLayers();
  }, [pickup, dropoff, routeCoords, cabs, selectedCabId, onSelectCab]);

  return (
    <div className={`relative isolate z-0 bg-[#EEEEEE] ${className}`}>
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}
