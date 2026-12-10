export const terminalDate = (now = new Date()) =>
  new Date(
    new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'America/Recife',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now) + 'T00:00:00Z',
  );
