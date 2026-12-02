import {element,date} from './common.js';
import {loadEvents,dayKey,eventList,types,formats,fees,credits,isPast,demoMode} from './events-data.js';

const form = document.querySelector('#event-filters');
const results = document.querySelector('#event-results');
const grid = document.querySelector('#calendar-grid');
const monthInput = document.querySelector('#event-month');
const calendar = document.querySelector('#calendar-view');
let today = dayKey();
let selected = null;
let view = 'month';
let events = [];
let names = {};
monthInput.value = today.slice(0,7);
document.querySelector('#calendar-demo').hidden = !demoMode;

function selectOptions(name, options) {
  const field = form.elements.namedItem(name);
  field.replaceChildren(field.options[0],...options.map(([value,label]) => new Option(label,value)));
}
function matches(event, filters) {
  const searchable = value => String(value || '').normalize('NFC').toLocaleLowerCase('ru').replaceAll('ё','е');
  const text = searchable([event.title,event.organizer,event.description].join(' '));
  const terms = searchable(filters.get('query')).trim().split(/\s+/);
  const lifecycle = filters.get('lifecycle');
  if (lifecycle === 'past' && !isPast(event,today) || lifecycle === 'upcoming' && isPast(event,today)) return false;
  if (!terms.every(term => text.includes(term))) return false;
  if (filters.get('specialty') && !event.specialties.includes(filters.get('specialty'))) return false;
  if (filters.get('region') && (event.country ? (event.country === 'Россия' ? 'ru' : 'foreign') : '') !== filters.get('region')) return false;
  for (const key of ['type','format','fee','nmo','country','city']) {
    if (filters.get(key) && filters.get(key) !== event[key]) return false;
  }
  return !(filters.get('from') && event.endDate < filters.get('from') || filters.get('to') && event.startDate > filters.get('to'));
}
function monthParts() {
  return monthInput.value.split('-').map(Number);
}
function monthKey(year,month) {
  return String(year).padStart(4,'0') + '-' + String(month).padStart(2,'0');
}
function moveMonth(offset) {
  const [year,month] = monthParts();
  const index = year*12+month-1+offset;
  if (index < 1900*12 || index >= 2101*12) return;
  monthInput.value = monthKey(Math.floor(index/12),index%12+1);
  selected = null;
  render();
}
function renderGrid(items) {
  const [year,month] = monthParts();
  const prefix = monthInput.value;
  const first = new Date(Date.UTC(year,month-1,1));
  const last = new Date(Date.UTC(year,month,0)).getUTCDate();
  const pad = (first.getUTCDay()+6)%7;
  const title = new Intl.DateTimeFormat('ru-RU',{month:'long',year:'numeric',timeZone:'UTC'}).format(first);
  document.querySelector('#month-label').textContent = title;
  grid.replaceChildren();
  for (const day of ['Пн','Вт','Ср','Чт','Пт','Сб','Вс']) grid.append(element('span',day,'calendar-weekday'));
  for (let blank=0; blank<pad; blank++) grid.append(element('span'));
  for (let position=1; position<=last; position++) {
    const key = prefix+'-'+String(position).padStart(2,'0');
    const count = items.filter(event => event.startDate <= key && event.endDate >= key).length;
    const button = element('button',String(position),'calendar-day' + (count ? ' has-events' : ''));
    button.type = 'button';
    button.dataset.date = key;
    button.setAttribute('aria-label',date(key) + (count ? ', мероприятий: '+count : ''));
    button.setAttribute('aria-pressed',String(selected===key));
    if (key===today) button.setAttribute('aria-current','date');
    if (count) {
      const badge=element('span',String(count),'calendar-count');
      badge.setAttribute('aria-hidden','true');
      button.append(badge);
    }
    button.addEventListener('click',() => {
      selected=selected===key ? null : key;
      render();
      grid.querySelector('[data-date="'+key+'"]')?.focus();
    });
    grid.append(button);
  }
  return items.filter(event => selected ? event.startDate<=selected && event.endDate>=selected :
    event.startDate<=prefix+'-'+String(last).padStart(2,'0') && event.endDate>=prefix+'-01');
}
function render() {
  const filters = new FormData(form);
  const options = events.filter(event => (!filters.get('country') || filters.get('country')===event.country) &&
    (!filters.get('region') || (event.country && (event.country==='Россия' ? 'ru' : 'foreign')===filters.get('region'))));
  const currentCity = filters.get('city');
  selectOptions('city',[...new Set(options.map(event=>event.city).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru')).map(value=>[value,value]));
  if ([...form.elements.city.options].some(option=>option.value===currentCity)) form.elements.city.value=currentCity;
  else filters.set('city','');
  calendar.hidden = view !== 'month';
  const invalid = filters.get('from') && filters.get('to') && filters.get('from') > filters.get('to');
  const hits = invalid ? [] : events.filter(event => matches(event,filters));
  const visible = view==='month' ? renderGrid(hits) : hits;
  document.querySelector('#event-found').textContent='Найдено: '+visible.length;
  document.querySelector('#event-result-title').textContent = view==='month' && selected ? date(selected) : 'Мероприятия';
  results.replaceChildren(visible.length ? eventList(visible,names) :
    element('p',invalid ? 'Дата начала диапазона позже даты окончания.' : 'Мероприятия по выбранным условиям не найдены.'));
}
try {
  ({events,names} = await loadEvents());
  for (const [field,options] of Object.entries({specialty:names,type:types,format:formats,fee:fees,nmo:credits})) selectOptions(field,Object.entries(options));
  selectOptions('country',[...new Set(events.map(event=>event.country).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru')).map(value=>[value,value]));
  form.addEventListener('submit',event=>event.preventDefault());
  form.addEventListener('input',render);
  form.addEventListener('reset',()=>{selected=null;queueMicrotask(render);});
  for (const button of document.querySelectorAll('[data-calendar-view]')) button.addEventListener('click',()=>{
    view=button.dataset.calendarView;
    for (const item of document.querySelectorAll('[data-calendar-view]')) item.setAttribute('aria-pressed',String(item===button));
    render();
  });
  document.querySelector('#prev-month').addEventListener('click',()=>moveMonth(-1));
  document.querySelector('#next-month').addEventListener('click',()=>moveMonth(1));
  document.querySelector('#calendar-today').addEventListener('click',()=>{today=dayKey();monthInput.value=today.slice(0,7);selected=today;render();});
  monthInput.addEventListener('change',()=>{
    if (!/^(?:19\d{2}|20\d{2}|2100)-(?:0[1-9]|1[0-2])$/.test(monthInput.value)) monthInput.value=today.slice(0,7);
    selected=null;
    render();
  });
  render();
} catch {
  results.replaceChildren(element('p','Календарь временно недоступен. Обновите страницу позднее.'));
}
