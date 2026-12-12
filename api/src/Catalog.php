<?php

/**
 * Retrouve le code-barres d'un livre à partir du titre lu sur sa couverture :
 * la BnF d'abord, puis Google Books, puis Open Library. Pas garanti : ce peut être une autre édition.
 */
class Catalog
{
    public static function isbn(string $title): ?string
    {
        foreach (['bnf', 'google', 'openLibrary'] as $source) {
            try {
                $isbn = $source === 'bnf' ? Bnf::isbn($title) : self::$source($title);
            } catch (RuntimeException $e) {
                error_log($e->getMessage());
                continue;
            }
            if ($isbn !== null) {
                return $isbn;
            }
        }

        return null;
    }

    /** Même titre, avec ou sans le sous-titre (« Les bruits de la jungle - Mon livre sonore »). */
    public static function sameTitle(string $found, string $wanted): bool
    {
        $main = preg_split('/ [:\-–—\/] |: |\(|\./u', $found)[0];
        $wantedPlain = self::plain($wanted);
        $mainPlain = self::plain($main);

        return $wantedPlain !== '' && $mainPlain !== '' && (
            self::plain($found) === $wantedPlain
            || $mainPlain === $wantedPlain
            || (mb_strlen($mainPlain) >= 12 && str_starts_with($wantedPlain, $mainPlain))
        );
    }

    private static function google(string $title): ?string
    {
        $query = ['q' => $title, 'country' => 'FR', 'printType' => 'books', 'maxResults' => 20];
        // clé gratuite facultative : sans elle, Google refuse souvent de répondre
        if ($key = getenv('GOOGLE_BOOKS_KEY')) {
            $query['key'] = $key;
        }
        $data = self::json(getenv('GOOGLE_BOOKS_URL') ?: 'https://www.googleapis.com/books/v1/volumes', $query);
        $found = [];
        foreach ($data['items'] ?? [] as $item) {
            $book = $item['volumeInfo'] ?? [];
            if (!self::sameTitle((string) ($book['title'] ?? ''), $title)) {
                continue;
            }
            foreach ($book['industryIdentifiers'] ?? [] as $id) {
                if (($id['type'] ?? '') === 'ISBN_13') {
                    $found[] = (string) $id['identifier'];
                }
            }
        }

        return self::french($found);
    }

    private static function openLibrary(string $title): ?string
    {
        $data = self::json(getenv('OPENLIBRARY_URL') ?: 'https://openlibrary.org/search.json',
            ['title' => $title, 'fields' => 'title,isbn', 'limit' => 10]);
        $found = [];
        foreach ($data['docs'] ?? [] as $book) {
            if (self::sameTitle((string) ($book['title'] ?? ''), $title)) {
                array_push($found, ...array_map('strval', $book['isbn'] ?? []));
            }
        }

        return self::french($found);
    }

    // une édition en français (97910… ou 9782…) passe avant les autres
    private static function french(array $codes): ?string
    {
        $codes = array_values(array_filter($codes, fn ($c) => preg_match('/^97[89]\d{10}$/', $c)));
        foreach ($codes as $code) {
            if (str_starts_with($code, '9782') || str_starts_with($code, '97910')) {
                return $code;
            }
        }

        return $codes[0] ?? null;
    }

    private static function json(string $url, array $query): array
    {
        $curl = curl_init($url . '?' . http_build_query($query));
        curl_setopt_array($curl, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_TIMEOUT => 8,
            CURLOPT_USERAGENT => 'family-library (jeu pour enfant)',
        ]);
        $body = curl_exec($curl);
        $status = curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
        if ($status !== 200) {
            // l'adresse n'est pas écrite dans le journal : elle peut contenir la clé
            throw new RuntimeException(parse_url($url, PHP_URL_HOST) . " : réponse $status " . curl_error($curl));
        }

        return json_decode((string) $body, true) ?: [];
    }

    private static function plain(string $text): string
    {
        return preg_replace('/[^\p{L}\p{N}]/u', '', mb_strtolower($text));
    }
}
