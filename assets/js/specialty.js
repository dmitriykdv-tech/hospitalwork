import {element, icon, loadingError, loadSpecialties, loadReviews, message, reviewCard, statusText} from './common.js';

const target = document.querySelector('#specialty');
const id = new URLSearchParams(location.search).get('id');

async function render() {
  const specialties = await loadSpecialties();
  const specialty = specialties.find(item => item.id === id);
  if (!specialty) {
    target.replaceChildren(element('h1', 'Направление не найдено'), message('Выберите медицинское направление на главной странице.'));
    return;
  }
  document.title = specialty.name + ' | HospitalWork';
  const title = element('h1', undefined, 'direction-title');
  title.append(icon(specialty.icon), element('span', specialty.name));
  const items = (await loadReviews()).flatMap(review =>
    review.directions.filter(direction => direction.specialty === id).map(direction => ({review, direction}))
  );
  const editorial = items.filter(({review}) => !review.demo);
  const published = editorial.filter(({direction}) => direction.status !== 'pending');
  target.replaceChildren(title, element('h2', 'Последний опубликованный обзор'));
  if (!published.length || editorial[0].direction.status === 'pending') target.append(message(statusText.pending));
  if (published.length) appendReview(target, published[0]);
  const previous = element('div', undefined, 'stack');
  for (const item of published.slice(1)) appendReview(previous, item);
  target.append(element('h2', 'Предыдущие обзоры'), previous);
  if (!previous.children.length) previous.append(message('Предыдущих обзоров пока нет.'));
  const demo = items.filter(({review}) => review.demo);
  if (demo.length) {
    const examples = element('div', undefined, 'stack');
    for (const {review} of demo) examples.append(reviewCard(review, {heading: 'h3', direction: id}));
    target.append(element('h2', 'Демонстрационные выпуски'), examples);
  }
}

function appendReview(target, {review, direction}) {
  const card = reviewCard(review, {heading: 'h3', direction: id});
  if (statusText[direction.status]) card.append(element('p', statusText[direction.status]));
  target.append(card);
}

render().catch(error => loadingError(target, error));
