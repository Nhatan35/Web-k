import { Fragment, useState } from 'react';
import { GLOSSARY_MAP } from '../content/glossary';

interface RichTextProps {
  text: string;
  onNavigateGlossary?: (term: string) => void;
  /** Set false when rendered inside a parent <button> to avoid invalid nested <button> DOM */
  interactive?: boolean;
}

function TermToken({
  raw,
  onNavigateGlossary,
  interactive = true,
}: {
  raw: string;
  onNavigateGlossary?: (term: string) => void;
  interactive?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const entry = GLOSSARY_MAP.get(raw.toLowerCase());

  if (!entry) {
    return <code className="inline-token">{raw}</code>;
  }

  if (!interactive) {
    return (
      <span className="inline-token font-mono-ui text-[0.86em] bg-[var(--accent-lavender-soft)] border border-[var(--accent-lavender)] rounded px-1.5 py-0.5">
        {raw}
      </span>
    );
  }

  return (
    <span
      className="relative inline-block"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (onNavigateGlossary) onNavigateGlossary(entry.term);
          else setOpen((v) => !v);
        }}
        className="inline-token font-mono-ui text-[0.86em] bg-[var(--accent-lavender-soft)] border border-[var(--accent-lavender)] rounded px-1.5 py-0.5 cursor-help hover:brightness-95 transition"
      >
        {raw}
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute z-40 left-0 bottom-full mb-2 w-72 p-3 rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] text-left shadow-lg pointer-events-none"
        >
          <span className="block font-mono-ui text-xs font-bold text-[var(--ink-primary)]">
            {entry.term} — {entry.viTitle}
          </span>
          <span className="block mt-1 text-xs leading-relaxed text-[var(--ink-secondary)] font-sans">
            {entry.definition}
          </span>
        </span>
      )}
    </span>
  );
}

/**
 * Supports inline `code/term` tokens, **bold** (including nested backticks), and *italic*.
 */
export function RichText({ text, onNavigateGlossary, interactive = true }: RichTextProps) {
  const parts = text.split(/(`[^`]+`|\*\*(?:`[^`]+`|[^*])+\*\*|\*(?!\s)(?:`[^`]+`|[^*\n])+(?<!\s)\*)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          return (
            <TermToken
              key={idx}
              raw={part.slice(1, -1)}
              onNavigateGlossary={onNavigateGlossary}
              interactive={interactive}
            />
          );
        }
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <strong key={idx} className="font-semibold text-[var(--ink-primary)]">
              <RichText
                text={part.slice(2, -2)}
                onNavigateGlossary={onNavigateGlossary}
                interactive={interactive}
              />
            </strong>
          );
        }
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
          return (
            <em key={idx} className="italic">
              <RichText
                text={part.slice(1, -1)}
                onNavigateGlossary={onNavigateGlossary}
                interactive={interactive}
              />
            </em>
          );
        }
        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </>
  );
}

/**
 * Renders multi-line markdown-lite content (bullet lists, pipe tables, and paragraphs)
 * cleanly for Deliverable briefs and sample solutions.
 */
export function FormattedBlock({
  text,
  onNavigateGlossary,
}: {
  text: string;
  onNavigateGlossary?: (term: string) => void;
}) {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trimEnd();

    // Blank line
    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Fenced code block (```lang ... ```)
    if (line.trim().startsWith('```')) {
      const lang = line.trim().slice(3).trim() || 'code';
      i += 1;
      const codeLines: string[] = [];
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1; // skip closing ```
      blocks.push(
        <div key={`code-${i}`} className="rounded-lg overflow-hidden border border-[var(--border-strong)] my-2">
          <div className="px-3 py-1 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-[10px] font-mono-ui uppercase text-[var(--ink-muted)]">
            {lang}
          </div>
          <pre className="p-3 overflow-x-auto bg-[var(--bg-code)] text-xs font-mono-ui text-[var(--ink-primary)] leading-relaxed m-0">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>
      );
      continue;
    }

    // Markdown pipe table
    if (
      line.trim().startsWith('|') &&
      i + 1 < lines.length &&
      /^\|\s*[-:]+/.test(lines[i + 1].trim())
    ) {
      const parseRow = (r: string) =>
        r
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());

      const headers = parseRow(line);
      i += 2; // skip header + separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]));
        i += 1;
      }

      blocks.push(
        <div key={`tbl-${i}`} className="overflow-x-auto my-2">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[var(--bg-surface)] border-b-[1.5px] border-[var(--border-strong)]">
                {headers.map((h, hIdx) => (
                  <th key={hIdx} className="px-3 py-2 font-mono-ui font-bold text-[var(--ink-primary)]">
                    <RichText text={h} onNavigateGlossary={onNavigateGlossary} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="border-b border-[var(--border-subtle)]">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-3 py-2 text-[var(--ink-primary)] align-top">
                      <RichText text={cell} onNavigateGlossary={onNavigateGlossary} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Bullet list (`- ...`)
    if (/^\s*-\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*-\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*-\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="list-disc pl-5 space-y-1.5">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              <RichText text={item} onNavigateGlossary={onNavigateGlossary} />
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Regular paragraph line
    blocks.push(
      <p key={`p-${i}`} className="leading-relaxed">
        <RichText text={line} onNavigateGlossary={onNavigateGlossary} />
      </p>
    );
    i += 1;
  }

  return <div className="space-y-2">{blocks}</div>;
}
