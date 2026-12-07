// Controle da tela de login do BiblioSync

const formLogin = document.getElementById("form-login");
const mensagemLogin = document.getElementById("mensagem-login");
const btnEsqueciSenha = (document.getElementById("link-esqueci-senha") || document.getElementById("btn-esqueci-senha"));

// Aviso simples caso o usuario clique em "Esqueci minha senha"
if (btnEsqueciSenha) btnEsqueciSenha.addEventListener("click", () => {
  mostrarMensagem(
    mensagemLogin,
    "Para redefinir sua senha, procure a secretaria ou o administrador da biblioteca.",
    "sucesso"
  );
});

// Envia e-mail e senha para a API autenticar no banco
formLogin.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  limparMensagem(mensagemLogin);

  const email = document.getElementById("email").value.trim();
  const senha = document.getElementById("senha").value;

  try {
    const usuario = await requisicaoApi("/login", {
      method: "POST",
      body: JSON.stringify({ email, senha })
    });

    // Guarda o usuario logado para navegar entre as telas
    salvarUsuarioSessao(usuario);

    if (usuario.perfil === "BIBLIOTECARIO") {
      window.location.href = "bibliotecario.html";
    } else {
      window.location.href = "acervo.html";
    }
  } catch (erro) {
    mostrarMensagem(mensagemLogin, erro.message, "erro");
  }
});
