import { Loader2, Share2 } from 'lucide-react';
import { useTrip } from '../../context/TripContext';
import { MainTab } from '../../types/trip';

interface TopHeaderProps {
  onOpenShareBackup: () => void;
}

const NAV_ITEMS: { id: MainTab; label: string }[] = [
  { id: 'itinerary', label: '일정 · 지도' },
  { id: 'bookings', label: '항공 · 숙소 · 렌트' },
  { id: 'budget', label: '가계부' },
  { id: 'research', label: '스크랩 · 준비물' },
];

export function TopHeader({ onOpenShareBackup }: TopHeaderProps) {
  const { state, activeTab, setActiveTab, syncStatus, isSavingCloud } =
    useTrip();

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E5E8EB]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3 md:gap-6">
        <button
          type="button"
          onClick={() => setActiveTab('itinerary')}
          className="text-base sm:text-lg font-extrabold tracking-tight text-[#191F28] whitespace-nowrap shrink-0 truncate max-w-[175px] sm:max-w-[240px] text-left"
        >
          {state.tripTitle}
        </button>

        <nav
          aria-label="주요 메뉴"
          className="hidden md:flex items-center gap-6 h-full"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative h-full px-1 text-sm whitespace-nowrap shrink-0 transition-colors flex items-center ${
                  isActive
                    ? 'font-bold text-[#3182F6]'
                    : 'font-semibold text-[#4E5968] hover:text-[#191F28]'
                }`}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#3182F6] rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenShareBackup}
            className="min-h-[38px] inline-flex items-center gap-1.5 bg-[#F2F4F6] hover:bg-[#E5E8EB] text-[#191F28] font-bold text-xs px-2.5 sm:px-3 py-1.5 rounded-xl transition-colors whitespace-nowrap"
            title="클라우드 실시간 동기화 상태"
          >
            {isSavingCloud || syncStatus === 'connecting' ? (
              <Loader2 className="w-3.5 h-3.5 text-[#3182F6] animate-spin shrink-0" />
            ) : (
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  syncStatus === 'connected' ? 'bg-[#00B894]' : 'bg-[#F04452]'
                }`}
              />
            )}
            <span className="hidden sm:inline">
              {isSavingCloud
                ? '저장 중'
                : syncStatus === 'connected'
                  ? '실시간 동기화'
                  : syncStatus === 'connecting'
                    ? '연결 중'
                    : '동기화 오류'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenShareBackup}
            className="shrink-0 min-h-[38px] inline-flex items-center gap-1.5 bg-[#3182F6] hover:bg-[#1B64DA] active:scale-[0.98] text-white font-bold text-xs sm:text-sm px-3.5 sm:px-4 py-2 rounded-xl transition-all whitespace-nowrap"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span>공유 · 백업</span>
          </button>
        </div>
      </div>
    </header>
  );
}
