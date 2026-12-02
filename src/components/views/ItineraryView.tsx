import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Link2,
  Map as MapIcon,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useTrip } from '../../context/TripContext';
import { ScheduleItem } from '../../types/trip';
import {
  formatExpensePrimary,
  formatKRW,
  sanitizeExternalUrl,
  toKRW,
} from '../../utils/format';
import { HawaiiTripMap } from '../map/HawaiiTripMap';

interface ItineraryViewProps {
  onOpenScheduleModal: (dayNum: number, item?: ScheduleItem) => void;
  onOpenExpenseForItem: (dayNum: number, item: ScheduleItem) => void;
}

type MobileViewMode = 'both' | 'map' | 'list';

export function ItineraryView({
  onOpenScheduleModal,
  onOpenExpenseForItem,
}: ItineraryViewProps) {
  const {
    state,
    selectedDay,
    setSelectedDay,
    focusedItemId,
    setFocusedItemId,
    quickEditMode,
    setQuickEditMode,
    deleteScheduleItem,
    moveScheduleItem,
    updateScheduleMemoInline,
    unlinkClipFromScheduleItem,
  } = useTrip();

  const [mobileMode, setMobileMode] = useState<MobileViewMode>('both');

  const targetDays =
    selectedDay === 'all'
      ? state.days
      : state.days.filter((d) => d.day === selectedDay);

  const activeDayForAdd = selectedDay === 'all' ? 1 : selectedDay;

  return (
    <section className="space-y-4">
      {/* 일차 선택 + 빠른 편집 + 일정 추가 바 */}
      <div className="bg-white rounded-2xl border border-[#E5E8EB] p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 flex-1">
            <button
              type="button"
              onClick={() => {
                setSelectedDay('all');
                setFocusedItemId(null);
              }}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors ${
                selectedDay === 'all'
                  ? 'bg-[#191F28] text-white'
                  : 'bg-[#F2F4F6] text-[#4E5968] hover:text-[#191F28]'
              }`}
            >
              전체 (8일)
            </button>

            {state.days.map((d) => {
              const isActive = selectedDay === d.day;
              const activeBg =
                d.island === 'bigisland' ? 'bg-[#3182F6]' : 'bg-[#00B894]';
              return (
                <button
                  key={d.day}
                  type="button"
                  onClick={() => {
                    setSelectedDay(d.day);
                    setFocusedItemId(null);
                  }}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                    isActive
                      ? `${activeBg} text-white`
                      : 'bg-[#F2F4F6] text-[#4E5968] hover:text-[#191F28]'
                  }`}
                >
                  D{d.day} · {d.dateStr}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onOpenScheduleModal(activeDayForAdd)}
            className="hidden sm:inline-flex shrink-0 min-h-[40px] items-center gap-1.5 bg-[#E8F3FF] hover:bg-[#3182F6] text-[#1B64DA] hover:text-white font-bold text-xs sm:text-sm px-3.5 py-2 rounded-xl transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>일정 추가</span>
          </button>
        </div>

        {/* 빠른 편집 모드 & 모바일 뷰 전환 */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F2F4F6]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={quickEditMode}
              onClick={() => setQuickEditMode(!quickEditMode)}
              className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                quickEditMode
                  ? 'bg-[#3182F6] text-white'
                  : 'bg-[#F2F4F6] text-[#4E5968] hover:text-[#191F28]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>빠른 편집 {quickEditMode ? '켜짐' : '꺼짐'}</span>
            </button>
            <span className="hidden sm:inline text-xs text-[#8B95A1]">
              {quickEditMode
                ? '순서 이동과 메모 즉시 수정이 활성화되었습니다'
                : '블로그 보며 여러 일정을 고칠 때 빠른 편집을 켜보세요'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex lg:hidden items-center bg-[#F2F4F6] p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setMobileMode('both')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                  mobileMode === 'both'
                    ? 'bg-white text-[#191F28] shadow-xs'
                    : 'text-[#4E5968]'
                }`}
              >
                함께
              </button>
              <button
                type="button"
                onClick={() => setMobileMode('map')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap inline-flex items-center gap-1 ${
                  mobileMode === 'map'
                    ? 'bg-white text-[#191F28] shadow-xs'
                    : 'text-[#4E5968]'
                }`}
              >
                <MapIcon className="w-3 h-3" />
                <span>지도</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileMode('list')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                  mobileMode === 'list'
                    ? 'bg-white text-[#191F28] shadow-xs'
                    : 'text-[#4E5968]'
                }`}
              >
                목록
              </button>
            </div>

            <button
              type="button"
              onClick={() => onOpenScheduleModal(activeDayForAdd)}
              className="sm:hidden inline-flex shrink-0 min-h-[38px] items-center gap-1 bg-[#E8F3FF] text-[#1B64DA] font-bold text-xs px-3 py-1.5 rounded-xl whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>추가</span>
            </button>
          </div>
        </div>
      </div>

      {/* 데스크톱 2단 / 모바일 전환 레이아웃 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* 우측 Google 지도 (모바일에서는 상단, 데스크톱에서는 우측 고정) */}
        <div
          className={`lg:col-span-5 lg:sticky lg:top-[72px] order-1 lg:order-2 ${
            mobileMode === 'list' ? 'hidden lg:block' : 'block'
          }`}
        >
          <HawaiiTripMap tall={mobileMode === 'map'} />
        </div>

        {/* 좌측 타임라인 */}
        <div
          className={`lg:col-span-7 order-2 lg:order-1 space-y-4 ${
            mobileMode === 'map' ? 'hidden lg:block' : 'block'
          }`}
        >
          {targetDays.map((dayObj) => {
            const isBigIsland = dayObj.island === 'bigisland';
            const accentColor = isBigIsland ? 'bg-[#3182F6]' : 'bg-[#00B894]';
            const islandLabel = isBigIsland
              ? '빅아일랜드 · 코나'
              : '오아후 · 와이키키';

            const dayTotalKRW = dayObj.items.reduce((sum, item) => {
              const itemExps = state.expenses.filter(
                (e) => e.linkedItemId === item.id
              );
              return (
                sum +
                itemExps.reduce(
                  (s, e) => s + toKRW(e.amount, e.currency, state.exchangeRate),
                  0
                )
              );
            }, 0);

            return (
              <article
                key={dayObj.day}
                className="bg-white rounded-2xl border border-[#E5E8EB] p-4 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 pb-4 mb-4 border-b border-[#F2F4F6]">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#4E5968] mb-1">
                      <span
                        className={`font-bold ${
                          isBigIsland ? 'text-[#3182F6]' : 'text-[#00B894]'
                        }`}
                      >
                        {islandLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        일정 {dayObj.items.length}곳
                      </span>
                      {dayTotalKRW > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-bold text-[#191F28] tabular-nums">
                            연결 비용 {formatKRW(dayTotalKRW)}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="text-base sm:text-lg font-extrabold text-[#191F28]">
                      Day {dayObj.day} · {dayObj.dateStr} — {dayObj.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#4E5968] mt-0.5">
                      {dayObj.subtitle}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenScheduleModal(dayObj.day)}
                    className="shrink-0 min-h-[40px] inline-flex items-center gap-1 text-xs font-bold text-[#1B64DA] bg-[#E8F3FF] hover:bg-[#3182F6] hover:text-white px-3 py-2 rounded-xl transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>장소 추가</span>
                  </button>
                </div>

                {dayObj.items.length === 0 ? (
                  <div className="py-8 text-center space-y-2">
                    <p className="text-sm text-[#8B95A1]">
                      등록된 일정이 없습니다.
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenScheduleModal(dayObj.day)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#3182F6] hover:underline"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>첫 번째 장소 등록하기</span>
                    </button>
                  </div>
                ) : (
                  <div>
                    {dayObj.items.map((item, idx) => {
                      const isLast = idx === dayObj.items.length - 1;
                      const isFocused = focusedItemId === item.id;
                      const linkedExpenses = state.expenses.filter(
                        (e) => e.linkedItemId === item.id
                      );
                      const linkedClips = state.blogClips.filter((clip) =>
                        (item.linkedClipIds || []).includes(clip.id)
                      );

                      return (
                        <div
                          key={item.id}
                          className={`relative pl-8 ${isLast ? 'pb-0' : 'pb-5'}`}
                        >
                          {!isLast && (
                            <div className="absolute left-[11px] top-7 bottom-0 w-[2px] bg-[#E5E8EB]" />
                          )}

                          <div
                            className={`absolute left-0 top-1.5 w-6 h-6 rounded-full ${accentColor} text-white text-[11px] font-extrabold flex items-center justify-center tabular-nums shadow-xs`}
                          >
                            {idx + 1}
                          </div>

                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => setFocusedItemId(item.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setFocusedItemId(item.id);
                              }
                            }}
                            className={`rounded-2xl p-3.5 sm:p-4 transition-colors cursor-pointer ${
                              isFocused
                                ? 'bg-[#E8F3FF]/70 ring-1 ring-[#3182F6]/40'
                                : 'bg-[#F7F9FB] hover:bg-[#E8F3FF]/45'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#4E5968]">
                                  <span className="font-extrabold text-[#191F28] tabular-nums">
                                    {item.time}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-semibold">
                                    {item.category}
                                  </span>
                                  {item.address && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="truncate max-w-[200px] text-[#8B95A1]">
                                        {item.address}
                                      </span>
                                    </>
                                  )}
                                </div>
                                <h4 className="text-sm sm:text-base font-bold text-[#191F28] mt-1">
                                  {item.title}
                                </h4>
                              </div>

                              <div
                                className="flex items-center gap-0.5 shrink-0"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {quickEditMode && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={idx === 0}
                                      onClick={() =>
                                        moveScheduleItem(dayObj.day, item.id, 'up')
                                      }
                                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#4E5968] hover:bg-white disabled:opacity-30"
                                      aria-label="위로 이동"
                                      title="위로 이동"
                                    >
                                      <ArrowUp className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={idx === dayObj.items.length - 1}
                                      onClick={() =>
                                        moveScheduleItem(
                                          dayObj.day,
                                          item.id,
                                          'down'
                                        )
                                      }
                                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#4E5968] hover:bg-white disabled:opacity-30"
                                      aria-label="아래로 이동"
                                      title="아래로 이동"
                                    >
                                      <ArrowDown className="w-4 h-4" />
                                    </button>
                                  </>
                                )}

                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenExpenseForItem(dayObj.day, item)
                                  }
                                  className="min-h-[36px] px-2.5 flex items-center gap-1 rounded-lg text-xs font-bold text-[#3182F6] hover:bg-white transition-colors whitespace-nowrap"
                                  title="이 장소에 비용 연결"
                                >
                                  <Wallet className="w-3.5 h-3.5" />
                                  <span className="hidden sm:inline">비용</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenScheduleModal(dayObj.day, item)
                                  }
                                  className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#8B95A1] hover:text-[#3182F6] hover:bg-white"
                                  aria-label="일정 수정"
                                  title="일정 수정"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    deleteScheduleItem(dayObj.day, item.id)
                                  }
                                  className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#8B95A1] hover:text-[#F04452] hover:bg-white"
                                  aria-label="일정 삭제"
                                  title="일정 삭제"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {quickEditMode ? (
                              <div
                                className="mt-2"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <textarea
                                  rows={2}
                                  value={item.memo}
                                  onChange={(e) =>
                                    updateScheduleMemoInline(
                                      dayObj.day,
                                      item.id,
                                      e.target.value
                                    )
                                  }
                                  placeholder="메모를 바로 입력하세요..."
                                  className="w-full text-xs sm:text-sm bg-white border border-[#E5E8EB] focus:border-[#3182F6] rounded-xl px-3 py-2 text-[#191F28] outline-none"
                                />
                              </div>
                            ) : (
                              item.memo && (
                                <p className="text-xs sm:text-sm text-[#4E5968] mt-1.5 leading-relaxed">
                                  {item.memo}
                                </p>
                              )
                            )}

                            {item.transport && (
                              <p className="text-xs font-medium text-[#4E5968] mt-2">
                                이동 · {item.transport}
                              </p>
                            )}

                            {/* 연결된 비용 목록 (인라인) */}
                            {linkedExpenses.length > 0 && (
                              <div
                                className="mt-2.5 pt-2 border-t border-[#E5E8EB]/80 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {linkedExpenses.map((exp) => {
                                  const fmt = formatExpensePrimary(
                                    exp.amount,
                                    exp.currency,
                                    state.exchangeRate
                                  );
                                  return (
                                    <span
                                      key={exp.id}
                                      className="inline-flex items-center gap-1.5 text-[#191F28]"
                                    >
                                      <span className="font-semibold text-[#4E5968]">
                                        {exp.title}
                                      </span>
                                      <strong className="font-extrabold text-[#3182F6] tabular-nums">
                                        {fmt.primary}
                                      </strong>
                                      {fmt.secondary && (
                                        <span className="text-[#8B95A1] tabular-nums">
                                          ({fmt.secondary})
                                        </span>
                                      )}
                                      <span className="text-[#8B95A1]">
                                        · {exp.status}
                                      </span>
                                    </span>
                                  );
                                })}
                              </div>
                            )}

                            {/* 연결된 블로그 스크랩 목록 */}
                            {linkedClips.length > 0 && (
                              <div
                                className="mt-2 pt-2 border-t border-[#E5E8EB]/80 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {linkedClips.map((clip) => {
                                  const safeUrl = sanitizeExternalUrl(clip.url);
                                  return (
                                    <span
                                      key={clip.id}
                                      className="inline-flex items-center gap-1.5 text-[#1B64DA]"
                                    >
                                      <Link2 className="w-3 h-3 shrink-0" />
                                      {safeUrl ? (
                                        <a
                                          href={safeUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="font-semibold hover:underline inline-flex items-center gap-1"
                                        >
                                          <span>{clip.title}</span>
                                          <ExternalLink className="w-3 h-3" />
                                        </a>
                                      ) : (
                                        <span className="font-semibold">
                                          {clip.title}
                                        </span>
                                      )}
                                      {quickEditMode && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            unlinkClipFromScheduleItem(
                                              dayObj.day,
                                              item.id,
                                              clip.id
                                            )
                                          }
                                          className="text-[#8B95A1] hover:text-[#F04452] ml-0.5"
                                          title="스크랩 연결 해제"
                                        >
                                          ×
                                        </button>
                                      )}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
