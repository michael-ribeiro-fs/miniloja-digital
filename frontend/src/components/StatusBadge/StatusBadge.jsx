import { STATUS_TEXT } from "../../services/api.js";
import "./StatusBadge.css";

export default function StatusBadge({ status }) {
  return (
    <span className={`status-badge status-badge_${status}`}>
      {STATUS_TEXT[status] || status}
    </span>
  );
}
