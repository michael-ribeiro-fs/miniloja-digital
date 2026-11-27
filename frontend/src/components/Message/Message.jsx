import "./Message.css";

export default function Message({ children, error = false }) {
  return (
    <p className={`paragraph message${error ? " message_error" : ""}`}>
      {children}
    </p>
  );
}
