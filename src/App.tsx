import { useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { CheckCircle2 } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { SummaryStrip } from './components/layout/SummaryStrip';
import { TopHeader } from './components/layout/TopHeader';
import {
  CarModal,
  FlightModal,
  HotelModal,
  ShareBackupModal,
  TitleModal,
} from './components/modals/BookingAndShareModals';
import { ExpenseModal } from './components/modals/ExpenseModal';
import { BlogClipModal, MemoModal } from './components/modals/ResearchModals';
import { ScheduleModal } from './components/modals/ScheduleModal';
import { BookingsView } from './components/views/BookingsView';
import { BudgetView } from './components/views/BudgetView';
import { ItineraryView } from './components/views/ItineraryView';
import { ResearchChecklistView } from './components/views/ResearchChecklistView';
import { TripProvider, useTrip } from './context/TripContext';
import {
  BlogClip,
  ExpenseItem,
  FlightInfo,
  HotelInfo,
  MemoItem,
  ScheduleCategory,
  ScheduleItem,
} from './types/trip';

type ActiveModal =
  | { type: 'none' }
  | { type: 'title' }
  | { type: 'car' }
  | { type: 'hotel'; hotel: HotelInfo }
  | { type: 'flight'; flight?: FlightInfo }
  | { type: 'shareBackup' }
  | {
      type: 'schedule';
      day: number;
      item?: ScheduleItem;
      prefillFromClip?: {
        title: string;
        memo: string;
        clipId: string;
        category?: ScheduleCategory;
      };
    }
  | {
      type: 'expense';
      expense?: ExpenseItem;
      prelinkedDay?: number;
      prelinkedItemId?: string;
      prelinkedHotelId?: string;
      prelinkedTitle?: string;
    }
  | { type: 'clip'; clip?: BlogClip }
  | { type: 'memo'; memo?: MemoItem };

function TripPlannerShell() {
  const { activeTab, toastMessage } = useTrip();
  const [modal, setModal] = useState<ActiveModal>({ type: 'none' });

  const closeModal = () => setModal({ type: 'none' });

  const handleConvertClipToSchedule = (clip: BlogClip) => {
    const defaultDay = clip.region === 'oahu' ? 5 : 1;
    const validCat: ScheduleCategory =
      clip.category === '팁' ? '관광' : clip.category;
    setModal({
      type: 'schedule',
      day: defaultDay,
      prefillFromClip: {
        title: clip.title,
        memo: clip.notes,
        clipId: clip.id,
        category: validCat,
      },
    });
  };

  return (
    <div className="min-h-screen bg-[#F2F4F6] text-[#191F28] pb-24 md:pb-12">
      <TopHeader
        onOpenShareBackup={() => setModal({ type: 'shareBackup' })}
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 sm:pt-5 space-y-5">
        <SummaryStrip onEditTitle={() => setModal({ type: 'title' })} />

        {activeTab === 'itinerary' && (
          <ItineraryView
            onOpenScheduleModal={(day, item) =>
              setModal({ type: 'schedule', day, item })
            }
            onOpenExpenseForItem={(day, item) =>
              setModal({
                type: 'expense',
                prelinkedDay: day,
                prelinkedItemId: item.id,
                prelinkedTitle: item.title,
              })
            }
          />
        )}

        {activeTab === 'bookings' && (
          <BookingsView
            onOpenCarModal={() => setModal({ type: 'car' })}
            onOpenHotelModal={(hotel) => setModal({ type: 'hotel', hotel })}
            onOpenFlightModal={(flight) => setModal({ type: 'flight', flight })}
            onOpenExpenseForHotel={(hotel, existingExpense) =>
              setModal({
                type: 'expense',
                expense: existingExpense,
                prelinkedHotelId: hotel.id,
                prelinkedTitle: `${hotel.name} (${hotel.nights})`,
              })
            }
          />
        )}

        {activeTab === 'budget' && (
          <BudgetView
            onOpenExpenseModal={(expense) =>
              setModal({ type: 'expense', expense })
            }
          />
        )}

        {activeTab === 'research' && (
          <ResearchChecklistView
            onOpenClipModal={(clip) => setModal({ type: 'clip', clip })}
            onOpenMemoModal={(memo) => setModal({ type: 'memo', memo })}
            onConvertClipToSchedule={handleConvertClipToSchedule}
          />
        )}
      </main>

      <MobileBottomNav />

      {modal.type === 'title' && <TitleModal onClose={closeModal} />}
      {modal.type === 'car' && <CarModal onClose={closeModal} />}
      {modal.type === 'hotel' && (
        <HotelModal hotel={modal.hotel} onClose={closeModal} />
      )}
      {modal.type === 'flight' && (
        <FlightModal editingFlight={modal.flight} onClose={closeModal} />
      )}
      {modal.type === 'shareBackup' && (
        <ShareBackupModal onClose={closeModal} />
      )}
      {modal.type === 'schedule' && (
        <ScheduleModal
          initialDay={modal.day}
          editingItem={modal.item}
          prefillFromClip={modal.prefillFromClip}
          onClose={closeModal}
        />
      )}
      {modal.type === 'expense' && (
        <ExpenseModal
          editingExpense={modal.expense}
          prelinkedDay={modal.prelinkedDay}
          prelinkedItemId={modal.prelinkedItemId}
          prelinkedHotelId={modal.prelinkedHotelId}
          prelinkedTitle={modal.prelinkedTitle}
          onClose={closeModal}
        />
      )}
      {modal.type === 'clip' && (
        <BlogClipModal editingClip={modal.clip} onClose={closeModal} />
      )}
      {modal.type === 'memo' && (
        <MemoModal editingMemo={modal.memo} onClose={closeModal} />
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 bg-[#191F28]/95 text-white text-xs sm:text-sm font-semibold px-4 py-3 rounded-2xl shadow-xl whitespace-nowrap"
        >
          <CheckCircle2 className="w-4 h-4 text-[#00B894] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  return (
    <ErrorBoundary>
      <APIProvider
        apiKey={mapsApiKey}
        language="ko"
        region="US"
        libraries={['places', 'marker']}
      >
        <TripProvider>
          {quotaExceeded && (
            <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
              <span>
                Google Maps Platform quota reached. If you are the app owner, visit{' '}
                <a
                  href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-semibold text-amber-950 hover:text-amber-800"
                >
                  maps developer site
                </a>{' '}
                for instructions to update your account.
              </span>
            </div>
          )}
          <TripPlannerShell />
        </TripProvider>
      </APIProvider>
    </ErrorBoundary>
  );
}
