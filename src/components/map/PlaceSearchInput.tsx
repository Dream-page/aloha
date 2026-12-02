import { useState } from 'react';
import { Link2, Loader2, MapPin, Search, X } from 'lucide-react';
import {
  FreePlaceSuggestion,
  parseMapUrlOrCoords,
  useFreePlaceSearch,
} from '../../hooks/useAutocompleteSuggestions';

export interface SelectedPlaceResult {
  title: string;
  address: string;
  lat: number;
  lng: number;
  placeId?: string;
}

interface PlaceSearchInputProps {
  onPlaceSelect: (place: SelectedPlaceResult) => void;
  placeholder?: string;
}

export function PlaceSearchInput({
  onPlaceSelect,
  placeholder = '장소명 검색 또는 구글 지도 URL 붙여넣기',
}: PlaceSearchInputProps) {
  const [query, setQuery] = useState('');
  const { suggestions, isLoading, error, clearSuggestions } =
    useFreePlaceSearch(query);

  const parsedLink = parseMapUrlOrCoords(query);

  const handleSelectSuggestion = (item: FreePlaceSuggestion) => {
    onPlaceSelect({
      title: item.title,
      address: item.address,
      lat: item.lat,
      lng: item.lng,
      placeId: `osm-${item.id}`,
    });
    setQuery('');
    clearSuggestions();
  };

  const handleApplyParsedLink = () => {
    if (!parsedLink) return;
    onPlaceSelect({
      title: parsedLink.title || '선택한 위치',
      address: `${parsedLink.lat.toFixed(4)}, ${parsedLink.lng.toFixed(4)}`,
      lat: parsedLink.lat,
      lng: parsedLink.lng,
    });
    setQuery('');
    clearSuggestions();
  };

  return (
    <div className="relative">
      <div className="relative flex items-center">
        <Search className="w-4 h-4 text-[#8B95A1] absolute left-3.5 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="w-full min-h-[44px] bg-[#F2F4F6] text-sm font-medium text-[#191F28] placeholder-[#8B95A1] rounded-xl pl-10 pr-10 py-2.5 border border-transparent focus:border-[#3182F6] focus:bg-white outline-none transition-colors"
        />
        {isLoading && (
          <Loader2 className="w-4 h-4 text-[#3182F6] animate-spin absolute right-3.5" />
        )}
        {!isLoading && query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              clearSuggestions();
            }}
            className="absolute right-2 p-1.5 text-[#8B95A1] hover:text-[#191F28] rounded-lg"
            aria-label="검색어 지우기"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {parsedLink && (
        <button
          type="button"
          onClick={handleApplyParsedLink}
          className="mt-2 w-full min-h-[44px] bg-[#E8F3FF] hover:bg-[#3182F6] text-[#1B64DA] hover:text-white rounded-xl px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Link2 className="w-4 h-4 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-extrabold truncate">
                {parsedLink.title
                  ? `구글 지도 좌표 적용: ${parsedLink.title}`
                  : '링크에서 좌표 추출 완료'}
              </div>
              <div className="text-[11px] opacity-85 tabular-nums">
                {parsedLink.lat.toFixed(5)}, {parsedLink.lng.toFixed(5)}
              </div>
            </div>
          </div>
          <span className="text-xs font-bold shrink-0">바로 적용</span>
        </button>
      )}

      {error && (
        <p className="text-xs text-[#F04452] mt-1.5 px-1">{error}</p>
      )}

      {suggestions.length > 0 && (
        <ul className="mt-1.5 bg-white border border-[#E5E8EB] rounded-2xl shadow-lg max-h-56 overflow-y-auto divide-y divide-[#F2F4F6] z-30">
          {suggestions.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => handleSelectSuggestion(item)}
                className="w-full min-h-[44px] text-left px-3.5 py-2.5 hover:bg-[#E8F3FF]/60 transition-colors flex items-start gap-2.5"
              >
                <MapPin className="w-4 h-4 text-[#3182F6] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#191F28] truncate">
                    {item.title}
                  </div>
                  <div className="text-xs text-[#4E5968] truncate mt-0.5">
                    {item.address}
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
