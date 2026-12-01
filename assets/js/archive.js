import {element, loadingError, loadSpecialties, loadReviews, message, reviewCard} from './common.js';

const target = document.querySelector('#archive');
const year = document.querySelector('#year');
const direction = document.querySelector('#direction');

function addOption(select, value, label) {
  const option = element('option', label);
  option.value = value;
  select.append(option);
}

Promise.all([loadSpecialties(), loadReviews()]).then(([specialties, reviews]) => {
  const years = new Set(reviews.map(review => review.published.slice(0, 4)));
  for (const value of years) addOption(year, value, value);
  for (const {id, name} of specialties) addOption(direction, id, name);

  function filter() {
    const visible = reviews.filter(review =>
      (!year.value || review.published.startsWith(year.value)) &&
      (!direction.value || review.directions.some(item => item.specialty === direction.value))
    );
    const cards = visible.map(review => reviewCard(review, {direction: direction.value}));
    target.replaceChildren(...(cards.length ? cards : [message('По выбранным фильтрам выпусков нет.')]));
  }

  year.addEventListener('change', filter);
  direction.addEventListener('change', filter);
  filter();
}).catch(error => loadingError(target, error));
