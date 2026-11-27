import { useState } from "react";
import { validateCustomer } from "../../utils/validators.js";
import Button from "../Button.jsx";

export default function CheckoutForm({ onSubmit, submitting }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    setBanner("");
    const next = validateCustomer(name, email);
    setErrors(next);
    if (Object.keys(next).length) return;
    onSubmit({ name, email }, (message) => setBanner(message));
  };

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {banner && <div className="form__banner">{banner}</div>}

      <div className="form__field">
        <label className="form__label" htmlFor="customer-name">
          Nome completo
        </label>
        <input
          className="form__input"
          id="customer-name"
          name="name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        {errors.name && <p className="paragraph form__error">{errors.name}</p>}
      </div>

      <div className="form__field">
        <label className="form__label" htmlFor="customer-email">
          E-mail
        </label>
        <input
          className="form__input"
          id="customer-email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {errors.email && (
          <p className="paragraph form__error">{errors.email}</p>
        )}
      </div>

      <Button type="submit" block disabled={submitting}>
        {submitting ? "Gerando..." : "Gerar Pix"}
      </Button>
    </form>
  );
}
