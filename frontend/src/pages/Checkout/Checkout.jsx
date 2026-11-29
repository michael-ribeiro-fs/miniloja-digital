import { useEffect, useState } from 'react';
import { Link, useHistory, useParams } from 'react-router-dom';
import { createOrder, getProductById } from '../../services/api';
import { money } from '../../utils/format';
import CheckoutForm from '../../components/CheckoutForm/CheckoutForm';
import Message from '../../components/Message/Message';

export default function Checkout() {
  const { productId } = useParams();
  const history = useHistory();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getProductById(productId)
      .then((p) => {
        if (!cancelled) setProduct(p);
      })
      .catch(() => {
        if (!cancelled) {
          setProduct(null);
          setLoadError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [productId]);

  if (loading) return <Message>Carregando produto...</Message>;

  if (loadError) {
    return (
      <section>
        <Link className="back-link" to="/">
          ← Voltar ao catálogo
        </Link>
        <Message error>
          Não foi possível carregar o produto. Recarregue a página.
        </Message>
      </section>
    );
  }

  if (!product) {
    return (
      <section>
        <Link className="back-link" to="/">
          ← Voltar ao catálogo
        </Link>
        <Message error>
          Produto não encontrado.
          {' '}
          <Link className="link" to="/">
            Ver catálogo
          </Link>
          .
        </Message>
      </section>
    );
  }

  const handleSubmit = async ({ name, email }, setBanner) => {
    setSubmitting(true);
    try {
      const order = await createOrder({ productId, name, email });
      // A consulta do pedido exige o e-mail: guarda para a página de acompanhamento.
      sessionStorage.setItem(`order-email:${order.id}`, email);
      history.push(`/pedido/${order.id}`);
    } catch (err) {
      setBanner(
        err.message || 'Não foi possível gerar o Pix. Tente novamente.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="checkout">
      <Link className="back-link" to="/">
        ← Voltar ao catálogo
      </Link>
      <span className="section-heading__eyebrow">Checkout</span>
      <h1 className="heading heading_size_lg">Finalizar pedido</h1>

      <div className="layout">
        <article className="panel">
          <h2 className="heading heading_size_md">Seus dados</h2>
          <CheckoutForm onSubmit={handleSubmit} submitting={submitting} />
        </article>

        <aside className="panel">
          <h2 className="heading heading_size_md">Resumo</h2>
          <div className="summary__row">
            <span>{product.name}</span>
            <span>{money(product.priceCents)}</span>
          </div>
          <div className="summary__row">
            <span>Forma de pagamento</span>
            <span>Pix</span>
          </div>
          <div className="summary__row summary__row_total">
            <span>Total</span>
            <span>{money(product.priceCents)}</span>
          </div>
          <p className="paragraph protection">
            Compra protegida: o valor é definido pelo sistema, o pagamento é
            feito somente por Pix e o status do pedido só muda após a resposta
            do pagamento.
          </p>
          <p className="paragraph contact">
            Dúvidas na compra? contato@miniloja-digital.example
          </p>
        </aside>
      </div>
    </section>
  );
}
