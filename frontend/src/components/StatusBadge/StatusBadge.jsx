import { STATUS_TEXT } from '../../services/api';
import './StatusBadge.css';

export default function StatusBadge({ status }) {
  return (
    <span className={`status-badge status-badge_${status}`} role="status">
      {STATUS_TEXT[status] || status}
    </span>
  );
}
