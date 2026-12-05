const express = require("express");
const crypto = require("crypto");
const pool = require("./db");

const router = express.Router();

function hashSenha(senha) {
  return crypto.createHash("sha256").update(senha).digest("hex");
}

// --- USUARIOS ---
router.get("/usuarios", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id_usuario, nome, email, perfil, matricula, ativo FROM usuario ORDER BY id_usuario DESC"
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

router.post("/usuarios", async (req, res) => {
  const { nome, email, senha, perfil, matricula } = req.body;
  if (!nome || !email || !senha || !perfil || !matricula) {
    return res.status(400).json({ erro: "Campos obrigatorios: nome, email, senha, perfil, matricula." });
  }
  try {
    const [result] = await pool.query(
      "INSERT INTO usuario (nome, email, senha, perfil, matricula, ativo) VALUES (?, ?, ?, ?, ?, TRUE)",
      [nome, email, hashSenha(senha), perfil, matricula]
    );
    res.status(201).json({ id_usuario: result.insertId, nome, email, perfil, matricula });
  } catch (err) {
    res.status(400).json({ erro: err.message });
  }
});

// --- LIVROS ---
router.get("/livros", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id_livro, titulo, autor, isbn, status FROM livro ORDER BY id_livro DESC"
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

router.post("/livros", async (req, res) => {
  const { titulo, autor, isbn, status } = req.body;
  if (!titulo || !autor || !isbn) {
    return res.status(400).json({ erro: "Campos obrigatorios: titulo, autor, isbn." });
  }
  try {
    const statusFinal = status || "DISPONIVEL";
    const [result] = await pool.query(
      "INSERT INTO livro (titulo, autor, isbn, status) VALUES (?, ?, ?, ?)",
      [titulo, autor, isbn, statusFinal]
    );
    res.status(201).json({ id_livro: result.insertId, titulo, autor, isbn, status: statusFinal });
  } catch (err) {
    res.status(400).json({ erro: err.message });
  }
});

// --- EMPRESTIMOS ---
router.get("/emprestimos", async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT e.id_emprestimo, e.id_usuario, u.nome AS nome_usuario, u.matricula,
             e.id_livro, l.titulo AS titulo_livro, l.isbn,
             e.data_emprestimo, e.data_devolucao, e.status_emprestimo
      FROM emprestimo e
      JOIN usuario u ON u.id_usuario = e.id_usuario
      JOIN livro l ON l.id_livro = e.id_livro
      ORDER BY e.id_emprestimo DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

router.post("/emprestimos", async (req, res) => {
  const { id_usuario, id_livro, data_emprestimo, data_devolucao } = req.body;
  if (!id_usuario || !id_livro || !data_emprestimo || !data_devolucao) {
    return res.status(400).json({
      erro: "Campos obrigatorios: id_usuario, id_livro, data_emprestimo, data_devolucao."
    });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [livros] = await conn.query(
      "SELECT status FROM livro WHERE id_livro = ? FOR UPDATE",
      [id_livro]
    );
    if (livros.length === 0) {
      await conn.rollback();
      return res.status(404).json({ erro: "Livro nao encontrado." });
    }
    if (livros[0].status !== "DISPONIVEL") {
      await conn.rollback();
      return res.status(409).json({ erro: "Livro nao esta disponivel para emprestimo." });
    }

    const [result] = await conn.query(
      `INSERT INTO emprestimo (id_usuario, id_livro, data_emprestimo, data_devolucao, status_emprestimo)
       VALUES (?, ?, ?, ?, 'ATIVO')`,
      [id_usuario, id_livro, data_emprestimo, data_devolucao]
    );

    await conn.query(
      "UPDATE livro SET status = 'ALUGADO' WHERE id_livro = ?",
      [id_livro]
    );

    await conn.commit();
    res.status(201).json({
      id_emprestimo: result.insertId,
      id_usuario,
      id_livro,
      data_emprestimo,
      data_devolucao,
      status_emprestimo: "ATIVO"
    });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ erro: err.message });
  } finally {
    conn.release();
  }
});

router.patch("/emprestimos/:id/devolver", async (req, res) => {
  const { id } = req.params;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [emprestimos] = await conn.query(
      "SELECT id_livro, status_emprestimo FROM emprestimo WHERE id_emprestimo = ? FOR UPDATE",
      [id]
    );
    if (emprestimos.length === 0) {
      await conn.rollback();
      return res.status(404).json({ erro: "Emprestimo nao encontrado." });
    }
    if (emprestimos[0].status_emprestimo === "CONCLUIDO") {
      await conn.rollback();
      return res.status(400).json({ erro: "Emprestimo ja foi concluido." });
    }

    await conn.query(
      "UPDATE emprestimo SET status_emprestimo = 'CONCLUIDO' WHERE id_emprestimo = ?",
      [id]
    );
    await conn.query(
      "UPDATE livro SET status = 'DISPONIVEL' WHERE id_livro = ?",
      [emprestimos[0].id_livro]
    );

    await conn.commit();
    res.json({ id_emprestimo: Number(id), status_emprestimo: "CONCLUIDO" });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ erro: err.message });
  } finally {
    conn.release();
  }
});

module.exports = router;
