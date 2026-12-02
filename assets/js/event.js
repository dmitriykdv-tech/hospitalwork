import {element,link,date} from './common.js';
import {loadEvents,dateRange,specialtyLine,officialLink,types,formats,fees,credits,statuses,demoMode} from './events-data.js';
import {eventIcs} from './events-ics.js';

const detail = document.querySelector('#event-detail');
if (demoMode) document.querySelector('#back-to-calendar').href='./events.html?demo=1';
function button(title,action) {
  const control=element('button',title,'button');
  control.type='button';
  control.addEventListener('click',action);
  return control;
}
function render(event,names) {
  document.title=event.title+' | HospitalWork';
  const dateLine=element('p',dateRange(event),'event-date');
  const tags=element('div',undefined,'event-tags');
  for (const label of [types[event.type],statuses[event.status],event.demo && 'Демонстрационное мероприятие']) {
    if (label) tags.append(element('span',label,'event-tag'));
  }
  detail.replaceChildren(dateLine,element('h1',event.title),tags);
  const fields=element('dl',undefined,'event-facts');
  function fact(name,value) {
    if (!value) return;
    const item=element('div');
    item.append(element('dt',name),element('dd',value));
    fields.append(item);
  }
  if (event.startTime) {
    const end=event.endTime ? ' — '+(event.endDate===event.startDate ? '' : date(event.endDate)+' ')+event.endTime : '';
    fact('Время',(event.startDate===event.endDate ? '' : date(event.startDate)+' ')+event.startTime+end+' · '+event.timeZone);
  }
  fact('Организатор',event.organizer || 'Не указан');
  fact('Специальности',specialtyLine(event,names));
  fact('Формат',formats[event.format]);
  fact('Место',[event.country,event.city,event.venue].filter(Boolean).join(', '));
  fact('Язык',event.language);
  const price=event.price !== undefined ? ' · '+new Intl.NumberFormat('ru-RU',{style:'currency',currency:event.currency}).format(event.price) : '';
  fact('Стоимость',fees[event.fee]+price);
  fact('НМО',credits[event.nmo]+(event.nmoPoints !== undefined ? ' · '+event.nmoPoints+' балл(ов)' : ''));
  fact('Регистрация до',event.registrationDeadline && date(event.registrationDeadline));
  fact('Проверено',event.verifiedOn ? date(event.verifiedOn) : 'Не указано');
  detail.append(fields);
  if (event.description) detail.append(element('h2','О мероприятии'),element('p',event.description,'event-description'));
  if (event.topics?.length) {
    const topics=element('ul');
    for (const topic of event.topics) topics.append(element('li',topic));
    detail.append(element('h2','Темы программы'),topics);
  }
  const sources=[
    officialLink('Официальный сайт',event.officialUrl),
    officialLink('Программа мероприятия',event.programUrl),
    ...(event.sources || []).map(source=>officialLink(source.label,source.url))
  ].filter(Boolean);
  if (sources.length) {
    const list=element('ul','', 'event-sources');
    for (const source of sources) { const row=element('li'); row.append(source); list.append(row); }
    detail.append(element('h2','Источники'),list);
  }
  const toolbar=element('div',undefined,'event-actions');
  const announcement=element('p');
  announcement.setAttribute('role','status');
  const registration=officialLink('Перейти к регистрации',event.registrationUrl);
  if (registration && ['scheduled','postponed'].includes(event.status)) toolbar.append(registration);
  toolbar.append(button('Добавить в календарь',()=>{
    try {
      const file=new Blob([eventIcs(event)],{type:'text/calendar;charset=utf-8'});
      const url=URL.createObjectURL(file);
      const download=link('Скачать ICS',url);
      download.download=event.id+'.ics';
      download.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    } catch { announcement.textContent='Не удалось сформировать файл календаря. Проверьте указанное время.'; }
  }),button('Поделиться',async()=>{
    try {
      const address=new URL('./event.html',location.href);
      address.searchParams.set('id',event.id);
      if (demoMode) address.searchParams.set('demo','1');
      await navigator.clipboard.writeText(address.href);
      announcement.textContent='Ссылка скопирована.';
    } catch { announcement.textContent='Скопируйте ссылку из адресной строки браузера.'; }
  }));
  detail.append(toolbar,announcement);
}
try {
  const {events,names}=await loadEvents();
  const id=new URLSearchParams(location.search).get('id');
  const event=events.find(item=>item.id===id);
  if (event) render(event,names);
  else detail.replaceChildren(element('h1','Мероприятие не найдено'),element('p','Проверьте ссылку или вернитесь к календарю.'));
} catch {
  detail.replaceChildren(element('h1','Карточка недоступна'),element('p','Обновите страницу позднее.'));
}
