import { NavLink } from "react-router-dom";
import "./Navigation.css";

export default function Navigation() {
  return (
    <nav className="navigation">
      <ul className="navigation__list">
        <li className="navigation__item">
          <NavLink
            exact
            to="/"
            className="navigation__link"
            activeClassName="navigation__link_active"
          >
            Catálogo
          </NavLink>
        </li>
        <li className="navigation__item">
          <NavLink
            to="/consultar"
            className="navigation__link"
            activeClassName="navigation__link_active"
          >
            Consultar pedido
          </NavLink>
        </li>
      </ul>
    </nav>
  );
}
