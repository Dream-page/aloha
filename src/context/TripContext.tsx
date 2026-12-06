import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { INITIAL_TRIP_DATA } from '../data/initialTripData';
import {
  DEFAULT_INVITE_CODE,
  OperationType,
  SHARED_TRIP_ID,
  db,
  handleFirestoreError,
  stripUndefinedDeep,
} from '../lib/firebase';
import {
  BlogClip,
  ChecklistItem,
  ExpenseItem,
  FlightInfo,
  HotelInfo,
  MainTab,
  MemoItem,
  RentalCarInfo,
  ScheduleItem,
  TripState,
} from '../types/trip';

const STORAGE_KEY = 'hawaii_mom_trip_planner_v1';
const DEVICE_ID_KEY = 'hawaii_mom_device_id_v1';

export type CloudSyncStatus = 'connecting' | 'connected' | 'error';

interface TripContextValue {
  state: TripState;
  activeTab: MainTab;
  setActiveTab: (tab: MainTab) => void;
  selectedDay: number | 'all';
  setSelectedDay: (day: number | 'all') => void;
  focusedItemId: string | null;
  setFocusedItemId: (id: string | null) => void;
  quickEditMode: boolean;
  setQuickEditMode: (val: boolean) => void;
  lastSavedAt: string;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Cloud sync status
  syncStatus: CloudSyncStatus;
  isSavingCloud: boolean;

  // Trip actions
  updateTripTitle: (title: string) => void;
  updateExchangeRate: (rate: number) => void;
  updateRentalCar: (car: RentalCarInfo) => void;
  updateHotel: (hotel: HotelInfo) => void;
  upsertFlight: (flight: FlightInfo) => void;
  deleteFlight: (id: string) => void;

  // Schedule actions
  upsertScheduleItem: (dayNum: number, item: ScheduleItem, originalDayNum?: number) => void;
  deleteScheduleItem: (dayNum: number, itemId: string) => void;
  moveScheduleItem: (dayNum: number, itemId: string, direction: 'up' | 'down') => void;
  updateScheduleMemoInline: (dayNum: number, itemId: string, memo: string) => void;
  linkClipToScheduleItem: (dayNum: number, itemId: string, clipId: string) => void;
  unlinkClipFromScheduleItem: (dayNum: number, itemId: string, clipId: string) => void;

  // Expense actions
  upsertExpense: (expense: ExpenseItem) => void;
  deleteExpense: (id: string) => void;
  cycleExpenseStatus: (id: string) => void;

  // Blog clip actions
  upsertBlogClip: (clip: BlogClip) => void;
  deleteBlogClip: (id: string) => void;

  // Checklist & Memo actions
  addChecklistItem: (category: ChecklistItem['category'], text: string) => void;
  toggleChecklistItem: (id: string) => void;
  deleteChecklistItem: (id: string) => void;
  upsertMemo: (memo: MemoItem) => void;
  deleteMemo: (id: string) => void;

  // Backup & Reset
  exportJsonBackup: () => void;
  importJsonBackup: (rawJson: string) => boolean;
  resetToDefault: () => void;
}

const TripContext = createContext<TripContextValue | null>(null);

function getDeviceClientId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing && /^[a-zA-Z0-9_\-]+$/.test(existing)) {
      return existing.slice(0, 64);
    }
    const created = `dev-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(DEVICE_ID_KEY, created);
    return created;
  } catch {
    return 'family-device';
  }
}

function isLegacyPreV4Itinerary(
  parsed: Partial<TripState> | null | undefined
): boolean {
  if (!parsed || !Array.isArray(parsed.days)) return false;
  const day2 = parsed.days.find((d) => d.day === 2);
  const day3 = parsed.days.find((d) => d.day === 3);
  const day4 = parsed.days.find((d) => d.day === 4);
  const day5 = parsed.days.find((d) => d.day === 5);
  const day6 = parsed.days.find((d) => d.day === 6);

  // v1 signatures
  const hasV1Day2 = day2?.items?.some((it) =>
    it.title.includes('그린웰 팜스 (코나 커피 농장 산책)')
  );
  const hasV1Day3 = day3?.items?.some((it) =>
    it.title.includes('하와이 화산 국립공원 (킬라우에아 분화구)')
  );

  // v2 / v3 signatures (Kona was 4 nights until 1/7 Day 5)
  const hasKualoa = day6?.items?.some((it) => it.title.includes('쿠알로아 랜치'));
  const hasOldDay5KonaReturn = day5?.items?.some(
    (it) =>
      it.title.includes('코나 공항(KOA) 렌터카 반납') ||
      it.title.includes('와이키키 저녁 식사 (몽키포드 키친 등)')
  );
  const hasV3Day5YardHouse = day5?.items?.some((it) =>
    it.title.includes('야드하우스')
  );
  const hasV3Day6Ono = day6?.items?.some((it) =>
    it.title.includes('Ono Steak')
  );
  const hasV4Day4Oahu = day4?.items?.some(
    (it) =>
      it.title.includes('사우스웨스트항공') ||
      it.title.includes('오아후(HNL) 도착')
  );

  return Boolean(
    (hasV1Day2 && hasV1Day3) ||
      hasKualoa ||
      hasOldDay5KonaReturn ||
      hasV3Day5YardHouse ||
      hasV3Day6Ono ||
      (day4?.island === 'bigisland' && !hasV4Day4Oahu)
  );
}

function isLegacyV4Day2(
  parsed: Partial<TripState> | null | undefined
): boolean {
  if (!parsed || !Array.isArray(parsed.days)) return false;
  const day2 = parsed.days.find((d) => d.day === 2);
  if (!day2) return false;
  const hasOldV4Day2 = day2.items?.some((it) =>
    it.title.includes('리조트 조기 출발 (새들 로드 Saddle Rd 경유)')
  );
  const hasNewDay2 = day2.items?.some((it) =>
    it.title.includes('홀레이 바다 아치')
  );
  const hasCafeClip =
    Array.isArray(parsed.blogClips) &&
    parsed.blogClips.some((c) => c.id === 'clip-4');
  return Boolean(hasOldV4Day2 || (!hasNewDay2 && !hasCafeClip));
}

function isLegacyV5Day3Day4(
  parsed: Partial<TripState> | null | undefined
): boolean {
  if (!parsed || !Array.isArray(parsed.days)) return false;
  const day3 = parsed.days.find((d) => d.day === 3);
  const day4 = parsed.days.find((d) => d.day === 4);

  const hasOldV4Day3 = Boolean(
    day3?.items?.some(
      (it) =>
        it.title.includes('리조트 수영장 휴양 & 오후 낮잠(13:00~15:30)') ||
        it.title.includes('일몰 및 은하수·별 관측 후 조기 하산')
    ) || day3?.title === '마우나케아 별 관측 (유일한 오후·야간 일정)'
  );

  const hasOldV4Day4 = Boolean(
    day4?.items?.some(
      (it) =>
        it.title.includes('사우스웨스트항공 출발(KOA→HNL)') ||
        it.title.includes('코나 공항(KOA) 렌터카 반납 및 수하물 위탁 (11:30 ~ 12:15)')
    ) || day4?.title === '코나 커피 농장 → 오아후 이동 & 무료 훌라 공연'
  );

  return hasOldV4Day3 || hasOldV4Day4;
}

function needsItineraryUpgrade(
  parsed: Partial<TripState> | null | undefined
): boolean {
  return (
    isLegacyPreV4Itinerary(parsed) ||
    isLegacyV4Day2(parsed) ||
    isLegacyV5Day3Day4(parsed)
  );
}

function normalizeTripState(parsed: Partial<TripState> | null | undefined): TripState {
  if (!parsed || !Array.isArray(parsed.days) || !Array.isArray(parsed.expenses)) {
    return INITIAL_TRIP_DATA;
  }

  const upgradeV4 = isLegacyPreV4Itinerary(parsed);
  const upgradeDay2V5 = !upgradeV4 && isLegacyV4Day2(parsed);
  const upgradeDay34V6 = !upgradeV4 && isLegacyV5Day3Day4(parsed);

  const migratedHotels = upgradeV4
    ? INITIAL_TRIP_DATA.hotels
    : (Array.isArray(parsed.hotels) ? parsed.hotels : INITIAL_TRIP_DATA.hotels);

  const existingE2 = parsed.expenses.find((exp) => exp.id === 'e2');
  const existingE3 = parsed.expenses.find((exp) => exp.id === 'e3');
  const customExpenses = parsed.expenses.filter(
    (exp) =>
      !['e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8', 'e9', 'e10'].includes(
        exp.id
      )
  );

  const migratedExpenses = upgradeV4
    ? [
        ...INITIAL_TRIP_DATA.expenses.map((exp) => {
          if (exp.id === 'e2' && existingE2) {
            return {
              ...exp,
              amount:
                existingE2.amount === 960000 ? 568370 : existingE2.amount,
              status: existingE2.status,
            };
          }
          if (exp.id === 'e3' && existingE3) {
            return {
              ...exp,
              amount: existingE3.amount,
              status: existingE3.status,
            };
          }
          return exp;
        }),
        ...customExpenses,
      ]
    : parsed.expenses.map((exp) => {
        if (upgradeDay2V5 && exp.id === 'e9' && exp.amount === 370) {
          return INITIAL_TRIP_DATA.expenses.find((e) => e.id === 'e9') || exp;
        }
        if (
          upgradeDay34V6 &&
          exp.id === 'e5' &&
          exp.title.includes('사우스웨스트항공')
        ) {
          const nextE5 = INITIAL_TRIP_DATA.expenses.find((e) => e.id === 'e5');
          return nextE5
            ? { ...nextE5, amount: exp.amount, status: exp.status }
            : exp;
        }
        return exp;
      });

  const migratedRentalCar = upgradeV4
    ? {
        ...INITIAL_TRIP_DATA.rentalCar,
        status: parsed.rentalCar?.status || INITIAL_TRIP_DATA.rentalCar.status,
        model:
          parsed.rentalCar?.status === '확정'
            ? parsed.rentalCar.model
            : INITIAL_TRIP_DATA.rentalCar.model,
        driver: parsed.rentalCar?.driver || INITIAL_TRIP_DATA.rentalCar.driver,
      }
    : {
        ...INITIAL_TRIP_DATA.rentalCar,
        ...(parsed.rentalCar || {}),
        dropoff:
          upgradeDay34V6 && parsed.rentalCar?.dropoff?.includes('11:30')
            ? INITIAL_TRIP_DATA.rentalCar.dropoff
            : parsed.rentalCar?.dropoff || INITIAL_TRIP_DATA.rentalCar.dropoff,
      };

  const customClips = (parsed.blogClips || []).filter(
    (pc) => !['clip-1', 'clip-2', 'clip-3', 'clip-4'].includes(pc.id)
  );

  const migratedBlogClips = upgradeV4
    ? [...INITIAL_TRIP_DATA.blogClips, ...customClips]
    : (() => {
        let base = Array.isArray(parsed.blogClips)
          ? parsed.blogClips
          : INITIAL_TRIP_DATA.blogClips;
        if (upgradeDay2V5) {
          const cafeClip = INITIAL_TRIP_DATA.blogClips.find(
            (c) => c.id === 'clip-4'
          );
          if (cafeClip && !base.some((c) => c.id === 'clip-4')) {
            base = [...base, cafeClip];
          }
        }
        if (upgradeDay34V6) {
          const nextClip2 = INITIAL_TRIP_DATA.blogClips.find(
            (c) => c.id === 'clip-2'
          );
          const nextClip3 = INITIAL_TRIP_DATA.blogClips.find(
            (c) => c.id === 'clip-3'
          );
          base = base.map((c) => {
            if (
              c.id === 'clip-2' &&
              nextClip2 &&
              c.notes.includes('Day 3 오후 낮잠')
            ) {
              return nextClip2;
            }
            if (
              c.id === 'clip-3' &&
              nextClip3 &&
              c.notes.includes('1/6(수) 마루카메 우동(17시)')
            ) {
              return nextClip3;
            }
            return c;
          });
        }
        return base;
      })();

  const migratedDays = upgradeV4
    ? INITIAL_TRIP_DATA.days
    : parsed.days.map((d) => {
        if (upgradeDay2V5 && d.day === 2) {
          return INITIAL_TRIP_DATA.days.find((nd) => nd.day === 2) || d;
        }
        if (upgradeDay34V6 && (d.day === 3 || d.day === 4)) {
          return INITIAL_TRIP_DATA.days.find((nd) => nd.day === d.day) || d;
        }
        return d;
      });

  const migratedChecklist = upgradeV4
    ? INITIAL_TRIP_DATA.checklist
    : (Array.isArray(parsed.checklist)
        ? parsed.checklist
        : INITIAL_TRIP_DATA.checklist
      ).map((c) => {
        if (
          upgradeDay2V5 &&
          c.id === 'c3' &&
          !c.text.includes('오프라인 지도')
        ) {
          return {
            ...c,
            text:
              INITIAL_TRIP_DATA.checklist.find((nc) => nc.id === 'c3')
                ?.text || c.text,
          };
        }
        if (upgradeDay34V6 && c.id === 'c1' && c.text.includes('14:05')) {
          return (
            INITIAL_TRIP_DATA.checklist.find((nc) => nc.id === 'c1') || c
          );
        }
        if (
          upgradeDay34V6 &&
          c.id === 'c9' &&
          !c.text.includes('카할루우 비치') &&
          c.text.includes('거북이 캐년 스노클링용')
        ) {
          return {
            ...c,
            text:
              INITIAL_TRIP_DATA.checklist.find((nc) => nc.id === 'c9')
                ?.text || c.text,
          };
        }
        return c;
      });

  const migratedFlights = upgradeV4
    ? INITIAL_TRIP_DATA.flights
    : (Array.isArray(parsed.flights)
        ? parsed.flights
        : INITIAL_TRIP_DATA.flights
      ).map((f) => {
        if (
          upgradeDay34V6 &&
          f.id === 'f3' &&
          (f.time.includes('14:05') || f.code === '1/6 확정')
        ) {
          return INITIAL_TRIP_DATA.flights.find((nf) => nf.id === 'f3') || f;
        }
        return f;
      });

  const shouldUpdateTitle =
    upgradeV4 &&
    (!parsed.tripTitle ||
      parsed.tripTitle === '엄마와 하와이 힐링 여행' ||
      parsed.tripTitle === '엄마와 하와이 여행');

  return {
    ...INITIAL_TRIP_DATA,
    ...parsed,
    tripTitle: shouldUpdateTitle ? INITIAL_TRIP_DATA.tripTitle : parsed.tripTitle || INITIAL_TRIP_DATA.tripTitle,
    dateRangeLabel: upgradeV4
      ? INITIAL_TRIP_DATA.dateRangeLabel
      : parsed.dateRangeLabel || INITIAL_TRIP_DATA.dateRangeLabel,
    days: migratedDays,
    rentalCar: migratedRentalCar,
    blogClips: migratedBlogClips,
    checklist: migratedChecklist,
    memos: upgradeV4
      ? INITIAL_TRIP_DATA.memos
      : Array.isArray(parsed.memos)
        ? parsed.memos
        : INITIAL_TRIP_DATA.memos,
    hotels: migratedHotels,
    expenses: migratedExpenses,
    flights: migratedFlights,
  };
}

function loadInitialState(): TripState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_TRIP_DATA;
    const parsed = JSON.parse(raw) as Partial<TripState>;
    return normalizeTripState(parsed);
  } catch {
    return INITIAL_TRIP_DATA;
  }
}

function buildTripFirestorePayload(trip: TripState) {
  return stripUndefinedDeep({
    tripTitle: trip.tripTitle.slice(0, 120) || '엄마와 하와이 여행',
    dateRangeLabel: trip.dateRangeLabel.slice(0, 120),
    exchangeRate: Math.min(10000, Math.max(100, Number(trip.exchangeRate) || 1400)),
    rentalCar: {
      status: trip.rentalCar.status === '확정' ? '확정' : '차종 미정',
      model: (trip.rentalCar.model || '').slice(0, 120),
      company: (trip.rentalCar.company || '').slice(0, 160),
      driver: (trip.rentalCar.driver || '').slice(0, 160),
      memo: (trip.rentalCar.memo || '').slice(0, 1000),
    },
    hotels: trip.hotels.slice(0, 20),
    flights: trip.flights.slice(0, 30),
    days: trip.days.slice(0, 31),
    expenses: trip.expenses.slice(0, 300),
    blogClips: trip.blogClips.slice(0, 200),
    checklist: trip.checklist.slice(0, 200),
    memos: trip.memos.slice(0, 200),
  });
}

export function TripProvider({ children }: { children: React.ReactNode }) {
  const [state, setRawState] = useState<TripState>(() => loadInitialState());
  const [activeTab, setActiveTab] = useState<MainTab>('itinerary');
  const [selectedDay, setSelectedDay] = useState<number | 'all'>('all');
  const [focusedItemId, setFocusedItemId] = useState<string | null>(null);
  const [quickEditMode, setQuickEditMode] = useState<boolean>(false);
  const [lastSavedAt, setLastSavedAt] = useState<string>(() =>
    new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('connecting');
  const [isSavingCloud, setIsSavingCloud] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const [localDirtyVersion, setLocalDirtyVersion] = useState(0);

  const stateRef = useRef(state);
  stateRef.current = state;
  const deviceIdRef = useRef<string>(getDeviceClientId());

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  if (fatalError) {
    throw fatalError;
  }

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Persist local cache
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        setLastSavedAt(
          new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
        );
      } catch {
        // Ignore quota errors on private browsing
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [state]);

  const mutateState = useCallback(
    (updater: TripState | ((prev: TripState) => TripState)) => {
      setRawState(updater);
      setLocalDirtyVersion((v) => v + 1);
    },
    []
  );

  // Connect directly to shared Firestore trip document without login
  useEffect(() => {
    let cancelled = false;
    let unsubTrip: (() => void) | null = null;
    const tripPath = `trips/${SHARED_TRIP_ID}`;
    const tripDocRef = doc(db, 'trips', SHARED_TRIP_ID);

    const startSync = async () => {
      setSyncStatus('connecting');
      try {
        const snap = await getDoc(tripDocRef);
        if (cancelled) return;

        if (!snap.exists()) {
          const payload = buildTripFirestorePayload(stateRef.current);
          try {
            await setDoc(tripDocRef, {
              ...payload,
              ownerId: 'family-trip-owner',
              inviteCode: DEFAULT_INVITE_CODE,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
              updatedBy: deviceIdRef.current,
            });
          } catch {
            // Concurrent creation from another device; onSnapshot will receive it
          }
        } else if (
          needsItineraryUpgrade(snap.data() as unknown as Partial<TripState>)
        ) {
          const upgraded = normalizeTripState(
            snap.data() as unknown as Partial<TripState>
          );
          const payload = buildTripFirestorePayload(upgraded);
          try {
            await updateDoc(tripDocRef, {
              ...payload,
              updatedAt: serverTimestamp(),
              updatedBy: deviceIdRef.current,
            });
          } catch {
            // Concurrent upgrade or handled by onSnapshot normalization
          }
        }

        if (cancelled) return;

        unsubTrip = onSnapshot(
          tripDocRef,
          (docSnap) => {
            if (cancelled || !docSnap.exists()) return;
            const data = docSnap.data() as Record<string, unknown>;
            if (!docSnap.metadata.hasPendingWrites) {
              const normalized = normalizeTripState(
                data as unknown as Partial<TripState>
              );
              setRawState(normalized);
              setLastSavedAt(
                new Date().toLocaleTimeString('ko-KR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              );
            }
            setSyncStatus('connected');
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.GET, tripPath);
            } catch (wrapped) {
              setFatalError(wrapped as Error);
            }
          }
        );
      } catch (error) {
        if (cancelled) return;
        setSyncStatus('error');
        try {
          handleFirestoreError(error, OperationType.GET, tripPath);
        } catch (wrapped) {
          setFatalError(wrapped as Error);
        }
      }
    };

    void startSync();

    return () => {
      cancelled = true;
      if (unsubTrip) unsubTrip();
    };
  }, []);

  // Push local mutations to Firestore (debounced)
  useEffect(() => {
    if (localDirtyVersion === 0) return;
    if (syncStatus !== 'connected') return;

    const timer = window.setTimeout(async () => {
      setIsSavingCloud(true);
      const tripPath = `trips/${SHARED_TRIP_ID}`;
      try {
        const payload = buildTripFirestorePayload(stateRef.current);
        await updateDoc(doc(db, 'trips', SHARED_TRIP_ID), {
          ...payload,
          updatedAt: serverTimestamp(),
          updatedBy: deviceIdRef.current,
        });
        setLastSavedAt(
          new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
        );
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.UPDATE, tripPath);
        } catch (wrapped) {
          setFatalError(wrapped as Error);
        }
      } finally {
        setIsSavingCloud(false);
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [localDirtyVersion, syncStatus]);

  const updateTripTitle = useCallback(
    (title: string) => {
      mutateState((prev) => ({ ...prev, tripTitle: title }));
      showToast('여행 제목이 변경되었어요');
    },
    [mutateState, showToast]
  );

  const updateExchangeRate = useCallback(
    (rate: number) => {
      if (!Number.isFinite(rate) || rate < 100) return;
      mutateState((prev) => ({ ...prev, exchangeRate: Math.round(rate) }));
    },
    [mutateState]
  );

  const updateRentalCar = useCallback(
    (rentalCar: RentalCarInfo) => {
      mutateState((prev) => ({ ...prev, rentalCar }));
      showToast('렌터카 정보가 저장되었어요');
    },
    [mutateState, showToast]
  );

  const updateHotel = useCallback(
    (hotel: HotelInfo) => {
      mutateState((prev) => ({
        ...prev,
        hotels: prev.hotels.map((h) => (h.id === hotel.id ? hotel : h)),
      }));
      showToast('숙소 정보가 저장되었어요');
    },
    [mutateState, showToast]
  );

  const upsertFlight = useCallback(
    (flight: FlightInfo) => {
      mutateState((prev) => {
        const exists = prev.flights.some((f) => f.id === flight.id);
        return {
          ...prev,
          flights: exists
            ? prev.flights.map((f) => (f.id === flight.id ? flight : f))
            : [...prev.flights, flight],
        };
      });
      showToast('항공 정보가 저장되었어요');
    },
    [mutateState, showToast]
  );

  const deleteFlight = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        flights: prev.flights.filter((f) => f.id !== id),
      }));
      showToast('항공 구간이 삭제되었어요');
    },
    [mutateState, showToast]
  );

  const upsertScheduleItem = useCallback(
    (dayNum: number, item: ScheduleItem, originalDayNum?: number) => {
      mutateState((prev) => {
        const movingAcrossDays =
          originalDayNum !== undefined && originalDayNum !== dayNum;

        const nextDays = prev.days.map((d) => {
          if (movingAcrossDays && d.day === originalDayNum) {
            return {
              ...d,
              items: d.items.filter((it) => it.id !== item.id),
            };
          }
          if (d.day === dayNum) {
            const exists = d.items.some((it) => it.id === item.id);
            return {
              ...d,
              items: exists
                ? d.items.map((it) => (it.id === item.id ? item : it))
                : [...d.items, item],
            };
          }
          return d;
        });

        const nextExpenses = movingAcrossDays
          ? prev.expenses.map((exp) =>
              exp.linkedItemId === item.id ? { ...exp, linkedDay: dayNum } : exp
            )
          : prev.expenses;

        return { ...prev, days: nextDays, expenses: nextExpenses };
      });
      setFocusedItemId(item.id);
      showToast('일정이 저장되었어요');
    },
    [mutateState, showToast]
  );

  const deleteScheduleItem = useCallback(
    (dayNum: number, itemId: string) => {
      mutateState((prev) => ({
        ...prev,
        days: prev.days.map((d) =>
          d.day === dayNum
            ? { ...d, items: d.items.filter((it) => it.id !== itemId) }
            : d
        ),
        expenses: prev.expenses.map((exp) =>
          exp.linkedItemId === itemId
            ? { ...exp, linkedDay: undefined, linkedItemId: undefined }
            : exp
        ),
      }));
      showToast('일정이 삭제되었어요');
    },
    [mutateState, showToast]
  );

  const moveScheduleItem = useCallback(
    (dayNum: number, itemId: string, direction: 'up' | 'down') => {
      mutateState((prev) => ({
        ...prev,
        days: prev.days.map((d) => {
          if (d.day !== dayNum) return d;
          const idx = d.items.findIndex((it) => it.id === itemId);
          if (idx === -1) return d;
          const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
          if (swapIdx < 0 || swapIdx >= d.items.length) return d;
          const copy = [...d.items];
          const temp = copy[idx];
          copy[idx] = copy[swapIdx];
          copy[swapIdx] = temp;
          return { ...d, items: copy };
        }),
      }));
    },
    [mutateState]
  );

  const updateScheduleMemoInline = useCallback(
    (dayNum: number, itemId: string, memo: string) => {
      mutateState((prev) => ({
        ...prev,
        days: prev.days.map((d) =>
          d.day === dayNum
            ? {
                ...d,
                items: d.items.map((it) =>
                  it.id === itemId ? { ...it, memo } : it
                ),
              }
            : d
        ),
      }));
    },
    [mutateState]
  );

  const linkClipToScheduleItem = useCallback(
    (dayNum: number, itemId: string, clipId: string) => {
      mutateState((prev) => ({
        ...prev,
        days: prev.days.map((d) =>
          d.day === dayNum
            ? {
                ...d,
                items: d.items.map((it) => {
                  if (it.id !== itemId) return it;
                  const current = it.linkedClipIds || [];
                  if (current.includes(clipId)) return it;
                  return { ...it, linkedClipIds: [...current, clipId] };
                }),
              }
            : d
        ),
      }));
      showToast('스크랩 글이 일정에 연결되었어요');
    },
    [mutateState, showToast]
  );

  const unlinkClipFromScheduleItem = useCallback(
    (dayNum: number, itemId: string, clipId: string) => {
      mutateState((prev) => ({
        ...prev,
        days: prev.days.map((d) =>
          d.day === dayNum
            ? {
                ...d,
                items: d.items.map((it) =>
                  it.id === itemId
                    ? {
                        ...it,
                        linkedClipIds: (it.linkedClipIds || []).filter(
                          (id) => id !== clipId
                        ),
                      }
                    : it
                ),
              }
            : d
        ),
      }));
    },
    [mutateState]
  );

  const upsertExpense = useCallback(
    (expense: ExpenseItem) => {
      mutateState((prev) => {
        const exists = prev.expenses.some((e) => e.id === expense.id);
        return {
          ...prev,
          expenses: exists
            ? prev.expenses.map((e) => (e.id === expense.id ? expense : e))
            : [expense, ...prev.expenses],
        };
      });
      showToast('비용 내역이 저장되었어요');
    },
    [mutateState, showToast]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== id),
      }));
      showToast('비용 항목이 삭제되었어요');
    },
    [mutateState, showToast]
  );

  const cycleExpenseStatus = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) => {
          if (e.id !== id) return e;
          const nextStatus =
            e.status === '현장예상'
              ? '사전확정'
              : e.status === '사전확정'
                ? '지출완료'
                : '현장예상';
          return { ...e, status: nextStatus };
        }),
      }));
    },
    [mutateState]
  );

  const upsertBlogClip = useCallback(
    (clip: BlogClip) => {
      mutateState((prev) => {
        const exists = prev.blogClips.some((c) => c.id === clip.id);
        return {
          ...prev,
          blogClips: exists
            ? prev.blogClips.map((c) => (c.id === clip.id ? clip : c))
            : [clip, ...prev.blogClips],
        };
      });
      showToast('블로그 스크랩이 저장되었어요');
    },
    [mutateState, showToast]
  );

  const deleteBlogClip = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        blogClips: prev.blogClips.filter((c) => c.id !== id),
        days: prev.days.map((d) => ({
          ...d,
          items: d.items.map((it) => ({
            ...it,
            linkedClipIds: (it.linkedClipIds || []).filter((cid) => cid !== id),
          })),
        })),
      }));
      showToast('스크랩이 삭제되었어요');
    },
    [mutateState, showToast]
  );

  const addChecklistItem = useCallback(
    (category: ChecklistItem['category'], text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      mutateState((prev) => ({
        ...prev,
        checklist: [
          {
            id: `c-${Date.now()}`,
            category,
            text: trimmed,
            done: false,
          },
          ...prev.checklist,
        ],
      }));
      showToast('준비물이 추가되었어요');
    },
    [mutateState, showToast]
  );

  const toggleChecklistItem = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        checklist: prev.checklist.map((c) =>
          c.id === id ? { ...c, done: !c.done } : c
        ),
      }));
    },
    [mutateState]
  );

  const deleteChecklistItem = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        checklist: prev.checklist.filter((c) => c.id !== id),
      }));
    },
    [mutateState]
  );

  const upsertMemo = useCallback(
    (memo: MemoItem) => {
      mutateState((prev) => {
        const exists = prev.memos.some((m) => m.id === memo.id);
        return {
          ...prev,
          memos: exists
            ? prev.memos.map((m) => (m.id === memo.id ? memo : m))
            : [memo, ...prev.memos],
        };
      });
      showToast('메모가 저장되었어요');
    },
    [mutateState, showToast]
  );

  const deleteMemo = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        memos: prev.memos.filter((m) => m.id !== id),
      }));
      showToast('메모가 삭제되었어요');
    },
    [mutateState, showToast]
  );

  const exportJsonBackup = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    a.href = url;
    a.download = `엄마와_하와이여행_백업_${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('여행 백업 파일이 다운로드되었어요');
  }, [state, showToast]);

  const importJsonBackup = useCallback(
    (rawJson: string): boolean => {
      try {
        const parsed = JSON.parse(rawJson) as Partial<TripState>;
        if (!parsed || !Array.isArray(parsed.days) || !Array.isArray(parsed.expenses)) {
          showToast('올바른 여행 백업 JSON 파일이 아니에요');
          return false;
        }
        mutateState(normalizeTripState(parsed));
        showToast('백업 파일을 성공적으로 불러왔어요');
        return true;
      } catch {
        showToast('파일 형식을 읽을 수 없어요');
        return false;
      }
    },
    [mutateState, showToast]
  );

  const resetToDefault = useCallback(() => {
    mutateState(INITIAL_TRIP_DATA);
    setSelectedDay('all');
    setFocusedItemId(null);
    showToast('기본 7박 8일 하와이 일정으로 초기화되었어요');
  }, [mutateState, showToast]);

  return (
    <TripContext.Provider
      value={{
        state,
        activeTab,
        setActiveTab,
        selectedDay,
        setSelectedDay,
        focusedItemId,
        setFocusedItemId,
        quickEditMode,
        setQuickEditMode,
        lastSavedAt,
        toastMessage,
        showToast,
        syncStatus,
        isSavingCloud,
        updateTripTitle,
        updateExchangeRate,
        updateRentalCar,
        updateHotel,
        upsertFlight,
        deleteFlight,
        upsertScheduleItem,
        deleteScheduleItem,
        moveScheduleItem,
        updateScheduleMemoInline,
        linkClipToScheduleItem,
        unlinkClipFromScheduleItem,
        upsertExpense,
        deleteExpense,
        cycleExpenseStatus,
        upsertBlogClip,
        deleteBlogClip,
        addChecklistItem,
        toggleChecklistItem,
        deleteChecklistItem,
        upsertMemo,
        deleteMemo,
        exportJsonBackup,
        importJsonBackup,
        resetToDefault,
      }}
    >
      {children}
    </TripContext.Provider>
  );
}

export function useTrip() {
  const ctx = useContext(TripContext);
  if (!ctx) throw new Error('useTrip must be used within TripProvider');
  return ctx;
}
