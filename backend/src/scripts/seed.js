require("dotenv").config();
const mongoose = require("mongoose");
const { connectDB } = require("../config/db");
const Product = require("../models/Product");

const products = [
  {
    name: "Guia Prático de Produtividade",
    type: "E-book",
    description:
      "Estratégias práticas para organizar tarefas diárias e manter o foco.",
    priceCents: 2990,
    cover: "linear-gradient(135deg, #0f3d24 0%, #286a44 100%)",
  },
  {
    name: "Planilha de Controle Financeiro",
    type: "Planilha",
    description: "Organize receitas e despesas em uma planilha simples.",
    priceCents: 1990,
    cover: "linear-gradient(135deg, #7a5200 0%, #b68328 100%)",
  },
  {
    name: "Introdução ao Marketing Digital",
    type: "Mini-curso",
    description: "Fundamentos do marketing digital em aulas diretas.",
    priceCents: 4990,
    cover: "linear-gradient(135deg, #1e3a5f 0%, #0ea5e9 100%)",
  },
];

(async () => {
  try {
    await connectDB();
    await Product.deleteMany({});
    await Product.insertMany(products);
    console.log("Seed concluído: 3 produtos inseridos");
  } catch (err) {
    console.error("Erro no seed:", err.message);
  } finally {
    await mongoose.disconnect();
  }
})();
