export const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const date = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' });
export const routeName = ({ origin, destination }) => origin + ' → ' + destination;
const weekdays = [
  '',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];
export const dutyDayName = (weekday) => weekdays[weekday] || 'Sem dia definido';
