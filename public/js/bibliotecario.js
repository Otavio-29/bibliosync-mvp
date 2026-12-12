const abaCadastrarLivro = document.getElementById("aba-cadastrar-livro");
const abaGerenciarEmprestimos = document.getElementById("aba-gerenciar-emprestimos");
const abaLivrosCadastrados = document.getElementById("aba-livros-cadastrados");

const visaoCadastrarLivro = document.getElementById("visao-cadastrar-livro");
const visaoGerenciarEmprestimos = document.getElementById("visao-gerenciar-emprestimos");
const visaoLivrosCadastrados = document.getElementById("visao-livros-cadastrados");

const formEmprestimo = document.getElementById("form-emprestimo");
const campoMatricula = document.getElementById("matricula-aluno");
const campoIsbn = document.getElementById("isbn-livro");

const previaAluno = document.getElementById("previa-aluno");
const previaLivro = document.getElementById("previa-livro");
const previaDataEmprestimo = document.getElementById("previa-data-emprestimo");
const previaDevolucao = document.getElementById("previa-devolucao");

const mensagemEmprestimo = document.getElementById("mensagem-emprestimo");
const mensagemPendencias = document.getElementById("mensagem-pendencias");
const mensagemLivro = document.getElementById("mensagem-livro");
const mensagemListaLivros = document.getElementById("mensagem-lista-livros");
const tabelaPendencias = document.getElementById("tabela-pendencias");
const tabelaLivrosCadastrados = document.getElementById("tabela-livros-cadastrados");
const filtroLivrosBiblio = document.getElementById("filtro-livros-biblio");
const badgeTotalLivros = document.getElementById("badge-total-livros");

const formCadastroLivro = document.getElementById("form-cadastro-livro");
const campoTituloLivro = document.getElementById("titulo-livro");
const campoAutorLivro = document.getElementById("autor-livro");
const campoIsbnNovoLivro = document.getElementById("isbn-novo-livro");
const campoQuantidadeNovoLivro = document.getElementById("quantidade-novo-livro");
const campoSinopseNovoLivro = document.getElementById("sinopse-novo-livro");
const campoCapaArquivo = document.getElementById("capa-livro-arquivo");

let usuariosCache = [];
let livrosCache = [];
let versaoCapaCache = Date.now();

const usuarioSessao = obterUsuarioSessao();
if (usuarioSessao) {
  document.getElementById("identificacao-bibliotecario").textContent =
    "Bibliotecário: " + usuarioSessao.nome;
}

document.getElementById("btn-sair").addEventListener("click", sairDoSistema);

function alternarAba(nomeAba) {
  visaoGerenciarEmprestimos.style.display = nomeAba === "emprestimos" ? "block" : "none";
  visaoCadastrarLivro.style.display = nomeAba === "cadastrar" ? "block" : "none";
  visaoLivrosCadastrados.style.display = nomeAba === "livros" ? "block" : "none";

  abaGerenciarEmprestimos.classList.toggle("aba-ativa", nomeAba === "emprestimos");
  abaCadastrarLivro.classList.toggle("aba-ativa", nomeAba === "cadastrar");
  abaLivrosCadastrados.classList.toggle("aba-ativa", nomeAba === "livros");
}

abaGerenciarEmprestimos.addEventListener("click", () => alternarAba("emprestimos"));
abaCadastrarLivro.addEventListener("click", () => alternarAba("cadastrar"));
abaLivrosCadastrados.addEventListener("click", () => alternarAba("livros"));

function calcularDataIso(dias = 0) {
  const data = new Date();
  data.setDate(data.getDate() + dias);
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return ano + "-" + mes + "-" + dia;
}

function obterSlugTitulo(titulo) {
  return String(titulo || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function obterCaminhoCapa(titulo) {
  return "img/capas/" + obterSlugTitulo(titulo) + ".jpg";
}

function lerArquivoComoBase64(arquivo) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => {
      const resultado = String(leitor.result || "");
      const partes = resultado.split(",");
      resolve(partes.length > 1 ? partes[1] : resultado);
    };
    leitor.onerror = () => reject(new Error("Não foi possível ler a imagem selecionada."));
    leitor.readAsDataURL(arquivo);
  });
}

function atualizarPrevia() {
  const matriculaDigitada = campoMatricula.value.trim();
  const isbnDigitado = campoIsbn.value.trim();

  const alunoEncontrado = usuariosCache.find(
    (u) => String(u.matricula || "").trim().toLowerCase() === matriculaDigitada.toLowerCase()
  );
  const livroEncontrado = livrosCache.find(
    (l) => String(l.isbn || "").trim() === isbnDigitado
  );

  previaAluno.textContent = alunoEncontrado
    ? alunoEncontrado.nome
    : (matriculaDigitada ? "Não encontrado" : "-");

  if (livroEncontrado) {
    const qtdDisp = Number(livroEncontrado.quantidade_disponivel ?? (livroEncontrado.status === "DISPONIVEL" ? 1 : 0));
    const qtdTot = Number(livroEncontrado.quantidade_total ?? 1);
    previaLivro.textContent = livroEncontrado.titulo + " (" + qtdDisp + "/" + qtdTot + " disp.)";
  } else {
    previaLivro.textContent = isbnDigitado ? "Não encontrado" : "-";
  }

  if (alunoEncontrado || livroEncontrado) {
    previaDataEmprestimo.textContent = formatarDataBR(calcularDataIso(0));
    previaDevolucao.textContent = formatarDataBR(calcularDataIso(14));
  } else {
    previaDataEmprestimo.textContent = "-";
    previaDevolucao.textContent = "-";
  }
}

campoMatricula.addEventListener("input", atualizarPrevia);
campoIsbn.addEventListener("input", atualizarPrevia);

function calcularBadgePrazo(dataDevolucaoStr, statusEmprestimo) {
  const st = String(statusEmprestimo || "").toUpperCase();
  if (st === "CONCLUIDO" || st === "DEVOLVIDO") {
    return { texto: "Concluído", classe: "prazo-ok" };
  }

  if (!dataDevolucaoStr) {
    return { texto: "-", classe: "prazo-ok" };
  }

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const parteData = String(dataDevolucaoStr).slice(0, 10);
  const [ano, mes, dia] = parteData.split("-").map(Number);
  const devolucao = new Date(ano, (mes || 1) - 1, dia || 1);
  devolucao.setHours(0, 0, 0, 0);

  const diffDias = Math.round((devolucao - hoje) / (1000 * 60 * 60 * 24));

  if (diffDias < 0) {
    const diasAtraso = Math.abs(diffDias);
    return {
      texto: diasAtraso === 1 ? "Atrasado (1 dia)" : "Atrasado (" + diasAtraso + " dias)",
      classe: "prazo-atrasado"
    };
  }
  if (diffDias === 0) {
    return { texto: "Vence hoje", classe: "prazo-urgente" };
  }
  if (diffDias === 1) {
    return { texto: "1 dia (amanhã)", classe: "prazo-urgente" };
  }
  if (diffDias <= 5) {
    return { texto: diffDias + " dias", classe: "prazo-aviso" };
  }
  return { texto: diffDias + " dias", classe: "prazo-ok" };
}

const modalEditarLivro = document.getElementById("modal-editar-livro");
const formEditarLivro = document.getElementById("form-editar-livro");
const campoEditarId = document.getElementById("editar-id-livro");
const campoEditarTitulo = document.getElementById("editar-titulo-livro");
const campoEditarAutor = document.getElementById("editar-autor-livro");
const campoEditarIsbn = document.getElementById("editar-isbn-livro");
const campoEditarQuantidade = document.getElementById("editar-quantidade-livro");
const campoEditarSinopse = document.getElementById("editar-sinopse-livro");
const campoEditarCapaArquivo = document.getElementById("editar-capa-arquivo");
const mensagemEditarLivro = document.getElementById("mensagem-editar-livro");
const btnCancelarEdicao = document.getElementById("btn-cancelar-edicao");

function abrirModalEdicao(livro) {
  limparMensagem(mensagemEditarLivro);
  campoEditarId.value = livro.id_livro;
  campoEditarTitulo.value = livro.titulo || "";
  campoEditarAutor.value = livro.autor || "";
  campoEditarIsbn.value = livro.isbn || "";
  campoEditarQuantidade.value = Number(livro.quantidade_total ?? 1);
  if (campoEditarSinopse) {
    campoEditarSinopse.value = livro.sinopse || "";
  }
  campoEditarCapaArquivo.value = "";
  modalEditarLivro.classList.add("ativo");
}

function fecharModalEdicao() {
  modalEditarLivro.classList.remove("ativo");
  limparMensagem(mensagemEditarLivro);
  formEditarLivro.reset();
}

if (btnCancelarEdicao) {
  btnCancelarEdicao.addEventListener("click", fecharModalEdicao);
}

if (modalEditarLivro) {
  modalEditarLivro.addEventListener("click", (e) => {
    if (e.target === modalEditarLivro) {
      fecharModalEdicao();
    }
  });
}

if (formEditarLivro) {
  formEditarLivro.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    limparMensagem(mensagemEditarLivro);

    const idLivro = campoEditarId.value;
    const titulo = campoEditarTitulo.value.trim();
    const autor = campoEditarAutor.value.trim();
    const isbn = campoEditarIsbn.value.trim();
    const sinopse = campoEditarSinopse ? campoEditarSinopse.value.trim() : "";
    const quantidadeTotal = Number(campoEditarQuantidade.value);
    const arquivoCapa =
      campoEditarCapaArquivo.files && campoEditarCapaArquivo.files[0]
        ? campoEditarCapaArquivo.files[0]
        : null;

    if (!titulo || !autor || !isbn) {
      mostrarMensagem(mensagemEditarLivro, "Preencha título, autor e ISBN.", "erro");
      return;
    }

    if (!Number.isInteger(quantidadeTotal) || quantidadeTotal < 1) {
      mostrarMensagem(mensagemEditarLivro, "Informe uma quantidade de exemplares válida (mínimo 1).", "erro");
      return;
    }

    let capaBase64 = null;
    if (arquivoCapa) {
      capaBase64 = await lerArquivoComoBase64(arquivoCapa);
    }

    try {
      await requisicaoApi("/livros/" + idLivro, {
        method: "PUT",
        body: JSON.stringify({
          titulo,
          autor,
          isbn,
          sinopse,
          quantidade_total: quantidadeTotal,
          capa_base64: capaBase64
        })
      });

      fecharModalEdicao();
      mostrarMensagem(mensagemListaLivros, "Livro atualizado com sucesso!", "sucesso");
      await carregarDadosBase();
    } catch (erro) {
      mostrarMensagem(mensagemEditarLivro, erro.message, "erro");
    }
  });
}

function renderizarLivrosCadastrados(livros) {
  tabelaLivrosCadastrados.innerHTML = "";
  const termo = filtroLivrosBiblio.value.trim().toLowerCase();

  const filtrados = termo
    ? livros.filter(
        (l) =>
          String(l.titulo || "").toLowerCase().includes(termo) ||
          String(l.autor || "").toLowerCase().includes(termo) ||
          String(l.isbn || "").toLowerCase().includes(termo)
      )
    : livros;

  if (badgeTotalLivros) {
    const totalTitulos = filtrados.length;
    const totalExemplares = filtrados.reduce(
      (soma, item) => soma + Number(item.quantidade_total ?? 1),
      0
    );
    badgeTotalLivros.textContent =
      totalTitulos + (totalTitulos === 1 ? " título" : " títulos") +
      " • " +
      totalExemplares + (totalExemplares === 1 ? " exemplar" : " exemplares");
  }

  if (!filtrados.length) {
    tabelaLivrosCadastrados.innerHTML =
      "<tr><td colspan=\"7\">Nenhum livro cadastrado encontrado.</td></tr>";
    return;
  }

  filtrados.forEach((livro) => {
    const qtdTotal = Number(livro.quantidade_total ?? 1);
    const qtdDisp = Number(
      livro.quantidade_disponivel ?? (livro.status === "DISPONIVEL" ? 1 : 0)
    );
    const disponivel = qtdDisp > 0;

    const linha = document.createElement("tr");
    linha.dataset.busca = (livro.titulo + " " + livro.autor + " " + livro.isbn).toLowerCase();
    linha.dataset.qtd = String(qtdTotal);
    linha.innerHTML =
      "<td>" +
        "<img src=\"" + obterCaminhoCapa(livro.titulo) + "?v=" + versaoCapaCache + "\" alt=\"Capa de " + livro.titulo + "\" class=\"mini-capa\">" +
        "<span class=\"mini-capa-fallback\" style=\"display: none;\">" + livro.titulo + "</span>" +
      "</td>" +
      "<td>" + livro.titulo + "</td>" +
      "<td>" + livro.autor + "</td>" +
      "<td>" + livro.isbn + "</td>" +
      "<td class=\"qtd-exemplares\">" + qtdDisp + " / " + qtdTotal + "</td>" +
      "<td>" +
        "<span class=\"badge " + (disponivel ? "badge-disponivel" : "badge-alugado") + "\">" +
          (disponivel ? "Disponível" : "Alugado") +
        "</span>" +
      "</td>" +
      "<td>" +
        "<div class=\"acoes-livro\">" +
          "<button type=\"button\" class=\"btn btn-primario btn-pequeno btn-editar-livro\">Editar</button>" +
          "<button type=\"button\" class=\"btn btn-perigo btn-pequeno btn-excluir-livro\">Excluir</button>" +
        "</div>" +
      "</td>";

    const img = linha.querySelector(".mini-capa");
    const fallback = linha.querySelector(".mini-capa-fallback");
    img.addEventListener("error", () => {
      img.style.display = "none";
      fallback.style.display = "flex";
    });

    linha.querySelector(".btn-editar-livro").addEventListener("click", () => {
      abrirModalEdicao(livro);
    });

    linha.querySelector(".btn-excluir-livro").addEventListener("click", async () => {
      limparMensagem(mensagemListaLivros);
      const confirmar = window.confirm(
        "Deseja realmente excluir o livro \"" + livro.titulo + "\"? Esta ação não pode ser desfeita."
      );
      if (!confirmar) return;

      try {
        await requisicaoApi("/livros/" + livro.id_livro, {
          method: "DELETE"
        });
        mostrarMensagem(mensagemListaLivros, "Livro excluído com sucesso!", "sucesso");
        await carregarDadosBase();
      } catch (erro) {
        mostrarMensagem(mensagemListaLivros, erro.message, "erro");
      }
    });

    tabelaLivrosCadastrados.appendChild(linha);
  });
  aplicarFiltroVisualLivros();
}

function aplicarFiltroVisualLivros() {
  const termo = filtroLivrosBiblio.value.trim().toLowerCase();
  const linhas = Array.from(tabelaLivrosCadastrados.querySelectorAll("tr[data-busca]"));
  let visiveis = 0;
  let exemplaresVisiveis = 0;

  linhas.forEach((tr) => {
    const corresponde = !termo || tr.dataset.busca.includes(termo);
    tr.style.display = corresponde ? "" : "none";
    if (corresponde) {
      visiveis++;
      exemplaresVisiveis += Number(tr.dataset.qtd || 1);
    }
  });

  let linhaVazia = tabelaLivrosCadastrados.querySelector(".linha-sem-resultado");
  if (visiveis === 0) {
    if (!linhaVazia) {
      linhaVazia = document.createElement("tr");
      linhaVazia.className = "linha-sem-resultado";
      linhaVazia.innerHTML = '<td colspan="7">Nenhum livro cadastrado encontrado.</td>';
      tabelaLivrosCadastrados.appendChild(linhaVazia);
    }
    linhaVazia.style.display = "";
  } else if (linhaVazia) {
    linhaVazia.style.display = "none";
  }

  if (badgeTotalLivros) {
    badgeTotalLivros.textContent =
      visiveis + (visiveis === 1 ? " título" : " títulos") +
      " • " +
      exemplaresVisiveis + (exemplaresVisiveis === 1 ? " exemplar" : " exemplares");
  }
}

filtroLivrosBiblio.addEventListener("input", aplicarFiltroVisualLivros);

function formatarIdEmprestimo(id) {
  return "#" + String(id || "").padStart(4, "0");
}

function renderizarPendencias(emprestimos) {
  tabelaPendencias.innerHTML = "";
  const pendentes = emprestimos.filter((e) => {
    const st = String(e.status_emprestimo || "").toUpperCase();
    return st !== "DEVOLVIDO" && st !== "CONCLUIDO";
  });

  if (!pendentes.length) {
    tabelaPendencias.innerHTML =
      "<tr><td colspan=\"6\">Nenhuma pendência de empréstimo no momento.</td></tr>";
    return;
  }

  pendentes.forEach((emp) => {
    const prazoInfo = calcularBadgePrazo(emp.data_devolucao, emp.status_emprestimo);
    const statusExibido = emp.status_emprestimo === "ATIVO" ? "Alugado" : emp.status_emprestimo;
    const linha = document.createElement("tr");
    linha.innerHTML =
      "<td class=\"col-id-emp\">" + formatarIdEmprestimo(emp.id_emprestimo) + "</td>" +
      "<td><strong>" + emp.nome_usuario + "</strong><br><small class=\"sub-matricula\">Matrícula: " + (emp.matricula || "-") + "</small></td>" +
      "<td>" + emp.titulo_livro + "</td>" +
      "<td>" + statusExibido + "</td>" +
      "<td><span class=\"prazo-badge " + prazoInfo.classe + "\">" + prazoInfo.texto + "</span></td>" +
      "<td>" +
        "<button type=\"button\" class=\"btn btn-primario btn-pequeno\" data-id=\"" + emp.id_emprestimo + "\">" +
          "Devolver" +
        "</button>" +
      "</td>";

    linha.querySelector("button").addEventListener("click", async () => {
      limparMensagem(mensagemPendencias);
      try {
        await requisicaoApi("/emprestimos/" + emp.id_emprestimo + "/devolver", {
          method: "PATCH"
        });
        mostrarMensagem(mensagemPendencias, "Devolução registrada com sucesso!", "sucesso");
        await carregarDadosBase();
      } catch (erro) {
        mostrarMensagem(mensagemPendencias, erro.message, "erro");
      }
    });

    tabelaPendencias.appendChild(linha);
  });
}

function atualizarIndicadores(livros, emprestimos) {
  const elAcervo = document.getElementById("ind-acervo");
  const elAcervoSub = document.getElementById("ind-acervo-sub");
  const elDisponiveis = document.getElementById("ind-disponiveis");
  const elEmprestados = document.getElementById("ind-emprestados");
  const elAtrasados = document.getElementById("ind-atrasados");
  if (!elAcervo) return;

  const totalTitulos = livros.length;
  const totalExemplares = livros.reduce((acc, l) => acc + Number(l.quantidade_total ?? 1), 0);
  const totalDisponiveis = livros.reduce(
    (acc, l) => acc + Number(l.quantidade_disponivel ?? (l.status === "DISPONIVEL" ? 1 : 0)),
    0
  );

  const ativos = emprestimos.filter((e) => {
    const st = String(e.status_emprestimo || "").toUpperCase();
    return st !== "DEVOLVIDO" && st !== "CONCLUIDO";
  });

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const atrasados = ativos.filter((e) => {
    if (!e.data_devolucao) return false;
    const [ano, mes, dia] = String(e.data_devolucao).slice(0, 10).split("-").map(Number);
    const dev = new Date(ano, (mes || 1) - 1, dia || 1);
    dev.setHours(0, 0, 0, 0);
    return dev < hoje;
  });

  elAcervo.textContent = totalTitulos + (totalTitulos === 1 ? " título" : " títulos");
  elAcervoSub.textContent = totalExemplares + (totalExemplares === 1 ? " exemplar no total" : " exemplares no total");
  elDisponiveis.textContent = String(totalDisponiveis);
  elEmprestados.textContent = String(ativos.length);
  elAtrasados.textContent = String(atrasados.length);

  elAtrasados.classList.remove("indicador-alerta", "indicador-verde");
  elAtrasados.classList.add(atrasados.length > 0 ? "indicador-alerta" : "indicador-verde");
}

async function carregarDadosBase() {
  limparMensagem(mensagemListaLivros);
  try {
    const [usuarios, livros, emprestimos] = await Promise.all([
      requisicaoApi("/usuarios"),
      requisicaoApi("/livros"),
      requisicaoApi("/emprestimos")
    ]);

    usuariosCache = usuarios;
    livrosCache = livros;
    versaoCapaCache = Date.now();
    atualizarPrevia();
    renderizarPendencias(emprestimos);
    renderizarLivrosCadastrados(livrosCache);
    atualizarIndicadores(livrosCache, emprestimos);
  } catch (erro) {
    mostrarMensagem(mensagemPendencias, erro.message, "erro");
    mostrarMensagem(mensagemListaLivros, erro.message, "erro");
  }
}

formEmprestimo.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  limparMensagem(mensagemEmprestimo);

  const matriculaDigitada = campoMatricula.value.trim();
  const isbnDigitado = campoIsbn.value.trim();

  const aluno = usuariosCache.find(
    (u) => String(u.matricula || "").trim().toLowerCase() === matriculaDigitada.toLowerCase()
  );
  const livro = livrosCache.find((l) => String(l.isbn || "").trim() === isbnDigitado);

  if (!aluno) {
    mostrarMensagem(mensagemEmprestimo, "Informe uma matrícula de aluno válida.", "erro");
    return;
  }

  if (!livro) {
    mostrarMensagem(mensagemEmprestimo, "Informe um ISBN válido de livro cadastrado.", "erro");
    return;
  }

  try {
    await requisicaoApi("/emprestimos", {
      method: "POST",
      body: JSON.stringify({
        id_usuario: aluno.id_usuario,
        id_livro: livro.id_livro,
        data_emprestimo: calcularDataIso(0),
        data_devolucao: calcularDataIso(14)
      })
    });

    mostrarMensagem(mensagemEmprestimo, "Empréstimo registrado com sucesso!", "sucesso");
    campoMatricula.value = "";
    campoIsbn.value = "";
    atualizarPrevia();
    await carregarDadosBase();
  } catch (erro) {
    mostrarMensagem(mensagemEmprestimo, erro.message, "erro");
  }
});

formCadastroLivro.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  limparMensagem(mensagemLivro);

  const titulo = campoTituloLivro.value.trim();
  const autor = campoAutorLivro.value.trim();
  const isbn = campoIsbnNovoLivro.value.trim();
  const quantidadeTotal = Number(campoQuantidadeNovoLivro.value || 1);
  const sinopse = campoSinopseNovoLivro ? campoSinopseNovoLivro.value.trim() : "";
  const arquivoCapa = campoCapaArquivo.files && campoCapaArquivo.files[0] ? campoCapaArquivo.files[0] : null;

  if (!titulo || !autor || !isbn) {
    mostrarMensagem(mensagemLivro, "Preencha título, autor e ISBN do livro.", "erro");
    return;
  }

  if (!Number.isInteger(quantidadeTotal) || quantidadeTotal < 1) {
    mostrarMensagem(mensagemLivro, "Informe uma quantidade de exemplares válida (mínimo 1).", "erro");
    return;
  }

  let capaBase64 = null;
  let capaMimeType = null;

  if (arquivoCapa) {
    capaBase64 = await lerArquivoComoBase64(arquivoCapa);
    capaMimeType = arquivoCapa.type;
  }

  try {
    await requisicaoApi("/livros", {
      method: "POST",
      body: JSON.stringify({
        titulo,
        autor,
        isbn,
        sinopse,
        quantidade_total: quantidadeTotal,
        capa_base64: capaBase64,
        capa_mime_type: capaMimeType
      })
    });

    mostrarMensagem(mensagemLivro, "Livro cadastrado com sucesso!", "sucesso");
    formCadastroLivro.reset();
    campoQuantidadeNovoLivro.value = "1";
    await carregarDadosBase();
  } catch (erro) {
    mostrarMensagem(mensagemLivro, erro.message, "erro");
  }
});

alternarAba("emprestimos");
carregarDadosBase();