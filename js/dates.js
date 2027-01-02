// The one place that decides how a date looks: 2 Jan 2027, or 2 Jan where the year is clear.
import * as C from './core.js';
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const ymLabel = ym => `${MON[+ym.slice(5) - 1]} ${ym.slice(0, 4)}`;
export const dm = d => `${+d.slice(8)} ${MON[+d.slice(5, 7) - 1]}`;
export const dmy = d => `${dm(d)} ${d.slice(0, 4)}`;
export const dLabel = d => `${WD[C.dow(d)]}, ${dmy(d)}`;
// The year only when it is not this year
export const dNear = d => d.slice(0, 4) === C.today().slice(0, 4) ? dm(d) : dmy(d);
// A moment: 2 Jan 2027, 12:07 am
export const when = t => { if (!t) return 'Never'; const d = new Date(isNaN(t) ? t : +t), h = d.getHours(); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}, ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
