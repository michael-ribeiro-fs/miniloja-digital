import { Link } from 'react-router-dom';

export default function Button({
  children,
  to,
  type = 'button',
  light = false,
  block = false,
  disabled = false,
  onClick,
}) {
  const className = ['button', light && 'button_light', block && 'button_block']
    .filter(Boolean)
    .join(' ');

  if (to) {
    return (
      <Link to={to} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <button
      type={type === 'submit' ? 'submit' : 'button'}
      className={className}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
