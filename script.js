(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const label = (button) => button.firstChild.textContent.trim();

  /* 동그라미 고르기: 첫 화면의 주제, 강의 안내지, 문의 쪽지가 함께 움직인다 */
  const topics = $$('[data-topic]');
  const lectures = $$('[data-lec]');
  const openers = $$('[data-open]');
  const guides = new Map($$('.guide').map((g) => [g.dataset.slug, g]));
  const lecOf = new Map(topics.map((b) => [label(b), b.dataset.topic]));
  const hours = $$('[data-hour]');
  const org = $('#ask-org');
  const day = $('#ask-day');
  const back = $('#ask-back');
  const mail = $('[data-mail]');
  const help = $('[data-help]');
  const slip = $$('#contact [data-lec]');
  const picked = { topics: new Set(), lectures: new Set(), byTopic: new Set(), hour: 2 };
  const nameOf = (key) => {
    const button = slip.find((b) => b.dataset.lec === key);
    return $('.wh', button.closest('.g')).textContent.trim() + ' ' + label(button);
  };

  function message(chat) {
    const chosen = slip.filter((b) => picked.lectures.has(b.dataset.lec)).map((b) => nameOf(b.dataset.lec));
    return [
      '안녕하세요 상근쌤',
      '강의를 문의드립니다.',
      '',
      '보내는 곳: ' + org.value.trim(),
      ...(chosen.length ? chosen : ['']).map((name) => '강의: ' + name),
      ...[...picked.topics].map((name) => '주제: ' + name),
      '시간: ' + picked.hour + '시간',
      '날짜: ' + day.value.trim(),
      ...(chat && !back.value.trim() ? [] : ['답장 받을 곳: ' + back.value.trim()]),
      '',
      '편하신 때 답장 부탁드립니다.',
    ].join('\r\n');
  }

  const tell = (...lines) => help.replaceChildren(...lines.flatMap((line) => [el('span', '', line), ' ']));

  function write() {
    const subject = ('강의 문의 ' + org.value.trim()).trim();
    mail.href = 'mailto:ksk1993@korea.kr?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(message());
    tell('적어 주신 연락처는 답장에만 씁니다.');
  }

  function draw() {
    topics.forEach((b) => b.setAttribute('aria-pressed', picked.topics.has(label(b))));
    lectures.forEach((b) => b.setAttribute('aria-pressed', picked.lectures.has(b.dataset.lec)));
    openers.forEach((b) => b.classList.toggle('picked', picked.lectures.has(guides.get(b.dataset.open).dataset.key)));
    hours.forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.hour) === picked.hour));
    $('[data-num]').textContent = picked.hour;
    $$('[data-unit]').forEach((el) => { el.textContent = picked.hour + el.dataset.unit; });

    guides.forEach((g) => {
      const sums = [0, 0];
      $$('[data-min]', g).forEach((row, n) => {
        const minutes = Number(row.dataset.min.split(',')[picked.hour - 1]);
        sums[n < 2 ? 0 : 1] += minutes;
        $('b', row).textContent = minutes + '분';
        row.style.setProperty('--m', minutes);
      });
      $$('[data-sum]', g).forEach((b) => { b.textContent = sums[b.dataset.sum]; });
    });
    const t = picked.topics.size;
    const l = picked.lectures.size;
    /* 첫 화면에서는 주제에 동그라미를 친 뒤에만 그 옆에 버튼이 나온다 */
    const cta = $('[data-cta="topics"]');
    cta.hidden = !t;
    cta.textContent = '고른 연수 ' + t + '개 문의하기';
    $('.pin .ask').textContent = l ? '고른 강의 ' + l + '개 문의하기' : '강의 문의하기';

    const row = $('[data-topic-row]');
    row.hidden = !t;
    /* PC에서는 고른 주제를 두 줄까지만 보여 쪽지가 화면보다 길어지지 않게 한다. 메일에는 모두 적힌다 */
    const box = $('[data-topics]');
    const names = [...picked.topics];
    const show = (n) => box.replaceChildren(...[...names.slice(0, n), ...(n < names.length ? ['외 ' + (names.length - n) + '개'] : [])].map((name) => el('span', '', name)));
    show(names.length);
    if (!narrow.matches) for (let n = names.length - 1; n > 0 && box.offsetHeight > parseFloat(getComputedStyle(box).lineHeight) * 2.5; n -= 1) show(n);
    write();
  }

  const clearSamples = () => $$('.sample').forEach((b) => b.classList.remove('sample'));

  topics.forEach((b) => b.addEventListener('click', () => {
    clearSamples();
    const key = b.dataset.topic;
    const name = label(b);
    if (picked.topics.delete(name)) {
      const left = [...picked.topics].some((other) => lecOf.get(other) === key);
      if (!left && picked.byTopic.delete(key)) picked.lectures.delete(key);
    } else {
      picked.topics.add(name);
      if (!picked.lectures.has(key)) { picked.lectures.add(key); picked.byTopic.add(key); }
    }
    draw();
  }));

  lectures.forEach((b) => b.addEventListener('click', () => {
    clearSamples();
    const key = b.dataset.lec;
    picked.byTopic.delete(key);
    if (picked.lectures.delete(key)) [...picked.topics].filter((name) => lecOf.get(name) === key).forEach((name) => picked.topics.delete(name));
    else picked.lectures.add(key);
    draw();
  }));

  hours.forEach((b) => b.addEventListener('click', () => { picked.hour = Number(b.dataset.hour); draw(); }));
  [org, day, back].forEach((input) => input.addEventListener('input', write));

  /* 카카오톡 문의: 글을 복사했다는 팝업을 크게 보여 주고 잠시 뒤 채팅방으로 들어간다.
     휴대폰은 저절로 여는 새 창이 막히므로 같은 창에서 열고, PC는 새 창에서 연다 */
  const talk = $('#talk');
  const room = $('[data-room]', talk);
  const hand = matchMedia('(pointer: coarse)').matches;
  const paste = hand ? '입력창을 길게 누르면 붙여넣기가 나옵니다.' : '채팅창에서 ' + (/Mac/.test(navigator.platform) ? '⌘' : 'Ctrl+') + 'V를 누르면 글이 들어갑니다.';
  let leave = 0;
  room.target = hand ? '_self' : '_blank';

  function face(state) {
    talk.dataset.state = state;
    $$('[data-when]', talk).forEach((part) => { part.hidden = !part.dataset.when.split(' ').includes(state); });
    $('[data-how]', talk).hidden = state === 'went' && !hand;
    $('[data-how]', talk).textContent = state === 'blocked' ? '단추를 누르면 채팅방이 열립니다.' : paste;
    $('[data-other]', talk).hidden = state !== 'went' || hand;
  }

  /* 채팅방이 열리기까지 잠깐 비는 동안 단추 글이 먼저 바뀌지 않게, 화면이 가려진 뒤에 바꾼다 */
  function left() {
    const turn = () => {
      clearTimeout(late);
      document.removeEventListener('visibilitychange', turn);
      if (talk.open) face('went');
    };
    const late = setTimeout(turn, 3000);
    document.addEventListener('visibilitychange', turn);
  }

  function enter() {
    leave = 0;
    if (hand) {
      left();
      location.assign(room.href);
      return;
    }
    const tab = window.open(room.href, '_blank');
    if (tab) tab.opener = null;
    face(tab ? 'went' : 'blocked');
  }

  $('[data-copy]').addEventListener('click', (event) => {
    const text = message(true);
    if (!talk.showModal || event.metaKey || event.ctrlKey || event.shiftKey) { copyText(text); return; }
    event.preventDefault();
    if (opened()) return;
    const bubble = $('[data-text]', talk);
    const blank = !org.value.trim() || !picked.lectures.size || !day.value.trim();
    bubble.textContent = text.replace(/\r/g, '');
    $('[data-next]', talk).replaceChildren(...['채팅방에 붙여 넣고', blank ? '빈칸을 채워 보내 주세요.' : '보내 주세요.'].flatMap((part) => [el('span', '', part), ' ']));
    face('copied');
    talk.showModal();
    $('h2', talk).focus({ preventScroll: true });
    talk.scrollTop = 0;
    bubble.scrollTop = 0;
    bubble.classList.toggle('more', bubble.scrollHeight > bubble.clientHeight + 6);
    leave = setTimeout(enter, 1800);
    copyText(text, talk).then((ok) => {
      if (ok || !leave) return;
      clearTimeout(leave);
      leave = 0;
      face('fail');
      $('h2', talk).focus({ preventScroll: true });
    });
  });
  room.addEventListener('click', () => {
    clearTimeout(leave);
    leave = 0;
    left();
  });
  talk.addEventListener('close', () => { clearTimeout(leave); leave = 0; });
  talk.addEventListener('click', (event) => { if (event.target === talk || event.target.closest('[data-shut]')) talk.close(); });
  $('[data-other] button', talk).addEventListener('click', () => { talk.close(); $('[data-send]').focus(); });

  /* 학교 컴퓨터에는 메일 프로그램이 없는 때가 많다. 메일을 눌러도 글을 복사해 두고 보낼 주소를 알려 준다 */
  mail.addEventListener('click', () => {
    copyText(message()).then((ok) => { if (ok) tell('문의 글도 복사해 두었습니다.', '메일 창이 열리지 않으면', 'ksk1993@korea.kr로 붙여 보내 주세요.'); });
  });

  /* 문의 글을 바로 보낸다. 구글 설문지에 쌓이고 선생님께 알림 메일이 간다 */
  const send = $('[data-send]');
  const tray = $('#contact .bx');
  const sheet = $('.pp', tray);
  const done = $('.ok', tray);
  const wants = () => slip.filter((b) => picked.lectures.has(b.dataset.lec)).map((b) => {
    const names = [...picked.topics].filter((name) => lecOf.get(name) === b.dataset.lec);
    return nameOf(b.dataset.lec) + (names.length ? ' (' + names.join(', ') + ')' : '');
  }).join('\n');

  [[org, '보내는 곳을 적어 주세요'], [back, '답장 받을 곳을 적어 주세요']].forEach(([input, ask]) => {
    Object.assign(input.dataset, { ask, hint: input.placeholder });
    input.addEventListener('input', () => { input.classList.remove('need'); input.placeholder = input.dataset.hint; });
  });

  async function deliver() {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 20000);
    try {
      const answer = await fetch('/ask', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ org: org.value, back: back.value, lecture: wants(), hour: picked.hour + '시간', day: day.value }),
        signal: stop.signal,
      });
      return answer.ok && (await answer.json()).ok === true;
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  }

  send.addEventListener('click', async () => {
    if (send.getAttribute('aria-busy') === 'true') return;
    const empty = [org, back].find((input) => !input.value.trim());
    if (empty) {
      empty.value = '';
      empty.classList.add('need');
      empty.placeholder = empty.dataset.ask;
      tell(empty.dataset.ask + '.');
      empty.focus();
      return;
    }
    send.setAttribute('aria-busy', 'true');
    tell('보내는 중입니다.');
    const ok = await deliver();
    send.removeAttribute('aria-busy');
    if (!ok) {
      tell('지금은 보내지 못했습니다.', '카카오톡이나 메일로 보내 주세요.');
      return;
    }
    write();
    $('[data-to]', done).textContent = back.value.trim();
    done.hidden = false;
    sheet.inert = true;
    void done.offsetWidth;
    tray.classList.add('sent');
    setTimeout(() => {
      tray.classList.add('gone');
      done.focus({ preventScroll: true });
      if (!narrow.matches) return;
      /* 휴대폰에서는 쪽지가 접히므로 보냈다는 말이 화면 가운데에 오게 한다 */
      const box = done.getBoundingClientRect();
      (done.closest('.pane') || document.scrollingElement).scrollTop += box.top - (innerHeight - box.height) / 2;
    }, calm.matches ? 0 : 620);
  });

  $('[data-again]').addEventListener('click', () => {
    tray.classList.remove('sent', 'gone');
    done.hidden = true;
    sheet.inert = false;
    org.focus({ preventScroll: true });
    if (narrow.matches) (tray.closest('.pane') || document.scrollingElement).scrollTop += tray.getBoundingClientRect().top - 84;
  });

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

  /* 강의 안내지: 강의 이름을 누르면 시간별 흐름과 준비물이 담긴 종이가 펼쳐진다. 주소 끝에 이름이 붙어 되돌아가기로도 닫힌다 */
  const opened = () => $('dialog[open]');
  const wanted = location.hash.slice(1);
  /* 안내지를 펼치면 주소창에 그 강의의 주소가 뜬다. 그대로 복사해 보내면 그 강의 소개 쪽이 열린다 */
  const live = location.pathname === '/';
  const named = () => location.hash.slice(1) || (live ? location.pathname.slice(1) : '');
  openers.forEach((b) => $('[data-art]', guides.get(b.dataset.open)).append($('.pk svg', b.closest('.row')).cloneNode(true)));
  function openGuide(slug, push) {
    const guide = guides.get(slug);
    /* 화살표를 빠르게 두 번 누를 때 넘어온 구역의 강의가 함께 눌리지 않게 한다 */
    if (!guide || opened() || (push && glide.id)) return;
    if (push) {
      /* 주소 끝에 구역 이름이 남아 있으면 닫을 때 그 구역 첫 줄로 끌려가므로 먼저 지운다 */
      if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
      history.pushState({ guide: slug }, '', (live ? '/' : '#') + slug);
    }
    $('.gn', guide).textContent = '';
    guide.showModal();
    $('.gh', guide).focus({ preventScroll: true });
    guide.scrollTop = 0;
  }
  openers.forEach((b) => b.closest('.row').addEventListener('click', (event) => {
    /* 새 탭으로 여는 사람에게는 강의 소개 쪽을 그대로 열어 준다 */
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    openGuide(b.dataset.open, true);
  }));
  guides.forEach((guide, slug) => {
    const note = $('.gn', guide);
    const copy = (text, done) => copyText(text, guide).then((ok) => { note.textContent = ok ? done : '복사하지 못했습니다. 다시 한 번 눌러 주세요.'; });
    guide.addEventListener('click', (event) => { if (event.target === guide || event.target.closest('[data-shut]')) guide.close(); });
    guide.addEventListener('close', () => {
      if (history.state && history.state.guide === slug) history.back();
      else if (location.hash === '#' + slug) history.replaceState(null, '', location.pathname + location.search);
    });
    $('[data-ask]', guide).addEventListener('click', () => {
      clearSamples();
      picked.lectures.add(guide.dataset.key);
      draw();
      if (live) history.replaceState(null, '', '/');
      guide.close();
    });
    $('[data-plan]', guide).addEventListener('click', () => {
      const chosen = [...picked.topics].filter((topic) => lecOf.get(topic) === guide.dataset.key);
      copy(planText(guide, picked.hour, chosen), '복사했습니다. 계획서에 붙여 넣어 주세요!');
    });
  });
  addEventListener('popstate', () => {
    const slug = named();
    guides.forEach((guide, name) => { if (guide.open && name !== slug) guide.close(); });
    if (guides.has(slug)) openGuide(slug, false);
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
      Object.assign(link, { href: p.link }, p.file ? { download: p.file } : { target: '_blank', rel: 'noopener noreferrer' });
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

  /* PC에서는 휠을 한 번 굴리면 다음 화면으로 넘어간다. 화면보다 긴 구역은 안에서 나누어 넘긴다. */
  const blocks = [$('#home'), ...$$('main > section')];
  const dark = new Set(['method', 'reviews', 'profile']);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const topOf = (block) => Math.round(block.getBoundingClientRect().top + scrollY);
  const jump = (y) => scrollTo({ top: y, behavior: 'instant' });
  const busyTyping = () => ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);
  const off = () => calm.matches || Boolean(opened()) || (window.visualViewport && visualViewport.scale > 1.01);
  /* 안내지나 증빙 창이 열려 있으면 뒤 화면을 움직이지 않는다 */
  const holdBehind = (event) => {
    const box = opened();
    if (box && event.cancelable && box.scrollHeight <= box.clientHeight + 1) event.preventDefault();
    return Boolean(box);
  };
  const glide = { id: 0, to: 0, locked: false };
  const paged = matchMedia('(pointer: coarse)').matches && !calm.matches;
  const panes = [];
  let place = 0;
  let full = innerHeight;
  const soft = (t) => 1 - (1 - t) ** 4 * (1 + 4 * t);
  const quick = (t) => 1 - (1 - t) ** 3;

  /* 새 아이폰은 시계 줄과 주소 막대 뒤까지 페이지를 비춰 보인다. 멈춰 있을 때는 지금 구역만 남기고
     바탕과 시계 줄도 그 구역 색으로 맞춰서 어느 기종에서도 앞뒤 구역이 비치지 않게 한다.
     넘어가는 동안에는 지나가는 구역만 보이고, 거의 다 오면 떠난 구역을 먼저 지운다.
     사파리는 화면 맨 위에 붙은 띠의 색을 읽어 시계 줄을 칠하므로 보이지 않는 띠(lid)를 두고 색만 바꾼다 */
  const touch = matchMedia('(pointer: coarse)').matches;
  const inks = blocks.map((block) => getComputedStyle(block).backgroundColor);
  const bar = $('meta[name="theme-color"]');
  const lid = el('i', 'lid');
  let lone = -1;
  function alone() {
    if (!touch) return;
    const last = blocks.length - 1;
    let tip = 0;
    if (paged) {
      const at = Math.min(last, Math.max(0, scrollY / full));
      const goal = Math.round(glide.id ? glide.to / full : at);
      const here = Math.abs(at - goal) * full < (glide.id ? 120 : 2);
      const low = Math.floor(Math.min(at, goal));
      const high = Math.ceil(Math.max(at, goal));
      panes.forEach((pane, i) => pane.classList.toggle('away', here ? i !== goal : i < low || i > high));
      tip = Math.min(last, Math.floor(at + 120 / full));
    } else blocks.forEach((block, i) => { if (block.getBoundingClientRect().top <= 8) tip = i; });
    const dim = Boolean(opened());
    const now = tip + (dim ? 0.5 : 0);
    if (lone === now) return;
    lone = now;
    const color = dim ? 'rgb(' + inks[tip].match(/\d+/g).map((v, i) => Math.round(v * 0.28 + [8, 14, 22][i] * 0.72)).join(', ') + ')' : inks[tip];
    [document.documentElement, document.body, lid].forEach((part) => { part.style.backgroundColor = color; });
    bar.content = color;
  }
  if (touch) {
    lid.setAttribute('aria-hidden', 'true');
    document.body.append(lid);
    /* 놓친 움직임이 있어도 빈 화면이 남지 않게 손을 대거나 돌아왔을 때도 다시 맞춘다 */
    ['scroll', 'resize', 'touchstart', 'pageshow', 'focusin', 'hashchange'].forEach((name) => addEventListener(name, alone, { passive: true }));
    document.addEventListener('visibilitychange', alone);
    $$('dialog').forEach((box) => new MutationObserver(alone).observe(box, { attributeFilter: ['open'] }));
  }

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
      if (!glide.id) alone();
    };
    glide.id = requestAnimationFrame(step);
    alone();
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
    if (!event.ctrlKey && holdBehind(event)) return;
    if (off() || event.ctrlKey || event.metaKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    const down = event.deltaY > 0;
    if (paged && !glide.id) place = nearest();
    if (paged && !canTurn(down)) return;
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
    if (paged) { wheel.sum = 0; wheel.wait = now + 700; turn(down); return; }
    const here = glide.id ? glide.to : scrollY;
    const spots = stops();
    const next = down ? spots.find((y) => y > here + 8) : spots.reverse().find((y) => y < here - 8);
    if (next === undefined) return;
    wheel.sum = 0;
    wheel.wait = now + 900;
    glideTo(next, 900, soft);
  }, { passive: false });

  /* 휴대폰과 태블릿: 구역마다 제 칸 안에서만 움직인다. 칸 끝에서 멈추므로 다음 구역이 중간에 비치지 않고,
     끝에 닿은 뒤 다시 쓸어올리면 손을 떼기 전에 바로 다음 구역으로 넘어간다. */
  const edge = 28;
  const rest = (down) => {
    const pane = panes[place];
    return down ? pane.scrollHeight - pane.clientHeight - pane.scrollTop : pane.scrollTop;
  };
  const canTurn = (down) => Boolean(panes[place + (down ? 1 : -1)]) && rest(down) <= edge;
  function turn(down) {
    place += down ? 1 : -1;
    panes[place].scrollTop = down ? 0 : panes[place].scrollHeight;
    glideTo(place * full, 440, quick);
  }
  function fitPanes() {
    full = innerHeight;
    document.documentElement.style.setProperty('--full', full + 'px');
    halt();
    jump(place * full);
    if (!busyTyping()) return;
    /* 자판이 올라와 창이 줄면 쓰던 칸이 보이게 한다 */
    const { top, bottom } = document.activeElement.getBoundingClientRect();
    if (top < 76 || bottom > full - 20) panes[place].scrollTop += (top + bottom - full) / 2;
  }
  const nearest = () => Math.min(panes.length - 1, Math.max(0, Math.round(scrollY / full)));

  if (paged) {
    blocks.forEach((block) => {
      const pane = el('div', 'pane');
      pane.style.background = getComputedStyle(block).backgroundColor;
      block.replaceWith(pane);
      pane.append(block);
      panes.push(pane);
    });
    /* 구역 끝에 작은 화살표를 두어 다음 구역이 있음을 알린다. 누르면 넘어간다 */
    const names = { method: '해내다', lecture: '강의', reviews: '수강생 후기', cases: '수업 사례', files: '자료', profile: '강사 소개', contact: '강의 문의' };
    const reached = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle('here', e.isIntersecting)), { threshold: 0.7 });
    panes.slice(0, -1).forEach((pane, i) => {
      const next = el('button', dark.has(blocks[i].id) ? 'next lit' : 'next');
      next.type = 'button';
      next.setAttribute('aria-label', '다음 구역 ' + names[blocks[i + 1].id] + ' 보기');
      next.innerHTML = '<svg viewBox="0 0 32 20" aria-hidden="true"><path d="M3.4 4.4 C7.9 8.3 12 12.3 16.3 16.2 C20.2 12.1 24.3 7.9 28.7 3.7"/></svg>';
      next.addEventListener('click', () => { place = i; turn(true); });
      pane.append(next);
      reached.observe(next);
    });
    document.documentElement.classList.add('paged');
    const target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) place = Math.max(0, panes.findIndex((pane) => pane.contains(target)));
    /* 새로고침하거나 되돌아오면 보던 자리에서 이어 본다 */
    let deep = 0;
    try {
      const [visit] = performance.getEntriesByType('navigation');
      const saved = visit && visit.type !== 'navigate' && JSON.parse(sessionStorage.getItem('place'));
      if (saved && panes[saved[0]]) {
        [place, deep] = saved;
        /* 주소 끝에 남은 구역 이름으로 다시 끌려가지 않게 한다 */
        if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
      }
    } catch { /* 저장할 수 없는 창에서는 처음부터 본다 */ }
    fitPanes();
    panes[place].scrollTop = deep;
    alone();
    addEventListener('pagehide', () => {
      try { sessionStorage.setItem('place', JSON.stringify([place, Math.round(panes[place].scrollTop)])); } catch { /* 위와 같다 */ }
    });
    addEventListener('resize', fitPanes);

    let hand = null;
    addEventListener('touchstart', (event) => {
      if (event.touches.length > 1 || off() || busyTyping()) { hand = null; return; }
      if (!glide.id) place = nearest();
      const [touch] = event.touches;
      hand = { x: touch.clientX, y: touch.clientY, at: event.timeStamp, far: 0, way: 0, done: false };
    }, { passive: true });
    addEventListener('touchmove', (event) => {
      if (event.touches.length > 1) { hand = null; return; }
      if (holdBehind(event) || !hand) return;
      const [touch] = event.touches;
      const dx = touch.clientX - hand.x;
      const dy = touch.clientY - hand.y;
      if (!hand.way) {
        if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
        if (Math.abs(dy) < Math.abs(dx) * 1.2 || !canTurn(dy < 0)) { hand = null; return; }
        hand.way = dy < 0 ? 1 : -1;
      }
      if (event.cancelable) event.preventDefault();
      hand.far = -dy * hand.way;
      if (!hand.done && hand.far > 22) { hand.done = true; turn(hand.way > 0); }
    }, { passive: false });
    addEventListener('touchend', (event) => {
      if (hand && hand.way && !hand.done && hand.far > 9 && hand.far / Math.max(1, event.timeStamp - hand.at) > 0.12) turn(hand.way > 0);
      hand = null;
    });
    addEventListener('touchcancel', () => { hand = null; });

    /* 메뉴로 옮겨 가거나 화면 낭독기가 움직인 뒤에도 칸에 꼭 맞춘다 */
    let still = 0;
    const align = () => {
      if (glide.id || off()) return;
      const at = scrollY / full;
      if (Math.abs(at - Math.round(at)) * full <= 1) { place = nearest(); return; }
      /* 조금이라도 옆 구역으로 움직였으면 그 구역으로, 멀리 갔으면 가장 가까운 구역으로 맞춘다 */
      const next = Math.abs(at - place) < 1 ? place + Math.sign(at - place) : Math.round(at);
      place = Math.min(panes.length - 1, Math.max(0, next));
      glideTo(place * full, 300, quick);
    };
    const soon = () => { clearTimeout(still); still = setTimeout(align, 170); };
    addEventListener('scroll', soon, { passive: true });
    $$('dialog').forEach((box) => box.addEventListener('close', soon));
    if (window.visualViewport) visualViewport.addEventListener('resize', soon);
  }

  /* PC에서 창 크기를 바꿔도 보던 구역에 머문다 */
  let resting = null;
  let note = 0;
  addEventListener('scroll', () => {
    clearTimeout(note);
    note = setTimeout(() => { resting = blocks.find((block) => Math.abs(topOf(block) - scrollY) < 6) || null; }, 150);
  }, { passive: true });
  addEventListener('resize', () => { if (!paged && !narrow.matches && resting && !glide.id) jump(topOf(resting)); });

  /* 휴대폰 첫 화면은 한 화면에 꼭 맞게: 글과 대상 이름을 놓고 남은 자리에 사진을 채운다 */
  const hold = $('#home .hold');
  function fitPhoto() {
    const stage = hold.firstElementChild;
    if (getComputedStyle(hold).display === 'contents') stage.style.removeProperty('--s');
    else stage.style.setProperty('--s', Math.min(hold.clientHeight / 858, innerWidth * 0.00121) + 'px');
  }
  fitPhoto();
  addEventListener('resize', fitPhoto);
  if (document.fonts) document.fonts.ready.then(fitPhoto);

  /* 첫 화면에서 교사 연수, 학생 특강, 학부모 연수를 누르면 강의 구역의 그 자리로 가고 대상 이름에 동그라미를 친다 */
  const groups = $$('#lecture .grp');
  $$('[data-go]').forEach((link) => link.addEventListener('click', (event) => {
    const group = groups.find((g) => g.id === link.dataset.go);
    clearSamples();
    groups.forEach((g) => g.classList.remove('hit'));
    void group.offsetWidth;
    group.classList.add('hit');
    if (!paged) return;
    event.preventDefault();
    place = panes.findIndex((pane) => pane.contains(group));
    const pane = panes[place];
    history.pushState(null, '', '#' + blocks[place].id);
    pane.scrollTop = 0;
    if (group !== groups[0]) pane.scrollTop = group.getBoundingClientRect().top - pane.getBoundingClientRect().top - full * 0.13;
    glideTo(place * full, 440, quick);
  }));

  /* 첫 화면을 벗어나면 강의 문의하기가 늘 떠 있고, 두 구역 넘게 내려오면 맨 위로가 함께 뜬다.
     구역 안에서 내려 읽을 때는 버튼 뒤에 구역 색을 깔아 글과 겹치지 않게 한다 */
  const pin = $('.pin');
  const paints = blocks.map((block) => getComputedStyle(block).backgroundColor);
  function follow() {
    let at = 0;
    if (paged) at = Math.min(panes.length - 1, Math.max(0, Math.floor((scrollY + 40) / full)));
    else blocks.forEach((block, i) => { if (topOf(block) <= scrollY + 40) at = i; });
    const y = paged ? panes[at].scrollTop : scrollY - topOf(blocks[at]);
    const { id } = blocks[at];
    pin.style.setProperty('--bg', paints[at]);
    pin.classList.toggle('lt', dark.has(id));
    pin.classList.toggle('see', at > 0);
    pin.classList.toggle('far', at > 1);
    pin.classList.toggle('last', id === 'contact');
    pin.classList.toggle('over', at > 0 && y > 8);
  }
  addEventListener('scroll', follow, { passive: true });
  addEventListener('resize', follow);
  panes.forEach((pane) => pane.addEventListener('scroll', follow, { passive: true }));
  follow();

  /* 맨 위로: 지나온 구역을 거슬러 가지 않고 첫 화면이 바로 내려온다 */
  function toTop() {
    halt();
    place = 0;
    if (paged) panes[0].scrollTop = 0;
    jump(0);
    follow();
    alone();
    /* 움직이던 도중에 누르면 남은 힘에 조금 밀리므로 잠깐 붙잡아 둔다 */
    let frames = 0;
    const settle = () => {
      if (glide.id) return;
      if (scrollY) jump(0);
      frames += 1;
      if (frames < 20) requestAnimationFrame(settle);
    };
    requestAnimationFrame(settle);
  }
  $('.pin .up').addEventListener('click', (event) => {
    event.preventDefault();
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    if (calm.matches || !document.startViewTransition) { toTop(); return; }
    document.documentElement.classList.add('rise');
    document.startViewTransition(toTop).finished.finally(() => document.documentElement.classList.remove('rise'));
  });

  /* 휴대폰에서는 이력을 기관마다 접어 두고 누르면 펼친다 */
  const orgs = $$('#profile .yr');
  function fold() {
    orgs.forEach((org, i) => {
      const title = $('.y', org);
      const button = $('.fold', title);
      if (narrow.matches === Boolean(button)) return;
      if (button) { title.textContent = button.firstChild.textContent; org.classList.remove('shut'); return; }
      const next = el('button', 'fold', title.textContent, el('span', '', $$('.li', org).length + '건'), el('i', ''));
      next.type = 'button';
      const set = (open) => { next.setAttribute('aria-expanded', open); org.classList.toggle('shut', !open); };
      next.addEventListener('click', () => set(org.classList.contains('shut')));
      title.replaceChildren(next);
      set(i === 0);
    });
  }
  fold();
  narrow.addEventListener('change', fold);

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

  /* 책장은 눈에 들어올 때 왼쪽부터 꽂힌다 */
  const shelf = $('.shf');
  if ('IntersectionObserver' in window) {
    const wait = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { shelf.classList.add('seen'); wait.disconnect(); }
    }, { threshold: 0.35 });
    wait.observe(shelf);
  } else {
    shelf.classList.add('seen');
  }

  /* 강의 소개 쪽에서 고른 강의와 시간과 주제를 문의 쪽지에 이어 적는다 */
  try {
    const ask = JSON.parse(sessionStorage.getItem('ask'));
    sessionStorage.removeItem('ask');
    if (ask && location.hash === '#contact' && slip.some((b) => b.dataset.lec === ask.key)) {
      clearSamples();
      picked.lectures.add(ask.key);
      picked.hour = ask.hour;
      ask.topics.filter((name) => lecOf.get(name) === ask.key).forEach((name) => picked.topics.add(name));
    }
  } catch { /* 저장할 수 없는 창에서는 쪽지에서 바로 고른다 */ }

  /* 안내지를 펼친 채 새로고침하면 그 안내지를 다시 연다 */
  if (guides.has(wanted)) openGuide(wanted, false);
  draw();
  alone();
})();
