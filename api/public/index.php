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

    foreach ($db->query('SELECT * FROM books') as $row) {
        // l'ISBN est facultatif en base : on met un repère unique à la place
        $library->addBook(new Book(
            (string) $row['id'], $row['title'], $row['author'], $row['isbn'] ?? 'sans-isbn-' . $row['id']
        ));
    }
    foreach ($db->query('SELECT * FROM readers') as $row) {
        $library->addReader(new Reader(
            (string) $row['id'], $row['first_name'], $row['last_name'], $row['color'], $row['avatar']
        ));
    }
    foreach ($db->query('SELECT book_id, reader_id FROM loans WHERE returned_at IS NULL') as $row) {
        $library->restoreLoan(new Loan(
            $library->findBookById((string) $row['book_id']),
            $library->findReaderById((string) $row['reader_id'])
        ));
    }

    return $library;
}

try {
    $db = Database::connect();
    $method = $_SERVER['REQUEST_METHOD'];
    $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

    if ($method === 'GET' && $path === '/api/state') {
        respond([
            'readers' => $db->query(
                'SELECT id, first_name AS name, color, avatar FROM readers ORDER BY id'
            )->fetchAll(),
            'books' => $db->query(
                'SELECT b.id, b.title, b.author, b.emoji, b.color,
                        l.reader_id AS readerId, l.due_at AS dueAt
                 FROM books b
                 LEFT JOIN loans l ON l.book_id = b.id AND l.returned_at IS NULL
                 ORDER BY b.id'
            )->fetchAll(),
        ]);
    }

    if ($method === 'POST' && ($path === '/api/loans' || $path === '/api/returns')) {
        // refuse les formulaires envoyés par un autre site
        if (!str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) {
            respond(['error' => 'JSON attendu'], 415);
        }

        $input = json_decode(file_get_contents('php://input'), true);
        $library = loadLibrary($db);
        $book = $library->findBookById((string) (int) ($input['bookId'] ?? 0));
        if ($book === null) {
            respond(['error' => 'Livre introuvable'], 404);
        }

        if ($path === '/api/returns') {
            if (!$library->returnBook($book)) {
                respond(['error' => "Ce livre est déjà sur l'étagère"], 409);
            }
            $db->prepare('UPDATE loans SET returned_at = ? WHERE book_id = ? AND returned_at IS NULL')
               ->execute([date('Y-m-d'), $book->getId()]);
            respond(['ok' => true]);
        }

        $reader = $library->findReaderById((string) (int) ($input['readerId'] ?? 0));
        if ($reader === null) {
            respond(['error' => 'Lecteur introuvable'], 404);
        }
        if ($library->loanBook($book, $reader) === null) {
            respond(['error' => 'Ce livre est déjà emprunté'], 409);
        }
        $dueAt = date('Y-m-d', strtotime('+' . LOAN_DAYS . ' days'));
        $db->prepare('INSERT INTO loans (book_id, reader_id, loaned_at, due_at) VALUES (?, ?, ?, ?)')
           ->execute([$book->getId(), $reader->getId(), date('Y-m-d'), $dueAt]);
        respond(['dueAt' => $dueAt], 201);
    }

    respond(['error' => 'Route inconnue'], 404);
} catch (Throwable $e) {
    error_log((string) $e);
    respond(['error' => 'Erreur du serveur'], 500);
}
