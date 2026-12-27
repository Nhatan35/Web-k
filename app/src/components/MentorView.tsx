import { useState } from 'react';
import {
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  GraduationCap,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { Lesson, LessonProgress } from '../types';
import { FormattedBlock, RichText } from './RichText';

interface MentorViewProps {
  lesson: Lesson;
  lessonProgress?: LessonProgress;
  onSaveDeliverable: (note: string) => void;
  onNavigateGlossary: (term: string) => void;
}

function buildMentorPrompts(lesson: Lesson) {
  const topic = `Bài ${lesson.code}: ${lesson.title}`;
  const outcomesList = lesson.outcomes.map((o, i) => `  ${i + 1}. ${o}`).join('\n');

  return [
    {
      id: 'p1',
      badge: 'Prompt 1 · Khởi động',
      title: 'Thiết lập vai trò Principal Engineer Mentor (5 quy tắc nghiêm ngặt)',
      desc: 'Dán ở đầu phiên học để khóa chặt cách AI dạy theo tư duy gốc, không tóm tắt lướt qua.',
      content: `Bạn là Principal Network & Backend Systems Engineer (12+ năm kinh nghiệm vận hành hệ thống quy mô lớn tại Việt Nam), đóng vai trò mentor kèm cặp tôi học sâu chủ đề "${topic}".

Hãy tuân thủ nghiêm ngặt 5 quy tắc dạy học sau trong suốt cuộc hội thoại:
1. KHÔNG tóm tắt lướt qua: Giải thích mọi khái niệm theo tư duy gốc (First Principles) — trả lời rõ "Tại sao giao thức/hệ thống web phải thiết kế như vậy?" và "Nếu làm sai thì hậu quả vận hành/bảo mật là gì?".
2. Gắn với thực tế Việt Nam: Luôn lấy ví dụ cụ thể từ hệ thống thật (Shopee, Zalo, VNPay/MoMo, ngân hàng, nhà mạng Viettel/VNPT/FPT, cáp quang biển).
3. Học chủ động (Interactive): Chỉ dạy từng phần nhỏ. Sau mỗi phần, BẮT BUỘC đặt 1 câu hỏi tình huống sự cố thực tế để tôi tự trả lời. Chỉ chuyển sang phần tiếp theo sau khi đã chấm và sửa lỗi câu trả lời của tôi.
4. Soi lỗi sai kinh điển: Luôn chỉ ra các lỗi mà lập trình viên 1–3 năm kinh nghiệm hay mắc phải (chỉ nghĩ đến happy path, bỏ sót timeout/retry/mất gói/cache/NAT).
5. Không dễ dãi: Nếu câu trả lời của tôi còn chung chung hoặc thiếu trường hợp ngoại lệ (edge cases), hãy phản biện thẳng thắn và yêu cầu tôi làm lại cho đạt chuẩn production.

Mục tiêu cần đạt của bài này:
${outcomesList}

Nếu bạn đã sẵn sàng, hãy bắt đầu từ phần gốc rễ đầu tiên và kiểm tra tôi ngay!`,
    },
    {
      id: 'p2',
      badge: 'Prompt 2 · Học sâu 4 lớp',
      title: `Đào sâu "${lesson.title}" theo Khung 4 Lớp`,
      desc: 'Dùng khi muốn mổ xẻ triệt để cơ chế, ngoại lệ production, lỗi sai kinh điển và làm mini-case.',
      content: `Hãy giúp tôi học sâu chủ đề "${topic}" theo cấu trúc 4 lớp chi tiết sau:

1. Bản chất cốt lõi (First Principles): Giải thích cơ chế hoạt động từ gốc bằng ngôn ngữ dễ hiểu, kèm sơ đồ luồng xử lý / cấu trúc gói tin bằng text (ASCII) và giải nghĩa rõ các thuật ngữ chuyên ngành liên quan.
2. Những góc khuất & Ngoại lệ (Edge Cases): Liệt kê 3–5 tình huống ngoại lệ dễ gây sập hệ thống, treo kết nối, sai dữ liệu hoặc lỗ hổng bảo mật nhất ngoài production.
3. Lỗi sai phổ biến (Junior vs Senior): So sánh cách hiểu và cách xử lý của người mới (chỉ nghĩ happy path) với kỹ sư cấp cao (tư duy gốc, đo đạc thật, bao phủ ngoại lệ).
4. Bài tập thực hành mini: Đưa ra 1 tình huống sự cố hệ thống giả định (ngắn gọn, rõ log/triệu chứng) và yêu cầu tôi chẩn đoán + đề xuất hướng xử lý. Đừng giải trước, hãy chờ tôi trả lời rồi chấm điểm.`,
    },
    {
      id: 'p3',
      badge: 'Prompt 3 · Chấm Deliverable',
      title: 'Giao đề thực chiến & Chấm điểm thang 100',
      desc: 'Tự làm sản phẩm đầu ra (sơ đồ xử lý, chẩn đoán log, kịch bản khắc phục) và nhờ AI chấm khắt khe.',
      content: `Tôi vừa học xong "${topic}". Hãy đóng vai Tech Lead khó tính, giao cho tôi một đề bài thực chiến (production incident hoặc thiết kế cấu hình/luồng giao tiếp) để tôi tự tạo ra sản phẩm đầu ra (Deliverable) chi tiết.

Sau khi tôi nộp bài làm, hãy chấm điểm trên thang 100 theo tiêu chí:
- 30% Độ chính xác kỹ thuật & kiểm chứng được bằng công cụ thật (curl, DevTools, nslookup, Wireshark, Node.js)
- 25% Bao phủ các trường hợp ngoại lệ (Edge cases, lỗi mạng, mất gói, cache cũ)
- 20% Tư duy gốc (First Principles — giải thích được TẠI SAO)
- 15% Tính an toàn, bảo mật & hiệu năng vận hành
- 10% Cách trình bày logic, rõ ràng, súc tích

Chỉ rõ từng chỗ tôi làm chưa tới và viết lại phiên bản mẫu chuẩn production để tôi đối chiếu.`,
    },
    {
      id: 'p4',
      badge: 'Prompt 4 · Feynman & Viva',
      title: 'Kiểm tra hiểu sâu 2 vòng (Feynman + Hội đồng phản biện)',
      desc: 'Kiểm chứng xem bạn đã thực sự hiểu bản chất hay chỉ nhớ mặt chữ trước khi sang bài mới.',
      content: `Hãy kiểm tra mức độ hiểu sâu của tôi về "${topic}" bằng hai vòng thử thách:

Vòng 1 (Kỹ thuật Feynman): Yêu cầu tôi giải thích lại chủ đề này bằng ngôn ngữ đời thường như đang trình bày cho một người không học CNTT hoặc đồng nghiệp mới vào nghề. Sau khi tôi giải thích, hãy chỉ ra những chỗ còn mơ hồ, dùng sai thuật ngữ hoặc hổng logic.

Vòng 2 (Phỏng vấn phản biện Viva): Đóng vai hội đồng thẩm định hệ thống gồm Tech Lead, Security Lead và SRE/Vận hành, hỏi tôi 3 câu hỏi "xoáy" vào các điểm rủi ro, đánh đổi (trade-off) và sự cố thực tế. Hỏi TỪNG CÂU MỘT và chờ tôi trả lời xong mới phản biện rồi hỏi câu tiếp theo.`,
    },
  ];
}

export function MentorView({
  lesson,
  lessonProgress,
  onSaveDeliverable,
  onNavigateGlossary,
}: MentorViewProps) {
  const [deliverableText, setDeliverableText] = useState(lessonProgress?.deliverableNote ?? '');
  const [showSample, setShowSample] = useState(false);
  const [openViva, setOpenViva] = useState<Record<number, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedPrompt, setExpandedPrompt] = useState<string | null>('p1');

  const prompts = buildMentorPrompts(lesson);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Intro Banner */}
      <div className="card-framed p-5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
            <GraduationCap className="w-4 h-4" />
            Lớp 4 · Thực chiến Deliverable, Hội đồng Viva & AI Mentor
          </div>
          <span className="font-mono-ui text-[11px] px-2.5 py-0.5 rounded-full bg-[var(--accent-lavender-soft)] border border-[var(--accent-lavender)]">
            Học sâu chuẩn Principal
          </span>
        </div>
        <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
          Đọc hiểu mới là bước đầu. Để thực sự làm chủ <strong>Bài {lesson.code}</strong>, hãy tự làm bài tập Deliverable dưới đây, tự đối chiếu với 3 câu hỏi phản biện Viva, và dùng <strong>Bộ 4 Prompt Mentor</strong> bên dưới để luyện tương tác 1-1 với AI.
        </p>
      </div>

      {/* Deliverable Task */}
      {lesson.deliverable && (
        <section className="card-paper p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
              <Award className="w-4 h-4 text-amber-500" />
              Bài tập Deliverable thực chiến (Thang 100 điểm)
            </div>
          </div>

          <div>
            <h3 className="text-base sm:text-lg font-bold text-[var(--ink-primary)]">
              <RichText text={lesson.deliverable.title} onNavigateGlossary={onNavigateGlossary} />
            </h3>
            <div className="mt-2 text-sm text-[var(--ink-secondary)]">
              <FormattedBlock
                text={lesson.deliverable.brief}
                onNavigateGlossary={onNavigateGlossary}
              />
            </div>
          </div>

          <div className="rounded-lg p-3.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1.5">
            <div className="font-mono-ui text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
              Tiêu chí tự chấm điểm (Rubric 100đ)
            </div>
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-[var(--ink-secondary)]">
              {lesson.deliverable.rubric.map((r, i) => (
                <li key={i}>
                  <RichText text={r} onNavigateGlossary={onNavigateGlossary} />
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <label className="block font-mono-ui text-xs font-semibold text-[var(--ink-primary)]">
              Bài làm của bạn (tự động lưu trên trình duyệt):
            </label>
            <textarea
              value={deliverableText}
              onChange={(e) => {
                setDeliverableText(e.target.value);
                onSaveDeliverable(e.target.value);
              }}
              rows={5}
              placeholder="Viết phân tích, chẩn đoán hoặc thiết kế của bạn vào đây trước khi mở đáp án mẫu..."
              className="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-sm text-[var(--ink-primary)] focus:outline-none focus:border-[var(--border-strong)]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowSample((v) => !v)}
              className="btn-framed px-3.5 py-2 text-xs bg-[var(--accent-mint)] inline-flex items-center gap-1.5"
            >
              {showSample ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showSample ? 'Ẩn phiên bản mẫu chuẩn' : 'Xem phiên bản mẫu chuẩn để đối chiếu'}
            </button>
          </div>

          {showSample && (
            <div className="rounded-xl p-4 bg-[var(--accent-mint-soft)] border-[1.5px] border-[var(--accent-mint)] space-y-2">
              <div className="font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
                Phiên bản mẫu chuẩn Production
              </div>
              <div className="text-xs sm:text-sm text-[var(--ink-primary)]">
                <FormattedBlock
                  text={lesson.deliverable.sampleSolution}
                  onNavigateGlossary={onNavigateGlossary}
                />
              </div>
            </div>
          )}
        </section>
      )}

      {/* Viva Board */}
      {lesson.viva && lesson.viva.length > 0 && (
        <section className="card-paper p-5 space-y-3">
          <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
            <ShieldCheck className="w-4 h-4 text-[var(--text-link)]" />
            Vòng Phản biện Viva (Hội đồng 3 vai trò)
          </div>
          <p className="text-xs sm:text-sm text-[var(--ink-secondary)]">
            Tự trả lời to thành lời trước khi bấm mở "Ý cần có để qua vòng thẩm định".
          </p>
          <div className="space-y-2.5">
            {lesson.viva.map((v, idx) => {
              const isOpen = !!openViva[idx];
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-[var(--border-subtle)] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenViva((p) => ({ ...p, [idx]: !p[idx] }))}
                    className="w-full flex items-start justify-between gap-3 p-3.5 text-left bg-[var(--bg-surface)] hover:brightness-95 cursor-pointer"
                  >
                    <div className="space-y-1">
                      <span className="inline-block font-mono-ui text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[var(--accent-lavender)] border border-[var(--border-strong)] text-[var(--ink-primary)]">
                        {v.role}
                      </span>
                      <div className="text-sm font-semibold text-[var(--ink-primary)]">
                        <RichText text={v.question} interactive={false} />
                      </div>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 shrink-0 mt-1" />
                    ) : (
                      <ChevronDown className="w-4 h-4 shrink-0 mt-1" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="p-4 bg-[var(--bg-card)] text-xs sm:text-sm leading-relaxed text-[var(--ink-secondary)] border-t border-[var(--border-subtle)]">
                      <strong className="font-mono-ui text-[var(--ink-primary)]">
                        Ý cốt lõi để qua vòng phản biện:{' '}
                      </strong>
                      <RichText text={v.expectedPoints} onNavigateGlossary={onNavigateGlossary} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 4 Ready-to-Copy AI Mentor Prompts */}
      <section className="card-framed p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
            <Sparkles className="w-4 h-4 text-amber-500" />
            Bộ 4 Prompt học kèm AI Mentor (Đã điền sẵn Bài {lesson.code})
          </div>
          <span className="font-mono-ui text-[11px] text-[var(--ink-muted)]">
            Bấm Copy → dán vào khung chat AI để học 1-1
          </span>
        </div>

        <div className="space-y-2.5">
          {prompts.map((p) => {
            const isOpen = expandedPrompt === p.id;
            const isCopied = copiedId === p.id;
            return (
              <div
                key={p.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-[var(--bg-surface)]">
                  <button
                    type="button"
                    onClick={() => setExpandedPrompt(isOpen ? null : p.id)}
                    className="flex-1 min-w-[200px] text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono-ui text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--accent-blue-soft)] border border-[var(--accent-blue)]">
                        {p.badge}
                      </span>
                      <span className="text-xs sm:text-sm font-bold text-[var(--ink-primary)]">
                        {p.title}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--ink-muted)] mt-0.5">{p.desc}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(p.id, p.content)}
                    className="btn-framed px-3 py-1.5 text-xs bg-[var(--accent-mint)] inline-flex items-center gap-1.5 shrink-0"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {isCopied ? 'Đã copy!' : 'Copy Prompt'}
                  </button>
                </div>
                {isOpen && (
                  <pre className="p-3.5 text-xs font-mono-ui text-[var(--ink-secondary)] whitespace-pre-wrap leading-relaxed bg-[var(--bg-code)] m-0 border-t border-[var(--border-subtle)]">
                    {p.content}
                  </pre>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
