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
let timerToastAcervo = null;

const usuarioLogado = obterUsuarioSessao();
const idUsuarioLogado = usuarioLogado ? (usuarioLogado.id_usuario ?? usuarioLogado.id) : null;

// Exibe notificacao flutuante visivel em qualquer ponto da rolagem da pagina
function exibirToastAcervo(texto, isErro = false) {
  const msg = String(texto || "").trim();
  if (!msg) return;

  let toast = document.getElementById("toast-notificacao-acervo");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast-notificacao-acervo";
    toast.setAttribute("role", "status");
    Object.assign(toast.style, {
      position: "fixed",
      top: "80px",
      right: "24px",
      zIndex: "99999",
      maxWidth: "420px",
      padding: "16px 20px",
      borderRadius: "8px",
      fontSize: "15px",
      fontWeight: "600",
      color: "#ffffff",
      boxShadow: "0 10px 28px rgba(15, 23, 42, 0.28)",
      transition: "opacity 0.25s ease, transform 0.25s ease",
      opacity: "0",
      transform: "translateY(-10px)",
      pointerEvents: "none"
    });
    document.body.appendChild(toast);
  }

  toast.style.backgroundColor = isErro ? "#c53030" : "#1f8a4c";
  toast.style.borderLeft = isErro ? "6px solid #7f1d1d" : "6px solid #14532d";
  toast.textContent = (isErro ? "⚠️ " : "✅ ") + msg;

  requestAnimationFrame(() => {
    toast.style.opacity = "1";
    toast.style.transform = "translateY(0)";
  });

  if (timerToastAcervo) clearTimeout(timerToastAcervo);
  timerToastAcervo = setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(-10px)";
  }, 4500);
}

// Exibe o nome do usuario na barra superior se estiver logado
if (usuarioLogado) {
  const rotuloPerfil = usuarioLogado.perfil === "BIBLIOTECARIO" ? "Bibliotecário" : "Aluno";
  identificacaoUsuario.textContent = `${rotuloPerfil}: ${usuarioLogado.nome}`;
}

document.getElementById("btn-sair").addEventListener("click", sairDoSistema);

// Alterna entre "Buscar Acervo" e "Meus Empréstimos"
document.getElementById("menu-buscar-acervo").addEventListener("click", () => {
  fecharDetalhes();
  secaoEmprestimos.style.display = "none";
  secaoAcervo.style.display = "block";
  carregarLivros(campoBusca.value.trim());
});

document.getElementById("menu-meus-emprestimos").addEventListener("click", () => {
  fecharDetalhes();
  secaoAcervo.style.display = "none";
  secaoEmprestimos.style.display = "block";
  carregarMeusEmprestimos();
});

// Gera um nome de arquivo simples a partir do titulo para buscar em public/img/capas/
function obterCaminhoCapa(titulo) {
  const slug = String(titulo || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return `img/capas/${slug}.jpg`;
}

function somarDiasIso(dias) {
  const base = new Date();
  base.setDate(base.getDate() + dias);
  const ano = base.getFullYear();
  const mes = String(base.getMonth() + 1).padStart(2, "0");
  const dia = String(base.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

// Registra o emprestimo no back-end e atualiza a tela
async function solicitarEmprestimoLivro(livro) {
  if (!livro || !idUsuarioLogado) return;

  limparMensagem(mensagemAcervo);

  try {
    await requisicaoApi("/emprestimos", {
      method: "POST",
      body: JSON.stringify({
        id_usuario: idUsuarioLogado,
        id_livro: livro.id_livro,
        data_emprestimo: somarDiasIso(0),
        data_devolucao: somarDiasIso(14)
      })
    });

    await carregarLivros(campoBusca.value.trim());

    const msgSucesso = `Empréstimo de "${livro.titulo}" realizado com sucesso!`;
    mostrarMensagem(mensagemAcervo, msgSucesso, "sucesso");
    exibirToastAcervo(msgSucesso, false);
  } catch (erro) {
    mostrarMensagem(mensagemAcervo, erro.message, "erro");
    exibirToastAcervo(erro.message, true);
  }
}

// Abre popup centralizada exibindo apenas o titulo e a sinopse do livro
function abrirDetalhes(idLivro) {
  const livro = livrosCarregados.find((item) => item.id_livro === idLivro);
  if (!livro) return;

  const sinopseTexto = String(livro.sinopse || "").trim();
  document.getElementById("detalhe-titulo").textContent = livro.titulo;
  document.getElementById("detalhe-sinopse").textContent =
    sinopseTexto || "Sinopse não cadastrada para este livro.";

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
document.addEventListener("keydown", (evento) => {
  if (evento.key === "Escape" && modalDetalhes.classList.contains("ativo")) {
    fecharDetalhes();
  }
});

// Renderiza os cards dos livros na grade
function renderizarLivros(livros) {
  listaLivros.innerHTML = "";

  if (!livros.length) {
    listaLivros.innerHTML = `<div class="card"><p>Nenhum livro encontrado para a busca informada.</p></div>`;
    return;
  }

  livros.forEach((livro) => {
    const qtdTotal = Number(livro.quantidade_total ?? 1);
    const qtdDisp = Number(
      livro.quantidade_disponivel ?? (livro.status === "DISPONIVEL" ? 1 : 0)
    );
    const disponivel = qtdDisp > 0;
    const podeSolicitarDireto = disponivel && Boolean(idUsuarioLogado);
    const caminhoCapa = obterCaminhoCapa(livro.titulo);
    const card = document.createElement("article");
    card.className = "card-livro";

    card.innerHTML = `
      <div class="capa-livro">
        <img src="${caminhoCapa}" alt="Capa do livro ${livro.titulo}">
        <span class="capa-fallback" style="display: none;">${livro.titulo}</span>
      </div>
      <div class="info-livro">
        <h3>${livro.titulo}</h3>
        <p><strong>Autor:</strong> ${livro.autor}</p>
        <p><strong>ISBN:</strong> ${livro.isbn}</p>
        <p><strong>Exemplares:</strong> ${qtdDisp} de ${qtdTotal} ${qtdTotal === 1 ? "disponível" : "disponíveis"}</p>
        <div class="rodape-livro">
          <span class="badge ${disponivel ? "badge-disponivel" : "badge-alugado"}">
            ${disponivel ? "Disponível" : "Alugado"}
          </span>
          <button type="button" class="btn btn-primario btn-pequeno btn-detalhes" data-id="${livro.id_livro}">
            Ver Detalhes
          </button>
          ${
            podeSolicitarDireto
              ? `<button type="button" class="btn btn-sucesso btn-pequeno btn-solicitar-card" data-id="${livro.id_livro}">
                   Solicitar Empréstimo
                 </button>`
              : ""
          }
        </div>
      </div>
    `;

    // Se a imagem nao existir na pasta, mostra o titulo no bloco azul
    const imgCapa = card.querySelector("img");
    const fallbackCapa = card.querySelector(".capa-fallback");
    imgCapa.addEventListener("error", () => {
      imgCapa.style.display = "none";
      fallbackCapa.style.display = "flex";
    });

    card.querySelector(".btn-detalhes").addEventListener("click", () => abrirDetalhes(livro.id_livro));

    const btnCardSolicitar = card.querySelector(".btn-solicitar-card");
    if (btnCardSolicitar) {
      btnCardSolicitar.addEventListener("click", () => solicitarEmprestimoLivro(livro));
    }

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
      usuarioLogado && usuarioLogado.perfil === "ALUNO" && idUsuarioLogado
        ? emprestimos.filter((e) => e.id_usuario === idUsuarioLogado)
        : emprestimos;

    if (!filtrados.length) {
      tabelaMeusEmprestimos.innerHTML = `<tr><td colspan="6">Nenhum empréstimo encontrado.</td></tr>`;
      return;
    }

    filtrados.forEach((emp) => {
      const linha = document.createElement("tr");
      linha.innerHTML = `
        <td class="col-id-emp">#${String(emp.id_emprestimo || "").padStart(4, "0")}</td>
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

(function configurarDestaqueAbasAluno() {
  const botoesOuLinks = Array.from(document.querySelectorAll(".menu-topo a, .menu-topo button")).filter(
    (el) => el.id !== "btn-sair" && !el.classList.contains("usuario-info")
  );
  if (!botoesOuLinks.length) return;

  botoesOuLinks.forEach((item) => {
    item.addEventListener("click", () => {
      botoesOuLinks.forEach((outro) => outro.classList.remove("aba-ativa"));
      item.classList.add("aba-ativa");
    });
  });
})();