import { Redirect, Route, Switch } from 'react-router-dom';
import Header from './components/Header/Header';
import Navigation from './components/Navigation/Navigation';
import Footer from './components/Footer/Footer';
import Catalog from './pages/Catalog/Catalog';
import Checkout from './pages/Checkout/Checkout';
import Order from './pages/Order/Order';
import Lookup from './pages/Lookup/Lookup';
import './App.css';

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
