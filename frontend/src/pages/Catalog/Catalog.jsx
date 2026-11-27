import { useEffect, useState } from 'react';
import { listProducts } from '../../services/api';
import ProductCard from '../../components/ProductCard/ProductCard';
import Message from '../../components/Message/Message';
import './Catalog.css';

export default function Catalog() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    listProducts()
      .then((items) => {
        if (!cancelled) setProducts(items);
      })
      .catch(() => {
        if (!cancelled) {
          setError(
            'Não foi possível carregar os produtos. Recarregue a página.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="catalog">
      <div className="hero">
        <span className="hero__tag">
          <svg
            className="hero__tag-icon"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.1 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" />
          </svg>
          Curadoria de Conteúdo Exclusivo
        </span>
        <h1 className="heading heading_size_lg hero__title">
          Conhecimento e ferramentas para transformar
          {' '}
          <em className="hero__highlight">ideias em resultados.</em>
        </h1>
        <p className="paragraph hero__text">
          Escolha um material, pague com Pix e acompanhe o pedido em tempo real.
          Sem cadastro e sem complicação.
        </p>
        <ul className="hero__list">
          <li className="hero__item">Pagamento via Pix</li>
          <li className="hero__item">Sem criar conta</li>
          <li className="hero__item">Status do pedido ao vivo</li>
        </ul>
      </div>

      <div className="section-heading">
        <span className="section-heading__eyebrow">Catálogo</span>
        <h2 className="heading heading_size_md">Materiais em destaque</h2>
      </div>

      {loading && <Message>Carregando produtos...</Message>}
      {error && <Message error>{error}</Message>}
      {!loading && !error && products.length === 0 && (
        <Message>Nenhum produto disponível no momento.</Message>
      )}
      {!loading && !error && products.length > 0 && (
        <div className="products">
          <div className="products__list">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      )}

      <div className="steps">
        <div className="section-heading">
          <span className="section-heading__eyebrow">Passo a passo</span>
          <h2 className="heading heading_size_md">Como funciona a compra</h2>
        </div>
        <ol className="steps__list">
          <li className="steps__item">
            Escolha o material e clique em Comprar.
          </li>
          <li className="steps__item">Gere o código Pix de pagamento.</li>
          <li className="steps__item">
            Acompanhe o pedido e acesse o download quando o pagamento for
            confirmado.
          </li>
        </ol>
      </div>
    </section>
  );
}
