import { useState } from "react";
import { Link, useHistory, useParams } from "react-router-dom";
import { createOrder, getProduct } from "../../services/api.js";
import { money } from "../../utils/format.js";
import CheckoutForm from "../../components/CheckoutForm/CheckoutForm.jsx";
import Message from "../../components/Message/Message.jsx";
import "./Checkout.css";

export default function Checkout() {
  const { productId } = useParams();
  const history = useHistory();
  const product = getProduct(productId);
  const [submitting, setSubmitting] = useState(false);

  if (!product) {
    return (
      <section>
        <Link className="back-link" to="/">
          ← Voltar ao catálogo
        </Link>
        <Message error>
          Produto não encontrado.{" "}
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
      history.push(`/pedido/${order.id}`);
    } catch (err) {
      setBanner(
        err.message || "Não foi possível gerar o Pix. Tente novamente.",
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
