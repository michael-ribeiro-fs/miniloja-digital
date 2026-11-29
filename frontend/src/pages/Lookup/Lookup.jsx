import { useState } from 'react';
import { useHistory } from 'react-router-dom';
import { findOrder } from '../../services/api';
import Button from '../../components/Button';

export default function Lookup() {
  const history = useHistory();
  const [orderId, setOrderId] = useState('');
  const [email, setEmail] = useState('');
  const [banner, setBanner] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBanner('');
    setLoading(true);
    try {
      const order = await findOrder(orderId, email);
      if (!order) {
        setBanner(
          'Pedido não encontrado. Confira o código e o e-mail informados.',
        );
        return;
      }
      sessionStorage.setItem(`order-email:${order.id}`, email);
      history.push(`/pedido/${order.id}`);
    } catch (err) {
      setBanner(
        err.status === 400
          ? 'Confira o código e o e-mail informados.'
          : 'Não foi possível consultar. Tente novamente.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="lookup">
      <span className="section-heading__eyebrow">Acompanhamento</span>
      <h1 className="heading heading_size_lg">Consultar pedido</h1>

      <article className="panel">
        <p className="paragraph">
          Informe o código do pedido e o e-mail usado na compra.
        </p>
        {banner && (
          <div className="form__banner" role="alert">
            {banner}
          </div>
        )}

        <form className="form" onSubmit={handleSubmit} noValidate>
          <div className="form__field">
            <label className="form__label" htmlFor="lookup-order-id">
              Código do pedido
            </label>
            <input
              className="form__input"
              id="lookup-order-id"
              name="orderId"
              type="text"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
            />
          </div>

          <div className="form__field">
            <label className="form__label" htmlFor="lookup-email">
              E-mail
            </label>
            <input
              className="form__input"
              id="lookup-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <Button type="submit" block disabled={loading}>
            {loading ? 'Consultando...' : 'Consultar'}
          </Button>
        </form>
      </article>
    </section>
  );
}
