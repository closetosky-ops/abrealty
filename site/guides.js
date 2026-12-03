const guides = {
  buy: {
    title: 'Chicagoland home tour checklist',
    filename: 'chicagoland-home-tour-checklist.pdf',
    summary: 'Bring this to your next showing. Record the price and monthly dues, check the details you care about, and keep your questions in one place.',
    followUp: 'Anastasia may follow up about your home search.',
    label: 'Home tour checklist',
  },
  sell: {
    title: 'Get your home photo-ready',
    filename: 'photo-ready-home-checklist.pdf',
    summary: 'Walk through your home room by room and choose three things to tackle before listing photos.',
    followUp: 'Anastasia may follow up about selling your home.',
    label: 'Photo-ready home checklist',
  },
};

export function getGuide(intent) {
  return Object.hasOwn(guides, intent) ? guides[intent] : null;
}

function guideError(message, status) {
  return new Response(message, { status, headers: {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
  } });
}

export async function sendGuide(request, url, db, intent, asset) {
  const guide = getGuide(intent);
  if (!guide) return null;
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  if (request.headers.get('origin') !== url.origin) {
    return guideError('Open the free guide from Anastasia’s site and try again.', 403);
  }
  const formType = request.headers.get('content-type')?.split(';')[0];
  if (formType !== 'application/x-www-form-urlencoded') return guideError('Enter your email on the guide form and try again.', 415);
  if (Number(request.headers.get('content-length')) > 2048) return guideError('Enter an email address under 255 characters.', 413);
  const body = await request.text();
  if (body.length > 2048) return guideError('Enter an email address under 255 characters.', 413);
  const email = new URLSearchParams(body).get('email')?.trim().toLowerCase();
  if (!email || email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) {
    return guideError('Enter an email address like name@example.com.', 422);
  }

  const prefix = 'data:application/pdf;base64,';
  if (!asset?.startsWith(prefix)) return guideError('The checklist is temporarily unavailable. Try again in a moment.', 503);
  const pdf = Uint8Array.from(atob(asset.slice(prefix.length)), character => character.charCodeAt(0));

  try {
    const saved = await db.prepare(`INSERT INTO guide_requests (guide, email, requested_at) VALUES (?, ?, ?)
      ON CONFLICT(guide, email) DO UPDATE SET requested_at = excluded.requested_at`)
      .bind(intent, email, new Date().toISOString()).run();
    if (!saved.success) throw new Error('Guide request write failed');
  } catch {
    return guideError('Your request could not be saved. Try again in a moment.', 503);
  }

  return new Response(pdf, { headers: {
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="${guide.filename}"`,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  } });
}
