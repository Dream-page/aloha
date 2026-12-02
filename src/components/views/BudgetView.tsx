import { useMemo, useState } from 'react';
import {
  Building2,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useTrip } from '../../context/TripContext';
import {
  Currency,
  ExpenseCategory,
  ExpenseItem,
  ExpenseStatus,
} from '../../types/trip';
import {
  formatExpensePrimary,
  formatKRW,
  formatUSD,
  toKRW,
} from '../../utils/format';

interface BudgetViewProps {
  onOpenExpenseModal: (expense?: ExpenseItem) => void;
}

const CAT_COLORS: Record<ExpenseCategory, string> = {
  숙소: '#3182F6',
  항공: '#00B894',
  '교통·렌트': '#F59E0B',
  '관광·투어': '#8B5CF6',
  '식비·쇼핑': '#EC4899',
};

const STATUS_FILTERS: ('전체' | ExpenseStatus)[] = [
  '전체',
  '사전확정',
  '현장예상',
  '지출완료',
];

export function BudgetView({ onOpenExpenseModal }: BudgetViewProps) {
  const {
    state,
    updateExchangeRate,
    cycleExpenseStatus,
    deleteExpense,
    setActiveTab,
    setSelectedDay,
    setFocusedItemId,
  } = useTrip();

  const [statusFilter, setStatusFilter] = useState<'전체' | ExpenseStatus>(
    '전체'
  );
  const [currencyFilter, setCurrencyFilter] = useState<'전체' | Currency>(
    '전체'
  );
  const [searchQuery, setSearchQuery] = useState('');

  const summary = useMemo(() => {
    let totalKRW = 0;
    let krwDirect = 0;
    let usdDirect = 0;
    let confirmedKRW = 0;
    let estimatedKRW = 0;
    let spentKRW = 0;

    const byCat: Record<ExpenseCategory, number> = {
      숙소: 0,
      항공: 0,
      '교통·렌트': 0,
      '관광·투어': 0,
      '식비·쇼핑': 0,
    };

    state.expenses.forEach((item) => {
      const converted = toKRW(item.amount, item.currency, state.exchangeRate);
      totalKRW += converted;
      if (item.currency === 'KRW') krwDirect += item.amount;
      else usdDirect += item.amount;

      if (item.status === '사전확정') confirmedKRW += converted;
      else if (item.status === '지출완료') spentKRW += converted;
      else estimatedKRW += converted;

      byCat[item.category] = (byCat[item.category] || 0) + converted;
    });

    return {
      totalKRW,
      krwDirect,
      usdDirect,
      confirmedKRW,
      estimatedKRW,
      spentKRW,
      byCat,
    };
  }, [state.expenses, state.exchangeRate]);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.expenses.filter((item) => {
      if (statusFilter !== '전체' && item.status !== statusFilter) return false;
      if (currencyFilter !== '전체' && item.currency !== currencyFilter)
        return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.memo.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.expenses, statusFilter, currencyFilter, searchQuery]);

  const findLinkedItem = (itemId?: string) => {
    if (!itemId) return null;
    for (const d of state.days) {
      const found = d.items.find((it) => it.id === itemId);
      if (found) return { day: d.day, dateStr: d.dateStr, item: found };
    }
    return null;
  };

  const jumpToScheduleItem = (day: number, itemId: string) => {
    setSelectedDay(day);
    setFocusedItemId(itemId);
    setActiveTab('itinerary');
  };

  return (
    <section className="space-y-5">
      {/* 총 경비 & 환율 대시보드 */}
      <div className="bg-white rounded-2xl border border-[#E5E8EB] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#4E5968] mb-1.5">
              <span className="font-bold text-[#3182F6]">2인 통합 합계</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                원화 {formatKRW(summary.krwDirect)} + 달러{' '}
                {formatUSD(summary.usdDirect)}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-2.5">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#191F28] tabular-nums">
                {formatKRW(summary.totalKRW)}
              </h2>
              <span className="text-sm font-semibold text-[#4E5968] tabular-nums">
                (1인당 {formatKRW(Math.round(summary.totalKRW / 2))})
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4E5968] mt-1.5 tabular-nums">
              <span>
                사전확정{' '}
                <strong className="text-[#00B894]">
                  {formatKRW(summary.confirmedKRW)}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                현장예상{' '}
                <strong className="text-[#191F28]">
                  {formatKRW(summary.estimatedKRW)}
                </strong>
              </span>
              {summary.spentKRW > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    지출완료{' '}
                    <strong className="text-[#3182F6]">
                      {formatKRW(summary.spentKRW)}
                    </strong>
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 bg-[#F2F4F6] rounded-xl px-3 py-2 text-xs font-semibold text-[#4E5968]">
              <span>적용 환율 1$ =</span>
              <input
                type="number"
                min={500}
                max={3000}
                step={10}
                value={state.exchangeRate}
                onChange={(e) => updateExchangeRate(Number(e.target.value))}
                className="w-16 bg-white border border-[#E5E8EB] rounded-lg px-2 py-1 text-right font-extrabold text-[#191F28] tabular-nums outline-none focus:border-[#3182F6]"
              />
              <span>원</span>
            </label>

            <button
              type="button"
              onClick={() => onOpenExpenseModal()}
              className="min-h-[42px] inline-flex items-center gap-1.5 bg-[#3182F6] hover:bg-[#1B64DA] text-white font-bold text-sm px-4 py-2 rounded-xl transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>비용 추가</span>
            </button>
          </div>
        </div>

        {/* 카테고리별 비중 바 */}
        <div>
          <div className="w-full h-3 rounded-full bg-[#F2F4F6] overflow-hidden flex gap-0.5">
            {summary.totalKRW > 0 &&
              (Object.entries(summary.byCat) as [ExpenseCategory, number][]).map(
                ([cat, val]) => {
                  if (val <= 0) return null;
                  const pct = (val / summary.totalKRW) * 100;
                  return (
                    <div
                      key={cat}
                      style={{
                        width: `${pct.toFixed(1)}%`,
                        backgroundColor: CAT_COLORS[cat],
                      }}
                      title={`${cat}: ${formatKRW(val)} (${Math.round(pct)}%)`}
                    />
                  );
                }
              )}
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3 text-xs text-[#4E5968] tabular-nums">
            {(Object.entries(summary.byCat) as [ExpenseCategory, number][]).map(
              ([cat, val]) => {
                const pct =
                  summary.totalKRW > 0
                    ? Math.round((val / summary.totalKRW) * 100)
                    : 0;
                return (
                  <span key={cat} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: CAT_COLORS[cat] }}
                    />
                    <span>
                      {cat}{' '}
                      <strong className="text-[#191F28]">
                        {formatKRW(val)}
                      </strong>{' '}
                      ({pct}%)
                    </span>
                  </span>
                );
              }
            )}
          </div>
        </div>
      </div>

      {/* 필터 & 지출 내역 리스트 */}
      <div className="bg-white rounded-2xl border border-[#E5E8EB] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base sm:text-lg font-extrabold text-[#191F28]">
            상세 지출 · 예산 내역 ({filteredExpenses.length})
          </h3>

          <div className="relative sm:w-64">
            <Search className="w-4 h-4 text-[#8B95A1] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="항목명·메모 검색"
              className="w-full min-h-[40px] bg-[#F2F4F6] rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm outline-none focus:bg-white focus:ring-1 focus:ring-[#3182F6]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#F2F4F6]">
          <div className="flex items-center gap-1 bg-[#F2F4F6] p-1 rounded-xl overflow-x-auto no-scrollbar">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                  statusFilter === st
                    ? 'bg-white text-[#191F28] shadow-xs'
                    : 'text-[#4E5968] hover:text-[#191F28]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-[#F2F4F6] p-1 rounded-xl">
            {(['전체', 'KRW', 'USD'] as const).map((cur) => (
              <button
                key={cur}
                type="button"
                onClick={() => setCurrencyFilter(cur)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                  currencyFilter === cur
                    ? 'bg-white text-[#191F28] shadow-xs'
                    : 'text-[#4E5968] hover:text-[#191F28]'
                }`}
              >
                {cur === '전체' ? '모든 통화' : cur === 'KRW' ? '원화(₩)' : '달러($)'}
              </button>
            ))}
          </div>
        </div>

        {filteredExpenses.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="text-sm text-[#8B95A1]">
              조건에 맞는 비용 내역이 없습니다.
            </p>
            <button
              type="button"
              onClick={() => onOpenExpenseModal()}
              className="text-xs font-bold text-[#3182F6] hover:underline"
            >
              + 새 비용 항목 추가하기
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#F2F4F6]">
            {filteredExpenses.map((item) => {
              const fmt = formatExpensePrimary(
                item.amount,
                item.currency,
                state.exchangeRate
              );
              const linked = findLinkedItem(item.linkedItemId);
              const linkedHotel = item.linkedHotelId
                ? state.hotels.find((h) => h.id === item.linkedHotelId)
                : undefined;
              const statusColor =
                item.status === '사전확정'
                  ? 'text-[#00B894] bg-[#E6F8F3]'
                  : item.status === '지출완료'
                    ? 'text-[#1B64DA] bg-[#E8F3FF]'
                    : 'text-[#4E5968] bg-[#F2F4F6]';

              return (
                <div
                  key={item.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: CAT_COLORS[item.category] }}
                      />
                      <span className="text-xs font-bold text-[#4E5968]">
                        {item.category}
                      </span>
                      <button
                        type="button"
                        onClick={() => cycleExpenseStatus(item.id)}
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${statusColor} transition-colors`}
                        title="누르면 상태가 전환됩니다 (현장예상 → 사전확정 → 지출완료)"
                      >
                        {item.status}
                      </button>
                      <span className="text-sm sm:text-base font-bold text-[#191F28] truncate">
                        {item.title}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#8B95A1]">
                      {item.memo && <span>{item.memo}</span>}
                      {linkedHotel && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('bookings')}
                          className="inline-flex items-center gap-1 font-semibold text-[#00B894] hover:underline"
                        >
                          <Building2 className="w-3 h-3" />
                          <span>숙소 연동 · {linkedHotel.name}</span>
                        </button>
                      )}
                      {linked && (
                        <button
                          type="button"
                          onClick={() =>
                            jumpToScheduleItem(linked.day, linked.item.id)
                          }
                          className="inline-flex items-center gap-1 font-semibold text-[#3182F6] hover:underline"
                        >
                          <MapPin className="w-3 h-3" />
                          <span>
                            Day {linked.day} · {linked.item.title}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="text-left sm:text-right tabular-nums">
                      <div className="text-sm sm:text-base font-extrabold text-[#191F28]">
                        {fmt.primary}
                      </div>
                      {fmt.secondary && (
                        <div className="text-[11px] text-[#8B95A1]">
                          {fmt.secondary}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenExpenseModal(item)}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#8B95A1] hover:text-[#3182F6] rounded-lg bg-[#F2F4F6]"
                        aria-label="비용 수정"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteExpense(item.id)}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#8B95A1] hover:text-[#F04452] rounded-lg bg-[#F2F4F6]"
                        aria-label="비용 삭제"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
