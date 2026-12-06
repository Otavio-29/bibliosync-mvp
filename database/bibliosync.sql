DROP DATABASE IF EXISTS bibliosync;
CREATE DATABASE bibliosync CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bibliosync;

CREATE TABLE usuario (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    senha VARCHAR(255) NOT NULL,
    perfil VARCHAR(20) NOT NULL,
    matricula VARCHAR(20) NOT NULL UNIQUE,
    ativo BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE livro (
    id_livro INT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(150) NOT NULL,
    autor VARCHAR(100) NOT NULL,
    isbn VARCHAR(20) NOT NULL UNIQUE,
    status VARCHAR(20) NOT NULL DEFAULT 'DISPONIVEL'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE emprestimo (
    id_emprestimo INT AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT NOT NULL,
    id_livro INT NOT NULL,
    data_emprestimo DATE NOT NULL,
    data_devolucao DATE NOT NULL,
    status_emprestimo VARCHAR(20) NOT NULL DEFAULT 'ATIVO',
    FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario),
    FOREIGN KEY (id_livro) REFERENCES livro(id_livro)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO usuario (nome, email, senha, perfil, matricula, ativo) VALUES
('Bibliotecário Admin', 'admin@bibliosync.com', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'BIBLIOTECARIO', 'ADM001', TRUE),
('João Silva', 'joao.silva@email.com', 'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f', 'ALUNO', '20260101', TRUE),
('Ana Souza', 'ana.souza@email.com', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', 'ALUNO', '20260102', TRUE),
('Otávio Augusto', 'otavio.augusto@email.com', '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a', 'ALUNO', '20260103', FALSE);

INSERT INTO livro (titulo, autor, isbn, status) VALUES
('Engenharia de Software', 'Roger S. Pressman', '9788580550443', 'ALUGADO'),
('Entendendo Algoritmos', 'Aditya Y. Bhargava', '9788575225639', 'ALUGADO'),
('Clean Code', 'Robert C. Martin', '9788576082675', 'ALUGADO'),
('Introdução ao SQL', 'Thomas Nield', '9788575225011', 'DISPONIVEL');

INSERT INTO emprestimo (id_usuario, id_livro, data_emprestimo, data_devolucao, status_emprestimo) VALUES
(2, 1, '2026-10-10', '2026-11-09', 'ATIVO'),
(3, 2, '2026-10-15', '2026-11-10', 'ATIVO'),
(3, 3, '2026-10-18', '2026-11-12', 'ATIVO'),
(4, 1, '2026-08-01', '2026-08-31', 'CONCLUIDO');
