import {badge, date, dateLine, element, icon, link, loadingError, loadReview, loadSpecialties, message, pageUrl, safeSource, statusText} from './common.js';

const target = document.querySelector('#review');
const params = new URLSearchParams(location.search);
const id = params.get('id');
const selected = params.get('direction');
const collections = {
  russian: 'Российские клинические рекомендации',
  international: 'Зарубежные руководства'
};

function missing() {
  target.replaceChildren(element('h1', 'Выпуск не найден'), message('Выберите выпуск в архиве.'));
}

function changeCard(change) {
  const item = element('article', undefined, 'panel change-card');
  const time = element('time', date(change.documentDate));
  time.dateTime = change.documentDate;
  const meta = element('p', 'Дата публикации или обновления документа: ');
  meta.append(time);
  item.append(element('h3', change.title), meta);
  const details = element('dl');
  const edition = change.previousEdition;
  for (const [label, value] of [
    ['Страна или регион', change.region],
    ['Тип документа', change.documentType],
    ['Выпустившая организация', change.issuer],
    ['Предыдущая редакция', edition?.url ? safeSource(edition) : edition?.label],
    ['Что изменилось', change.changed],
    ['Что было раньше', change.previous],
    ['Практическое значение для врача', change.significance],
    ['Официальный первоисточник', safeSource(change.source)],
    ['Дата проверки источника', change.sourceChecked && date(change.sourceChecked)]
  ]) {
    if (!value) continue;
    details.append(element('dt', label));
    const entry = element('dd');
    entry.append(value);
    details.append(entry);
  }
  item.append(details);
  return item;
}

function appendChanges(section, changes) {
  for (const [key, label] of Object.entries(collections)) {
    const items = changes.filter(change => change.collection === key);
    if (items.length) section.append(element('h3', label), ...items.map(changeCard));
  }
  section.append(...changes.filter(change => !Object.hasOwn(collections, change.collection)).map(changeCard));
}

function addParagraphs(container, text) {
  for (const paragraph of text.split(/\n(?:[ \t]*\n)+/)) {
    if (paragraph.trim()) container.append(element('p', paragraph.trim()));
  }
}

function digestCard(material) {
  const card = element('article', undefined, 'panel change-card digest-card');
  const time = element('time', date(material.documentDate));
  time.dateTime = material.documentDate;
  const meta = element('p', `${material.publicationType} · ${material.category} · `);
  meta.append(time);
  card.append(element('h3', material.title), meta, element('p', `${material.issuer} · ${material.region}`));
  const body = element('dl');
  const edition = material.guideline?.previousEdition;
  const evidence = material.evidence;
  for (const [label, value] of [
    ['Краткое содержание', material.summary],
    ['Основные результаты', material.results],
    ['Практическое значение для врача', material.significance],
    ['Ограничения', material.limitations],
    ['Уровень доказательности', evidence && [evidence.level, evidence.system].filter(Boolean).join(' · ')],
    ['Что изменилось', material.guideline?.changed],
    ['Что было раньше', material.guideline?.previous],
    ['Предыдущая редакция', edition?.url ? safeSource(edition) : edition?.label],
    ['Первоисточники', material.sources.map(safeSource)],
    ['DOI', material.doi && link(material.doi, 'https://doi.org/' + material.doi.split('/').map(encodeURIComponent).join('/'))]
  ]) {
    if (!value) continue;
    body.append(element('dt', label));
    const entry = element('dd');
    if (Array.isArray(value)) {
      const list = element('ul');
      for (const content of value) {
        const row = element('li');
        row.append(content);
        list.append(row);
      }
      entry.append(list);
    } else if (typeof value === 'string') {
      addParagraphs(entry, value);
    } else {
      entry.append(value);
    }
    body.append(entry);
  }
  card.append(body);
  return card;
}

async function render() {
  if (!id || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) return missing();
  let review;
  try {
    review = await loadReview(id);
  } catch (error) {
    if (error.message.startsWith('HTTP 404:')) return missing();
    throw error;
  }
  const specialties = await loadSpecialties();
  const visible = review.directions.filter(({specialty}) => !selected || selected === specialty);
  document.title = review.title + ' | HospitalWork';
  const intro = element('header', undefined, 'panel review-intro');
  if (review.demo) intro.append(badge());
  intro.append(element('h1', review.title), dateLine(review), element('p', review.summary));
  if (selected) intro.append(link('Все направления выпуска', pageUrl('review', id)));
  target.replaceChildren(intro);
  if (!visible.length) target.append(message('В этом выпуске нет выбранного направления.'));
  for (const direction of visible) {
    const specialty = specialties.find(item => item.id === direction.specialty);
    const section = element('section', undefined, 'review-direction');
    const title = element('h2', undefined, 'direction-title');
    if (specialty) title.append(icon(specialty.icon));
    title.append(link(specialty?.name ?? direction.specialty, pageUrl('specialty', direction.specialty)));
    section.append(title);
    const status = statusText[direction.status];
    if (status) section.append(message(status));
    if (direction.status === 'updates') {
      if (review.schemaVersion === 3) section.append(...direction.changes.map(digestCard));
      else appendChanges(section, direction.changes);
    }
    target.append(section);
  }
  if (review.sources.length) {
    const sources = element('section', undefined, 'panel prose sources');
    const list = element('ul');
    for (const source of review.sources) {
      const li = element('li');
      li.append(safeSource(source));
      list.append(li);
    }
    sources.append(element('h2', 'Источники'), list);
    target.append(sources);
  }
}

render().catch(error => loadingError(target, error));
