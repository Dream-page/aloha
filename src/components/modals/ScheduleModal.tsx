import { FormEvent, useState } from 'react';
import { MapPin } from 'lucide-react';
import { useTrip } from '../../context/TripContext';
import { ScheduleCategory, ScheduleItem } from '../../types/trip';
import { PlaceSearchInput, SelectedPlaceResult } from '../map/PlaceSearchInput';
import { ModalSheet } from './ModalSheet';

interface ScheduleModalProps {
  initialDay: number;
  editingItem?: ScheduleItem;
  prefillFromClip?: {
    title: string;
    memo: string;
    clipId: string;
    category?: ScheduleCategory;
  };
  onClose: () => void;
}

const CATEGORIES: ScheduleCategory[] = [
  '관광',
  '맛집',
  '숙소',
  '이동',
  '쇼핑',
  '이벤트',
];

export function ScheduleModal({
  initialDay,
  editingItem,
  prefillFromClip,
  onClose,
}: ScheduleModalProps) {
  const { state, upsertScheduleItem, showToast } = useTrip();

  const [dayNum, setDayNum] = useState<number>(initialDay);
  const [time, setTime] = useState<string>(editingItem?.time || '14:00');
  const [category, setCategory] = useState<ScheduleCategory>(
    editingItem?.category || prefillFromClip?.category || '관광'
  );
  const [title, setTitle] = useState<string>(
    editingItem?.title || prefillFromClip?.title || ''
  );
  const [transport, setTransport] = useState<string>(
    editingItem?.transport || ''
  );
  const [memo, setMemo] = useState<string>(
    editingItem?.memo || prefillFromClip?.memo || ''
  );
  const [address, setAddress] = useState<string>(editingItem?.address || '');
  const [placeId, setPlaceId] = useState<string | undefined>(
    editingItem?.placeId
  );

  const selectedDayObj =
    state.days.find((d) => d.day === dayNum) || state.days[0];
  const fallbackLat =
    selectedDayObj.island === 'bigisland' ? 19.6392 : 21.2785;
  const fallbackLng =
    selectedDayObj.island === 'bigisland' ? -155.9969 : -157.8345;

  const [lat, setLat] = useState<number>(editingItem?.lat ?? fallbackLat);
  const [lng, setLng] = useState<number>(editingItem?.lng ?? fallbackLng);
  const [linkedClipIds, setLinkedClipIds] = useState<string[]>(
    editingItem?.linkedClipIds ||
      (prefillFromClip ? [prefillFromClip.clipId] : [])
  );

  const handlePlaceSelect = (place: SelectedPlaceResult) => {
    setTitle(place.title);
    setAddress(place.address);
    setLat(place.lat);
    setLng(place.lng);
    setPlaceId(place.placeId);
  };

  const toggleClipLink = (clipId: string) => {
    setLinkedClipIds((prev) =>
      prev.includes(clipId)
        ? prev.filter((id) => id !== clipId)
        : [...prev, clipId]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      showToast('장소 또는 일정 이름을 입력해 주세요');
      return;
    }

    upsertScheduleItem(
      dayNum,
      {
        id: editingItem?.id || `item-${Date.now()}`,
        time: time.trim() || '12:00',
        category,
        title: trimmedTitle,
        transport: transport.trim(),
        memo: memo.trim(),
        lat,
        lng,
        address: address.trim() || undefined,
        placeId,
        linkedClipIds,
      },
      editingItem ? initialDay : undefined
    );
    onClose();
  };

  return (
    <ModalSheet
      title={editingItem ? '일정 수정하기' : '새 일정 추가하기'}
      subtitle="장소명을 검색하거나 구글 지도 링크를 붙여넣으면 좌표가 자동 등록됩니다"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1.5">
            하와이 장소 검색 · 구글 지도 링크 붙여넣기
          </label>
          <PlaceSearchInput onPlaceSelect={handlePlaceSelect} />
        </div>

        <div className="pt-1 border-t border-[#F2F4F6]">
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            날짜 선택
          </label>
          <select
            value={dayNum}
            onChange={(e) => {
              const nextDay = Number(e.target.value);
              setDayNum(nextDay);
              if (!editingItem && !placeId) {
                const target = state.days.find((d) => d.day === nextDay);
                if (target) {
                  setLat(target.island === 'bigisland' ? 19.6392 : 21.2785);
                  setLng(target.island === 'bigisland' ? -155.9969 : -157.8345);
                }
              }
            }}
            className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 font-semibold outline-none"
          >
            {state.days.map((d) => (
              <option key={d.day} value={d.day}>
                Day {d.day} ({d.dateStr}) -{' '}
                {d.island === 'bigisland' ? '빅아일랜드' : '오아후'}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-xs font-bold text-[#4E5968] block mb-1">
              시간
            </label>
            <input
              type="text"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              placeholder="예: 14:00"
              className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 font-semibold tabular-nums outline-none focus:bg-white focus:ring-1 focus:ring-[#3182F6]"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-[#4E5968] block mb-1">
              카테고리
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ScheduleCategory)}
              className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 font-semibold outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            장소 · 일정 이름
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="예: 아일랜드 빈티지 커피"
            className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 font-bold outline-none focus:bg-white focus:ring-1 focus:ring-[#3182F6]"
          />
          <div className="flex items-center gap-1.5 text-[11px] text-[#8B95A1] mt-1 tabular-nums">
            <MapPin className="w-3 h-3 text-[#3182F6]" />
            <span>
              좌표: {lat.toFixed(4)}, {lng.toFixed(4)}
              {address ? ` · ${address}` : ''}
            </span>
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            이동 수단 · 소요시간
          </label>
          <input
            type="text"
            value={transport}
            onChange={(e) => setTransport(e.target.value)}
            placeholder="예: 렌터카 15분 / 도보 5분"
            className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 outline-none focus:bg-white focus:ring-1 focus:ring-[#3182F6]"
          />
        </div>

        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            상세 메모
          </label>
          <textarea
            rows={2}
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder="어머님과 함께 참고할 팁이나 예약 정보를 적어주세요"
            className="w-full bg-[#F2F4F6] rounded-xl px-3.5 py-2.5 outline-none focus:bg-white focus:ring-1 focus:ring-[#3182F6]"
          />
        </div>

        {state.blogClips.length > 0 && (
          <div>
            <label className="text-xs font-bold text-[#4E5968] block mb-1.5">
              블로그 스크랩 연결 (선택)
            </label>
            <div className="max-h-28 overflow-y-auto space-y-1 bg-[#F7F9FB] rounded-xl p-2.5">
              {state.blogClips.map((clip) => (
                <label
                  key={clip.id}
                  className="flex items-center gap-2 text-xs text-[#191F28] cursor-pointer py-1"
                >
                  <input
                    type="checkbox"
                    checked={linkedClipIds.includes(clip.id)}
                    onChange={() => toggleClipLink(clip.id)}
                    className="accent-[#3182F6]"
                  />
                  <span className="truncate font-medium">{clip.title}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <button
          type="submit"
          className="w-full min-h-[46px] bg-[#3182F6] hover:bg-[#1B64DA] text-white font-bold py-3 rounded-2xl transition-colors"
        >
          {editingItem ? '수정 완료' : '일정에 추가하기'}
        </button>
      </form>
    </ModalSheet>
  );
}
