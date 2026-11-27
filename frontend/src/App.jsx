import { Redirect, Route, Switch } from "react-router-dom";
import Header from "./components/Header/Header.jsx";
import Navigation from "./components/Navigation/Navigation.jsx";
import Footer from "./components/Footer/Footer.jsx";
import Catalog from "./pages/Catalog/Catalog.jsx";
import Checkout from "./pages/Checkout/Checkout.jsx";
import Order from "./pages/Order/Order.jsx";
import Lookup from "./pages/Lookup/Lookup.jsx";
import "./App.css";

export default function App() {
  return (
    <div className="page">
      <Header />
      <Navigation />
      <main className="content">
        <Switch>
          <Route exact path="/" component={Catalog} />
          <Route path="/checkout/:productId" component={Checkout} />
          <Route path="/pedido/:orderId" component={Order} />
          <Route path="/consultar" component={Lookup} />
          <Redirect to="/" />
        </Switch>
      </main>
      <Footer />
    </div>
  );
}
