export function escapeHtml(value = '') {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

export function articleBody(text) {
  const paragraphs = text.trim().split(/\r?\n\s*\n/).filter(Boolean);
  return paragraphs.map(paragraph => {
    const lines = paragraph.trim().split(/\r?\n/);
    const heading = lines[0].match(/^##\s+(.+)$/);
    if (!heading) return `<p>${escapeHtml(lines.join(' '))}</p>`;
    const body = lines.slice(1).join(' ').trim();
    return `<h2>${escapeHtml(heading[1])}</h2>${body ? `<p>${escapeHtml(body)}</p>` : ''}`;
  }).join('\n');
}

export function htmlResponse(markup, status = 200) {
  return new Response(markup, { status, headers: {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  } });
}

export function seeOther(location) {
  return new Response(null, { status: 303, headers: { Location: location, 'Cache-Control': 'no-store' } });
}
