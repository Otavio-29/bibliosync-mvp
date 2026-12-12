const express = require("express");
const crypto = require("crypto");
const path = require("path");
const fs = require("fs");
const pool = require("./db");

const router = express.Router();

const PERFIS_PERMITIDOS = ["BIBLIOTECARIO", "ALUNO"];

function slugTituloCapa(titulo) {
  return String(titulo || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function salvarCapaArquivo(titulo, capaBase64) {
  if (!capaBase64) return;
  const pasta = path.join(__dirname, "..", "public", "img", "capas");
  fs.mkdirSync(pasta, { recursive: true });
  const slug = slugTituloCapa(titulo);
  if (!slug) return;
  fs.writeFileSync(path.join(pasta, slug + ".jpg"), Buffer.from(capaBase64, "base64"));
}

function removerCapaArquivo(titulo) {
  const slug = slugTituloCapa(titulo);
  if (!slug) return;
  const caminhoArquivo = path.join(__dirname, "..", "public", "img", "capas", slug + ".jpg");
  if (fs.existsSync(caminhoArquivo)) {
    fs.unlinkSync(caminhoArquivo);
  }
}

function hashSenha(senha) {
  return crypto.createHash("sha256").update(senha).digest("hex");
}

function emailValido(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// --- LOGIN / AUTENTICACAO ---
router.post("/login", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const senha = String(req.body.senha || "");

  if (!email || !senha) {
    return res.status(400).json({ erro: "Informe e-mail e senha." });
  }

  try {
    const [rows] = await pool.query(
      "SELECT id_usuario, nome, email, perfil, matricula, ativo, senha FROM usuario WHERE email = ?",
      [email]
    );

    if (rows.length === 0 || rows[0].senha !== hashSenha(senha)) {
      return res.status(401).json({ erro: "E-mail ou senha invalidos." });
    }

    if (!rows[0].ativo) {
      return res.status(403).json({ erro: "Usuario inativo. Procure a biblioteca." });
    }

    const usuario = rows[0];
    res.json({
      id_usuario: usuario.id_usuario,
      nome: usuario.nome,
      email: usuario.email,
      perfil: usuario.perfil,
      matricula: usuario.matricula
    });
  } catch (err) {
    console.error("Erro no login:", err);
    res.status(500).json({ erro: "Erro interno ao autenticar usuario." });
  }
});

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
  const nome = String(req.body.nome || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const senha = String(req.body.senha || "");
  const perfil = String(req.body.perfil || "").trim().toUpperCase();
  const matricula = String(req.body.matricula || "").trim().toUpperCase();

  if (!nome || !email || !senha || !perfil || !matricula) {
    return res.status(400).json({
      erro: "Campos obrigatorios: nome, email, senha, perfil, matricula."
    });
  }

  if (!emailValido(email)) {
    return res.status(400).json({ erro: "Formato de e-mail invalido." });
  }

  if (senha.length < 6) {
    return res.status(400).json({ erro: "A senha deve ter pelo menos 6 caracteres." });
  }

  if (!PERFIS_PERMITIDOS.includes(perfil)) {
    return res.status(400).json({
      erro: "Perfil invalido. Use BIBLIOTECARIO ou ALUNO."
    });
  }

  try {
    const [result] = await pool.query(
      "INSERT INTO usuario (nome, email, senha, perfil, matricula, ativo) VALUES (?, ?, ?, ?, ?, TRUE)",
      [nome, email, hashSenha(senha), perfil, matricula]
    );
    res.status(201).json({
      id_usuario: result.insertId,
      nome,
      email,
      perfil,
      matricula,
      ativo: true
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ erro: "E-mail ou matricula ja cadastrados." });
    }
    res.status(400).json({ erro: err.message });
  }
});

// --- LIVROS ---
router.get("/livros", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id_livro, titulo, autor, isbn, sinopse, quantidade_total, quantidade_disponivel, status FROM livro ORDER BY id_livro DESC"
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

router.post("/livros", async (req, res) => {
  const titulo = String(req.body.titulo || "").trim();
  const autor = String(req.body.autor || "").trim();
  const isbn = String(req.body.isbn || "").trim();
  const sinopse = String(req.body.sinopse || "").trim() || null;
  const capaBase64 = req.body.capa_base64 || null;
  const qtdInformada = req.body.quantidade_total !== undefined ? Number(req.body.quantidade_total) : 1;

  if (!titulo || !autor || !isbn) {
    return res.status(400).json({ erro: "Campos obrigatorios: titulo, autor, isbn." });
  }

  if (!Number.isInteger(qtdInformada) || qtdInformada < 1) {
    return res.status(400).json({ erro: "A quantidade de exemplares deve ser um numero inteiro maior ou igual a 1." });
  }

  try {
    const [result] = await pool.query(
      "INSERT INTO livro (titulo, autor, isbn, sinopse, quantidade_total, quantidade_disponivel, status) VALUES (?, ?, ?, ?, ?, ?, 'DISPONIVEL')",
      [titulo, autor, isbn, sinopse, qtdInformada, qtdInformada]
    );
    salvarCapaArquivo(titulo, capaBase64);
    res.status(201).json({
      id_livro: result.insertId,
      titulo,
      autor,
      isbn,
      sinopse,
      quantidade_total: qtdInformada,
      quantidade_disponivel: qtdInformada,
      status: "DISPONIVEL"
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ erro: "Ja existe um livro cadastrado com este ISBN." });
    }
    res.status(400).json({ erro: err.message });
  }
});

router.put("/livros/:id", async (req, res) => {
  const idLivro = Number(req.params.id);
  const { titulo, autor, isbn, sinopse, capa_base64, quantidade_total } = req.body || {};

  if (!idLivro || !titulo || !autor || !isbn) {
    return res.status(400).json({ erro: "Título, autor e ISBN são obrigatórios." });
  }

  try {
    const [atuais] = await pool.query(
      "SELECT id_livro, titulo, isbn, quantidade_total, quantidade_disponivel FROM livro WHERE id_livro = ?",
      [idLivro]
    );
    if (!atuais.length) {
      return res.status(404).json({ erro: "Livro não encontrado." });
    }

    const [duplicados] = await pool.query(
      "SELECT id_livro FROM livro WHERE isbn = ? AND id_livro <> ?",
      [isbn, idLivro]
    );
    if (duplicados.length) {
      return res.status(409).json({ erro: "Já existe outro livro cadastrado com este ISBN." });
    }

    const livroAtual = atuais[0];
    const emprestadosAtivos = Math.max(0, livroAtual.quantidade_total - livroAtual.quantidade_disponivel);
    const novaQtdTotal = quantidade_total !== undefined ? Number(quantidade_total) : livroAtual.quantidade_total;

    if (!Number.isInteger(novaQtdTotal) || novaQtdTotal < 1) {
      return res.status(400).json({ erro: "A quantidade total deve ser um número inteiro maior ou igual a 1." });
    }

    if (novaQtdTotal < emprestadosAtivos) {
      return res.status(400).json({
        erro: `Não é possível definir ${novaQtdTotal} exemplar(es), pois há ${emprestadosAtivos} emprestado(s) no momento.`
      });
    }

    const novaQtdDisponivel = novaQtdTotal - emprestadosAtivos;
    const novoStatus = novaQtdDisponivel > 0 ? "DISPONIVEL" : "ALUGADO";
    const sinopseLimpa = String(sinopse || "").trim() || null;

    const tituloAntigo = livroAtual.titulo;
    await pool.query(
      "UPDATE livro SET titulo = ?, autor = ?, isbn = ?, sinopse = ?, quantidade_total = ?, quantidade_disponivel = ?, status = ? WHERE id_livro = ?",
      [titulo, autor, isbn, sinopseLimpa, novaQtdTotal, novaQtdDisponivel, novoStatus, idLivro]
    );

    if (capa_base64) {
      if (slugTituloCapa(tituloAntigo) !== slugTituloCapa(titulo)) {
        removerCapaArquivo(tituloAntigo);
      }
      salvarCapaArquivo(titulo, capa_base64);
    } else if (slugTituloCapa(tituloAntigo) !== slugTituloCapa(titulo)) {
      const slugAntigo = slugTituloCapa(tituloAntigo);
      const slugNovo = slugTituloCapa(titulo);
      const pasta = path.join(__dirname, "..", "public", "img", "capas");
      const arquivoAntigo = path.join(pasta, slugAntigo + ".jpg");
      const arquivoNovo = path.join(pasta, slugNovo + ".jpg");
      if (fs.existsSync(arquivoAntigo) && !fs.existsSync(arquivoNovo)) {
        fs.renameSync(arquivoAntigo, arquivoNovo);
      }
    }

    return res.json({ mensagem: "Livro atualizado com sucesso." });
  } catch (erro) {
    return res.status(500).json({ erro: erro.message || "Erro ao atualizar livro." });
  }
});

router.delete("/livros/:id", async (req, res) => {
  const idLivro = Number(req.params.id);
  if (!idLivro) {
    return res.status(400).json({ erro: "ID do livro inválido." });
  }

  try {
    const [livros] = await pool.query(
      "SELECT id_livro, titulo, status, quantidade_total, quantidade_disponivel FROM livro WHERE id_livro = ?",
      [idLivro]
    );
    if (!livros.length) {
      return res.status(404).json({ erro: "Livro não encontrado." });
    }

    if (
      String(livros[0].status || "").toUpperCase() === "ALUGADO" ||
      livros[0].quantidade_disponivel < livros[0].quantidade_total
    ) {
      return res.status(400).json({ erro: "Não é possível excluir um livro que possui exemplares alugados." });
    }

    const [emprestimos] = await pool.query(
      "SELECT id_emprestimo FROM emprestimo WHERE id_livro = ? LIMIT 1",
      [idLivro]
    );
    if (emprestimos.length) {
      return res.status(400).json({
        erro: "Não é possível excluir um livro que possui histórico de empréstimos."
      });
    }

    await pool.query("DELETE FROM livro WHERE id_livro = ?", [idLivro]);
    removerCapaArquivo(livros[0].titulo);

    return res.json({ mensagem: "Livro excluído com sucesso." });
  } catch (erro) {
    return res.status(500).json({ erro: erro.message || "Erro ao excluir livro." });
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

  if (String(data_devolucao) < String(data_emprestimo)) {
    return res.status(400).json({
      erro: "Data de devolucao nao pode ser anterior a data de emprestimo."
    });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [usuarios] = await conn.query(
      "SELECT id_usuario, ativo FROM usuario WHERE id_usuario = ? FOR UPDATE",
      [id_usuario]
    );
    if (usuarios.length === 0) {
      await conn.rollback();
      return res.status(404).json({ erro: "Usuario nao encontrado." });
    }
    if (!usuarios[0].ativo) {
      await conn.rollback();
      return res.status(403).json({ erro: "Usuario inativo nao pode realizar emprestimo." });
    }

    const [livros] = await conn.query(
      "SELECT status, quantidade_disponivel FROM livro WHERE id_livro = ? FOR UPDATE",
      [id_livro]
    );
    if (livros.length === 0) {
      await conn.rollback();
      return res.status(404).json({ erro: "Livro nao encontrado." });
    }
    if (livros[0].quantidade_disponivel <= 0 || livros[0].status !== "DISPONIVEL") {
      await conn.rollback();
      return res.status(409).json({ erro: "Nao ha exemplares disponiveis deste livro para emprestimo." });
    }

    const [result] = await conn.query(
      `INSERT INTO emprestimo (id_usuario, id_livro, data_emprestimo, data_devolucao, status_emprestimo)
       VALUES (?, ?, ?, ?, 'ATIVO')`,
      [id_usuario, id_livro, data_emprestimo, data_devolucao]
    );

    const novaQtdDisponivel = livros[0].quantidade_disponivel - 1;
    const novoStatus = novaQtdDisponivel > 0 ? "DISPONIVEL" : "ALUGADO";

    await conn.query(
      "UPDATE livro SET quantidade_disponivel = ?, status = ? WHERE id_livro = ?",
      [novaQtdDisponivel, novoStatus, id_livro]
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

    const [livros] = await conn.query(
      "SELECT quantidade_total, quantidade_disponivel FROM livro WHERE id_livro = ? FOR UPDATE",
      [emprestimos[0].id_livro]
    );

    if (livros.length > 0) {
      const novaQtdDisponivel = Math.min(
        livros[0].quantidade_total,
        livros[0].quantidade_disponivel + 1
      );
      await conn.query(
        "UPDATE livro SET quantidade_disponivel = ?, status = 'DISPONIVEL' WHERE id_livro = ?",
        [novaQtdDisponivel, emprestimos[0].id_livro]
      );
    }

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