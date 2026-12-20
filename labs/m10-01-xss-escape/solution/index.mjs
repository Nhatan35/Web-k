export function escapeHtml(input) {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderCommentCard(author, body) {
  return `<div class="comment"><strong>${escapeHtml(author)}</strong><p>${escapeHtml(body)}</p></div>`;
}
