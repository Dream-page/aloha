import { Pencil } from 'lucide-react';
import { useTrip } from '../../context/TripContext';
import { formatKRW, toKRW } from '../../utils/format';

interface SummaryStripProps {
  onEditTitle: () => void;
}

export function SummaryStrip({ onEditTitle }: SummaryStripProps) {
  const { state, setActiveTab, lastSavedAt } = useTrip();

  const totalKRW = state.expenses.reduce(
    (acc, cur) => acc + toKRW(cur.amount, cur.currency, state.exchangeRate),
    0
  );
  const perPersonKRW = Math.round(totalKRW / 2);
  const totalStops = state.days.reduce((acc, d) => acc + d.items.length, 0);

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-[#4E5968]">
          <span className="font-bold text-[#191F28]">{state.dateRangeLabel}</span>
          <span aria-hidden="true">·</span>
          <span>모녀 힐링 여행</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">장소 {totalStops}곳</span>
          <button
            type="button"
            onClick={onEditTitle}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#3182F6] hover:underline ml-1"
          >
            <Pencil className="w-3 h-3" />
            <span>제목 수정</span>
          </button>
        </div>

        <span className="text-[11px] text-[#8B95A1] tabular-nums">
          브라우저 자동 저장됨 · {lastSavedAt}
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setActiveTab('bookings')}
          className="text-left bg-white rounded-2xl border border-[#E5E8EB] p-4 hover:border-[#3182F6]/50 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[#8B95A1] mb-1">
            <span>항공 일정</span>
            <span className="font-bold text-[#3182F6] tabular-nums">
              {state.flights.length}구간
            </span>
          </div>
          <div className="text-sm sm:text-base font-bold text-[#191F28] truncate">
            인천 ↔ 호놀룰루·코나
          </div>
          <div className="text-xs text-[#4E5968] mt-0.5 truncate tabular-nums">
            1/3(일) 도착 · 1/10(일) 귀국
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('bookings')}
          className="text-left bg-white rounded-2xl border border-[#E5E8EB] p-4 hover:border-[#3182F6]/50 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[#8B95A1] mb-1">
            <span>확정 숙소</span>
            <span className="font-bold text-[#00B894] tabular-nums">총 7박</span>
          </div>
          <div className="text-sm sm:text-base font-bold text-[#191F28] truncate">
            아웃리거 3박 · 홀리데이인 4박
          </div>
          <div className="text-xs text-[#4E5968] mt-0.5 truncate tabular-nums">
            코나 1/3~6 · 와이키키 1/6~10
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('bookings')}
          className="text-left bg-white rounded-2xl border border-[#E5E8EB] p-4 hover:border-[#3182F6]/50 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[#8B95A1] mb-1">
            <span>빅아일랜드 이동</span>
            <span
              className={`font-bold ${
                state.rentalCar.status === '확정'
                  ? 'text-[#00B894]'
                  : 'text-[#F59E0B]'
              }`}
            >
              {state.rentalCar.status}
            </span>
          </div>
          <div className="text-sm sm:text-base font-bold text-[#191F28] truncate">
            {state.rentalCar.status === '확정'
              ? state.rentalCar.model
              : '코나 3일 렌터카 (엄마 운전)'}
          </div>
          <div className="text-xs text-[#4E5968] mt-0.5 truncate">
            오아후 노렌트 (우버 · 투어 · 도보)
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('budget')}
          className="text-left bg-white rounded-2xl border border-[#E5E8EB] p-4 hover:border-[#3182F6]/50 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[#8B95A1] mb-1">
            <span>총 예상 경비 (2인)</span>
            <span className="font-bold text-[#3182F6] tabular-nums">
              1$={state.exchangeRate.toLocaleString('ko-KR')}원
            </span>
          </div>
          <div className="text-sm sm:text-base font-extrabold text-[#3182F6] truncate tabular-nums">
            {formatKRW(totalKRW)}
          </div>
          <div className="text-xs text-[#4E5968] mt-0.5 truncate tabular-nums">
            1인당 {formatKRW(perPersonKRW)}
          </div>
        </button>
      </div>
    </section>
  );
}
