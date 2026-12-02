import { FormEvent, useState } from 'react';
import { useTrip } from '../../context/TripContext';
import {
  BlogClip,
  ClipRegion,
  MemoItem,
  ScheduleCategory,
} from '../../types/trip';
import { ModalSheet } from './ModalSheet';

export function BlogClipModal({
  editingClip,
  onClose,
}: {
  editingClip?: BlogClip;
  onClose: () => void;
}) {
  const { upsertBlogClip, showToast } = useTrip();

  const [title, setTitle] = useState(editingClip?.title || '');
  const [url, setUrl] = useState(editingClip?.url || '');
  const [region, setRegion] = useState<ClipRegion>(
    editingClip?.region || 'bigisland'
  );
  const [category, setCategory] = useState<ScheduleCategory | '팁'>(
    editingClip?.category || '맛집'
  );
  const [notes, setNotes] = useState(editingClip?.notes || '');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('스크랩 제목을 입력해 주세요');
      return;
    }

    upsertBlogClip({
      id: editingClip?.id || `clip-${Date.now()}`,
      title: title.trim(),
      url: url.trim(),
      region,
      category,
      notes: notes.trim(),
      createdAt:
        editingClip?.createdAt || new Date().toISOString().slice(0, 10),
    });
    onClose();
  };

  return (
    <ModalSheet
      title={editingClip ? '블로그 스크랩 수정' : '새 블로그 · URL 스크랩'}
      subtitle="나중에 일정에 연결해 바로 참고할 수 있어요"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-xs font-bold text-[#4E5968] block mb-1">
              지역
            </label>
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value as ClipRegion)}
              className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 font-bold outline-none"
            >
              <option value="bigisland">빅아일랜드</option>
              <option value="oahu">오아후</option>
              <option value="general">공통</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-[#4E5968] block mb-1">
              분류
            </label>
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as ScheduleCategory | '팁')
              }
              className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 font-bold outline-none"
            >
              <option value="맛집">맛집</option>
              <option value="관광">관광</option>
              <option value="숙소">숙소</option>
              <option value="쇼핑">쇼핑</option>
              <option value="이동">이동</option>
              <option value="이벤트">이벤트</option>
              <option value="팁">팁</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            제목 · 장소 요약
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="예: 빅아일랜드 코나 아사이볼 맛집 후기"
            className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 font-bold outline-none focus:bg-white focus:ring-1 focus:ring-[#3182F6]"
          />
        </div>

        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            참고 링크 URL (선택)
          </label>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://blog.naver.com/..."
            className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 outline-none focus:bg-white focus:ring-1 focus:ring-[#3182F6]"
          />
        </div>

        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            핵심 발췌 메모
          </label>
          <textarea
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="블로그에서 본 추천 메뉴, 주차 위치, 웨이팅 팁 등을 적어두세요"
            className="w-full bg-[#F2F4F6] rounded-xl px-3.5 py-2.5 outline-none focus:bg-white focus:ring-1 focus:ring-[#3182F6]"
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

export function MemoModal({
  editingMemo,
  onClose,
}: {
  editingMemo?: MemoItem;
  onClose: () => void;
}) {
  const { upsertMemo, showToast } = useTrip();

  const [tag, setTag] = useState(editingMemo?.tag || '여행 팁');
  const [tagColor, setTagColor] = useState<MemoItem['tagColor']>(
    editingMemo?.tagColor || 'blue'
  );
  const [title, setTitle] = useState(editingMemo?.title || '');
  const [content, setContent] = useState(editingMemo?.content || '');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('메모 제목을 입력해 주세요');
      return;
    }
    upsertMemo({
      id: editingMemo?.id || `memo-${Date.now()}`,
      tag: tag.trim() || '메모',
      tagColor,
      title: title.trim(),
      content: content.trim(),
    });
    onClose();
  };

  return (
    <ModalSheet
      title={editingMemo ? '메모 수정' : '새 메모 작성'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-xs font-bold text-[#4E5968] block mb-1">
              분류 이름
            </label>
            <input
              type="text"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 font-semibold outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-[#4E5968] block mb-1">
              강조 색상
            </label>
            <select
              value={tagColor}
              onChange={(e) =>
                setTagColor(e.target.value as MemoItem['tagColor'])
              }
              className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 font-semibold outline-none"
            >
              <option value="blue">블루</option>
              <option value="green">그린</option>
              <option value="amber">옐로우</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            제목
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="예: 코나 공항 렌터카 인수 체크사항"
            className="w-full min-h-[42px] bg-[#F2F4F6] rounded-xl px-3.5 py-2 font-bold outline-none focus:bg-white focus:ring-1 focus:ring-[#3182F6]"
          />
        </div>

        <div>
          <label className="text-xs font-bold text-[#4E5968] block mb-1">
            내용
          </label>
          <textarea
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="내용을 자유롭게 적어주세요"
            className="w-full bg-[#F2F4F6] rounded-xl px-3.5 py-2.5 outline-none focus:bg-white focus:ring-1 focus:ring-[#3182F6]"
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
