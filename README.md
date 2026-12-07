# BiblioSync — MVP de Gestão Bibliotecária

**Autor:** Otávio Augusto de Sousa Lopes

## 1. Descrição do Projeto
O **BiblioSync** é uma aplicação web desenvolvida como Produto Mínimo Viável (MVP) voltada ao gerenciamento integrado de acervo bibliográfico, usuários e operações de empréstimo e devolução de livros.

* **Objetivo:** disponibilizar uma primeira versão funcional capaz de validar o fluxo completo de autenticação por perfil, consulta ao acervo, cadastro e manutenção de livros, solicitação de empréstimos e registro de devoluções com persistência em banco de dados relacional.
* **Problema resolvido:** substituir controles manuais, planilhas isoladas ou processos descentralizados por uma plataforma web estruturada, evitando duplicidade de empréstimos, inconsistências na disponibilidade dos exemplares e falhas no acompanhamento de prazos.
* **Público-alvo:**
  * **Alunos:** consultam o catálogo disponível, pesquisam obras por título, autor ou ISBN, visualizam detalhes e acompanham seus empréstimos.
  * **Bibliotecários:** gerenciam pendências e devoluções, cadastram novos exemplares com capa e mantêm o acervo atualizado.

## 2. Tecnologias Utilizadas

| Tecnologia | Finalidade no Projeto |
| :--- | :--- |
| **HTML5** | Estruturação semântica das interfaces web (`index.html`, `cadastro.html`, `acervo.html` e `bibliotecario.html`). |
| **CSS3** | Estilização visual, layout responsivo em grade, navegação por abas, tabelas, modais e indicadores visuais de disponibilidade (`public/css/estilo.css`). |
| **JavaScript (ES6+)** | Lógica de interação no front-end, manipulação dinâmica do DOM, consumo das rotas via Fetch API e controle de sessão. |
| **Node.js / Express** | Ambiente de execução no servidor e implementação das rotas REST, validações de regras de negócio e integração com o banco. |
| **MySQL** | Banco de dados relacional responsável pelo armazenamento persistente de usuários, livros, empréstimos e histórico. |
| **Git** | Controle de versão local para rastreamento incremental das entregas e manutenção do histórico de desenvolvimento. |
| **GitHub** | Hospedagem remota do código-fonte, script SQL, arquivos de configuração e documentação técnica do projeto. |

## 3. Estrutura do Sistema

| Camada / Módulo | Pasta / Arquivos | Responsabilidade no Sistema |
| :--- | :--- | :--- |
| **Banco de Dados** | `database/bibliosync.sql` | Script SQL responsável pela criação do banco de dados, definição das tabelas relacionais e inserção dos registros iniciais. |
| **Interface (HTML)** | `public/index.html`<br>`public/cadastro.html` | Telas de entrada do sistema: autenticação de usuários (Login) e cadastro de novas contas. |
| **Interface (HTML)** | `public/acervo.html`<br>`public/bibliotecario.html` | Painéis operacionais por perfil: área do Aluno (Buscar Acervo e Meus Empréstimos) e área do Bibliotecário (Empréstimos, Cadastrar e Livros). |
| **Estilização (CSS)** | `public/css/estilo.css` | Folha de estilos consolidada com identidade visual, layout em grade responsivo, abas, tabelas, modais e badges de status. |
| **Scripts Front-End** | `public/js/login.js`<br>`public/js/acervo.js`<br>`public/js/bibliotecario.js` | Lógica de interação do navegador, validação de formulários, comunicação via Fetch API, filtros de busca e manipulação dinâmica de modais. |
| **Ativos Visuais** | `public/img/logo-bibliosync.png`<br>`public/img/capas/` | Logotipo institucional do BiblioSync e diretório de armazenamento das imagens de capa dos livros cadastrados. |
| **Back-End e Rotas** | `src/routes.js` | Implementação das rotas da aplicação, controle de acesso, aplicação das regras de negócio e execução das consultas SQL. |
| **Configuração e Git** | `.env.example`, `.gitignore`,<br>`package.json`, `package-lock.json` | Modelo de variáveis de ambiente, exclusão de arquivos sensíveis (`.env` e `node_modules`) e gerenciamento de dependências Node.js. |

## 4. Instruções de Execução

### Pré-requisitos
* **Node.js** instalado (versão 18 LTS ou superior).
* **MySQL Server** instalado e em execução.
* **Git** instalado para clonagem e verificação do histórico do repositório.
* **Navegador web** atualizado.

### Configuração do banco de dados
* Execute o script `database/bibliosync.sql` no MySQL Workbench ou cliente de linha de comando com um usuário com permissão de criação de banco e tabelas.
* Crie o arquivo `.env` na raiz do projeto com base no `.env.example` preenchendo os dados de conexão do MySQL.

### Passo a passo para execução
* bash
* git clone https://github.com/Otavio-29/bibliosync-mvp.git
* cd bibliosync-mvp
* npm install
* npm start

Depois que o servidor iniciar, abra no navegador o endereço local indicado no terminal (ex.: `http://localhost:3000`).

## 5. Regras de Negócio Implementadas

| Código | Descrição da Regra de Negócio |
| :--- | :--- |
| **RN01** | Não permitir o cadastro de usuários com endereço de e-mail duplicado no sistema. |
| **RN02** | Não permitir o envio de formulários ou registros com campos obrigatórios vazios. |
| **RN03** | Validar o acesso por e-mail e senha cadastrados, direcionando e restringindo funcionalidades conforme o perfil do usuário (Aluno ou Bibliotecário). |
| **RN04** | Impedir empréstimo duplicado ou de exemplar já alugado por meio de verificação e controle transacional no banco de dados. |
| **RN05** | Atualizar automaticamente o status de disponibilidade do livro e a situação do empréstimo nas operações de retirada e devolução. |

## 6. Evidências da Entrega
* **Repositório GitHub:** `https://github.com/Otavio-29/bibliosync-mvp`
* **Histórico de commits:** captura da aba de commits na branch `main` no GitHub.
* **Banco de dados:** captura das tabelas e registros populados no MySQL Workbench.