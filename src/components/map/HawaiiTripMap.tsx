import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AdvancedMarker,
  APILoadingStatus,
  InfoWindow,
  Map as GoogleMap,
  useApiIsLoaded,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import { Compass, ExternalLink, MapPin } from 'lucide-react';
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
  center: { lat: 20.45, lng: -156.85 },
  zoom: 7,
};

function RoutePolylineLayer({
  stops,
  color,
  visible,
}: {
  stops: MapStop[];
  color: string;
  visible: boolean;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || !visible || stops.length < 2) return;

    const path = stops.map((s) => ({ lat: s.item.lat, lng: s.item.lng }));
    const polyline = new google.maps.Polyline({
      path,
      geodesic: true,
      strokeColor: color,
      strokeOpacity: 0,
      strokeWeight: 3,
      icons: [
        {
          icon: {
            path: 'M 0,-1 0,1',
            strokeOpacity: 0.85,
            strokeWeight: 3,
            scale: 3,
          },
          offset: '0',
          repeat: '12px',
        },
      ],
      map,
    });

    return () => {
      polyline.setMap(null);
    };
  }, [map, stops, color, visible]);

  return null;
}

function MapViewportController({
  stops,
  selectedDay,
  focusedItemId,
  regionOverride,
}: {
  stops: MapStop[];
  selectedDay: number | 'all';
  focusedItemId: string | null;
  regionOverride: { key: number; target: 'all' | 'bigisland' | 'oahu' } | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map) return;

    if (focusedItemId) {
      const target = stops.find((s) => s.item.id === focusedItemId);
      if (target) {
        map.panTo({ lat: target.item.lat, lng: target.item.lng });
        map.setZoom(14);
        return;
      }
    }

    if (stops.length === 0) return;

    const bounds = new google.maps.LatLngBounds();
    stops.forEach((s) => bounds.extend({ lat: s.item.lat, lng: s.item.lng }));
    map.fitBounds(bounds, { top: 44, right: 44, bottom: 44, left: 44 });

    const listener = google.maps.event.addListenerOnce(map, 'idle', () => {
      const currentZoom = map.getZoom();
      if (currentZoom !== undefined && selectedDay !== 'all' && currentZoom > 14) {
        map.setZoom(13);
      } else if (currentZoom !== undefined && selectedDay === 'all' && currentZoom > 9) {
        map.setZoom(8);
      }
    });

    return () => {
      google.maps.event.removeListener(listener);
    };
  }, [map, stops, selectedDay, focusedItemId]);

  useEffect(() => {
    if (!map || !regionOverride) return;
    if (regionOverride.target === 'bigisland') {
      map.panTo({ lat: 19.62, lng: -155.62 });
      map.setZoom(9);
    } else if (regionOverride.target === 'oahu') {
      map.panTo({ lat: 21.36, lng: -157.84 });
      map.setZoom(11);
    } else {
      map.panTo(HAWAII_OVERVIEW.center);
      map.setZoom(HAWAII_OVERVIEW.zoom);
    }
  }, [map, regionOverride]);

  return null;
}

function StopMarker({
  stop,
  isFocused,
  label,
  pinBg,
  linkedCost,
  onSelect,
  onClose,
}: {
  stop: MapStop;
  isFocused: boolean;
  label: string;
  pinBg: string;
  linkedCost: string | null;
  onSelect: () => void;
  onClose: () => void;
}) {
  const [marker, setMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const markerRef = useCallback(
    (el: google.maps.marker.AdvancedMarkerElement | null) => {
      setMarker(el);
    },
    []
  );

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: stop.item.lat, lng: stop.item.lng }}
        zIndex={isFocused ? 50 : stop.orderInDay}
        onClick={onSelect}
        title={stop.item.title}
      >
        <div
          className="flex items-center justify-center rounded-full text-white font-bold border-2 border-white shadow-md transition-transform"
          style={{
            width: isFocused ? 34 : 28,
            height: isFocused ? 34 : 28,
            fontSize: label.startsWith('D') ? 10 : 12,
            backgroundColor: pinBg,
            transform: isFocused ? 'scale(1.12)' : 'scale(1)',
          }}
        >
          {label}
        </div>
      </AdvancedMarker>

      {isFocused && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={250}
          onCloseClick={onClose}
        >
          <div className="p-0.5 space-y-1.5 text-[#191F28]">
            <div
              className="text-[11px] font-bold"
              style={{
                color: stop.island === 'bigisland' ? '#3182F6' : '#00B894',
              }}
            >
              Day {stop.day} · {stop.dateStr} · {stop.item.time}
            </div>
            <div className="text-sm font-extrabold leading-snug">
              {stop.item.title}
            </div>
            {stop.item.memo && (
              <p className="text-xs text-[#4E5968] leading-relaxed">
                {stop.item.memo}
              </p>
            )}
            {linkedCost && (
              <div className="text-xs font-bold text-[#3182F6]">
                연결 비용: {linkedCost}
              </div>
            )}
            <a
              href={getGoogleMapsDirectionsUrl(
                stop.item.lat,
                stop.item.lng,
                stop.item.title
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#3182F6] hover:underline pt-0.5"
            >
              <span>Google 지도 길찾기</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function HawaiiTripMap({ tall = false }: { tall?: boolean }) {
  const {
    state,
    selectedDay,
    focusedItemId,
    setFocusedItemId,
  } = useTrip();

  const isLoaded = useApiIsLoaded();
  const loadingStatus = useApiLoadingStatus();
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

  const mapHeightClass = tall
    ? 'h-[420px] sm:h-[480px] lg:h-[520px]'
    : 'h-[280px] sm:h-[340px] lg:h-[520px]';

  const hasKey = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY);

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
        {!hasKey ? (
          <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
            <MapPin className="w-8 h-8 text-[#8B95A1] mb-2" />
            <p className="text-sm font-bold text-[#191F28]">
              Google Maps API 키가 설정되지 않았습니다
            </p>
            <p className="text-xs text-[#4E5968] mt-1">
              우측 상단 설정에서 Google Maps를 활성화해 주세요.
            </p>
          </div>
        ) : loadingStatus === APILoadingStatus.FAILED ||
          loadingStatus === APILoadingStatus.AUTH_FAILURE ? (
          <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
            <MapPin className="w-8 h-8 text-[#F04452] mb-2" />
            <p className="text-sm font-bold text-[#191F28]">
              지도를 불러오는 중 오류가 발생했습니다
            </p>
            <p className="text-xs text-[#4E5968] mt-1">
              네트워크 연결 또는 API 키 할당량을 확인해 주세요.
            </p>
          </div>
        ) : (
          <GoogleMap
            mapId="DEMO_MAP_ID"
            defaultCenter={HAWAII_OVERVIEW.center}
            defaultZoom={HAWAII_OVERVIEW.zoom}
            gestureHandling="greedy"
            disableDefaultUI={false}
            mapTypeControl={false}
            streetViewControl={false}
            fullscreenControl={false}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
            onClick={() => setFocusedItemId(null)}
          >
            {isLoaded && (
              <>
                <MapViewportController
                  stops={visibleStops}
                  selectedDay={selectedDay}
                  focusedItemId={focusedItemId}
                  regionOverride={regionOverride}
                />

                <RoutePolylineLayer
                  stops={visibleStops}
                  color={
                    selectedDayObj?.island === 'oahu' ? '#00B894' : '#3182F6'
                  }
                  visible={selectedDay !== 'all'}
                />

                {visibleStops.map((stop) => {
                  const isFocused = focusedItemId === stop.item.id;
                  const pinBg =
                    stop.island === 'bigisland' ? '#3182F6' : '#00B894';
                  const label =
                    selectedDay === 'all'
                      ? `D${stop.day}`
                      : String(stop.orderInDay);

                  return (
                    <StopMarker
                      key={stop.item.id}
                      stop={stop}
                      isFocused={isFocused}
                      label={label}
                      pinBg={pinBg}
                      linkedCost={linkedCostForStop(stop.item.id)}
                      onSelect={() => setFocusedItemId(stop.item.id)}
                      onClose={() => setFocusedItemId(null)}
                    />
                  );
                })}
              </>
            )}
          </GoogleMap>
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
