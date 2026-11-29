require("dotenv").config();
const mongoose = require("mongoose");
const app = require("./app");
const { connectDB } = require("./config/db");

const PORT = process.env.PORT || 3000;

(async () => {
  try {
    await connectDB();
    app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));
  } catch (err) {
    console.error("Falha ao iniciar servidor:", err.message);
    process.exit(1);
  }
})();

process.on("SIGTERM", async () => {
  await mongoose.disconnect();
  process.exit(0);
});
