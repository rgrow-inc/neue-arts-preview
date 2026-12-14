'use strict';

const menu = document.querySelector('#menu');
const masthead = document.querySelector('.masthead');
const hero = document.querySelector('.hero');
function updateMasthead() {
  const pastHero = hero.getBoundingClientRect().bottom <= 0;
  masthead.classList.toggle('past-hero', pastHero);
  masthead.inert = !pastHero;
  if (!pastHero && menu.open) menu.close();
}
if (hero) {
  const scrollKey = 'neue-arts-home-scroll';
  const reload = performance.getEntriesByType('navigation')[0]?.type === 'reload';
  let savedScroll = history.state?.homeScrollY;
  if (reload) {
    try {
      const stored = sessionStorage.getItem(scrollKey);
      if (stored !== null) savedScroll = Number(stored);
    } catch { /* Native restoration also works without session storage. */ }
  }
  function restoreScroll() {
    if (reload && Number.isFinite(savedScroll) && savedScroll > 0) {
      window.scrollTo({top:savedScroll, behavior:'instant'});
    }
    updateMasthead();
  }
  restoreScroll();
  window.addEventListener('scroll', updateMasthead, {passive:true});
  window.addEventListener('pagehide', () => {
    const y = window.scrollY;
    try { sessionStorage.setItem(scrollKey, String(y)); } catch { /* Private mode. */ }
    history.replaceState({...history.state, homeScrollY:y}, '');
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) updateMasthead();
    else requestAnimationFrame(restoreScroll);
  });
  new ResizeObserver(updateMasthead).observe(hero);
}
new ResizeObserver(() => {
  document.documentElement.style.setProperty('--masthead-block', masthead.getBoundingClientRect().height + 'px');
}).observe(masthead);

const sky = document.querySelector('.hero-comets');
if (sky) {
  const trail = sky.firstElementChild.cloneNode(true);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const between = (min, max) => min + Math.random() * (max - min);
  let timer;

  function launchStar() {
    const {width, height} = sky.getBoundingClientRect();
    if (!width || !height || reducedMotion.matches || document.hidden) return;

    // Fit the full trail and glow inside the frame throughout the curved path.
    const scale = Math.min(1, Math.min(width, height) / 720) * between(.64, 1);
    const margin = 100 * scale;
    const left = between(margin, width * .36);
    const right = between(width * .64, width - margin);
    const fromLeft = Math.random() < .5;
    const startX = fromLeft ? left : right;
    const endX = fromLeft ? right : left;
    const startY = between(margin, height * .56);
    const endY = between(startY + height * .14, height - margin);
    const bendY = between(Math.max(margin, startY - height * .12), endY);
    const duration = between(1.65, 3.15).toFixed(2) + 's';

    sky.setAttribute('viewBox', `0 0 ${width} ${height}`);
    const comet = trail.cloneNode(true);
    const flight = comet.querySelector('animateMotion');
    const fade = comet.querySelector('animate');
    comet.querySelector('use').setAttribute('transform', `scale(${scale})`);
    flight.setAttribute('path', `M ${startX} ${startY} Q ${(left + right) / 2} ${bendY} ${endX} ${endY}`);
    flight.setAttribute('dur', duration);
    fade.setAttribute('dur', duration);
    sky.replaceChildren(comet);
    fade.addEventListener('endEvent', scheduleStar, {once:true});
    flight.beginElement();
    fade.beginElement();
  }

  function scheduleStar() {
    clearTimeout(timer);
    if (!reducedMotion.matches && !document.hidden) {
      timer = setTimeout(launchStar, between(600, 3000));
    }
  }

  function resetSky() {
    sky.replaceChildren();
    scheduleStar();
  }
  reducedMotion.addEventListener('change', resetSky);
  document.addEventListener('visibilitychange', resetSky);
  scheduleStar();
}

function showDialog(dialog) {
  dialog.showModal();
  document.body.classList.add('modal-open');
}

const menuButton = document.querySelector('.menu-btn');
const headerRow = masthead.querySelector('.head-inner');
const brand = headerRow.querySelector('.brand');
const menuHead = menu.querySelector('.menu-head');
function setMenuButtonState(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
}
menuButton.addEventListener('click', () => {
  if (menu.open) {
    menu.close();
    return;
  }
  menuHead.append(brand, menuButton);
  showDialog(menu);
  menu.scrollTop = 0;
  menuButton.focus({preventScroll: true});
  setMenuButtonState(true);
});
menu.addEventListener('close', () => {
  if (menu.open) return;
  headerRow.prepend(brand);
  headerRow.append(menuButton);
  if (menuButton.getClientRects().length && !masthead.inert) {
    menuButton.focus({preventScroll: true});
  }
  setMenuButtonState(false);
});
menu.addEventListener('click', event => {
  if (event.target.closest('a')) menu.close();
});
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('close', () => document.body.classList.remove('modal-open'));
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
}

const thumbs = document.querySelectorAll('.thumb');
thumbs.forEach((button, index) => {
  button.addEventListener('click', () => {
    const portrait = document.querySelector('#portrait');
    portrait.src = button.dataset.src;
    portrait.alt = document.querySelector('h1').textContent + 'の宣材写真 ' + (index + 1);
    for (const item of thumbs) item.setAttribute('aria-pressed', String(item === button));
  });
});

const form = document.querySelector('#contact-form');
if (form) {
  const dialog = document.querySelector('#review-dialog');
  const file = form.elements.attachment;
  form.addEventListener('submit', event => event.preventDefault());
  function updateMessageLabel() {
    document.querySelector('#message-label').textContent =
      form.elements.kind.value === '出演のご依頼' ? 'ご依頼内容・スケジュール' : 'お問い合わせ内容';
  }
  if (new URLSearchParams(location.search).get('kind') === 'casting') {
    form.elements.kind.value = '出演のご依頼';
  }
  updateMessageLabel();
  form.addEventListener('change', () => {
    updateMessageLabel();
    const item = file.files[0];
    const valid = !item || (/\.(jpe?g|png|pdf)$/i.test(item.name) && item.size <= 10 * 1024 * 1024);
    file.setCustomValidity(valid ? '' : 'PDF、JPEG、PNG形式で10 MBまでのファイルを選択してください。');
  });
  document.querySelector('#review').addEventListener('click', () => {
    if (!form.reportValidity()) return;
    const summary = document.querySelector('#summary');
    summary.replaceChildren();
    for (const [key, label] of Object.entries({kind:'ご用件',name:'お名前',kana:'ふりがな',company:'会社名・団体名',email:'メールアドレス',tel:'電話番号',message:'内容',attachment:'添付資料'})) {
      const value = key === 'attachment' ? file.files[0]?.name : form.elements[key].value;
      if (!value) continue;
      const row = document.createElement('div');
      const term = document.createElement('dt');
      const description = document.createElement('dd');
      term.textContent = label;
      description.textContent = value;
      row.append(term, description);
      summary.append(row);
    }
    showDialog(dialog);
  });
  dialog.querySelector('.close-review').addEventListener('click', () => dialog.close());
}

const compactHeader = matchMedia('(max-width: 720px)');
compactHeader.addEventListener('change', () => {
  if (!compactHeader.matches && menu.open) {
    menu.close();
    const desktopLink = document.querySelector('.desktop a[aria-current]') || document.querySelector('.desktop a');
    desktopLink.focus({preventScroll: true});
  }
});

const workCategories = document.querySelector('.works-categories');
if (workCategories) {
  const buttons = Array.from(workCategories.querySelectorAll('button'));
  function selectCategory(selected) {
    for (const button of buttons) {
      const active = button === selected;
      button.setAttribute('aria-pressed', String(active));
      document.getElementById(button.getAttribute('aria-controls')).hidden = !active;
    }
  }
  for (const button of buttons) {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      selectCategory(button);
      const panel = document.getElementById(button.getAttribute('aria-controls'));
      if (!compactHeader.matches && panel.getBoundingClientRect().top < masthead.getBoundingClientRect().bottom) {
        panel.scrollIntoView({block:'start', behavior:'instant'});
      }
    });
  }
  if (buttons.length) {
    selectCategory(buttons[0]);
    workCategories.hidden = false;
  }
}

const newsFilters = document.querySelector('.news-filters');
if (newsFilters) {
  const buttons = [...newsFilters.querySelectorAll('button')];
  const status = document.querySelector('#news-status');
  const rows = [...document.querySelectorAll('.news-list li')];
  function filterNews() {
    const category = buttons.find(button => button.getAttribute('aria-pressed') === 'true').dataset.category;
    for (const row of rows) {
      row.hidden = category !== '' && category !== row.dataset.category;
    }
    status.textContent = rows.some(row => !row.hidden) ? '' :
      (category ? '条件に一致するお知らせはありません。' : '現在、掲載中のお知らせはありません。');
  }
  for (const button of buttons) {
    button.addEventListener('click', () => {
      for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
      filterNews();
    });
  }
  newsFilters.hidden = false;
  window.addEventListener('pageshow', filterNews);
}
