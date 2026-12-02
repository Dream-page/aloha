import { FormEvent, useMemo, useState } from 'react';
import { useTrip } from '../../context/TripContext';
import {
  Currency,
  ExpenseCategory,
  ExpenseItem,
  ExpenseStatus,
} from '../../types/trip';
import { formatKRW, formatUSD, toKRW } from '../../utils/format';
import { ModalSheet } from './ModalSheet';

interface ExpenseModalProps {
  editingExpense?: ExpenseItem;
  prelinkedDay?: number;
  prelinkedItemId?: string;
  prelinkedHotelId?: string;
  prelinkedTitle?: string;
  onClose: () => void;
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  '숙소',
  '항공',
  '교통·렌트',
  '관광·투어',
  '식비·쇼핑',
];

const EXPENSE_STATUSES: ExpenseStatus[] = [
  '현장예상',
  '사전확정',
  '지출완료',
];

export function ExpenseModal({
  editingExpense,
  prelinkedDay,
  prelinkedItemId,
  prelinkedHotelId,
  prelinkedTitle,
  onClose,
}: ExpenseModalProps) {
  const { state, upsertExpense, showToast } = useTrip();

  const [category, setCategory] = useState<ExpenseCategory>(
    editingExpense?.category || (prelinkedHotelId ? '숙소' : '식비·쇼핑')
  );
  const [status, setStatus] = useState<ExpenseStatus>(
    editingExpense?.status || (prelinkedHotelId ? '사전확정' : '현장예상')
  );
  const [currency, setCurrency] = useState<Currency>(
    editingExpense?.currency || (prelinkedHotelId ? 'KRW' : 'USD')
  );
  const [title, setTitle] = useState<string>(
    editingExpense?.title || (prelinkedTitle ? `${prelinkedTitle} 비용` : '')
  );
  const [amountStr, setAmountStr] = useState<string>(
    editingExpense ? String(editingExpense.amount) : ''
  );
  const [memo, setMemo] = useState<string>(editingExpense?.memo || '');

  const initialLinkedVal = editingExpense?.linkedItemId
    ? `${editingExpense.linkedDay || 1}::${editingExpense.linkedItemId}`
    : prelinkedItemId && prelinkedDay
      ? `${prelinkedDay}::${prelinkedItemId}`
      : '';
  const [linkedVal, setLinkedVal] = useState<string>(initialLinkedVal);
  const [linkedHotelId, setLinkedHotelId] = useState<string>(
    editingExpense?.linkedHotelId || prelinkedHotelId || ''
  );

  const scheduleOptions = useMemo(() => {
    const opts: { value: string; label: string }[] = [];
    state.days.forEach((d) => {
      d.items.forEach((it) => {
        opts.push({
          value: `${d.day}::${it.id}`,
          label: `Day ${d.day} (${d.dateStr}) · ${it.title}`,
        });
      });
    });
    return opts;
  }, [state.days]);

  const parsedAmount = Number(amountStr || 0);
  const convertedPreview =
    currency === 'USD'
      ? `약 ${formatKRW(toKRW(parsedAmount, 'USD', state.exchangeRate))} (1$=${state.exchangeRate.toLocaleString('ko-KR')}원)`
      : `약 ${formatUSD(parsedAmount / state.exchangeRate)} 상당`;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      showToast('항목명을 입력해 주세요');
      return;
    }

    let linkedDay: number | undefined;
    let linkedItemId: string | undefined;
    if (linkedVal) {
      const [dStr, iId] = linkedVal.split('::');
      linkedDay = Number(dStr);
      linkedItemId = iId;
    }

    upsertExpense({
      id: editingExpense?.id || `exp-${Date.now()}`,
      category,
      status,
      currency,
      title: trimmed,
      amount: Number.isFinite(parsedAmount) ? parsedAmount : 0,
      linkedDay,
      linkedItemId,
      linkedHotelId: linkedHotelId || undefined,
      memo: memo.trim(),
    });
    onClose();
  };

  return (
    <ModalSheet
      title={editingExpense ? '비용 항목 수정' : '새 비용 추가'}
      subtitle="원화(₩)와 달러($) 중 편한 단위로 입력하면 자동 환산됩니다"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-xs font-bold text-[#4E5968] block mb-1">
              카테고리
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 font-bold outline-none"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-[#4E5968] block mb-1">
              결제 상태
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ExpenseStatus)}
              className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 font-bold outline-none"
            >
              {EXPENSE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            통화 선택 및 금액
          </label>
          <div className="flex gap-2">
            <div className="flex bg-[#F2F4F6] p-1 rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => setCurrency('USD')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  currency === 'USD'
                    ? 'bg-white text-[#3182F6] shadow-xs'
                    : 'text-[#4E5968]'
                }`}
              >
                달러 ($)
              </button>
              <button
                type="button"
                onClick={() => setCurrency('KRW')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  currency === 'KRW'
                    ? 'bg-white text-[#3182F6] shadow-xs'
                    : 'text-[#4E5968]'
                }`}
              >
                원화 (₩)
              </button>
            </div>

            <input
              type="number"
              step={currency === 'USD' ? '0.01' : '1'}
              min={0}
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              placeholder={currency === 'USD' ? '예: 45' : '예: 568370'}
              className="flex-1 min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 font-extrabold text-base tabular-nums outline-none focus:bg-white focus:ring-1 focus:ring-[#3182F6]"
            />
          </div>
          {parsedAmount > 0 && (
            <p className="text-xs text-[#3182F6] font-semibold mt-1 tabular-nums">
              {convertedPreview}
            </p>
          )}
        </div>

        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            항목명
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="예: 코나 인 레스토랑 저녁 식사"
            className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 font-semibold outline-none focus:bg-white focus:ring-1 focus:ring-[#3182F6]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="text-xs font-bold text-[#4E5968] block mb-1">
              연결할 숙소 (선택)
            </label>
            <select
              value={linkedHotelId}
              onChange={(e) => setLinkedHotelId(e.target.value)}
              className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium outline-none"
            >
              <option value="">숙소 연결 안 함</option>
              {state.hotels.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} ({h.nights})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-[#4E5968] block mb-1">
              연결할 일정 장소 (선택)
            </label>
            <select
              value={linkedVal}
              onChange={(e) => setLinkedVal(e.target.value)}
              className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium outline-none"
            >
              <option value="">일정 연결 안 함</option>
              {scheduleOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            메모 (선택)
          </label>
          <input
            type="text"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder="예: 2인 합계 · 팁 포함"
            className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 outline-none focus:bg-white focus:ring-1 focus:ring-[#3182F6]"
          />
        </div>

        <button
          type="submit"
          className="w-full min-h-[46px] bg-[#3182F6] hover:bg-[#1B64DA] text-white font-bold py-3 rounded-2xl transition-colors"
        >
          저장하기
        </button>
      </form>
    </ModalSheet>
  );
}
