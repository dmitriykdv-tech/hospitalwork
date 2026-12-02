import {element, link} from './common.js';
import {loadEvents, eventList, dayKey, isPast, demoMode} from './events-data.js';

const section = document.querySelector('#upcoming-events');
const specialty = document.body.dataset.page === 'specialty' ? new URLSearchParams(location.search).get('id') : null;
if (section && (specialty || document.body.dataset.page === 'index')) {
  const heading = element('h2','Ближайшие медицинские мероприятия','section-title');
  const content = element('div');
  const all = link('Все мероприятия','./events.html' + (demoMode ? '?demo=1' : ''),'event-link');
  section.append(heading,content,all);
  try {
    const {events,names} = await loadEvents();
    if (specialty && !Object.hasOwn(names,specialty)) section.hidden = true;
    const today = dayKey();
    const items = events.filter(event => !isPast(event,today) && event.status === 'scheduled' && (!specialty || event.specialties.includes(specialty))).slice(0,3);
    content.append(items.length ? eventList(items,names) : element('p','Ближайшие мероприятия пока не опубликованы.'));
  } catch {
    content.append(element('p','Календарь временно недоступен.'));
  }
}
