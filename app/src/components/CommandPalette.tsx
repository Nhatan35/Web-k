import { useEffect, useMemo, useRef, useState } from 'react';
import { BookMarked, BookOpen, Compass, Crosshair, FileSpreadsheet, Search, Terminal, X } from 'lucide-react';
import { MODULES } from '../content/modules';
import { GLOSSARY_TERMS } from '../content/glossary';

interface SearchEntry {
  id: string;
  kind: 'lesson' | 'glossary' | 'page';
  title: string;
  subtitle: string;
  badge: string;
  action: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onSelectLesson: (slug: string) => void;
  onOpenGlossary: (term: string) => void;
  onOpenRoute: (route: 'overview' | 'practice' | 'blueprints' | 'terminal' | 'cheatsheet' | 'glossary') => void;
}

export function CommandPalette({
  open,
  onClose,
  onSelectLesson,
  onOpenGlossary,
  onOpenRoute,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const entries = useMemo<SearchEntry[]>(() => {
    const list: SearchEntry[] = [
      {
        id: 'page-overview',
        kind: 'page',
        title: 'Lộ trình 12 Module · 69 Bài học (Trang tổng quan)',
        subtitle: 'Xem tiến độ cá nhân, chọn nhánh học (Số 0 / Backend / Architect) và học tiếp',
        badge: 'TRANG',
        action: () => onOpenRoute('overview'),
      },
      {
        id: 'page-terminal',
        kind: 'page',
        title: 'Phòng Lab Terminal (Gõ lệnh thực hành)',
        subtitle: 'Thực hành ipconfig, ping, tracert, nslookup, netstat, curl.exe, node, docker ngay trên web',
        badge: 'TRANG',
        action: () => onOpenRoute('terminal'),
      },
      {
        id: 'page-practice',
        kind: 'page',
        title: 'Luyện tập (Practice)',
        subtitle: 'Tìm điểm lỗi trên sơ đồ 3D · Ôn câu từng sai · Tính nhẩm CIDR/RTT',
        badge: 'TRANG',
        action: () => onOpenRoute('practice'),
      },
      {
        id: 'page-blueprints',
        kind: 'page',
        title: 'Kiến trúc mở rộng (100 → 10M users) & 4 Dự án cuối khóa',
        subtitle: 'Kéo thanh quy mô xem hệ thống tiến hóa + 4 Capstone Projects thực chiến',
        badge: 'TRANG',
        action: () => onOpenRoute('blueprints'),
      },
      {
        id: 'page-cheatsheet',
        kind: 'page',
        title: 'Cheatsheet tổng hợp toàn khóa (Module 0–11)',
        subtitle: 'Bảng tra cứu 1 trang: TCP/IP, HTTP, CORS, API, Realtime, Auth, LB/CDN, Security',
        badge: 'TRANG',
        action: () => onOpenRoute('cheatsheet'),
      },
    ];

    for (const mod of MODULES) {
      for (const l of mod.lessons) {
        if (!l.available) continue;
        list.push({
          id: `lesson-${l.slug}`,
          kind: 'lesson',
          title: `${l.code} ${l.title}`,
          subtitle: `Module ${mod.code} · ${mod.title}`,
          badge: 'BÀI HỌC',
          action: () => onSelectLesson(l.slug),
        });
      }
    }

    for (const g of GLOSSARY_TERMS) {
      list.push({
        id: `term-${g.term}`,
        kind: 'glossary',
        title: `${g.term} — ${g.viTitle}`,
        subtitle: g.definition,
        badge: 'THUẬT NGỮ',
        action: () => onOpenGlossary(g.term),
      });
    }

    return list;
  }, [onSelectLesson, onOpenGlossary, onOpenRoute]);

  const filtered = useMemo(() => {
    const norm = (s: string) =>
      s
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase();
    const q = norm(query.trim());
    if (!q) return entries.slice(0, 12);
    return entries
      .filter(
        (e) =>
          norm(e.title).includes(q) ||
          norm(e.subtitle).includes(q) ||
          norm(e.badge).includes(q)
      )
      .slice(0, 14);
  }, [entries, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && filtered[activeIdx]) {
      e.preventDefault();
      filtered[activeIdx].action();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-card)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <Search className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm bài học (1.4, DNS, NAT...), thuật ngữ hoặc trang..."
            className="flex-1 bg-transparent text-sm text-[var(--ink-primary)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-[var(--bg-card)] cursor-pointer"
            aria-label="Đóng tìm kiếm"
          >
            <X className="w-4 h-4 text-[var(--ink-muted)]" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs font-mono-ui text-[var(--ink-muted)]">
              Không tìm thấy kết quả cho &quot;{query}&quot;
            </div>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === activeIdx;
              const Icon =
                item.kind === 'lesson'
                  ? BookOpen
                  : item.kind === 'glossary'
                    ? BookMarked
                    : item.id === 'page-terminal'
                      ? Terminal
                      : item.id === 'page-practice'
                        ? Crosshair
                        : item.id === 'page-blueprints'
                          ? Compass
                          : FileSpreadsheet;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    item.action();
                    onClose();
                  }}
                  className={`w-full flex items-start gap-3 px-3 py-2.5 rounded-xl text-left transition cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-mint)] text-[var(--ink-primary)]'
                      : 'hover:bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                  }`}
                >
                  <Icon className="w-4 h-4 mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs sm:text-sm font-semibold truncate">{item.title}</div>
                    <div className="text-[11px] text-[var(--ink-secondary)] truncate">
                      {item.subtitle}
                    </div>
                  </div>
                  <span className="font-mono-ui text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] shrink-0">
                    {item.badge}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between text-[11px] font-mono-ui text-[var(--ink-muted)]">
          <span>↑ ↓ di chuyển · Enter mở</span>
          <span>Esc đóng</span>
        </div>
      </div>
    </div>
  );
}
