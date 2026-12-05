require("dotenv").config();
const path = require("path");
const express = require("express");
const pool = require("./db");

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

app.get("/api/health", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT 1 AS ok");
    res.json({ status: "ok", db: rows[0].ok === 1 ? "conectado" : "erro" });
  } catch (err) {
    res.status(500).json({ status: "erro", mensagem: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`BiblioSync rodando em http://localhost:${PORT}`);
});
