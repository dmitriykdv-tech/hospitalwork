import {element, link, date, loadSpecialties, pageUrl} from './common.js';

export const types = {congress:'Конгресс', conference:'Конференция', webinar:'Вебинар', forum:'Форум', workshop:'Мастер-класс', school:'Школа врачей', course:'Курс повышения квалификации', simulation:'Симуляционный тренинг', exhibition:'Выставка', other:'Другое'};
export const formats = {online:'Онлайн', onsite:'Очно', hybrid:'Гибридный формат', unknown:'Формат уточняется'};
export const fees = {free:'Бесплатно', paid:'Платно', unknown:'Стоимость не указана'};
export const credits = {confirmed:'НМО подтверждено', unavailable:'НМО не предусмотрено', unknown:'НМО неизвестно'};
export const statuses = {scheduled:'Запланировано', postponed:'Перенесено', cancelled:'Отменено', completed:'Завершено'};
export const demoMode = ['127.0.0.1','localhost','[::1]'].includes(location.hostname) && new URLSearchParams(location.search).get('demo') === '1';

export function dayKey(value = new Date()) {
  return [String(value.getFullYear()).padStart(4,'0'), String(value.getMonth()+1).padStart(2,'0'), String(value.getDate()).padStart(2,'0')].join('-');
}
export function eventUrl(id) {
  return pageUrl('event', id) + (demoMode ? '&demo=1' : '');
}
export function dateRange(event) {
  return date(event.startDate) + (event.startDate === event.endDate ? '' : ' — ' + date(event.endDate));
}
export function isPast(event, today) {
  return event.status === 'completed' || event.endDate < today;
}
export async function loadEvents() {
  const path = demoMode ? '../../tools/events-demo.json' : '../../data/events.json';
  const [response, specialties] = await Promise.all([fetch(new URL(path, import.meta.url)), loadSpecialties()]);
  if (!response.ok) throw new Error('Не удалось загрузить календарь.');
  const catalog = await response.json();
  if (catalog.version !== 1 || !Array.isArray(catalog.events)) throw new Error('Неизвестный формат календаря.');
  const names = Object.fromEntries(specialties.map(item => [item.id,item.name]));
  names.interdisciplinary = 'Междисциплинарное';
  return {events:catalog.events.filter(event => event.demo === demoMode).sort((a,b) => a.startDate.localeCompare(b.startDate) || (a.startTime || '').localeCompare(b.startTime || '') || a.id.localeCompare(b.id)), names};
}
export function specialtyLine(event,names) {
  return event.specialties.map(id => names[id] || id).join(' · ');
}
export function eventList(items,names) {
  const list = element('ul',undefined,'event-list');
  for (const event of items) {
    const row = element('li',undefined,'event-row');
    row.append(element('p',dateRange(event),'event-date'),link(event.title,eventUrl(event.id),'event-name'),
      element('p',specialtyLine(event,names),'event-specialties'));
    const tags = element('div',undefined,'event-tags');
    for (const label of [formats[event.format],fees[event.fee],statuses[event.status],event.demo && 'Демонстрация']) {
      if (label) tags.append(element('span',label,'event-tag'));
    }
    row.append(tags);
    list.append(row);
  }
  return list;
}
export function officialLink(title,value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (!['https:','http:'].includes(url.protocol) || url.username || url.password) return null;
    const anchor = link(title,url.href,'event-link');
    anchor.referrerPolicy = 'no-referrer';
    return anchor;
  } catch { return null; }
}
