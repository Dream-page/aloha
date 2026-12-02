import { useCallback, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { Loader2, MapPin, Search, X } from 'lucide-react';
import { useAutocompleteSuggestions } from '../../hooks/useAutocompleteSuggestions';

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
  placeholder = '하와이 장소·맛집 검색 (예: Kona Inn, Leonard’s Bakery)',
}: PlaceSearchInputProps) {
  const placesLib = useMapsLibrary('places');
  const [query, setQuery] = useState('');
  const [fetchingDetail, setFetchingDetail] = useState(false);
  const { suggestions, isLoading, error, resetSession } =
    useAutocompleteSuggestions(query);

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      setFetchingDetail(true);
      try {
        const place = suggestion.placePrediction.toPlace();
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location', 'id'],
        });

        const lat = place.location?.lat();
        const lng = place.location?.lng();

        if (typeof lat === 'number' && typeof lng === 'number') {
          onPlaceSelect({
            title:
              place.displayName ||
              suggestion.placePrediction.mainText?.text ||
              suggestion.placePrediction.text.text,
            address: place.formattedAddress || '',
            lat,
            lng,
            placeId: place.id,
          });
          setQuery('');
          resetSession();
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err ?? '');
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('429')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      } finally {
        setFetchingDetail(false);
      }
    },
    [placesLib, onPlaceSelect, resetSession]
  );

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
        {(isLoading || fetchingDetail) && (
          <Loader2 className="w-4 h-4 text-[#3182F6] animate-spin absolute right-3.5" />
        )}
        {!isLoading && !fetchingDetail && query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              resetSession();
            }}
            className="absolute right-2 p-1.5 text-[#8B95A1] hover:text-[#191F28] rounded-lg"
            aria-label="검색어 지우기"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {error && (
        <p className="text-xs text-[#F04452] mt-1.5 px-1">{error}</p>
      )}

      {suggestions.length > 0 && (
        <ul className="mt-1.5 bg-white border border-[#E5E8EB] rounded-2xl shadow-lg max-h-56 overflow-y-auto divide-y divide-[#F2F4F6] z-30">
          {suggestions.map((suggestion, index) => {
            const pred = suggestion.placePrediction;
            if (!pred) return null;
            return (
              <li key={pred.placeId || index}>
                <button
                  type="button"
                  onClick={() => void handleSelectSuggestion(suggestion)}
                  className="w-full min-h-[44px] text-left px-3.5 py-2.5 hover:bg-[#E8F3FF]/60 transition-colors flex items-start gap-2.5"
                >
                  <MapPin className="w-4 h-4 text-[#3182F6] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#191F28] truncate">
                      {pred.mainText?.text || pred.text.text}
                    </div>
                    {pred.secondaryText?.text && (
                      <div className="text-xs text-[#4E5968] truncate mt-0.5">
                        {pred.secondaryText.text}
                      </div>
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
