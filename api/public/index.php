<?php

declare(strict_types=1);

foreach (['Book', 'Reader', 'Loan', 'Library', 'Database'] as $class) {
    require __DIR__ . "/../src/$class.php";
}

const LOAN_DAYS = 14;

function respond(mixed $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

/** Reconstruit la bibliothèque (tes classes) à partir de la base. */
function loadLibrary(PDO $db): Library
{
    $library = new Library();

    foreach ($db->query('SELECT id, code, title FROM books') as $row) {
        $library->addBook(new Book((string) $row['id'], $row['title'], '', $row['code']));
    }
    foreach ($db->query('SELECT * FROM readers') as $row) {
        $library->addReader(new Reader((string) $row['id'], $row['name'], '', $row['color'], $row['avatar']));
    }
    foreach ($db->query('SELECT book_id, reader_id FROM loans WHERE returned_at IS NULL') as $row) {
        $library->restoreLoan(new Loan(
            $library->findBookById((string) $row['book_id']),
            $library->findReaderById((string) $row['reader_id'])
        ));
    }

    return $library;
}

/** Texte saisi : obligatoire et pas trop long. */
function field(array $input, string $name, int $max): string
{
    $value = trim((string) ($input[$name] ?? ''));
    if ($value === '' || mb_strlen($value) > $max) {
        respond(['error' => 'Il manque quelque chose'], 422);
    }

    return $value;
}

function color(array $input): string
{
    $color = (string) ($input['color'] ?? '');

    return preg_match('/^#[0-9a-f]{6}$/i', $color) ? $color : '#4a5fc1';
}

function saveBook(PDO $db, array $input): void
{
    $id = (int) ($input['id'] ?? 0);
    $code = field($input, 'code', 20);
    $photo = $input['photo'] ?? null;
    if ($photo !== null && (!str_starts_with($photo, 'data:image/jpeg;base64,') || strlen($photo) > 500_000)) {
        respond(['error' => 'Photo trop grande'], 422);
    }
    $other = loadLibrary($db)->findBookByIsbn($code);
    if ($other !== null && (int) $other->getId() !== $id) {
        respond(['error' => 'Ce code est déjà pris par un autre livre'], 409);
    }

    $values = [$code, field($input, 'title', 150), field($input, 'emoji', 16), color($input), $photo];
    if ($id > 0) {
        $db->prepare('UPDATE books SET code = ?, title = ?, emoji = ?, color = ?, photo = ? WHERE id = ?')
           ->execute([...$values, $id]);
    } else {
        $db->prepare('INSERT INTO books (code, title, emoji, color, photo) VALUES (?, ?, ?, ?, ?)')
           ->execute($values);
    }
}

function saveReader(PDO $db, array $input): void
{
    $id = (int) ($input['id'] ?? 0);
    $values = [field($input, 'name', 50), field($input, 'avatar', 16), color($input)];
    if ($id > 0) {
        $db->prepare('UPDATE readers SET name = ?, avatar = ?, color = ? WHERE id = ?')->execute([...$values, $id]);
    } else {
        $db->prepare('INSERT INTO readers (name, avatar, color) VALUES (?, ?, ?)')->execute($values);
    }
}

/** Supprime un livre ou une personne, seulement si aucun emprunt n'est en cours. */
function remove(PDO $db, string $table, string $column, int $id): void
{
    $open = $db->prepare("SELECT COUNT(*) FROM loans WHERE $column = ? AND returned_at IS NULL");
    $open->execute([$id]);
    if ($open->fetchColumn() > 0) {
        respond(['error' => "Il faut d'abord rendre le livre"], 409);
    }

    $db->beginTransaction();
    $db->prepare("DELETE FROM loans WHERE $column = ?")->execute([$id]);
    $db->prepare("DELETE FROM $table WHERE id = ?")->execute([$id]);
    $db->commit();
}

try {
    $db = Database::connect();
    $method = $_SERVER['REQUEST_METHOD'];
    $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

    if ($method === 'GET' && $path === '/api/state') {
        respond([
            'readers' => $db->query('SELECT id, name, avatar, color FROM readers ORDER BY id')->fetchAll(),
            'books' => $db->query(
                'SELECT b.id, b.code, b.title, b.emoji, b.color, b.photo,
                        l.reader_id AS readerId, l.due_at AS dueAt
                 FROM books b
                 LEFT JOIN loans l ON l.book_id = b.id AND l.returned_at IS NULL
                 ORDER BY b.title'
            )->fetchAll(),
        ]);
    }

    // refuse les formulaires envoyés par un autre site
    if ($method !== 'POST' || !str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) {
        respond(['error' => 'Route inconnue'], 404);
    }
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $id = (int) ($input['id'] ?? 0);

    switch ($path) {
        case '/api/login':
            $secret = $db->query('SELECT pictures, word FROM settings WHERE id = 1')->fetch();
            $ok = ($input['kind'] ?? '') === 'pictures'
                ? ($input['value'] ?? '') === $secret['pictures']
                : mb_strtolower(trim((string) ($input['value'] ?? ''))) === mb_strtolower($secret['word']);
            $ok ? respond(['ok' => true]) : respond(['error' => "Ce n'est pas le bon secret"], 401);

        case '/api/secret':
            $db->prepare('UPDATE settings SET pictures = ?, word = ? WHERE id = 1')
               ->execute([field($input, 'pictures', 50), field($input, 'word', 30)]);
            break;

        case '/api/books':
            saveBook($db, $input);
            break;

        case '/api/books/delete':
            remove($db, 'books', 'book_id', $id);
            break;

        case '/api/readers':
            saveReader($db, $input);
            break;

        case '/api/readers/delete':
            remove($db, 'readers', 'reader_id', $id);
            break;

        case '/api/loans':
        case '/api/returns':
            $library = loadLibrary($db);
            $book = $library->findBookByIsbn(trim((string) ($input['code'] ?? '')));
            if ($book === null) {
                respond(['error' => 'Je ne connais pas ce livre'], 404);
            }

            if ($path === '/api/returns') {
                if (!$library->returnBook($book)) {
                    respond(['error' => 'Ce livre est déjà à la bibliothèque'], 409);
                }
                $db->prepare('UPDATE loans SET returned_at = ? WHERE book_id = ? AND returned_at IS NULL')
                   ->execute([date('Y-m-d'), $book->getId()]);
                respond(['bookId' => (int) $book->getId()]);
            }

            $reader = $library->findReaderById((string) (int) ($input['readerId'] ?? 0));
            if ($reader === null) {
                respond(['error' => 'Je ne connais pas cette carte'], 404);
            }
            if ($library->loanBook($book, $reader) === null) {
                respond(['error' => 'Ce livre est déjà emprunté'], 409);
            }
            $dueAt = date('Y-m-d', strtotime('+' . LOAN_DAYS . ' days'));
            $db->prepare('INSERT INTO loans (book_id, reader_id, loaned_at, due_at) VALUES (?, ?, ?, ?)')
               ->execute([$book->getId(), $reader->getId(), date('Y-m-d'), $dueAt]);
            respond(['bookId' => (int) $book->getId(), 'dueAt' => $dueAt], 201);

        default:
            respond(['error' => 'Route inconnue'], 404);
    }

    respond(['ok' => true]);
} catch (Throwable $e) {
    error_log((string) $e);
    respond(['error' => 'Erreur du serveur'], 500);
}
