// Funcoes compartilhadas entre as paginas do BiblioSync

const CHAVE_USUARIO = "bibliosync_usuario";

function salvarUsuarioSessao(usuario) {
  localStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuario));
}

function obterUsuarioSessao() {
  const bruto = localStorage.getItem(CHAVE_USUARIO);
  if (!bruto) return null;
  try {
    return JSON.parse(bruto);
  } catch {
    return null;
  }
}

function sairDoSistema() {
  localStorage.removeItem(CHAVE_USUARIO);
  window.location.href = "index.html";
}

function mostrarMensagem(elemento, texto, tipo) {
  if (!elemento) return;
  elemento.textContent = texto;
  elemento.className = `mensagem ${tipo}`;
}

function limparMensagem(elemento) {
  if (!elemento) return;
  elemento.textContent = "";
  elemento.className = "mensagem";
}

async function requisicaoApi(rota, opcoes = {}) {
  const config = {
    headers: { "Content-Type": "application/json" },
    ...opcoes
  };

  const resposta = await fetch(`/api${rota}`, config);
  const dados = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    throw new Error(dados.erro || "Erro na comunicacao com o servidor.");
  }

  return dados;
}

function formatarDataBR(dataIso) {
  if (!dataIso) return "-";
  const parteData = String(dataIso).slice(0, 10);
  const partes = parteData.split("-");
  if (partes.length !== 3) return parteData;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}
