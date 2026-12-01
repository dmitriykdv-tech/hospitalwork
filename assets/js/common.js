export function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const use = document.createElementNS(ns, 'use');
  svg.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', new URL('../icons/medical.svg#' + encodeURIComponent(name), import.meta.url).href);
  svg.append(use);
  return svg;
}

export function link(text, href, className) {
  const node = element('a', text, className);
  node.href = href;
  return node;
}

export function safeSource(source) {
  try {
    const url = new URL(source.url);
    if (url.protocol === 'https:' || url.protocol === 'http:') return link(source.label, url.href);
  } catch {
    // Malformed URLs are displayed as text.
  }
  return element('span', source.label);
}

export function pageUrl(page, id, direction) {
  const params = new URLSearchParams({id});
  if (direction) params.set('direction', direction);
  return './' + page + '.html?' + params;
}

async function json(path) {
  const response = await fetch(new URL('../../data/' + path, import.meta.url));
  if (!response.ok) throw new Error('HTTP ' + response.status + ': ' + path);
  return response.json();
}

export const loadSpecialties = () => json('specialties.json');
export const loadReview = id => json('reviews/' + encodeURIComponent(id) + '.json');

export async function loadReviews() {
  const ids = await json('reviews.json');
  const reviews = await Promise.all(ids.map(loadReview));
  return reviews.sort((a, b) => b.published.localeCompare(a.published) ||
    b.periodEnd.localeCompare(a.periodEnd) || b.id.localeCompare(a.id));
}

const formatter = new Intl.DateTimeFormat('ru-RU', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'});
export function date(value) {
  return formatter.format(new Date(value + 'T00:00:00Z')).replace(/\sг\.$/, '');
}

export function dateLine(review) {
  const line = element('p', undefined, 'date-line');
  const time = element('time', date(review.published));
  time.dateTime = review.published;
  line.append(icon('calendar'), time, element('span', 'Период: ' + date(review.periodStart) + ' — ' + date(review.periodEnd), 'period'));
  return line;
}

export function badge() {
  return element('span', 'Демонстрационный выпуск', 'badge');
}

export function reviewCard(review, {heading = 'h2', direction, latest = false} = {}) {
  const card = element('article', undefined, 'panel review-card');
  const meta = dateLine(review);
  if (review.demo) meta.append(badge());
  card.append(meta);
  const title = element(heading, review.title);
  const body = element('div', undefined, 'review-body');
  body.append(element('p', review.summary), link('Читать обзор', pageUrl('review', review.id, direction), 'button'));
  if (!latest) body.classList.add('compact');
  card.append(title, body);
  return card;
}

export function message(text) {
  return element('p', text, 'panel notice');
}

export function loadingError(target, error) {
  console.error(error);
  target.replaceChildren(message('Не удалось загрузить данные. Обновите страницу и попробуйте снова.'));
}

export const statusText = {
  pending: 'Обзор пока не опубликован',
  'no-updates': 'За указанный период обновлений не выявлено',
  'needs-check': 'Требуется дополнительная проверка'
};
