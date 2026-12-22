(() => {
  const params = new URLSearchParams(location.search);
  const form = document.querySelector('.news-query');
  const person = form.elements.person;
  const categories = Array.from(document.querySelectorAll('.news-categories a'));
  const actor = Array.from(person.options).find(o => o.value === params.get('person'))?.value || '';
  const topic = categories.find(a => a.dataset.topic === params.get('topic'))?.dataset.topic || '';
  person.value = actor;
  form.elements.topic.value = topic;
  form.elements.topic.disabled = !topic;
  function link(category, page = 1) {
    const query = new URLSearchParams();
    if (category) query.set('topic', category);
    if (actor) query.set('person', actor);
    if (page > 1) query.set('page', page);
    return 'news.html' + (query.toString() ? '?' + query : '');
  }
  for (const item of categories) {
    item.href = link(item.dataset.topic);
    if (item.dataset.topic === topic) item.setAttribute('aria-current', 'true');
    else item.removeAttribute('aria-current');
  }
  const items = Array.from(document.querySelectorAll('.news-list li'));
  const matches = items.filter(item =>
    (!topic || item.dataset.topics.split(' ').includes(topic)) &&
    (!actor || item.dataset.people.split(' ').includes(actor)));
  const count = Math.ceil(matches.length / 3);
  const page = Math.max(1, Math.min(count, parseInt(params.get('page'), 10) || 1));
  const shown = matches.slice(3 * (page - 1), 3 * page);
  for (const item of items) item.hidden = !shown.includes(item);
  document.querySelector('.news-list').hidden = !shown.length;
  document.querySelector('.news-index > [role=status]').hidden = !!shown.length;
  const pager = document.querySelector('.news-pagination');
  pager.hidden = count < 2;
  function add(number, text, label) {
    const current = number === page;
    const item = document.createElement(current ? 'span' : 'a');
    item.className = 'page-numbers';
    item.textContent = text;
    if (current) {
      const suffix = document.createElement('span');
      suffix.className = 'sr-only';
      suffix.textContent = 'ページ目';
      item.append(suffix);
      item.classList.add('current');
      item.setAttribute('aria-current', 'page');
    } else {
      item.setAttribute('aria-label', label);
      item.href = link(topic, number);
    }
    pager.append(item);
  }
  if (page > 1) add(page - 1, '‹', '前のページ');
  for (let i = 1; i <= count; i++) add(i, String(i), i + 'ページ目');
  if (page < count) add(page + 1, '›', '次のページ');
})();
