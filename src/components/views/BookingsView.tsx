import { Car, Plus, Trash2, Wallet } from 'lucide-react';
import { useTrip } from '../../context/TripContext';
import { ExpenseItem, FlightInfo, HotelInfo } from '../../types/trip';
import { formatExpensePrimary, formatKRWCompact, toKRW } from '../../utils/format';

interface BookingsViewProps {
  onOpenCarModal: () => void;
  onOpenHotelModal: (hotel: HotelInfo) => void;
  onOpenFlightModal: (flight?: FlightInfo) => void;
  onOpenExpenseForHotel: (hotel: HotelInfo, existingExpense?: ExpenseItem) => void;
}

export function BookingsView({
  onOpenCarModal,
  onOpenHotelModal,
  onOpenFlightModal,
  onOpenExpenseForHotel,
}: BookingsViewProps) {
  const { state, updateRentalCar, deleteFlight } = useTrip();

  const quickSelectCar = (
    modelName: string,
    status: '차종 미정' | '확정'
  ) => {
    updateRentalCar({
      ...state.rentalCar,
      model: modelName,
      status,
    });
  };

  return (
    <section className="space-y-6">
      {/* 1. 빅아일랜드 렌터카 */}
      <div className="bg-white rounded-2xl border border-[#E5E8EB] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#FEF3C7] text-[#D97706] flex items-center justify-center shrink-0">
              <Car className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#4E5968] mb-0.5">
                <span
                  className={`font-bold ${
                    state.rentalCar.status === '확정'
                      ? 'text-[#00B894]'
                      : 'text-[#D97706]'
                  }`}
                >
                  {state.rentalCar.status}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  1/3(일) 코나 픽업 → 1/7(목) 코나 반납 (4일)
                </span>
              </div>
              <h2 className="text-lg font-extrabold text-[#191F28]">
                빅아일랜드 렌터카
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenCarModal}
            className="min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#F2F4F6] hover:bg-[#E5E8EB] text-[#191F28] transition-colors whitespace-nowrap"
          >
            상세 수정
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-[#F2F4F6] text-sm">
          <div>
            <span className="text-xs text-[#8B95A1] block mb-0.5">
              선택 차종
            </span>
            <strong className="font-bold text-[#191F28]">
              {state.rentalCar.model}
            </strong>
          </div>
          <div>
            <span className="text-xs text-[#8B95A1] block mb-0.5">
              주 운전자 · 면허
            </span>
            <strong className="font-bold text-[#191F28]">
              {state.rentalCar.driver}
            </strong>
          </div>
          <div>
            <span className="text-xs text-[#8B95A1] block mb-0.5">
              렌트 업체 · 예약번호
            </span>
            <strong className="font-bold text-[#191F28]">
              {state.rentalCar.company}
            </strong>
          </div>
        </div>

        <div className="pt-3 border-t border-[#F2F4F6] space-y-2.5">
          <p className="text-xs font-semibold text-[#4E5968]">
            제네시스 G80 운전하시는 어머님 맞춤 추천 차종 (선택 시 바로 반영됩니다)
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                quickSelectCar('중형 SUV (투싼 / 스포티지급)', '확정')
              }
              className="min-h-[40px] text-xs font-bold px-3.5 py-2 rounded-xl bg-[#F2F4F6] hover:bg-[#E8F3FF] hover:text-[#1B64DA] text-[#191F28] transition-colors"
            >
              1순위 · 중형 SUV (투싼·스포티지)
            </button>
            <button
              type="button"
              onClick={() =>
                quickSelectCar('풀사이즈 세단 (쏘나타 / K5급)', '확정')
              }
              className="min-h-[40px] text-xs font-bold px-3.5 py-2 rounded-xl bg-[#F2F4F6] hover:bg-[#E8F3FF] hover:text-[#1B64DA] text-[#191F28] transition-colors"
            >
              2순위 · 풀사이즈 세단 (쏘나타·K5)
            </button>
            <button
              type="button"
              onClick={() =>
                quickSelectCar('미정 (현지 공항 직전 결정)', '차종 미정')
              }
              className="min-h-[40px] text-xs font-semibold px-3.5 py-2 rounded-xl bg-[#F2F4F6] text-[#8B95A1] hover:text-[#191F28] transition-colors"
            >
              미정으로 두기
            </button>
          </div>
          <p className="text-xs text-[#4E5968] pt-1">
            참고 · {state.rentalCar.memo}
          </p>
        </div>
      </div>

      {/* 2. 확정 숙소 */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-lg font-extrabold text-[#191F28]">
            숙소 정보 (총 7박)
          </h2>
          <span className="text-xs text-[#8B95A1]">
            체크인·예약번호를 수정할 수 있어요
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.hotels.map((h) => {
            const isBigIsland = h.island === 'bigisland';
            const linkedExpenses = state.expenses.filter(
              (e) => e.linkedHotelId === h.id
            );
            const primaryExpense = linkedExpenses[0];
            const totalHotelKRW = linkedExpenses.reduce(
              (sum, e) =>
                sum + toKRW(e.amount, e.currency, state.exchangeRate),
              0
            );

            return (
              <div
                key={h.id}
                className="bg-white rounded-2xl border border-[#E5E8EB] p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-xs mb-1">
                      <span
                        className={`font-bold ${
                          isBigIsland ? 'text-[#3182F6]' : 'text-[#00B894]'
                        }`}
                      >
                        {h.region}
                      </span>
                      <span aria-hidden="true" className="text-[#8B95A1]">
                        ·
                      </span>
                      <span className="font-bold text-[#4E5968] tabular-nums">
                        {h.nights}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-extrabold text-[#191F28]">
                      {h.name}
                    </h3>
                    <p className="text-xs text-[#8B95A1]">{h.engName}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenHotelModal(h)}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold bg-[#F2F4F6] hover:bg-[#E5E8EB] text-[#4E5968] hover:text-[#191F28] whitespace-nowrap"
                  >
                    수정
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#F2F4F6] text-xs">
                  <div>
                    <span className="text-[#8B95A1] block mb-0.5">체크인</span>
                    <strong className="text-[#191F28] font-bold tabular-nums">
                      {h.checkIn}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#8B95A1] block mb-0.5">
                      체크아웃
                    </span>
                    <strong className="text-[#191F28] font-bold tabular-nums">
                      {h.checkOut}
                    </strong>
                  </div>
                </div>

                <div className="space-y-2 text-xs sm:text-sm pt-3 border-t border-[#F2F4F6]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      {linkedExpenses.length > 0 ? (
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span className="text-base font-extrabold text-[#3182F6] tabular-nums">
                            {linkedExpenses.length === 1
                              ? formatExpensePrimary(
                                  primaryExpense.amount,
                                  primaryExpense.currency,
                                  state.exchangeRate
                                ).primary
                              : formatKRWCompact(totalHotelKRW)}
                          </span>
                          <span className="text-xs font-semibold text-[#4E5968]">
                            {primaryExpense.status} · {h.priceText}
                          </span>
                        </div>
                      ) : (
                        <p className="font-bold text-[#3182F6] tabular-nums">
                          {h.priceText}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenExpenseForHotel(h, primaryExpense)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#1B64DA] bg-[#E8F3FF] hover:bg-[#3182F6] hover:text-white px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Wallet className="w-3.5 h-3.5" />
                      <span>
                        {primaryExpense ? '가계부 금액 수정' : '가계부 비용 연결'}
                      </span>
                    </button>
                  </div>

                  <p className="text-[#4E5968]">{h.perks}</p>
                  <p className="text-xs text-[#8B95A1]">{h.memo}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. 항공 스케줄 */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-lg font-extrabold text-[#191F28]">
            항공 스케줄 ({state.flights.length}구간)
          </h2>
          <button
            type="button"
            onClick={() => onOpenFlightModal()}
            className="min-h-[38px] inline-flex items-center gap-1 text-xs font-bold text-[#1B64DA] bg-[#E8F3FF] hover:bg-[#3182F6] hover:text-white px-3.5 py-2 rounded-xl transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>구간 추가</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.flights.map((f) => (
            <div
              key={f.id}
              className="bg-white rounded-2xl border border-[#E5E8EB] p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#3182F6]">
                  {f.leg} · {f.date}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onOpenFlightModal(f)}
                    className="min-h-[36px] text-xs font-bold text-[#4E5968] hover:text-[#3182F6] px-2.5 py-1 rounded-lg bg-[#F2F4F6]"
                  >
                    수정
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteFlight(f.id)}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#8B95A1] hover:text-[#F04452] rounded-lg"
                    aria-label="항공 구간 삭제"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="min-w-0">
                  <div className="text-base font-extrabold text-[#191F28] truncate">
                    {f.from}
                  </div>
                  <div className="text-xs text-[#8B95A1] mt-0.5">출발지</div>
                </div>

                <div className="flex flex-col items-center px-2 shrink-0">
                  <span className="text-[11px] font-bold text-[#3182F6]">
                    {f.airline} · {f.code}
                  </span>
                  <div className="w-20 h-[1px] bg-[#E5E8EB] my-1.5" />
                  <span className="text-xs font-bold text-[#191F28] tabular-nums">
                    {f.time}
                  </span>
                </div>

                <div className="text-right min-w-0">
                  <div className="text-base font-extrabold text-[#191F28] truncate">
                    {f.to}
                  </div>
                  <div className="text-xs text-[#8B95A1] mt-0.5">도착지</div>
                </div>
              </div>

              {f.memo && (
                <p className="text-xs text-[#4E5968] pt-2 border-t border-[#F2F4F6]">
                  {f.memo}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
