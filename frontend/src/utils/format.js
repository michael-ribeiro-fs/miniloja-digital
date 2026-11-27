export const money = (cents) =>
  (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

export const formatDateTime = (timestamp) =>
  new Date(timestamp).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });

export const formatCountdown = (order, lifetimeMs) => {
  const left = Math.max(0, order.createdAt + lifetimeMs - Date.now());
  const minutes = String(Math.floor(left / 60000)).padStart(2, "0");
  const seconds = String(Math.floor(left / 1000) % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
};
