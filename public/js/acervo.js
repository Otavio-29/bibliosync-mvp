// Controle da tela de consulta do acervo e emprestimos do aluno

const secaoAcervo = document.getElementById("secao-acervo");
const secaoEmprestimos = document.getElementById("secao-emprestimos");
const listaLivros = document.getElementById("lista-livros");
const tabelaMeusEmprestimos = document.getElementById("tabela-meus-emprestimos");
const formBusca = document.getElementById("form-busca");
const campoBusca = document.getElementById("campo-busca");
const mensagemAcervo = document.getElementById("mensagem-acervo");
const mensagemEmprestimos = document.getElementById("mensagem-emprestimos");
const identificacaoUsuario = document.getElementById("identificacao-usuario");

const modalDetalhes = document.getElementById("modal-detalhes");
const btnFecharModal = document.getElementById("btn-fechar-modal");

let livrosCarregados = [];
const usuarioLogado = obterUsuarioSessao();

// Exibe o nome do usuario na barra superior se estiver logado
if (usuarioLogado) {
  const rotuloPerfil = usuarioLogado.perfil === "BIBLIOTECARIO" ? "Bibliotecário" : "Aluno";
  identificacaoUsuario.textContent = `${rotuloPerfil}: ${usuarioLogado.nome}`;
}

document.getElementById("btn-sair").addEventListener("click", sairDoSistema);

// Alterna entre "Buscar Acervo" e "Meus Empréstimos"
document.getElementById("menu-buscar-acervo").addEventListener("click", () => {
  secaoEmprestimos.style.display = "none";
  secaoAcervo.style.display = "block";
  carregarLivros(campoBusca.value.trim());
});

document.getElementById("menu-meus-emprestimos").addEventListener("click", () => {
  secaoAcervo.style.display = "none";
  secaoEmprestimos.style.display = "block";
  carregarMeusEmprestimos();
});

// Abre modal com os dados do livro selecionado
function abrirDetalhes(idLivro) {
  const livro = livrosCarregados.find((item) => item.id_livro === idLivro);
  if (!livro) return;

  const disponivel = livro.status === "DISPONIVEL";
  document.getElementById("detalhe-titulo").textContent = livro.titulo;
  document.getElementById("detalhe-autor").textContent = livro.autor;
  document.getElementById("detalhe-isbn").textContent = livro.isbn;
  document.getElementById("detalhe-status").textContent = disponivel ? "Disponível" : "Alugado";
  document.getElementById("detalhe-orientacao").textContent = disponivel
    ? "Para retirar este exemplar, informe o ISBN na biblioteca."
    : "Este exemplar está alugado no momento.";

  modalDetalhes.classList.add("ativo");
  modalDetalhes.setAttribute("aria-hidden", "false");
}

function fecharDetalhes() {
  modalDetalhes.classList.remove("ativo");
  modalDetalhes.setAttribute("aria-hidden", "true");
}

btnFecharModal.addEventListener("click", fecharDetalhes);
modalDetalhes.addEventListener("click", (evento) => {
  if (evento.target === modalDetalhes) fecharDetalhes();
});

// Renderiza os cards dos livros na grade
function renderizarLivros(livros) {
  listaLivros.innerHTML = "";

  if (!livros.length) {
    listaLivros.innerHTML = `<div class="card"><p>Nenhum livro encontrado para a busca informada.</p></div>`;
    return;
  }

  livros.forEach((livro) => {
    const disponivel = livro.status === "DISPONIVEL";
    const card = document.createElement("article");
    card.className = "card-livro";

    card.innerHTML = `
      <div class="capa-livro">${livro.titulo}</div>
      <div class="info-livro">
        <h3>${livro.titulo}</h3>
        <p><strong>Autor:</strong> ${livro.autor}</p>
        <p><strong>ISBN:</strong> ${livro.isbn}</p>
        <div class="rodape-livro">
          <span class="badge ${disponivel ? "badge-disponivel" : "badge-alugado"}">
            ${disponivel ? "Disponível" : "Alugado"}
          </span>
          <button type="button" class="btn btn-primario btn-pequeno" data-id="${livro.id_livro}">
            Ver Detalhes
          </button>
        </div>
      </div>
    `;

    card.querySelector("button").addEventListener("click", () => abrirDetalhes(livro.id_livro));
    listaLivros.appendChild(card);
  });
}

// Busca livros na API e filtra por titulo, autor ou ISBN no front-end
async function carregarLivros(termo = "") {
  limparMensagem(mensagemAcervo);
  try {
    const livros = await requisicaoApi("/livros");
    const termoLimpo = termo.toLowerCase();

    livrosCarregados = termoLimpo
      ? livros.filter(
          (l) =>
            l.titulo.toLowerCase().includes(termoLimpo) ||
            l.autor.toLowerCase().includes(termoLimpo) ||
            l.isbn.toLowerCase().includes(termoLimpo)
        )
      : livros;

    renderizarLivros(livrosCarregados);
  } catch (erro) {
    mostrarMensagem(mensagemAcervo, erro.message, "erro");
  }
}

// Lista os emprestimos vinculados ao usuario logado (ou todos caso entre sem login direto)
async function carregarMeusEmprestimos() {
  limparMensagem(mensagemEmprestimos);
  tabelaMeusEmprestimos.innerHTML = "";

  try {
    const emprestimos = await requisicaoApi("/emprestimos");
    const filtrados =
      usuarioLogado && usuarioLogado.perfil === "ALUNO"
        ? emprestimos.filter((e) => e.id_usuario === usuarioLogado.id_usuario)
        : emprestimos;

    if (!filtrados.length) {
      tabelaMeusEmprestimos.innerHTML = `<tr><td colspan="5">Nenhum empréstimo encontrado.</td></tr>`;
      return;
    }

    filtrados.forEach((emp) => {
      const linha = document.createElement("tr");
      linha.innerHTML = `
        <td>${emp.titulo_livro}</td>
        <td>${emp.isbn}</td>
        <td>${formatarDataBR(emp.data_emprestimo)}</td>
        <td>${formatarDataBR(emp.data_devolucao)}</td>
        <td>${emp.status_emprestimo}</td>
      `;
      tabelaMeusEmprestimos.appendChild(linha);
    });
  } catch (erro) {
    mostrarMensagem(mensagemEmprestimos, erro.message, "erro");
  }
}

formBusca.addEventListener("submit", (evento) => {
  evento.preventDefault();
  carregarLivros(campoBusca.value.trim());
});

// Carrega o acervo assim que a pagina abre
carregarLivros();
