import { BrowserRouter, Switch, Route } from 'react-router-dom';

function Catalog() {
  return <h1>Catálogo</h1>;
}

function Checkout() {
  return <h1>Checkout</h1>;
}

function Order() {
  return <h1>Status do pedido</h1>;
}

function App() {
  return (
    <BrowserRouter>
      <Switch>
        <Route exact path="/" component={Catalog} />
        <Route exact path="/checkout/:productId" component={Checkout} />
        <Route exact path="/pedido/:id" component={Order} />
      </Switch>
    </BrowserRouter>
  );
}

export default App;
