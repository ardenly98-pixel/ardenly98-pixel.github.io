(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const label = (button) => button.firstChild.textContent.trim();

  /* 동그라미 고르기: 첫 화면의 주제, 강의 목록, 문의 쪽지가 함께 움직인다 */
  const topics = $$('[data-topic]');
  const lectures = $$('[data-lec]');
  const hours = $$('[data-hour]');
  const org = $('#ask-org');
  const day = $('#ask-day');
  const mail = $('[data-mail]');
  const help = $('[data-help]');
  const slip = $$('#contact [data-lec]');
  const picked = { topics: new Set(), lectures: new Set(), byTopic: new Set(), hour: 2 };
  const nameOf = (key) => {
    const button = slip.find((b) => b.dataset.lec === key);
    return $('.wh', button.closest('.g')).textContent.trim() + ' ' + label(button);
  };

  function message() {
    const chosen = slip.filter((b) => picked.lectures.has(b.dataset.lec)).map((b) => nameOf(b.dataset.lec));
    return [
      '안녕하세요 상근쌤',
      '강의를 문의드립니다.',
      '',
      '보내는 곳: ' + org.value.trim(),
      ...(chosen.length ? chosen : ['']).map((name) => '강의: ' + name),
      ...[...picked.topics].map((button) => '주제: ' + label(button)),
      '시간: ' + picked.hour + '시간',
      '날짜: ' + day.value.trim(),
      '',
      '편하신 때 답장 부탁드립니다.',
    ].join('\r\n');
  }

  function write() {
    const subject = ('강의 문의 ' + org.value.trim()).trim();
    mail.href = 'mailto:ksk1993@korea.kr?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(message());
    help.textContent = '카카오톡을 누르면 문의 글이 복사됩니다.';
  }

  function draw() {
    topics.forEach((b) => b.setAttribute('aria-pressed', picked.topics.has(b)));
    lectures.forEach((b) => b.setAttribute('aria-pressed', picked.lectures.has(b.dataset.lec)));
    hours.forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.hour) === picked.hour));
    $('[data-num]').textContent = picked.hour;
    $$('[data-unit]').forEach((el) => { el.textContent = picked.hour + el.dataset.unit; });

    const t = picked.topics.size;
    const l = picked.lectures.size;
    const many = '고른 강의 ' + l + '개 문의하기';
    $('[data-cta="topics"]').textContent = t ? '고른 연수 ' + t + '개 문의하기' : l ? many : '강의 문의하기';
    const [only] = picked.lectures;
    $('[data-cta="lectures"]').textContent = l > 1 ? many : l ? nameOf(only).replace(/^(교사|학부모) /, '') + ' ' + picked.hour + (only === 'd' ? '차시' : '시간') + ' 문의하기' : '강의 문의하기';

    const row = $('[data-topic-row]');
    row.hidden = !t;
    /* PC에서는 고른 주제를 두 줄까지만 보여 쪽지가 화면보다 길어지지 않게 한다. 메일에는 모두 적힌다 */
    const box = $('[data-topics]');
    const names = [...picked.topics].map(label);
    const show = (n) => box.replaceChildren(...[...names.slice(0, n), ...(n < names.length ? ['외 ' + (names.length - n) + '개'] : [])].map((name) => el('span', '', name)));
    show(names.length);
    if (!narrow.matches) for (let n = names.length - 1; n > 0 && box.offsetHeight > parseFloat(getComputedStyle(box).lineHeight) * 2.5; n -= 1) show(n);
    write();
  }

  const clearSamples = () => $$('.sample').forEach((b) => b.classList.remove('sample'));

  topics.forEach((b) => b.addEventListener('click', () => {
    clearSamples();
    const key = b.dataset.topic;
    if (picked.topics.delete(b)) {
      const left = [...picked.topics].some((other) => other.dataset.topic === key);
      if (!left && picked.byTopic.delete(key)) picked.lectures.delete(key);
    } else {
      picked.topics.add(b);
      if (!picked.lectures.has(key)) { picked.lectures.add(key); picked.byTopic.add(key); }
    }
    draw();
  }));

  lectures.forEach((b) => b.addEventListener('click', () => {
    clearSamples();
    const key = b.dataset.lec;
    picked.byTopic.delete(key);
    if (picked.lectures.delete(key)) topics.filter((t) => t.dataset.topic === key).forEach((t) => picked.topics.delete(t));
    else picked.lectures.add(key);
    draw();
  }));

  hours.forEach((b) => b.addEventListener('click', () => { picked.hour = Number(b.dataset.hour); draw(); }));
  [org, day].forEach((input) => input.addEventListener('input', write));

  $('[data-copy]').addEventListener('click', () => {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(message()).then(() => { help.textContent = '문의 글을 복사했습니다.'; }, () => {});
  });

  /* 명함, 표창장, 위촉장 크게 보기 */
  const dialog = $('#proof');
  $$('[data-proof]').forEach((link) => link.addEventListener('click', (event) => {
    if (!dialog.showModal || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    $('#proof-title').textContent = link.dataset.proof;
    Object.assign($('img', dialog), { src: link.getAttribute('href'), alt: link.dataset.alt });
    dialog.showModal();
  }));
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || event.target.closest('[data-close]')) dialog.close();
  });

  /* 자료 목록: posts.json에 글을 더하면 화면에도 더해진다 */
  const boardNames = { '활동지': '활동지', '앱/도구': '프로그램' };
  const el = (tag, className, ...children) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.append(...children);
    return node;
  };
  function showPosts(posts) {
    const boards = new Map(Object.keys(boardNames).map((key) => [key, []]));
    posts.filter((p) => p.link && (p.name || p.title)).forEach((p) => {
      const board = p.board || '자료';
      if (!boards.has(board)) boards.set(board, []);
      const link = el('a', 'i', el('span', '', el('span', 'n', p.name || p.title), el('span', 'd', p.note || p.description || '')), el('span', 't', /chatgpt\.com|gemini\.google/.test(p.link) ? '열기' : '받기'));
      Object.assign(link, { href: p.link, target: '_blank', rel: 'noopener noreferrer' });
      boards.get(board).push(el('li', '', link));
    });
    const groups = [...boards].filter(([, items]) => items.length).map(([board, items]) => el('div', 'g', el('h3', 'k', boardNames[board] || board), el('ul', 'ls', ...items)));
    if (groups.length) $('[data-posts]').replaceChildren(...groups);
  }
  fetch('posts.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : Promise.reject())).then(showPosts).catch(() => {});

  /* 글자를 크게 키운 휴대폰에서도 제목이 화면을 넘지 않게 한다 */
  const narrow = matchMedia('(max-width:1000px)');
  function fitTitles() {
    $$('.h1, .h2, .say').forEach((title) => {
      title.style.fontSize = '';
      if (!narrow.matches) return;
      const { left } = title.getBoundingClientRect();
      let size = parseFloat(getComputedStyle(title).fontSize);
      for (let i = 0; i < 4 && left + title.scrollWidth > innerWidth - 8; i += 1) {
        size *= (innerWidth - 16 - left) / title.scrollWidth;
        title.style.fontSize = size + 'px';
      }
    });
  }
  fitTitles();
  addEventListener('resize', fitTitles);
  if (document.fonts) document.fonts.ready.then(fitTitles);

  /* 휠을 한 번 굴리면 다음 화면으로, 구역 끝에서 한 번 쓸어올리면 다음 구역 첫 줄로 넘어간다.
     화면보다 긴 구역은 안에서 나누어 넘기므로 건너뛰는 내용이 없다. */
  const blocks = [$('#home'), ...$$('main > section')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const topOf = (block) => Math.round(block.getBoundingClientRect().top + scrollY);
  const jump = (y) => scrollTo({ top: y, behavior: 'instant' });
  const busyTyping = () => ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);
  const off = () => calm.matches || dialog.open || (window.visualViewport && visualViewport.scale > 1.01);
  const glide = { id: 0, to: 0, locked: false };
  const soft = (t) => 1 - (1 - t) ** 4 * (1 + 4 * t);
  const quick = (t) => 1 - (1 - t) ** 3;

  function halt() {
    cancelAnimationFrame(glide.id);
    glide.id = 0;
    glide.locked = false;
  }
  function glideTo(y, time, ease) {
    halt();
    const from = scrollY;
    const start = performance.now();
    glide.to = y;
    glide.locked = true;
    const step = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / time));
      jump(from + (y - from) * ease(t));
      if (t > 0.72) glide.locked = false;
      glide.id = t < 1 ? requestAnimationFrame(step) : 0;
    };
    glide.id = requestAnimationFrame(step);
  }

  /* 휠이 멈춰 설 자리: 구역 첫 줄, 긴 구역은 한 화면씩 */
  function stops() {
    const view = innerHeight;
    const end = document.documentElement.scrollHeight - view;
    const list = blocks.flatMap((block) => {
      const top = topOf(block);
      const over = block.offsetHeight - view;
      const margin = Math.max(view * 0.03, parseFloat(getComputedStyle(block).paddingBottom) * 0.7);
      const parts = over > margin ? Math.ceil(over / (view * 0.82)) : 0;
      return [top, ...Array.from({ length: parts }, (_, i) => top + Math.round((over * (i + 1)) / parts))];
    });
    return [...new Set(list.map((y) => Math.min(y, end)))].sort((a, b) => a - b);
  }

  const wheel = { last: 0, sizes: [], sum: 0, wait: 0 };
  addEventListener('wheel', (event) => {
    if (off() || event.ctrlKey || event.metaKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    event.preventDefault();
    const now = performance.now();
    const size = Math.abs(event.deltaY) * [1, 32, innerHeight][event.deltaMode];
    if (now - wheel.last > 180) Object.assign(wheel, { sizes: [], sum: 0, wait: 0 });
    wheel.last = now;
    wheel.sizes.push(size);
    wheel.sum += size;
    const mean = (n) => { const part = wheel.sizes.slice(-n); return part.reduce((a, b) => a + b, 0) / part.length; };
    const fading = mean(8) < mean(60) * 0.97 || (size < 3 && wheel.sizes.length > 10);
    if (glide.locked || now < wheel.wait || wheel.sum < 4 || fading) return;
    const here = glide.id ? glide.to : scrollY;
    const down = event.deltaY > 0;
    const spots = stops();
    const next = down ? spots.find((y) => y > here + 8) : spots.reverse().find((y) => y < here - 8);
    if (next === undefined) return;
    wheel.sum = 0;
    wheel.wait = now + 900;
    glideTo(next, 900, soft);
  }, { passive: false });

  /* 손가락: 구역 안에서는 그대로 두고, 끝에 닿아 있을 때 쓸어올리면 넘긴다 */
  let hand = null;
  let swiped = false;
  let settle = 0;
  function pageTo(down) {
    const y = scrollY;
    const tops = blocks.map(topOf);
    if (down) {
      const next = tops.find((top) => top > y + 2);
      return next !== undefined && next - y <= innerHeight + 24 ? next : null;
    }
    const at = tops.findIndex((top) => Math.abs(top - y) <= 24);
    return at > 0 ? Math.max(tops[at - 1], tops[at] - innerHeight) : null;
  }
  function tidy() {
    if (hand || glide.id || !swiped || off() || busyTyping()) return;
    swiped = false;
    const y = scrollY;
    const tops = blocks.map(topOf);
    const at = tops.findIndex((top) => top > y + 2);
    if (at < 1 || tops[at] - y >= innerHeight - 2) return;
    const last = Math.max(tops[at - 1], tops[at] - innerHeight);
    glideTo(tops[at] - y < innerHeight / 2 ? tops[at] : last, 420, quick);
  }
  const tells = 'onscrollend' in window;
  const later = () => { clearTimeout(settle); settle = setTimeout(tidy, tells ? 600 : 160); };

  addEventListener('touchstart', (event) => {
    halt();
    clearTimeout(settle);
    const [touch] = event.touches;
    hand = event.touches.length > 1 || off() || busyTyping() ? null
      : { x: touch.clientX, y: touch.clientY, top: scrollY, to: undefined, trail: [] };
  }, { passive: true });
  addEventListener('touchmove', (event) => {
    if (!hand) return;
    if (event.touches.length > 1) { hand = null; return; }
    const [touch] = event.touches;
    const dx = touch.clientX - hand.x;
    const dy = touch.clientY - hand.y;
    if (hand.to === undefined) {
      if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
      hand.to = Math.abs(dy) > Math.abs(dx) * 1.2 && event.cancelable ? pageTo(dy < 0) : null;
      swiped = hand.to === null && Math.abs(dy) > Math.abs(dx);
    }
    if (hand.to === null) return;
    if (event.cancelable) event.preventDefault();
    hand.trail.push([event.timeStamp, dy]);
    const [low, high] = [hand.top, hand.to].sort((a, b) => a - b);
    jump(Math.min(high, Math.max(low, hand.top - dy)));
  }, { passive: false });
  function lift() {
    const { to, top, trail } = hand || {};
    hand = null;
    if (typeof to !== 'number') { later(); return; }
    const [endAt, dy] = trail[trail.length - 1];
    const [startAt, from] = trail.find(([at]) => endAt - at < 100);
    const speed = (dy - from) / Math.max(16, endAt - startAt);
    const way = to > top ? -1 : 1;
    glideTo(dy * way > 48 || speed * way > 0.3 ? to : top, 460, quick);
  }
  addEventListener('touchend', (event) => { if (!event.touches.length) lift(); });
  addEventListener('touchcancel', () => { hand = null; later(); });
  if (tells) addEventListener('scrollend', tidy);
  addEventListener('scroll', () => { if (swiped && !hand && !glide.id) later(); }, { passive: true });

  /* PC에서 창 크기를 바꿔도 보던 구역에 머문다 */
  let resting = null;
  let note = 0;
  addEventListener('scroll', () => {
    clearTimeout(note);
    note = setTimeout(() => { resting = blocks.find((block) => Math.abs(topOf(block) - scrollY) < 6) || null; }, 150);
  }, { passive: true });
  addEventListener('resize', () => { if (!narrow.matches && resting && !glide.id) jump(topOf(resting)); });

  /* 화면에 들어올 때 동그라미를 그린다 */
  const sections = $$('main section');
  if ('IntersectionObserver' in window) {
    const watch = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('seen'); watch.unobserve(e.target); }
    }), { rootMargin: '0px 0px -25% 0px' });
    sections.forEach((s) => watch.observe(s));
  } else {
    sections.forEach((s) => s.classList.add('seen'));
  }
})();
