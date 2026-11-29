import { useEffect, useState } from 'react';
import { Link, useHistory, useParams } from 'react-router-dom';
import {
  createOrder,
  getOrder,
  PIX_LIFETIME,
  setGatewayStatus,
} from '../../services/api';
import { formatCountdown, formatDateTime, money } from '../../utils/format';
import Message from '../../components/Message/Message';
import StatusBadge from '../../components/StatusBadge/StatusBadge';
import './Order.css';

const POLL_MS = 1500;
const THIRD_STEP_CLASS = {
  paid: 'flow__step_done',
  failed: 'flow__step_current',
  expired: 'flow__step_current',
};
const TERMINAL_STATUSES = ['paid', 'failed', 'expired'];

export default function Order() {
  const { orderId } = useParams();
  const history = useHistory();
  const email = sessionStorage.getItem(`order-email:${orderId}`) || '';
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let cancelled = false;
    let timer;

    const tick = async () => {
      let nextOrder = null;
      let connectionError = false;

      try {
        nextOrder = await getOrder(orderId, email);
      } catch {
        connectionError = true;
      }

      if (cancelled) return;

      setLoading(false);

      if (connectionError) {
        setError('Não foi possível carregar o pedido. Verifique sua conexão.');
        return;
      }

      setOrder(nextOrder);

      // Para de consultar quando o pedido chegou a um estado final.
      const finished = !nextOrder || TERMINAL_STATUSES.includes(nextOrder.status);
      if (!finished) timer = setTimeout(tick, POLL_MS);
    };

    tick();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [orderId, email]);

  if (loading) return <Message>Carregando pedido...</Message>;

  if (error && !order) {
    return (
      <section>
        <span className="section-heading__eyebrow">Pedido</span>
        <h1 className="heading heading_size_lg">Acompanhamento do pedido</h1>
        <Message error>{error}</Message>
      </section>
    );
  }

  if (!order) {
    return (
      <section>
        <span className="section-heading__eyebrow">Pedido</span>
        <h1 className="heading heading_size_lg">Acompanhamento do pedido</h1>
        <Message error>
          Pedido não encontrado. Confira o código ou use
          {' '}
          <Link className="link" to="/consultar">
            Consultar pedido
          </Link>
          .
        </Message>
      </section>
    );
  }

  const { status } = order;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(order.pixCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const el = document.getElementById('pix-code');
      if (el) {
        el.select();
        document.execCommand('copy');
        setCopied(true);
      }
    }
  };

  const refreshOrder = async () => {
    setNotice('');
    try {
      const fresh = await getOrder(orderId, email);
      setOrder(fresh);
    } catch {
      setNotice('Não foi possível atualizar o status agora. Tente novamente.');
    }
  };

  const handleSandbox = async (next) => {
    setNotice('');
    try {
      const updated = await setGatewayStatus(orderId, next);
      setOrder(updated);
    } catch (err) {
      setNotice(err.message || 'Não foi possível alterar o status do pedido.');
    }
  };

  const handleRetry = async () => {
    setNotice('');
    try {
      const created = await createOrder({
        productId: order.productId,
        name: order.customerName,
        email: order.customerEmail,
      });
      sessionStorage.setItem(`order-email:${created.id}`, created.customerEmail);
      history.push(`/pedido/${created.id}`);
    } catch (err) {
      setNotice(err.message || 'Não foi possível gerar um novo Pix.');
    }
  };

  const secondStep = status === 'pending' ? 'flow__step_current' : 'flow__step_done';
  const thirdStep = THIRD_STEP_CLASS[status] || '';

  return (
    <section className="order">
      <span className="section-heading__eyebrow">Pedido</span>
      <h1 className="heading heading_size_lg">Acompanhamento do pedido</h1>

      <div className="layout">
        <article className="panel">
          <p className="paragraph order__meta">
            Pedido
            {' '}
            <strong>{order.id}</strong>
            {' '}
            ·
            {' '}
            {formatDateTime(order.createdAt)}
          </p>
          <StatusBadge status={status} />
          <h2 className="heading heading_size_md order__subtitle">
            Fluxo de pagamento Pix
          </h2>
          <ol className="flow">
            <li className="flow__step flow__step_done">1. Pedido criado</li>
            <li className={`flow__step ${secondStep}`}>2. Pix gerado</li>
            <li className={`flow__step ${thirdStep}`}>3. Confirmação</li>
          </ol>

          {status === 'pending' && (
            <>
              <p className="paragraph">
                Copie o código abaixo e pague com Pix Copia e Cola no app do seu
                banco. Expira em
                {' '}
                <span className="pix__timer">
                  {formatCountdown(order, PIX_LIFETIME)}
                </span>
                .
              </p>

              <label className="form__label" htmlFor="pix-code">
                Código Pix Copia e Cola
              </label>
              <textarea
                className="pix__code"
                id="pix-code"
                rows={3}
                readOnly
                value={order.pixCode}
              />

              <div className="pix__actions">
                <button className="button" type="button" onClick={handleCopy}>
                  Copiar código
                </button>
                <button
                  className="button button_light"
                  type="button"
                  onClick={refreshOrder}
                >
                  Atualizar status
                </button>
              </div>
              {copied && (
                <p className="paragraph pix__feedback" role="status">
                  Código copiado.
                </p>
              )}
              {notice && (
                <p className="paragraph form__error" role="alert">
                  {notice}
                </p>
              )}

              <div className="sandbox">
                <strong>Ambiente de testes</strong>
                <p className="paragraph">
                  Atalhos para testar cada status do pedido.
                </p>
                <div className="pix__actions">
                  <button
                    className="button button_light"
                    type="button"
                    onClick={() => handleSandbox('paid')}
                  >
                    Aprovar pagamento
                  </button>
                  <button
                    className="button button_light"
                    type="button"
                    onClick={() => handleSandbox('failed')}
                  >
                    Recusar pagamento
                  </button>
                  <button
                    className="button button_light"
                    type="button"
                    onClick={() => handleSandbox('expired')}
                  >
                    Expirar Pix
                  </button>
                </div>
              </div>
            </>
          )}

          {status === 'paid' && (
            <div className="access">
              <h3 className="heading heading_size_sm access__title">
                Acesso liberado
              </h3>
              <p className="paragraph">
                Seu material está liberado. Link de download:
              </p>
              <p className="paragraph access__link">
                https://exemplo.miniloja/download/
                {order.productId}
              </p>
            </div>
          )}

          {(status === 'failed' || status === 'expired') && (
            <>
              <p className="paragraph">
                {status === 'failed'
                  ? 'O pagamento foi recusado.'
                  : 'O prazo de 15 minutos para pagar este Pix terminou.'}
                {' '}
                Nenhum valor foi cobrado.
              </p>
              <div className="pix__actions">
                <button className="button" type="button" onClick={handleRetry}>
                  Gerar novo Pix
                </button>
                <Link className="button button_light" to="/">
                  Voltar ao catálogo
                </Link>
              </div>
            </>
          )}
        </article>

        <aside className="panel">
          <h2 className="heading heading_size_md">Resumo do pedido</h2>
          <div className="summary__row">
            <span>{order.productName}</span>
            <span>{money(order.amountCents)}</span>
          </div>
          <div className="summary__row">
            <span>Comprador</span>
            <span>{order.customerName}</span>
          </div>
          <div className="summary__row">
            <span>E-mail</span>
            <span>{order.customerEmail}</span>
          </div>
          <div className="summary__row summary__row_total">
            <span>Total</span>
            <span>{money(order.amountCents)}</span>
          </div>
          <p className="paragraph protection">
            Compra protegida: o valor foi definido pelo sistema e o status só é
            alterado após a resposta do pagamento.
          </p>
        </aside>
      </div>
    </section>
  );
}
