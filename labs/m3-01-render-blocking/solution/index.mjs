// Lab 3.1 — Phân tích tài nguyên chặn render (render-blocking) trong chuỗi HTML.
const attrsOf = (tag) => {
  const attrs = {};
  for (const m of tag.matchAll(/([a-zA-Z_:-]+)(?:\s*=\s*("([^"]*)"|'([^']*)'|[^\s>]+))?/g)) {
    const v = m[3] ?? m[4] ?? (m[2] ?? '');
    attrs[m[1].toLowerCase()] = v;
  }
  return attrs;
};

export function analyze(html) {
  const report = { blockingScripts: [], blockingCss: [], inlineScripts: 0, nonBlocking: [] };
  for (const m of html.matchAll(/<script\b([^>]*)>/gi)) {
    const a = attrsOf(m[1]);
    if (!('src' in a)) {
      report.inlineScripts++;
      continue;
    }
    if ('async' in a || 'defer' in a || a.type === 'module') report.nonBlocking.push(a.src);
    else report.blockingScripts.push(a.src);
  }
  for (const m of html.matchAll(/<link\b([^>]*)>/gi)) {
    const a = attrsOf(m[1]);
    if ((a.rel || '').toLowerCase() !== 'stylesheet') continue;
    if (a.media && a.media !== 'all' && a.media !== 'screen') report.nonBlocking.push(a.href);
    else report.blockingCss.push(a.href);
  }
  return report;
}
