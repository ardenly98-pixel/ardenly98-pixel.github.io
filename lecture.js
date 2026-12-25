(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const label = (button) => button.firstChild.textContent.trim();
  const el = (tag, className) => Object.assign(document.createElement(tag), { className });

  /* 복사 권한이 막힌 창에서는 옛 방식으로 한 번 더 복사한다 */
  async function copyText(text, host = document.body) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const before = document.activeElement;
      const area = el('textarea', 'sr');
      area.value = text;
      area.readOnly = true;
      host.append(area);
      area.focus({ preventScroll: true });
      area.setSelectionRange(0, text.length);
      const done = document.execCommand('copy');
      area.remove();
      if (before) before.focus({ preventScroll: true });
      return done;
    }
  }

  /* 계획서에 붙여 넣을 글. 강의 안내 주소가 함께 가서 결재하는 분도 내용을 바로 볼 수 있다 */
  function planText(guide, hour, chosen) {
    const { slug, name, who, goal, need, get, per, hours: unit } = guide.dataset;
    return [
      '강의명: ' + name,
      '대상: ' + who,
      '시간: ' + hour + unit + ' (' + hour * per + '분)',
      ...(chosen.length ? ['주제: ' + chosen.join(' / ')] : []),
      '목표: ' + goal,
      '내용:',
      ...$$('[data-min]', guide).map((row) => ' - ' + row.dataset.step + ' (' + $('b', row).textContent + '): ' + $('span', row).textContent),
      '결과물: ' + get,
      '준비물: ' + need,
      '강사: 김상근 (초등학교 교사)',
      '약력:',
      ' - 교육부 AI 디지털 기반 교육혁신 멘토교원 (2024)',
      ' - 한국교육학술정보원 디지털 지식샘터 강사 (2024~2026)',
      ' - 경기도교육청 AI 디지털 시민교육 거점학교 운영 주무 (2027)',
      '강의 안내: https://skssam.pages.dev/' + slug,
      '문의: ksk1993@korea.kr',
    ].join('\r\n');
  }

  /* 강의 소개 쪽: 시간과 주제를 고르면 흐름이 바뀌고, 고른 것이 문의 쪽지까지 이어진다 */
  const sheet = $('.guide');
  const note = $('.gn', sheet);
  const hours = $$('[data-hour]', sheet);
  const topics = $$('[data-topic]', sheet);
  const chosen = new Set();
  let hour = 2;

  function draw() {
    hours.forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.hour) === hour));
    topics.forEach((b) => b.setAttribute('aria-pressed', chosen.has(label(b))));
    const sums = [0, 0];
    $$('[data-min]', sheet).forEach((row, n) => {
      const minutes = Number(row.dataset.min.split(',')[hour - 1]);
      sums[n < 2 ? 0 : 1] += minutes;
      $('b', row).textContent = minutes + '분';
      row.style.setProperty('--m', minutes);
    });
    $$('[data-sum]', sheet).forEach((b) => { b.textContent = sums[b.dataset.sum]; });
  }

  hours.forEach((b) => b.addEventListener('click', () => { hour = Number(b.dataset.hour); draw(); }));
  topics.forEach((b) => b.addEventListener('click', () => {
    if (!chosen.delete(label(b))) chosen.add(label(b));
    draw();
  }));

  $$('[data-ask]').forEach((link) => link.addEventListener('click', () => {
    try {
      sessionStorage.setItem('ask', JSON.stringify({ key: sheet.dataset.key, hour, topics: [...chosen] }));
    } catch { /* 저장할 수 없는 창에서는 문의 쪽지에서 다시 고른다 */ }
  }));

  /* 첫 페이지에서 안내지를 펼친 채 새로고침해 들어온 사람이 되돌아가면 주소만 바뀌므로 그 페이지를 다시 부른다 */
  const here = location.pathname;
  addEventListener('popstate', () => { if (location.pathname !== here) location.reload(); });

  $('[data-plan]', sheet).addEventListener('click', () => {
    copyText(planText(sheet, hour, [...chosen]), sheet).then((ok) => {
      note.textContent = ok ? '복사했습니다. 계획서에 붙여 넣어 주세요!' : '복사하지 못했습니다. 다시 한 번 눌러 주세요.';
    });
  });
})();
