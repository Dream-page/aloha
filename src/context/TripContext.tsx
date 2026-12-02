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

function isLegacyV1Itinerary(parsed: Partial<TripState> | null | undefined): boolean {
  if (!parsed || !Array.isArray(parsed.days)) return false;
  const day2 = parsed.days.find((d) => d.day === 2);
  const day3 = parsed.days.find((d) => d.day === 3);
  const day7 = parsed.days.find((d) => d.day === 7);
  const hasOldDay2 = day2?.items?.some((it) =>
    it.title.includes('그린웰 팜스 (코나 커피 농장 산책)')
  );
  const hasOldDay3 = day3?.items?.some((it) =>
    it.title.includes('하와이 화산 국립공원 (킬라우에아 분화구)')
  );
  const hasDiamondHead = day7?.items?.some((it) =>
    it.title.includes('다이아몬드 헤드')
  );
  return Boolean(hasOldDay2 && hasOldDay3 && !hasDiamondHead);
}

function isLegacyV2Itinerary(parsed: Partial<TripState> | null | undefined): boolean {
  if (!parsed || !Array.isArray(parsed.days)) return false;
  const day5 = parsed.days.find((d) => d.day === 5);
  const day6 = parsed.days.find((d) => d.day === 6);
  const day7 = parsed.days.find((d) => d.day === 7);
  const hasKualoa = day6?.items?.some((it) => it.title.includes('쿠알로아 랜치'));
  const hasOldDay5 = day5?.items?.some((it) =>
    it.title.includes('와이키키 저녁 식사 (몽키포드 키친 등)')
  );
  const hasOldDay6Return = day6?.items?.some((it) =>
    it.time === '16:30' && it.title.includes('무인 반납함')
  );
  const hasOldDay7 = day7?.items?.some((it) =>
    it.title.includes('알라모아나 센터 · 와이키키 쇼핑 & 선셋 디너')
  );
  return Boolean(hasKualoa || hasOldDay5 || hasOldDay6Return || hasOldDay7);
}

function needsItineraryUpgrade(parsed: Partial<TripState> | null | undefined): boolean {
  return isLegacyV1Itinerary(parsed) || isLegacyV2Itinerary(parsed);
}

function normalizeTripState(parsed: Partial<TripState> | null | undefined): TripState {
  if (!parsed || !Array.isArray(parsed.days) || !Array.isArray(parsed.expenses)) {
    return INITIAL_TRIP_DATA;
  }

  const upgradeV1 = isLegacyV1Itinerary(parsed);
  const upgradeV3 = upgradeV1 || isLegacyV2Itinerary(parsed);

  const migratedHotels = (
    Array.isArray(parsed.hotels) ? parsed.hotels : INITIAL_TRIP_DATA.hotels
  ).map((h) => {
    if (h.id === 'h1' && h.priceText === '약 120만 원 (리조트피·주차비 현장 별도 확인)') {
      return { ...h, priceText: '리조트피·주차비 현장 별도 확인' };
    }
    if (h.id === 'h2') {
      const updatedPrice =
        h.priceText === '약 96만 원 (조식 포함 · 퀸 베드 2개)'
          ? '조식 포함 · 킹 베드'
          : h.priceText;
      const updatedPerks =
        h.perks === '무료 조식 라운지 · 포트 드루시 공원 평탄한 산책로 도보 7~10분 해변 접근'
          ? '무료 조식 라운지 · 킹 베드 · 포트 드루시 공원 평탄한 산책로 도보 7~10분 해변 접근'
          : h.perks;
      const updatedMemo =
        upgradeV3 &&
        (h.memo.startsWith('무렌터카라 발렛 주차비 부담 제로!') ||
          h.memo.includes('16:30 무인반납'))
          ? INITIAL_TRIP_DATA.hotels[1].memo
          : h.memo;
      return {
        ...h,
        priceText: updatedPrice,
        perks: updatedPerks,
        memo: updatedMemo,
      };
    }
    return h;
  });

  const migratedExpensesBase = parsed.expenses.map((exp) => {
    if (exp.id === 'e1') {
      return {
        ...exp,
        linkedHotelId: exp.linkedHotelId || 'h1',
        linkedItemId: upgradeV1 ? 'd1-3' : exp.linkedItemId,
      };
    }
    if (exp.id === 'e2') {
      return {
        ...exp,
        linkedHotelId: exp.linkedHotelId || 'h2',
        amount: exp.amount === 960000 ? 568370 : exp.amount,
        memo:
          exp.memo === '1/7~1/10 조식 포함 · 퀸 베드 2개'
            ? '1/7~1/10 조식 포함 · 킹 베드'
            : exp.memo,
      };
    }
    return exp;
  });

  const migratedExpenses = upgradeV3
    ? [
        ...migratedExpensesBase.filter(
          (e) => !['e5', 'e6', 'e7', 'e8', 'e9', 'e10'].includes(e.id)
        ),
        ...INITIAL_TRIP_DATA.expenses.filter((e) =>
          ['e5', 'e6', 'e7', 'e9', 'e10'].includes(e.id)
        ),
      ]
    : migratedExpensesBase;

  const migratedRentalCar = {
    ...INITIAL_TRIP_DATA.rentalCar,
    ...(parsed.rentalCar || {}),
    pickup: INITIAL_TRIP_DATA.rentalCar.pickup,
    dropoff: INITIAL_TRIP_DATA.rentalCar.dropoff,
    memo:
      upgradeV3 &&
      (!parsed.rentalCar?.memo ||
        parsed.rentalCar.memo.includes('오아후(1/7~10)는 렌트 없이 우버·셔틀 이용') ||
        parsed.rentalCar.memo.includes('08:00~16:30 무인 반납함 반납'))
        ? INITIAL_TRIP_DATA.rentalCar.memo
        : parsed.rentalCar?.memo || INITIAL_TRIP_DATA.rentalCar.memo,
  };

  const migratedChecklist = (() => {
    const base = Array.isArray(parsed.checklist)
      ? parsed.checklist
      : INITIAL_TRIP_DATA.checklist;
    if (!upgradeV3) return base;
    const hasDiamondHeadCheck = base.some((c) => c.text.includes('다이아몬드 헤드'));
    if (hasDiamondHeadCheck) return base;
    return [
      ...base,
      {
        id: 'c-diamond',
        category: '필수서류' as const,
        text: '다이아몬드 헤드 일출 입장 사전 예약 (1/9 토 06:00 첫 타임) & 1/8 와이키키 당일 렌터카 예약',
        done: false,
      },
    ];
  })();

  const migratedDays = upgradeV1
    ? INITIAL_TRIP_DATA.days
    : upgradeV3
      ? parsed.days.map((d) => {
          if (d.day >= 5 && d.day <= 8) {
            return INITIAL_TRIP_DATA.days.find((nd) => nd.day === d.day) || d;
          }
          return d;
        })
      : parsed.days;

  return {
    ...INITIAL_TRIP_DATA,
    ...parsed,
    days: migratedDays,
    rentalCar: migratedRentalCar,
    blogClips: upgradeV3
      ? INITIAL_TRIP_DATA.blogClips.map((c) => {
          const existing = parsed.blogClips?.find((pc) => pc.id === c.id);
          return existing &&
            !existing.notes.includes('수요일 저녁 생태 토크') &&
            !existing.notes.includes('일몰 직후 어두워지기 전') &&
            !existing.notes.includes('마히마히 타코')
            ? existing
            : c;
        }).concat(
          (parsed.blogClips || []).filter(
            (pc) => !['clip-1', 'clip-2', 'clip-3'].includes(pc.id)
          )
        )
      : Array.isArray(parsed.blogClips)
        ? parsed.blogClips
        : INITIAL_TRIP_DATA.blogClips,
    checklist: migratedChecklist,
    memos: upgradeV3 ? INITIAL_TRIP_DATA.memos : (Array.isArray(parsed.memos) ? parsed.memos : INITIAL_TRIP_DATA.memos),
    hotels: migratedHotels,
    expenses: migratedExpenses,
    flights: upgradeV1
      ? INITIAL_TRIP_DATA.flights
      : Array.isArray(parsed.flights)
        ? parsed.flights
        : INITIAL_TRIP_DATA.flights,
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
