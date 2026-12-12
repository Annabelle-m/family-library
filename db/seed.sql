SET NAMES utf8mb4;

-- Données fictives (le dépôt est public)
INSERT INTO readers (first_name, color, avatar) VALUES
  ('Doudou Lapin', '#f28ab2', '🐰'),
  ('Nounours',     '#c98a4b', '🐻'),
  ('Maman',        '#8e6ad8', '🦊'),
  ('Papi',         '#3fae7a', '🐢');

INSERT INTO books (title, author, emoji, color) VALUES
  ('Le chat pirate',     'Lila Brume',   '🐱', '#e8604c'),
  ('La lune perdue',     'Tom Sillage',  '🌙', '#4a5fc1'),
  ('Le petit dragon',    'Nina Roc',     '🐉', '#3a9d5d'),
  ('Ma fusée rouge',     'Paul Vega',    '🚀', '#d9477a'),
  ('La forêt magique',   'Zoé Fougère',  '🌳', '#2f8f83'),
  ('Le gâteau géant',    'Hugo Miel',    '🎂', '#e39b2d'),
  ('Les amis de la mer', 'Inès Corail',  '🐙', '#2b8fc4'),
  ('Le robot gentil',    'Sam Boulon',   '🤖', '#6b7a90');
