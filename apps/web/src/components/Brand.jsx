import logo from '../assets/rotasertao.png';

export function Brand({ inverse = false, compact = false }) {
  return (
    <span
      className={`brand-mark ${inverse ? 'brand-inverse' : ''} ${compact ? 'brand-small' : ''}`}
    >
      <img src={logo} alt="RotaSertão" />
    </span>
  );
}
