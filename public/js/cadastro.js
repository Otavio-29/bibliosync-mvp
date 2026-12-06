// Controle do formulario de cadastro de usuario

const formCadastro = document.getElementById("form-cadastro");
const mensagemCadastro = document.getElementById("mensagem-cadastro");

formCadastro.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  limparMensagem(mensagemCadastro);

  const dadosUsuario = {
    nome: document.getElementById("nome").value.trim(),
    email: document.getElementById("email").value.trim(),
    matricula: document.getElementById("matricula").value.trim(),
    perfil: document.getElementById("perfil").value,
    senha: document.getElementById("senha").value
  };

  try {
    await requisicaoApi("/usuarios", {
      method: "POST",
      body: JSON.stringify(dadosUsuario)
    });

    mostrarMensagem(
      mensagemCadastro,
      "Cadastro realizado com sucesso! Você já pode fazer login.",
      "sucesso"
    );
    formCadastro.reset();
  } catch (erro) {
    mostrarMensagem(mensagemCadastro, erro.message, "erro");
  }
});
