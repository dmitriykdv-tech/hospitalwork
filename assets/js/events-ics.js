function addDay(value) {
  const day = new Date(value+'T00:00:00Z');
  day.setUTCDate(day.getUTCDate()+1);
  return day.toISOString().slice(0,10);
}

function asUtc(date,time,zone) {
  const target=new Date(date+'T'+time+':00Z').getTime();
  const formatter=new Intl.DateTimeFormat('sv-SE',{
    timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',
    hour:'2-digit',minute:'2-digit',hourCycle:'h23'
  });
  const local=value=>{
    const parts=Object.fromEntries(formatter.formatToParts(value).map(part=>[part.type,part.value]));
    return Date.parse(parts.year+'-'+parts.month+'-'+parts.day+'T'+parts.hour+':'+parts.minute+':00Z');
  };
  const candidates = new Set();
  for (const shift of [-86400000,0,86400000]) {
    const sample=target+shift;
    const instant=target-(local(sample)-sample);
    if (local(instant)===target) candidates.add(instant);
  }
  if (candidates.size!==1) throw new RangeError('Локальное время неоднозначно или отсутствует.');
  return utcStamp(new Date([...candidates][0]));
}
const utcStamp = date => date.toISOString().replace(/[-:]|\.\d{3}/g,'');
const compact = value => value.replaceAll('-','');
const escapeText = text => String(text).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/[;,]/g,'\\$&');
function foldLine(line) {
  const encoder = new TextEncoder();
  let folded = '';
  let bytes = 0;
  for (const char of line) {
    const width=encoder.encode(char).length;
    if (bytes+width>75) { folded+='\r\n '; bytes=1; }
    folded+=char;
    bytes+=width;
  }
  return folded;
}
export function eventIcs(event, now = new Date()) {
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//HospitalWork//Medical Events//RU',
    'CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+escapeText(event.id)+'@hospitalwork.duckdns.org','DTSTAMP:'+utcStamp(now),
    'SUMMARY:'+escapeText((event.demo ? 'Демонстрация · ' : '')+event.title)];
  if (event.startTime) {
    lines.push('DTSTART:'+asUtc(event.startDate,event.startTime,event.timeZone));
    if (event.endTime) lines.push('DTEND:'+asUtc(event.endDate,event.endTime,event.timeZone));
  } else {
    lines.push('DTSTART;VALUE=DATE:'+compact(event.startDate),'DTEND;VALUE=DATE:'+compact(addDay(event.endDate)));
  }
  if (event.status==='cancelled') lines.push('STATUS:CANCELLED');
  if (event.description) lines.push('DESCRIPTION:'+escapeText(event.description));
  const place=[event.venue,event.city,event.country].filter(Boolean).join(', ');
  if (place) lines.push('LOCATION:'+escapeText(place));
  lines.push('END:VEVENT','END:VCALENDAR');
  return lines.map(foldLine).join('\r\n')+'\r\n';
}
