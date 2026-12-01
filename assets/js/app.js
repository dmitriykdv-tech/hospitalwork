import {element, icon, link, loadingError, loadSpecialties, loadReviews, message, pageUrl, reviewCard} from './common.js';

const directions = document.querySelector('#specialties');
const latest = document.querySelector('#latest');

loadSpecialties().then(specialties => {
  directions.replaceChildren(...specialties.map(({id, name, icon: symbol}) => {
    const card = link(undefined, pageUrl('specialty', id), 'specialty-card');
    if (id === 'ent') card.classList.add('specialty-card--ent');
    card.setAttribute('aria-label', name);
    card.append(icon(symbol), element('span', name), icon('chevron'));
    return card;
  }));
}).catch(error => loadingError(directions, error));

loadReviews().then(reviews => {
  const review = reviews.find(item => !item.demo) ?? reviews[0];
  latest.replaceChildren(review ? reviewCard(review, {heading: 'h3', latest: true}) : message('Обзор пока не опубликован'));
}).catch(error => loadingError(latest, error));
