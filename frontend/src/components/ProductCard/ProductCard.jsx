import { Link } from "react-router-dom";
import { money } from "../../utils/format.js";
import "./ProductCard.css";

export default function ProductCard({ product }) {
  return (
    <article className="product-card">
      <div
        className="product-card__media"
        style={{ background: product.cover }}
        aria-hidden="true"
      >
        <span className="product-card__tag">{product.type}</span>
      </div>
      <div className="product-card__body">
        <h3 className="heading heading_size_sm product-card__title">
          {product.name}
        </h3>
        <p className="paragraph product-card__description">
          {product.description}
        </p>
        <div className="product-card__footer">
          <div>
            <span className="product-card__label">Valor</span>
            <span className="product-card__price">
              {money(product.priceCents)}
            </span>
          </div>
          <Link className="button" to={`/checkout/${product.id}`}>
            Comprar
          </Link>
        </div>
      </div>
    </article>
  );
}
