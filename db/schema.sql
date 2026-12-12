SET NAMES utf8mb4;

CREATE TABLE books (
  id    INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  emoji VARCHAR(16)  NOT NULL,
  color CHAR(7)      NOT NULL,
  photo MEDIUMTEXT   NULL,              -- photo de la couverture
  isbn  VARCHAR(20)  NULL               -- numéro du code-barres du livre
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE readers (
  id     INT AUTO_INCREMENT PRIMARY KEY,  
  name   VARCHAR(50) NOT NULL,
  avatar VARCHAR(16) NOT NULL,
  color  CHAR(7)     NOT NULL,
  code   VARCHAR(20) NULL UNIQUE,         -- numéro du code-barres de la carte
  photo  MEDIUMTEXT  NULL                 -- photo prise en ajoutant la personne
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE loans (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  book_id     INT  NOT NULL,
  reader_id   INT  NOT NULL,
  loaned_at   DATE NOT NULL,
  due_at      DATE NOT NULL,
  returned_at DATE NULL,
  active_book INT AS (IF(returned_at IS NULL, book_id, NULL)) STORED UNIQUE,
  FOREIGN KEY (book_id)   REFERENCES books(id),
  FOREIGN KEY (reader_id) REFERENCES readers(id)
) DEFAULT CHARSET=utf8mb4;

-- Le secret de la libraire. C'est un jeu : gardé tel quel, sans chiffrement.
CREATE TABLE settings (
  id       TINYINT PRIMARY KEY,
  pictures VARCHAR(50) NOT NULL,
  word     VARCHAR(30) NOT NULL
) DEFAULT CHARSET=utf8mb4;

INSERT INTO settings VALUES (1, '🐱⭐🌈', 'livre');
