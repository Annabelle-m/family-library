<?php

/** Catalogue de la Bibliothèque nationale de France : gratuit, sans clé. */
class Bnf
{
    private const DC = 'http://purl.org/dc/elements/1.1/';

    /** Titre du livre d'après son code-barres (ISBN), ou null s'il est inconnu. */
    public static function title(string $isbn): ?string
    {
        $records = self::search("bib.fuzzyISBN adj \"$isbn\"", 1);
        $node = $records->getElementsByTagNameNS(self::DC, 'title')->item(0);

        return $node === null ? null : self::shortTitle($node->textContent);
    }

    /** Code-barres d'un livre d'après son titre. Pas garanti : ce peut être une autre édition. */
    public static function isbn(string $title): ?string
    {
        $title = str_replace('"', ' ', $title);
        $records = self::search("bib.title all \"$title\" and bib.doctype any \"a\"", 20);
        $wanted = self::plain($title);

        foreach ($records->getElementsByTagNameNS(self::DC, 'title') as $node) {
            // seulement un titre identique, pour ne pas prendre un autre livre
            if (self::plain(self::shortTitle($node->textContent)) !== $wanted) {
                continue;
            }
            foreach ($node->parentNode->getElementsByTagNameNS(self::DC, 'identifier') as $id) {
                if (preg_match('/^ISBN ([\d\- ]{9,}[\dX])/', $id->textContent, $match)) {
                    return self::ean($match[1]);
                }
            }
        }

        return null;
    }

    /** Couverture conservée par la BnF (avec sa mention comme source), ou null. */
    public static function cover(string $isbn): ?string
    {
        $url = (getenv('BNF_COVER_URL') ?: 'https://openapi.bnf.fr/couverture/image/image/recupererImage') . '?'
            . http_build_query(['EAN' => $isbn, 'couverture' => 1, 'taille' => 'originale', 'largeur' => 700, 'hauteur' => 700]);
        [$body, $status] = self::get($url);

        // sans couverture, le service répond par une erreur
        $type = $status === 200 ? (@getimagesizefromstring($body)['mime'] ?? '') : '';
        if (!in_array($type, ['image/jpeg', 'image/png'], true) || strlen($body) > 1_000_000) {
            return null;
        }

        return "data:$type;base64," . base64_encode($body);
    }

    private static function search(string $query, int $max): DOMDocument
    {
        $url = (getenv('BNF_URL') ?: 'https://catalogue.bnf.fr/api/SRU') . '?' . http_build_query([
            'version' => '1.2',
            'operation' => 'searchRetrieve',
            'query' => $query,
            'recordSchema' => 'dublincore',
            'maximumRecords' => $max,
        ]);
        [$body, $status, $error] = self::get($url);

        $xml = new DOMDocument();
        if ($status !== 200 || !@$xml->loadXML($body)) {
            throw new RuntimeException("BnF : réponse $status $error");
        }

        return $xml;
    }

    private static function get(string $url): array
    {
        $curl = curl_init($url);
        curl_setopt_array($curl, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_TIMEOUT => 10,
        ]);
        $body = curl_exec($curl);

        return [(string) $body, curl_getinfo($curl, CURLINFO_RESPONSE_CODE), curl_error($curl)];
    }

    // « Le petit prince / Antoine de Saint-Exupéry » : on garde le titre seul
    private static function shortTitle(string $title): string
    {
        return mb_substr(trim(explode(' / ', $title)[0]), 0, 150);
    }

    private static function plain(string $text): string
    {
        return preg_replace('/[^\p{L}\p{N}]/u', '', mb_strtolower($text));
    }

    // les anciens numéros à 10 chiffres deviennent le code-barres à 13 chiffres
    private static function ean(string $isbn): ?string
    {
        $digits = preg_replace('/[^\dX]/', '', $isbn);
        if (strlen($digits) === 13) {
            return $digits;
        }
        if (strlen($digits) !== 10) {
            return null;
        }
        $code = '978' . substr($digits, 0, 9);
        $sum = 0;
        for ($i = 0; $i < 12; $i++) {
            $sum += (int) $code[$i] * ($i % 2 ? 3 : 1);
        }

        return $code . ((10 - $sum % 10) % 10);
    }
}
