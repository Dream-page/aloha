import { Bookmark, MapPin, Plane, Wallet } from 'lucide-react';
import { useTrip } from '../../context/TripContext';
import { MainTab } from '../../types/trip';

const MOBILE_TABS: {
  id: MainTab;
  label: string;
  Icon: typeof MapPin;
}[] = [
  { id: 'itinerary', label: '일정·지도', Icon: MapPin },
  { id: 'bookings', label: '예약관리', Icon: Plane },
  { id: 'budget', label: '가계부', Icon: Wallet },
  { id: 'research', label: '스크랩·메모', Icon: Bookmark },
];

export function MobileBottomNav() {
  const { activeTab, setActiveTab } = useTrip();

  return (
    <nav
      aria-label="모바일 하단 탭"
      className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white/95 backdrop-blur-md border-t border-[#E5E8EB] pb-safe"
    >
      <div className="grid grid-cols-4 h-16 items-center">
        {MOBILE_TABS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
                isActive ? 'text-[#3182F6]' : 'text-[#8B95A1] hover:text-[#4E5968]'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={isActive ? 2.4 : 1.9} />
              <span
                className={`text-[11px] leading-none whitespace-nowrap ${
                  isActive ? 'font-bold' : 'font-medium'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
