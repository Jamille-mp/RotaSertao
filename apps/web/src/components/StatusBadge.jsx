const badgeTones = {
  amber: 'state-amber',
  blue: 'state-blue',
  green: 'state-green',
  red: 'state-red',
};

export function StatusBadge({ children, tone = 'gray' }) {
  return (
    <span className={['state-badge', badgeTones[tone]].filter(Boolean).join(' ')}>{children}</span>
  );
}
