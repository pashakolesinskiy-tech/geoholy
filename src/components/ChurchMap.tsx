'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { Church, Locale, UserLocation } from '@/types/church';
import { formatDistance } from '@/lib/geo';
import { getLocalizedChurchName, translations } from '@/lib/i18n';

interface ChurchMapProps {
  locale: Locale;
  userLocation: UserLocation | null;
  churches: Church[];
  selectedChurchId: string | null;
  onSelectChurch: (church: Church) => void;
}

const BELARUS_CENTER: [number, number] = [53.9006, 27.559];

function createChurchIcon(isNearest: boolean, isSelected: boolean): L.DivIcon {
  const bg = isNearest ? '#f59e0b' : isSelected ? '#2563eb' : '#0f172a';
  const size = isNearest || isSelected ? 34 : 28;
  const ring = isSelected ? 'box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.3);' : '';

  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
    html: `<div style="
      width:${size}px;
      height:${size}px;
      border-radius:9999px;
      background:${bg};
      border:2.5px solid #ffffff;
      color:#ffffff;
      display:flex;
      align-items:center;
      justify-content:center;
      font-weight:700;
      font-size:${isNearest ? 15 : 13}px;
      box-shadow:0 3px 8px rgba(15,23,42,0.35);
      ${ring}
    ">✝</div>`,
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function ChurchMap({
  locale,
  userLocation,
  churches,
  selectedChurchId,
  onSelectChurch,
}: ChurchMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: BELARUS_CENTER,
      zoom: 7,
      zoomControl: true,
      attributionControl: false,
    });

    const tileLayer = L.tileLayer(
      `https://mt{s}.google.com/vt/lyrs=m&hl=${locale}&x={x}&y={y}&z={z}`,
      {
        subdomains: ['0', '1', '2', '3'],
        maxZoom: 20,
      }
    ).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(containerRef.current);

    const markers = markersRef.current;
    mapRef.current = map;
    tileLayerRef.current = tileLayer;
    layerGroupRef.current = layerGroup;

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      layerGroupRef.current = null;
      markers.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!tileLayerRef.current) return;
    tileLayerRef.current.setUrl(
      `https://mt{s}.google.com/vt/lyrs=m&hl=${locale}&x={x}&y={y}&z={z}`
    );
  }, [locale]);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    const t = translations[locale];
    layerGroup.clearLayers();
    markersRef.current.clear();

    if (userLocation) {
      const userIcon = L.divIcon({
        className: '',
        iconSize: [18, 18],
        iconAnchor: [9, 9],
        html: '<div class="user-location-pin"><span class="pulse"></span><span class="dot"></span></div>',
      });

      L.marker([userLocation.lat, userLocation.lon], { icon: userIcon })
        .bindPopup(`<strong>${escapeHtml(t.youAreHere)}</strong>`)
        .addTo(layerGroup);
    }

    churches.forEach((church, idx) => {
      const isNearest = idx === 0;
      const isSelected = church.id === selectedChurchId;
      const name = getLocalizedChurchName(church, locale);
      const distance = formatDistance(church.distanceKm, locale);
      const address = church.address ?? t.addressFallback;

      const marker = L.marker([church.lat, church.lon], {
        icon: createChurchIcon(isNearest, isSelected),
        zIndexOffset: isSelected ? 1000 : isNearest ? 500 : 0,
      })
        .bindPopup(
          `<div style="min-width:180px">
            <div style="font-weight:700;margin-bottom:2px">${escapeHtml(name)}</div>
            <div style="font-size:12px;color:#475569;margin-bottom:4px">${escapeHtml(address)}</div>
            <div style="font-size:12px;font-weight:600;color:#b45309">${escapeHtml(distance)}</div>
          </div>`
        )
        .on('click', () => onSelectChurch(church))
        .addTo(layerGroup);

      markersRef.current.set(church.id, marker);
    });

    if (userLocation && churches.length > 0) {
      const nearest = churches[0];
      const bounds = L.latLngBounds(
        [userLocation.lat, userLocation.lon],
        [nearest.lat, nearest.lon]
      );
      map.fitBounds(bounds, { padding: [64, 64], maxZoom: 14 });
    } else if (userLocation) {
      map.setView([userLocation.lat, userLocation.lon], 12);
    }
  }, [userLocation, churches, locale, selectedChurchId, onSelectChurch]);

  useEffect(() => {
    if (!selectedChurchId || !mapRef.current) return;
    const marker = markersRef.current.get(selectedChurchId);
    if (marker) {
      const latLng = marker.getLatLng();
      mapRef.current.panTo(latLng, { animate: true });
      marker.openPopup();
    }
  }, [selectedChurchId]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full min-h-[320px] bg-slate-200"
    />
  );
}
