'use strict';

const menu = document.querySelector('#menu');
const masthead = document.querySelector('.masthead');
new ResizeObserver(() => {
  document.documentElement.style.setProperty('--masthead-block', masthead.getBoundingClientRect().height + 'px');
}).observe(masthead);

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
    portrait.width = Number(button.dataset.width);
    portrait.height = Number(button.dataset.height);
    portrait.src = button.dataset.src;
    portrait.alt = document.querySelector('h1').textContent + 'の宣材写真 ' + (index + 1);
    for (const item of thumbs) item.setAttribute('aria-pressed', String(item === button));
  });
});

const form = document.querySelector('#contact-form');
if (form) {
  const dialog = document.querySelector('#review-dialog');
  // The static preview shares this script but has no server-side selection.
  if (form.method === 'dialog' && new URLSearchParams(location.search).get('kind') === 'general') {
    form.querySelector('[value="general"]').checked = true;
  }
  const file = form.elements.attachment;
  form.addEventListener('submit', event => event.preventDefault());
  function updateMessageLabel() {
    const kind = form.querySelector('input[name="kind"]:checked');
    form.setAttribute('aria-label', kind.dataset.reviewLabel || kind.value);
    document.querySelector('#message-label').textContent =
      kind.value === '出演のご依頼' ? 'ご依頼内容・スケジュール' : 'お問い合わせ内容';
  }
  updateMessageLabel();
  window.addEventListener('pageshow', updateMessageLabel);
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
    const kind = form.querySelector('input[name="kind"]:checked');
    const reviewValues = {kind: kind.dataset.reviewLabel || kind.value, attachment: file.files[0]?.name || ''};
    for (const [key, label] of Object.entries({kind:'ご用件',name:'お名前',kana:'ふりがな',company:'会社名・団体名',email:'メールアドレス',tel:'電話番号',message:'内容',attachment:'添付資料'})) {
      const value = reviewValues[key] ?? form.elements[key].value;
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
