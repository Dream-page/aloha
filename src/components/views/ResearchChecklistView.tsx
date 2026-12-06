import { FormEvent, useMemo, useState } from 'react';
import {
  Bookmark,
  ExternalLink,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useTrip } from '../../context/TripContext';
import {
  BlogClip,
  ChecklistItem,
  ClipRegion,
  MemoItem,
} from '../../types/trip';
import { sanitizeExternalUrl } from '../../utils/format';

interface ResearchChecklistViewProps {
  onOpenClipModal: (clip?: BlogClip) => void;
  onOpenMemoModal: (memo?: MemoItem) => void;
  onConvertClipToSchedule: (clip: BlogClip) => void;
}

const REGION_LABEL: Record<ClipRegion, string> = {
  bigisland: '빅아일랜드',
  oahu: '오아후',
  general: '공통',
};

export function ResearchChecklistView({
  onOpenClipModal,
  onOpenMemoModal,
  onConvertClipToSchedule,
}: ResearchChecklistViewProps) {
  const {
    state,
    deleteBlogClip,
    linkClipToScheduleItem,
    addChecklistItem,
    toggleChecklistItem,
    deleteChecklistItem,
    deleteMemo,
  } = useTrip();

  const [regionFilter, setRegionFilter] = useState<'all' | ClipRegion>('all');
  const [clipSearch, setClipSearch] = useState('');
  const [linkingClipId, setLinkingClipId] = useState<string | null>(null);
  const [linkTargetVal, setLinkTargetVal] = useState<string>('');

  const [newCheckCategory, setNewCheckCategory] =
    useState<ChecklistItem['category']>('필수서류');
  const [newCheckText, setNewCheckText] = useState('');

  const filteredClips = useMemo(() => {
    const q = clipSearch.trim().toLowerCase();
    return state.blogClips.filter((c) => {
      if (regionFilter !== 'all' && c.region !== regionFilter) return false;
      if (
        q &&
        !c.title.toLowerCase().includes(q) &&
        !c.notes.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.blogClips, regionFilter, clipSearch]);

  const allScheduleOptions = useMemo(() => {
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

  const handleConfirmLink = (clipId: string) => {
    const val = linkTargetVal || allScheduleOptions[0]?.value;
    if (!val) return;
    const [dayStr, itemId] = val.split('::');
    linkClipToScheduleItem(Number(dayStr), itemId, clipId);
    setLinkingClipId(null);
    setLinkTargetVal('');
  };

  const totalCheck = state.checklist.length;
  const doneCheck = state.checklist.filter((c) => c.done).length;
  const checkPct = totalCheck === 0 ? 0 : Math.round((doneCheck / totalCheck) * 100);

  const handleAddChecklist = (e: FormEvent) => {
    e.preventDefault();
    if (!newCheckText.trim()) return;
    addChecklistItem(newCheckCategory, newCheckText);
    setNewCheckText('');
  };

  return (
    <section className="space-y-5">
      {/* 1. 블로그 글 · URL 스크랩함 */}
      <div className="bg-white rounded-2xl border border-[#E5E8EB] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#191F28] flex items-center gap-2">
              <Bookmark className="w-5 h-5 text-[#3182F6]" />
              <span>블로그 글 · URL 스크랩함</span>
            </h2>
            <p className="text-xs sm:text-sm text-[#4E5968] mt-0.5">
              블로그·유튜브에서 본 맛집과 팁을 모아두고 원하는 날짜 일정에 바로 연결하세요
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenClipModal()}
            className="min-h-[40px] inline-flex items-center gap-1.5 bg-[#3182F6] hover:bg-[#1B64DA] text-white font-bold text-xs sm:text-sm px-4 py-2 rounded-xl transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>새 스크랩 저장</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#F2F4F6]">
          <div className="flex items-center gap-1 bg-[#F2F4F6] p-1 rounded-xl overflow-x-auto no-scrollbar">
            {(['all', 'bigisland', 'oahu', 'general'] as const).map((reg) => (
              <button
                key={reg}
                type="button"
                onClick={() => setRegionFilter(reg)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                  regionFilter === reg
                    ? 'bg-white text-[#191F28] shadow-xs'
                    : 'text-[#4E5968] hover:text-[#191F28]'
                }`}
              >
                {reg === 'all' ? '전체' : REGION_LABEL[reg]}
              </button>
            ))}
          </div>

          <div className="relative sm:w-64">
            <Search className="w-4 h-4 text-[#8B95A1] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={clipSearch}
              onChange={(e) => setClipSearch(e.target.value)}
              placeholder="스크랩 제목·내용 검색"
              className="w-full min-h-[38px] bg-[#F2F4F6] rounded-xl pl-9 pr-3 py-1.5 text-xs sm:text-sm outline-none focus:bg-white focus:ring-1 focus:ring-[#3182F6]"
            />
          </div>
        </div>

        {filteredClips.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <p className="text-sm text-[#8B95A1]">
              저장된 스크랩이 없습니다. 참고할 블로그 링크나 메모를 추가해 보세요.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredClips.map((clip) => {
              const safeUrl = sanitizeExternalUrl(clip.url);
              const isLinking = linkingClipId === clip.id;

              return (
                <article
                  key={clip.id}
                  className="bg-[#F7F9FB] rounded-2xl p-4 space-y-2.5 flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs text-[#4E5968]">
                        <span
                          className={`font-bold ${
                            clip.region === 'bigisland'
                              ? 'text-[#3182F6]'
                              : clip.region === 'oahu'
                                ? 'text-[#00B894]'
                                : 'text-[#4E5968]'
                          }`}
                        >
                          {REGION_LABEL[clip.region]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{clip.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums text-[#8B95A1]">
                          {clip.createdAt}
                        </span>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenClipModal(clip)}
                          className="p-1.5 text-[#8B95A1] hover:text-[#3182F6] rounded-lg"
                          aria-label="스크랩 수정"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBlogClip(clip.id)}
                          className="p-1.5 text-[#8B95A1] hover:text-[#F04452] rounded-lg"
                          aria-label="스크랩 삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-sm sm:text-base font-extrabold text-[#191F28] leading-snug">
                      {clip.title}
                    </h3>

                    {clip.notes && (
                      <p className="text-xs sm:text-sm text-[#4E5968] leading-relaxed whitespace-pre-line">
                        {clip.notes}
                      </p>
                    )}

                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#3182F6] hover:underline break-all"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate max-w-[260px]">
                          {safeUrl}
                        </span>
                      </a>
                    )}
                  </div>

                  <div className="pt-2 border-t border-[#E5E8EB]/80">
                    {isLinking ? (
                      <div className="space-y-2">
                        <select
                          value={linkTargetVal || allScheduleOptions[0]?.value || ''}
                          onChange={(e) => setLinkTargetVal(e.target.value)}
                          className="w-full bg-white border border-[#E5E8EB] rounded-xl px-2.5 py-2 text-xs font-semibold outline-none"
                        >
                          {allScheduleOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleConfirmLink(clip.id)}
                            className="flex-1 min-h-[36px] bg-[#3182F6] text-white text-xs font-bold rounded-xl"
                          >
                            연결 확정
                          </button>
                          <button
                            type="button"
                            onClick={() => setLinkingClipId(null)}
                            className="min-h-[36px] px-3 bg-white border border-[#E5E8EB] text-[#4E5968] text-xs font-bold rounded-xl"
                          >
                            취소
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setLinkingClipId(clip.id);
                            setLinkTargetVal(allScheduleOptions[0]?.value || '');
                          }}
                          className="min-h-[36px] inline-flex items-center gap-1 text-xs font-bold text-[#1B64DA] bg-[#E8F3FF] hover:bg-[#3182F6] hover:text-white px-3 py-1.5 rounded-xl transition-colors"
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          <span>기존 일정에 연결</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onConvertClipToSchedule(clip)}
                          className="min-h-[36px] inline-flex items-center gap-1 text-xs font-bold text-[#4E5968] bg-white border border-[#E5E8EB] hover:border-[#3182F6] hover:text-[#3182F6] px-3 py-1.5 rounded-xl transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>새 일정으로 추가</span>
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. 체크리스트 + 핵심 메모 2단 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* 좌측: 준비물 체크리스트 */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-[#E5E8EB] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-[#191F28]">
                사전 예약 · 준비물 체크리스트
              </h2>
              <p className="text-xs text-[#4E5968] mt-0.5 tabular-nums">
                총 {totalCheck}개 중 {doneCheck}개 준비 완료
              </p>
            </div>
            <span className="text-sm font-extrabold text-[#3182F6] tabular-nums">
              {checkPct}%
            </span>
          </div>

          <div className="w-full h-2.5 bg-[#F2F4F6] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#3182F6] rounded-full transition-all duration-300"
              style={{ width: `${checkPct}%` }}
            />
          </div>

          <form onSubmit={handleAddChecklist} className="flex gap-2">
            <select
              value={newCheckCategory}
              onChange={(e) =>
                setNewCheckCategory(
                  e.target.value as ChecklistItem['category']
                )
              }
              className="bg-[#F2F4F6] text-xs font-bold text-[#4E5968] rounded-xl px-2.5 py-2.5 outline-none"
            >
              <option value="필수서류">필수서류</option>
              <option value="의류·방한">의류·방한</option>
              <option value="상비약·기타">상비약·기타</option>
            </select>
            <input
              type="text"
              value={newCheckText}
              onChange={(e) => setNewCheckText(e.target.value)}
              placeholder="챙길 준비물 입력"
              className="flex-1 min-h-[42px] bg-[#F2F4F6] text-sm rounded-xl px-3.5 py-2 outline-none focus:bg-white focus:ring-1 focus:ring-[#3182F6]"
            />
            <button
              type="submit"
              className="min-h-[42px] bg-[#3182F6] hover:bg-[#1B64DA] text-white font-bold text-sm px-4 py-2 rounded-xl shrink-0"
            >
              추가
            </button>
          </form>

          <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
            {state.checklist.map((item) => {
              const priorityMatch = item.text.match(
                /^\[(완료|1순위|2순위|3순위|출국 전)\]\s*(.*)$/
              );
              const priorityTag = priorityMatch ? priorityMatch[1] : null;
              const displayBody = priorityMatch ? priorityMatch[2] : item.text;
              const tagStyle =
                priorityTag === '완료'
                  ? 'text-[#00B894] bg-[#E6F8F3]'
                  : priorityTag === '1순위'
                    ? 'text-[#F04452] bg-[#FFEBEE]'
                    : priorityTag === '2순위'
                      ? 'text-[#D97706] bg-[#FEF3C7]'
                      : priorityTag === '3순위'
                        ? 'text-[#1B64DA] bg-[#E8F3FF]'
                        : 'text-[#4E5968] bg-[#E5E8EB]/70';

              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl transition-colors ${
                    item.done ? 'bg-[#F7F9FB]' : 'bg-[#F2F4F6]/80'
                  }`}
                >
                  <label className="flex items-center gap-3 cursor-pointer flex-1 min-w-0 min-h-[36px]">
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() => toggleChecklistItem(item.id)}
                      className="w-5 h-5 accent-[#3182F6] cursor-pointer shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="text-[11px] font-bold text-[#8B95A1]">
                          {item.category}
                        </span>
                        {priorityTag && (
                          <span
                            className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md ${tagStyle}`}
                          >
                            {priorityTag}
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-sm font-semibold ${
                          item.done
                            ? 'line-through text-[#8B95A1]'
                            : 'text-[#191F28]'
                        }`}
                      >
                        {displayBody}
                      </span>
                    </div>
                  </label>
                  <button
                    type="button"
                    onClick={() => deleteChecklistItem(item.id)}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#8B95A1] hover:text-[#F04452] rounded-lg shrink-0"
                    aria-label="준비물 삭제"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* 우측: 핵심 여행 · 운전 메모장 */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-[#E5E8EB] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-[#191F28]">
                핵심 여행 · 운전 메모장
              </h2>
              <p className="text-xs text-[#4E5968] mt-0.5">
                현지 주의사항과 예약 팁을 정리해 두었어요
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenMemoModal()}
              className="min-h-[38px] inline-flex items-center gap-1 bg-[#E8F3FF] hover:bg-[#3182F6] text-[#1B64DA] hover:text-white font-bold text-xs px-3.5 py-2 rounded-xl transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>새 메모</span>
            </button>
          </div>

          <div className="space-y-3">
            {state.memos.map((m) => {
              const tagColor =
                m.tagColor === 'amber'
                  ? 'text-[#D97706]'
                  : m.tagColor === 'green'
                    ? 'text-[#00B894]'
                    : 'text-[#3182F6]';
              return (
                <div
                  key={m.id}
                  className="bg-[#F7F9FB] rounded-2xl p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-bold ${tagColor}`}>
                      {m.tag}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenMemoModal(m)}
                        className="p-1.5 text-[#8B95A1] hover:text-[#3182F6] rounded-lg"
                        aria-label="메모 수정"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteMemo(m.id)}
                        className="p-1.5 text-[#8B95A1] hover:text-[#F04452] rounded-lg"
                        aria-label="메모 삭제"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <h3 className="text-sm sm:text-base font-extrabold text-[#191F28]">
                    {m.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4E5968] whitespace-pre-line leading-relaxed">
                    {m.content}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
