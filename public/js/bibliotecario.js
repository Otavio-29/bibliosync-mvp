// Controle do painel do bibliotecario: emprestimos, previa, devolucao e cadastro de livro

const secaoEmprestimos = document.getElementById("secao-emprestimos");
const secaoCadastroLivro = document.getElementById("secao-cadastro-livro");
const identificacaoBibliotecario = document.getElementById("identificacao-bibliotecario");

const formEmprestimo = document.getElementById("form-emprestimo");
const campoMatricula = document.getElementById("matricula-aluno");
const campoIsbn = document.getElementById("isbn-livro");
const mensagemEmprestimo = document.getElementById("mensagem-emprestimo");

const previaAluno = document.getElementById("previa-aluno");
const previaLivro = document.getElementById("previa-livro");
const previaDataEmprestimo = document.getElementById("previa-data-emprestimo");
const previaDataDevolucao = document.getElementById("previa-data-devolucao");

const tabelaPendencias = document.getElementById("tabela-pendencias");
const mensagemPendencias = document.getElementById("mensagem-pendencias");

const formLivro = document.getElementById("form-livro");
const mensagemLivro = document.getElementById("mensagem-livro");

let usuariosCache = [];
let livrosCache = [];
let datasCalculadas = { dataEmprestimo: "", dataDevolucao: "" };

const usuarioLogado = obterUsuarioSessao();
if (usuarioLogado) {
  identificacaoBibliotecario.textContent = `Bibliotecário: ${usuarioLogado.nome}`;
}

document.getElementById("btn-sair").addEventListener("click", sairDoSistema);

// Alterna entre "Gerenciar Empréstimos" e "Cadastrar Livro"
document.getElementById("menu-gerenciar-emprestimos").addEventListener("click", () => {
  secaoCadastroLivro.style.display = "none";
  secaoEmprestimos.style.display = "block";
  carregarDadosBase();
});

document.getElementById("menu-cadastrar-livro").addEventListener("click", () => {
  secaoEmprestimos.style.display = "none";
  secaoCadastroLivro.style.display = "block";
  limparMensagem(mensagemLivro);
});

// Formata data no padrao YYYY-MM-DD somando dias
function somarDiasIso(dias) {
  const base = new Date();
  base.setDate(base.getDate() + dias);
  const ano = base.getFullYear();
  const mes = String(base.getMonth() + 1).padStart(2, "0");
  const dia = String(base.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

// Atualiza a linha de previa conforme matricula e ISBN digitados
function atualizarPrevia() {
  const matriculaDigitada = campoMatricula.value.trim().toUpperCase();
  const isbnDigitado = campoIsbn.value.trim();

  const alunoEncontrado = usuariosCache.find(
    (u) => String(u.matricula || "").toUpperCase() === matriculaDigitada
  );
  const livroEncontrado = livrosCache.find(
    (l) => String(l.isbn || "").trim() === isbnDigitado
  );

  if (alunoEncontrado) {
    previaAluno.textContent = alunoEncontrado.ativo
      ? alunoEncontrado.nome
      : `${alunoEncontrado.nome} (Inativo)`;
  } else {
    previaAluno.textContent = matriculaDigitada ? "Não encontrado" : "-";
  }

  if (livroEncontrado) {
    previaLivro.textContent = `${livroEncontrado.titulo} (${livroEncontrado.status})`;
  } else {
    previaLivro.textContent = isbnDigitado ? "Não encontrado" : "-";
  }

  if (alunoEncontrado || livroEncontrado) {
    datasCalculadas.dataEmprestimo = somarDiasIso(0);
    datasCalculadas.dataDevolucao = somarDiasIso(14);
    previaDataEmprestimo.textContent = formatarDataBR(datasCalculadas.dataEmprestimo);
    previaDataDevolucao.textContent = formatarDataBR(datasCalculadas.dataDevolucao);
  } else {
    datasCalculadas = { dataEmprestimo: "", dataDevolucao: "" };
    previaDataEmprestimo.textContent = "-";
    previaDataDevolucao.textContent = "-";
  }
}

campoMatricula.addEventListener("input", atualizarPrevia);
campoIsbn.addEventListener("input", atualizarPrevia);

// Calcula dias restantes ate a data de devolucao para o badge de prazo
function formatarBadgePrazo(dataDevolucaoIso) {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const parte = String(dataDevolucaoIso).slice(0, 10).split("-");
  const alvo = new Date(Number(parte[0]), Number(parte[1]) - 1, Number(parte[2]));
  const diffDias = Math.round((alvo - hoje) / (1000 * 60 * 60 * 24));

  if (diffDias < 0) {
    return `<span class="badge badge-prazo-urgente">Atrasado (${Math.abs(diffDias)}d)</span>`;
  }
  if (diffDias <= 1) {
    return `<span class="badge badge-prazo-urgente">${diffDias === 0 ? "Hoje" : "1 dia (amanhã)"}</span>`;
  }
  if (diffDias <= 3) {
    return `<span class="badge badge-prazo-alerta">${diffDias} dias</span>`;
  }
  return `<span class="badge badge-prazo-ok">${diffDias} dias</span>`;
}

// Renderiza os emprestimos ativos na tabela "Resumo de Pendências"
function renderizarPendencias(emprestimos) {
  tabelaPendencias.innerHTML = "";
  const ativos = emprestimos.filter((e) => e.status_emprestimo === "ATIVO");

  if (!ativos.length) {
    tabelaPendencias.innerHTML = `<tr><td colspan="5">Nenhuma pendência ativa no momento.</td></tr>`;
    return;
  }

  ativos.forEach((emp) => {
    const linha = document.createElement("tr");
    linha.innerHTML = `
      <td>${emp.nome_usuario}</td>
      <td>${emp.titulo_livro}</td>
      <td>Alugado</td>
      <td>${formatarBadgePrazo(emp.data_devolucao)}</td>
      <td>
        <button type="button" class="btn btn-primario btn-pequeno" data-id="${emp.id_emprestimo}">
          Devolver
        </button>
      </td>
    `;

    linha.querySelector("button").addEventListener("click", () => devolverEmprestimo(emp.id_emprestimo));
    tabelaPendencias.appendChild(linha);
  });
}

async function devolverEmprestimo(idEmprestimo) {
  limparMensagem(mensagemPendencias);
  try {
    await requisicaoApi(`/emprestimos/${idEmprestimo}/devolver`, { method: "PATCH" });
    mostrarMensagem(mensagemPendencias, "Devolução registrada com sucesso!", "sucesso");
    await carregarDadosBase();
  } catch (erro) {
    mostrarMensagem(mensagemPendencias, erro.message, "erro");
  }
}

// Envia o novo emprestimo usando a matricula e o ISBN informados
formEmprestimo.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  limparMensagem(mensagemEmprestimo);

  const matriculaDigitada = campoMatricula.value.trim().toUpperCase();
  const isbnDigitado = campoIsbn.value.trim();

  const aluno = usuariosCache.find(
    (u) => String(u.matricula || "").toUpperCase() === matriculaDigitada
  );
  const livro = livrosCache.find(
    (l) => String(l.isbn || "").trim() === isbnDigitado
  );

  if (!aluno) {
    mostrarMensagem(mensagemEmprestimo, "Aluno não encontrado para a matrícula informada.", "erro");
    return;
  }

  if (!livro) {
    mostrarMensagem(mensagemEmprestimo, "Livro não encontrado para o ISBN informado.", "erro");
    return;
  }

  const dataEmprestimo = datasCalculadas.dataEmprestimo || somarDiasIso(0);
  const dataDevolucao = datasCalculadas.dataDevolucao || somarDiasIso(14);

  try {
    await requisicaoApi("/emprestimos", {
      method: "POST",
      body: JSON.stringify({
        id_usuario: aluno.id_usuario,
        id_livro: livro.id_livro,
        data_emprestimo: dataEmprestimo,
        data_devolucao: dataDevolucao
      })
    });

    mostrarMensagem(mensagemEmprestimo, "Empréstimo registrado com sucesso!", "sucesso");
    formEmprestimo.reset();
    atualizarPrevia();
    await carregarDadosBase();
  } catch (erro) {
    mostrarMensagem(mensagemEmprestimo, erro.message, "erro");
  }
});

// Cadastra novo livro no acervo
formLivro.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  limparMensagem(mensagemLivro);

  const novoLivro = {
    titulo: document.getElementById("titulo-livro").value.trim(),
    autor: document.getElementById("autor-livro").value.trim(),
    isbn: document.getElementById("novo-isbn-livro").value.trim(),
    status: document.getElementById("status-livro").value
  };

  try {
    await requisicaoApi("/livros", {
      method: "POST",
      body: JSON.stringify(novoLivro)
    });

    mostrarMensagem(mensagemLivro, "Livro cadastrado com sucesso!", "sucesso");
    formLivro.reset();
    await carregarDadosBase();
  } catch (erro) {
    mostrarMensagem(mensagemLivro, erro.message, "erro");
  }
});

// Carrega usuarios, livros e emprestimos para previa e pendencias
async function carregarDadosBase() {
  try {
    const [usuarios, livros, emprestimos] = await Promise.all([
      requisicaoApi("/usuarios"),
      requisicaoApi("/livros"),
      requisicaoApi("/emprestimos")
    ]);

    usuariosCache = usuarios;
    livrosCache = livros;
    atualizarPrevia();
    renderizarPendencias(emprestimos);
  } catch (erro) {
    mostrarMensagem(mensagemPendencias, erro.message, "erro");
  }
}

carregarDadosBase();
