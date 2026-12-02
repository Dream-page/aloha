import { ChangeEvent, FormEvent, useMemo, useRef, useState } from 'react';
import {
  Cloud,
  Copy,
  Download,
  Link2,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { useTrip } from '../../context/TripContext';
import { FlightInfo, HotelInfo } from '../../types/trip';
import { formatKRW, formatUSD, toKRW } from '../../utils/format';
import { ModalSheet } from './ModalSheet';

export function TitleModal({ onClose }: { onClose: () => void }) {
  const { state, updateTripTitle } = useTrip();
  const [title, setTitle] = useState(state.tripTitle);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (title.trim()) {
      updateTripTitle(title.trim());
    }
    onClose();
  };

  return (
    <ModalSheet title="여행 제목 수정" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full min-h-[44px] bg-[#F2F4F6] rounded-2xl px-4 py-3 text-base font-bold outline-none focus:bg-white focus:ring-2 focus:ring-[#3182F6]"
        />
        <button
          type="submit"
          className="w-full min-h-[46px] bg-[#3182F6] hover:bg-[#1B64DA] text-white font-bold py-3 rounded-2xl"
        >
          저장하기
        </button>
      </form>
    </ModalSheet>
  );
}

export function CarModal({ onClose }: { onClose: () => void }) {
  const { state, updateRentalCar } = useTrip();
  const [status, setStatus] = useState<'차종 미정' | '확정'>(
    state.rentalCar.status
  );
  const [model, setModel] = useState(state.rentalCar.model);
  const [company, setCompany] = useState(state.rentalCar.company);
  const [driver, setDriver] = useState(state.rentalCar.driver);
  const [memo, setMemo] = useState(state.rentalCar.memo);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    updateRentalCar({
      ...state.rentalCar,
      status,
      model: model.trim() || '미정',
      company: company.trim(),
      driver: driver.trim(),
      memo: memo.trim(),
    });
    onClose();
  };

  return (
    <ModalSheet title="렌터카 정보 수정" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3 text-sm">
        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            진행 상태
          </label>
          <select
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as '차종 미정' | '확정')
            }
            className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 font-bold outline-none"
          >
            <option value="차종 미정">차종 미정</option>
            <option value="확정">차종 · 예약 확정</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            희망 / 확정 차종
          </label>
          <input
            type="text"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 font-semibold outline-none"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            렌터카 업체 및 예약번호
          </label>
          <input
            type="text"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 outline-none"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            운전자 및 필요 서류
          </label>
          <input
            type="text"
            value={driver}
            onChange={(e) => setDriver(e.target.value)}
            className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 outline-none"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            메모
          </label>
          <textarea
            rows={2}
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            className="w-full bg-[#F2F4F6] rounded-xl px-3.5 py-2.5 outline-none"
          />
        </div>
        <button
          type="submit"
          className="w-full min-h-[46px] bg-[#3182F6] hover:bg-[#1B64DA] text-white font-bold py-3 rounded-2xl"
        >
          저장하기
        </button>
      </form>
    </ModalSheet>
  );
}

export function HotelModal({
  hotel,
  onClose,
}: {
  hotel: HotelInfo;
  onClose: () => void;
}) {
  const { state, updateHotel, upsertExpense } = useTrip();
  const linkedExpense = state.expenses.find((e) => e.linkedHotelId === hotel.id);

  const [name, setName] = useState(hotel.name);
  const [checkIn, setCheckIn] = useState(hotel.checkIn);
  const [checkOut, setCheckOut] = useState(hotel.checkOut);
  const [priceText, setPriceText] = useState(hotel.priceText);
  const [perks, setPerks] = useState(hotel.perks);
  const [memo, setMemo] = useState(hotel.memo);
  const [expenseAmount, setExpenseAmount] = useState(
    linkedExpense ? String(linkedExpense.amount) : ''
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    updateHotel({
      ...hotel,
      name: name.trim() || hotel.name,
      checkIn: checkIn.trim(),
      checkOut: checkOut.trim(),
      priceText: priceText.trim(),
      perks: perks.trim(),
      memo: memo.trim(),
    });

    const parsedAmt = Number(expenseAmount);
    if (linkedExpense && Number.isFinite(parsedAmt) && expenseAmount.trim() !== '') {
      upsertExpense({
        ...linkedExpense,
        amount: parsedAmt,
      });
    } else if (!linkedExpense && Number.isFinite(parsedAmt) && parsedAmt > 0) {
      upsertExpense({
        id: `exp-${Date.now()}`,
        category: '숙소',
        title: `${name.trim() || hotel.name} (${hotel.nights})`,
        amount: parsedAmt,
        currency: 'KRW',
        status: '사전확정',
        linkedHotelId: hotel.id,
        memo: priceText.trim(),
      });
    }
    onClose();
  };

  return (
    <ModalSheet title="숙소 정보 수정" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3 text-sm">
        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            호텔명
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 font-bold outline-none"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs font-bold text-[#4E5968] block mb-1">
              체크인
            </label>
            <input
              type="text"
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-[#4E5968] block mb-1">
              체크아웃
            </label>
            <input
              type="text"
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 outline-none"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className="text-xs font-bold text-[#4E5968] block mb-1">
              가계부 연동 금액 ({linkedExpense?.currency === 'USD' ? '$' : '원'})
            </label>
            <input
              type="number"
              step={linkedExpense?.currency === 'USD' ? '0.01' : '1'}
              min={0}
              value={expenseAmount}
              onChange={(e) => setExpenseAmount(e.target.value)}
              placeholder="예: 568370"
              className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 font-extrabold tabular-nums outline-none focus:bg-white focus:ring-1 focus:ring-[#3182F6]"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-[#4E5968] block mb-1">
              객실 · 포함 조건
            </label>
            <input
              type="text"
              value={priceText}
              onChange={(e) => setPriceText(e.target.value)}
              placeholder="예: 조식 포함 · 킹 베드"
              className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 outline-none"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            객실 타입 · 혜택
          </label>
          <input
            type="text"
            value={perks}
            onChange={(e) => setPerks(e.target.value)}
            className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 outline-none"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            예약번호 및 메모
          </label>
          <textarea
            rows={2}
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            className="w-full bg-[#F2F4F6] rounded-xl px-3.5 py-2.5 outline-none"
          />
        </div>
        <button
          type="submit"
          className="w-full min-h-[46px] bg-[#3182F6] hover:bg-[#1B64DA] text-white font-bold py-3 rounded-2xl"
        >
          저장하기
        </button>
      </form>
    </ModalSheet>
  );
}

export function FlightModal({
  editingFlight,
  onClose,
}: {
  editingFlight?: FlightInfo;
  onClose: () => void;
}) {
  const { upsertFlight } = useTrip();
  const [leg, setLeg] = useState(editingFlight?.leg || '주내선 이동');
  const [date, setDate] = useState(editingFlight?.date || '2027.01.03(일)');
  const [airline, setAirline] = useState(
    editingFlight?.airline || '알래스카·하와이안'
  );
  const [code, setCode] = useState(editingFlight?.code || '');
  const [from, setFrom] = useState(editingFlight?.from || '호놀룰루 (HNL)');
  const [to, setTo] = useState(editingFlight?.to || '코나 (KOA)');
  const [time, setTime] = useState(editingFlight?.time || '16:30 → 17:17');
  const [memo, setMemo] = useState(editingFlight?.memo || '');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    upsertFlight({
      id: editingFlight?.id || `fl-${Date.now()}`,
      leg: leg.trim() || '항공 이동',
      date: date.trim(),
      airline: airline.trim(),
      code: code.trim(),
      from: from.trim(),
      to: to.trim(),
      time: time.trim(),
      memo: memo.trim(),
    });
    onClose();
  };

  return (
    <ModalSheet
      title={editingFlight ? '항공 구간 수정' : '항공 구간 추가'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-3 text-sm">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs font-bold text-[#4E5968] block mb-1">
              구간 구분
            </label>
            <input
              type="text"
              value={leg}
              onChange={(e) => setLeg(e.target.value)}
              className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 font-semibold outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-[#4E5968] block mb-1">
              날짜
            </label>
            <input
              type="text"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 font-semibold outline-none"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs font-bold text-[#4E5968] block mb-1">
              항공사
            </label>
            <input
              type="text"
              value={airline}
              onChange={(e) => setAirline(e.target.value)}
              className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-[#4E5968] block mb-1">
              편명
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="예: AS1168"
              className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 outline-none"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs font-bold text-[#4E5968] block mb-1">
              출발지
            </label>
            <input
              type="text"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-[#4E5968] block mb-1">
              도착지
            </label>
            <input
              type="text"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 outline-none"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            출도착 시간
          </label>
          <input
            type="text"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 font-bold outline-none"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            터미널 / 수하물 메모
          </label>
          <input
            type="text"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 outline-none"
          />
        </div>
        <button
          type="submit"
          className="w-full min-h-[46px] bg-[#3182F6] hover:bg-[#1B64DA] text-white font-bold py-3 rounded-2xl"
        >
          저장하기
        </button>
      </form>
    </ModalSheet>
  );
}

export function ShareBackupModal({ onClose }: { onClose: () => void }) {
  const {
    state,
    syncStatus,
    lastSavedAt,
    exportJsonBackup,
    importJsonBackup,
    resetToDefault,
    showToast,
  } = useTrip();
  const [tab, setTab] = useState<'cloud' | 'share' | 'backup'>('cloud');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isDevPreviewHost =
    typeof window !== 'undefined' &&
    window.location.hostname.startsWith('ais-dev-');

  const sharedUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const origin = isDevPreviewHost
      ? window.location.origin.replace('://ais-dev-', '://ais-pre-')
      : window.location.origin;
    return `${origin}${window.location.pathname}`;
  }, [isDevPreviewHost]);

  const shareText = useMemo(() => {
    const totalKRW = state.expenses.reduce(
      (sum, item) => sum + toKRW(item.amount, item.currency, state.exchangeRate),
      0
    );
    const usdDirect = state.expenses
      .filter((e) => e.currency === 'USD')
      .reduce((s, e) => s + e.amount, 0);

    const dayLines = state.days
      .map((d) => {
        const spots = d.items.map((i) => `${i.time} ${i.title}`).join(' → ');
        return `• Day ${d.day} ${d.dateStr} [${
          d.island === 'bigisland' ? '코나' : '오아후'
        }]: ${d.title}\n  (${spots})`;
      })
      .join('\n');

    return (
      `[${state.tripTitle}] 7박 8일 일정표\n` +
      `기간: ${state.dateRangeLabel}\n\n` +
      `확정 숙소\n` +
      state.hotels
        .map((h) => `• ${h.region} (${h.nights}): ${h.name}`)
        .join('\n') +
      `\n\n이동 수단\n` +
      `• 빅아일랜드(1/3~7): 코나 공항 4일 풀 렌트 (${state.rentalCar.model})\n` +
      `• 오아후(1/7~10): 기본 우버 이동 + 1/8(금) 와이키키 당일 렌트(08:00~16:00)\n\n` +
      `한눈에 보는 8일 코스\n${dayLines}\n\n` +
      `예상 경비 (2인, 1$=${state.exchangeRate.toLocaleString('ko-KR')}원 기준)\n` +
      `• 총 합계: 약 ${formatKRW(totalKRW)} (1인당 ${formatKRW(
        Math.round(totalKRW / 2)
      )})\n` +
      `• 달러 지출 포함분: ${formatUSD(usdDirect)}`
    );
  }, [state]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      showToast('복사 완료! 카카오톡에 붙여넣기 하세요');
      onClose();
    } catch {
      showToast('아래 텍스트를 길게 눌러 복사해 주세요');
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(sharedUrl);
      showToast('공유 링크가 복사되었어요! 어느 폰에서든 바로 열립니다');
    } catch {
      showToast('아래 링크를 길게 눌러 복사해 주세요');
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = importJsonBackup(text);
    if (ok) onClose();
  };

  return (
    <ModalSheet
      title="실시간 링크 공유 · 백업"
      subtitle="로그인 없이 링크만 열어도 수정한 내용이 모든 기기에 실시간 반영됩니다"
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-3 bg-[#F2F4F6] p-1 rounded-xl gap-1">
          <button
            type="button"
            onClick={() => setTab('cloud')}
            className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors ${
              tab === 'cloud'
                ? 'bg-white text-[#191F28] shadow-xs'
                : 'text-[#4E5968]'
            }`}
          >
            실시간 링크
          </button>
          <button
            type="button"
            onClick={() => setTab('share')}
            className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors ${
              tab === 'share'
                ? 'bg-white text-[#191F28] shadow-xs'
                : 'text-[#4E5968]'
            }`}
          >
            카톡 텍스트
          </button>
          <button
            type="button"
            onClick={() => setTab('backup')}
            className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors ${
              tab === 'backup'
                ? 'bg-white text-[#191F28] shadow-xs'
                : 'text-[#4E5968]'
            }`}
          >
            파일 백업
          </button>
        </div>

        {tab === 'cloud' && (
          <div className="space-y-4 text-sm">
            <div className="bg-[#F8FAFC] border border-[#E5E8EB] rounded-2xl p-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#E8F3FF] text-[#3182F6] flex items-center justify-center shrink-0">
                  <Cloud className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#00B894]">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        syncStatus === 'connected' ? 'bg-[#00B894]' : 'bg-[#F59E0B]'
                      }`}
                    />
                    <span>
                      {syncStatus === 'connected'
                        ? '클라우드 실시간 동기화 켜짐'
                        : '클라우드 연결 확인 중'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#4E5968] mt-0.5 tabular-nums">
                    최근 동기화: {lastSavedAt}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-[#E8F3FF]/60 border border-[#D4E6FF] rounded-2xl p-4 space-y-2.5">
              <span className="text-xs font-extrabold text-[#1B64DA] inline-flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5" />
                <span>엄마 · 아빠 폰에 보낼 링크</span>
              </span>
              <input
                type="text"
                readOnly
                value={sharedUrl}
                className="w-full bg-white text-xs text-[#191F28] rounded-xl px-3 py-2 border border-[#D4E6FF] outline-none"
              />
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="w-full min-h-[42px] bg-[#3182F6] hover:bg-[#1B64DA] text-white font-bold text-xs sm:text-sm rounded-xl inline-flex items-center justify-center gap-1.5"
              >
                <Copy className="w-4 h-4" />
                <span>공유 링크 복사하기</span>
              </button>
              <p className="text-[11px] text-[#4E5968] leading-relaxed">
                별도 로그인 없이 이 링크만 열면 어느 폰에서나 내가 수정한 최신 일정·가계부·메모가 바로 뜹니다.
              </p>
            </div>
          </div>
        )}

        {tab === 'share' && (
          <div className="space-y-3">
            <textarea
              readOnly
              rows={11}
              value={shareText}
              className="w-full bg-[#F2F4F6] text-xs sm:text-sm text-[#191F28] rounded-2xl p-4 leading-relaxed outline-none border border-[#E5E8EB]"
            />
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="w-full min-h-[46px] bg-[#3182F6] hover:bg-[#1B64DA] text-white font-bold py-3 rounded-2xl inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Copy className="w-4 h-4" />
              <span>일정 요약 전체 복사하기</span>
            </button>
          </div>
        )}

        {tab === 'backup' && (
          <div className="space-y-3 text-sm">
            <button
              type="button"
              onClick={exportJsonBackup}
              className="w-full min-h-[48px] bg-[#E8F3FF] hover:bg-[#3182F6] text-[#1B64DA] hover:text-white font-bold px-4 py-3 rounded-2xl flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>현재 여행 데이터 파일(.json) 내보내기</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full min-h-[48px] bg-[#F2F4F6] hover:bg-[#E5E8EB] text-[#191F28] font-bold px-4 py-3 rounded-2xl flex items-center justify-center gap-2 transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span>저장된 백업 파일(.json) 불러오기</span>
            </button>

            <div className="pt-3 border-t border-[#F2F4F6]">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="w-full min-h-[42px] text-xs font-bold text-[#8B95A1] hover:text-[#F04452] inline-flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>기본 7박 8일 일정으로 초기화</span>
                </button>
              ) : (
                <div className="bg-[#FFEBEE] rounded-2xl p-3.5 space-y-2.5 text-center">
                  <p className="text-xs font-bold text-[#F04452]">
                    수정하신 모든 내용이 기본 7박 8일 일정으로 되돌아갑니다. 진행할까요?
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        resetToDefault();
                        onClose();
                      }}
                      className="flex-1 min-h-[38px] bg-[#F04452] text-white text-xs font-bold rounded-xl"
                    >
                      초기화 확인
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="flex-1 min-h-[38px] bg-white text-[#4E5968] text-xs font-bold rounded-xl"
                    >
                      취소
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </ModalSheet>
  );
}
