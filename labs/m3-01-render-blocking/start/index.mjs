// Lab 3.1 — START. Hoàn thành các TODO rồi so sánh với solution/index.mjs.
export function analyze(html) {
  const report = { blockingScripts: [], blockingCss: [], inlineScripts: 0, nonBlocking: [] };
  // TODO 1: duyệt mọi thẻ <script ...> bằng regex (html.matchAll).
  //   - Không có thuộc tính src  -> tăng report.inlineScripts.
  //   - Có src và có async/defer hoặc type="module" -> đẩy src vào report.nonBlocking.
  //   - Còn lại -> đẩy src vào report.blockingScripts (chặn parser!).
  // TODO 2: duyệt mọi thẻ <link rel="stylesheet" ...>.
  //   - media="print" (không áp dụng cho màn hình) -> nonBlocking.
  //   - Còn lại -> report.blockingCss.
  return report;
}
