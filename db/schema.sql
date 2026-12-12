SET NAMES utf8mb4;

CREATE TABLE books (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  title     VARCHAR(150) NOT NULL,
  author    VARCHAR(100) NOT NULL,
  isbn      VARCHAR(20)  NULL UNIQUE,
  emoji     VARCHAR(16)  NOT NULL DEFAULT '📘',
  color     CHAR(7)      NOT NULL DEFAULT '#4a90d9'
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE readers (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  first_name VARCHAR(50) NOT NULL,
  last_name  VARCHAR(50) NOT NULL DEFAULT '',
  color      CHAR(7)     NOT NULL,
  avatar     VARCHAR(16) NOT NULL
) DEFAULT CHARSET=utf8mb4;

-- Un emprunt rendu reste en base : c'est l'historique.
CREATE TABLE loans (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  book_id     INT  NOT NULL,
  reader_id   INT  NOT NULL,
  loaned_at   DATE NOT NULL,
  due_at      DATE NOT NULL,
  returned_at DATE NULL,
  -- empêche de prêter deux fois le même livre en même temps
  active_book INT AS (IF(returned_at IS NULL, book_id, NULL)) STORED UNIQUE,
  FOREIGN KEY (book_id)   REFERENCES books(id),
  FOREIGN KEY (reader_id) REFERENCES readers(id)
) DEFAULT CHARSET=utf8mb4;
