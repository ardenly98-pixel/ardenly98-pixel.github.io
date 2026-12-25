/* 문의 칸의 글을 구글 설문지 "강의 문의"에 적어 넣는다.
   설문지가 받았다고 답한 때에만 ok를 돌려준다. */
const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLScdLR8V4m2EMywj1taqspIT8vdkUcO4VgHzyvYM4A0xSmrqfQ/formResponse';
const FIELDS = [
  ['org', 'entry.2117556464', 80],
  ['back', 'entry.893387516', 120],
  ['lecture', 'entry.1293922348', 1500],
  ['hour', 'entry.1339225271', 20],
  ['day', 'entry.1176380883', 80],
];
const SAVED = ['usp=form_confirm', '응답이 기록되었습니다'];

const reply = (ok, status) => new Response(JSON.stringify({ ok }), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

export async function onRequestPost({ request }) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return reply(false, 403);

  let note;
  try { note = await request.json(); } catch { return reply(false, 400); }

  const body = new URLSearchParams();
  for (const [key, entry, most] of FIELDS) {
    const text = note && typeof note[key] === 'string' ? note[key].trim().slice(0, most) : '';
    if (text) body.set(entry, text);
  }
  if (!body.has(FIELDS[0][1]) || !body.has(FIELDS[1][1])) return reply(false, 400);

  try {
    const answer = await fetch(FORM, { method: 'POST', headers: { 'accept-language': 'ko-KR,ko' }, body });
    const page = await answer.text();
    const saved = answer.ok && SAVED.some((mark) => page.includes(mark));
    return reply(saved, saved ? 200 : 502);
  } catch {
    return reply(false, 502);
  }
}
