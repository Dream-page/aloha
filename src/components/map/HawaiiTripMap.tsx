import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Compass, ExternalLink, X } from 'lucide-react';
import { useTrip } from '../../context/TripContext';
import { IslandType, ScheduleItem } from '../../types/trip';
import {
  formatKRW,
  getGoogleMapsDirectionsUrl,
  toKRW,
} from '../../utils/format';

interface MapStop {
  day: number;
  dateStr: string;
  island: IslandType;
  orderInDay: number;
  item: ScheduleItem;
}

const HAWAII_OVERVIEW = {
  center: [20.45, -156.85] as [number, number],
  zoom: 7,
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function HawaiiTripMap({ tall = false }: { tall?: boolean }) {
  const { state, selectedDay, focusedItemId, setFocusedItemId } = useTrip();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const [regionOverride, setRegionOverride] = useState<{
    key: number;
    target: 'all' | 'bigisland' | 'oahu';
  } | null>(null);

  const visibleStops = useMemo<MapStop[]>(() => {
    const targetDays =
      selectedDay === 'all'
        ? state.days
        : state.days.filter((d) => d.day === selectedDay);

    const list: MapStop[] = [];
    targetDays.forEach((d) => {
      d.items.forEach((item, idx) => {
        if (Number.isFinite(item.lat) && Number.isFinite(item.lng)) {
          list.push({
            day: d.day,
            dateStr: d.dateStr,
            island: d.island,
            orderInDay: idx + 1,
            item,
          });
        }
      });
    });
    return list;
  }, [state.days, selectedDay]);

  const focusedStop = useMemo(
    () => visibleStops.find((s) => s.item.id === focusedItemId) || null,
    [visibleStops, focusedItemId]
  );

  const linkedCostForStop = useCallback(
    (itemId: string) => {
      const matched = state.expenses.filter((e) => e.linkedItemId === itemId);
      if (matched.length === 0) return null;
      const sumKRW = matched.reduce(
        (acc, cur) => acc + toKRW(cur.amount, cur.currency, state.exchangeRate),
        0
      );
      return formatKRW(sumKRW);
    },
    [state.expenses, state.exchangeRate]
  );

  const selectedDayObj =
    selectedDay === 'all'
      ? null
      : state.days.find((d) => d.day === selectedDay) || null;

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: HAWAII_OVERVIEW.center,
      zoom: HAWAII_OVERVIEW.zoom,
      zoomControl: true,
      attributionControl: true,
    });

    const osmLayer = L.tileLayer(
      'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }
    ).addTo(map);

    let switchedToFallback = false;
    osmLayer.on('tileerror', () => {
      if (switchedToFallback || !mapRef.current) return;
      switchedToFallback = true;
      map.removeLayer(osmLayer);
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: '&copy; Esri, OpenStreetMap contributors',
          maxZoom: 19,
        }
      ).addTo(map);
    });

    const group = L.layerGroup().addTo(map);

    map.on('click', () => {
      setFocusedItemId(null);
    });

    mapRef.current = map;
    layerGroupRef.current = group;

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [setFocusedItemId]);

  // Render markers and route polyline
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;

    group.clearLayers();

    if (selectedDay !== 'all' && visibleStops.length >= 2) {
      const routeColor =
        selectedDayObj?.island === 'oahu' ? '#00B894' : '#3182F6';
      L.polyline(
        visibleStops.map((s) => [s.item.lat, s.item.lng] as [number, number]),
        {
          color: routeColor,
          weight: 3,
          opacity: 0.85,
          dashArray: '6, 8',
        }
      ).addTo(group);
    }

    visibleStops.forEach((stop) => {
      const isFocused = focusedItemId === stop.item.id;
      const pinBg = stop.island === 'bigisland' ? '#3182F6' : '#00B894';
      const label =
        selectedDay === 'all' ? `D${stop.day}` : String(stop.orderInDay);
      const size = isFocused ? 34 : 28;
      const fontSize = label.startsWith('D') ? 10 : 12;

      const icon = L.divIcon({
        className: 'custom-hawaii-pin',
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
        html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${pinBg};color:#fff;font-weight:800;font-size:${fontSize}px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 3px 10px rgba(25,31,40,0.28);transform:${
          isFocused ? 'scale(1.12)' : 'scale(1)'
        };transition:transform 0.15s ease;">${escapeHtml(label)}</div>`,
      });

      const marker = L.marker([stop.item.lat, stop.item.lng], {
        icon,
        title: stop.item.title,
        zIndexOffset: isFocused ? 500 : stop.orderInDay,
      });

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        setFocusedItemId(stop.item.id);
      });

      marker.addTo(group);
    });
  }, [visibleStops, selectedDay, selectedDayObj, focusedItemId, setFocusedItemId]);

  // Fit bounds or focus selected stop
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (focusedItemId) {
      const target = visibleStops.find((s) => s.item.id === focusedItemId);
      if (target) {
        map.flyTo([target.item.lat, target.item.lng], 14, { duration: 0.45 });
        return;
      }
    }

    if (visibleStops.length === 0) return;

    const bounds = L.latLngBounds(
      visibleStops.map((s) => [s.item.lat, s.item.lng] as [number, number])
    );
    map.fitBounds(bounds, {
      padding: [38, 38],
      maxZoom: selectedDay === 'all' ? 8 : 13,
      animate: true,
    });
  }, [visibleStops, selectedDay, focusedItemId]);

  // Handle region quick buttons
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !regionOverride) return;
    if (regionOverride.target === 'bigisland') {
      map.flyTo([19.62, -155.62], 9, { duration: 0.45 });
    } else if (regionOverride.target === 'oahu') {
      map.flyTo([21.36, -157.84], 11, { duration: 0.45 });
    } else {
      map.flyTo(HAWAII_OVERVIEW.center, HAWAII_OVERVIEW.zoom, { duration: 0.45 });
    }
  }, [regionOverride]);

  const mapHeightClass = tall
    ? 'h-[420px] sm:h-[480px] lg:h-[520px]'
    : 'h-[280px] sm:h-[340px] lg:h-[520px]';

  const focusedLinkedCost = focusedStop
    ? linkedCostForStop(focusedStop.item.id)
    : null;

  return (
    <div className="bg-white rounded-2xl border border-[#E5E8EB] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-[#191F28] flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-[#3182F6] shrink-0" />
            <span>동선 지도</span>
          </h2>
          <p className="text-xs text-[#8B95A1] truncate mt-0.5">
            {selectedDayObj
              ? `Day ${selectedDayObj.day} · ${selectedDayObj.dateStr} (${
                  selectedDayObj.island === 'bigisland' ? '빅아일랜드' : '오아후'
                })`
              : '전체 코스 · 빅아일랜드(블루) · 오아후(그린)'}
          </p>
        </div>

        <div className="flex items-center gap-1 bg-[#F2F4F6] p-1 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setFocusedItemId(null);
              setRegionOverride({ key: Date.now(), target: 'all' });
            }}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#4E5968] hover:bg-white hover:text-[#191F28] transition-colors whitespace-nowrap"
          >
            전체
          </button>
          <button
            type="button"
            onClick={() => {
              setFocusedItemId(null);
              setRegionOverride({ key: Date.now(), target: 'bigisland' });
            }}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#1B64DA] hover:bg-white transition-colors whitespace-nowrap"
          >
            빅아일랜드
          </button>
          <button
            type="button"
            onClick={() => {
              setFocusedItemId(null);
              setRegionOverride({ key: Date.now(), target: 'oahu' });
            }}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#00B894] hover:bg-white transition-colors whitespace-nowrap"
          >
            오아후
          </button>
        </div>
      </div>

      <div
        className={`w-full ${mapHeightClass} rounded-xl overflow-hidden border border-[#E5E8EB] bg-[#F2F4F6] relative`}
      >
        <div ref={containerRef} className="w-full h-full" />

        {focusedStop && (
          <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:w-80 z-[400] bg-white/98 backdrop-blur-sm rounded-2xl border border-[#E5E8EB] shadow-lg p-3.5 space-y-1.5 text-[#191F28]">
            <div className="flex items-start justify-between gap-2">
              <div
                className="text-[11px] font-bold"
                style={{
                  color:
                    focusedStop.island === 'bigisland' ? '#3182F6' : '#00B894',
                }}
              >
                Day {focusedStop.day} · {focusedStop.dateStr} ·{' '}
                {focusedStop.item.time}
              </div>
              <button
                type="button"
                onClick={() => setFocusedItemId(null)}
                className="p-0.5 text-[#8B95A1] hover:text-[#191F28] rounded"
                aria-label="장소 정보 닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-sm font-extrabold leading-snug">
              {focusedStop.item.title}
            </div>

            {focusedStop.item.memo && (
              <p className="text-xs text-[#4E5968] leading-relaxed line-clamp-2">
                {focusedStop.item.memo}
              </p>
            )}

            {focusedLinkedCost && (
              <div className="text-xs font-bold text-[#3182F6]">
                연결 비용: {focusedLinkedCost}
              </div>
            )}

            <a
              href={getGoogleMapsDirectionsUrl(
                focusedStop.item.lat,
                focusedStop.item.lng,
                focusedStop.item.title
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#3182F6] hover:underline pt-0.5"
            >
              <span>Google 지도 길찾기</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-[11px] text-[#8B95A1] mt-2 px-0.5">
        <span>핀이나 일정 카드를 누르면 위치와 길찾기를 볼 수 있어요</span>
        <span className="tabular-nums font-medium text-[#4E5968]">
          표시 핀 {visibleStops.length}곳
        </span>
      </div>
    </div>
  );
}
