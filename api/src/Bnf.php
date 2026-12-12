<?php

/** Catalogue de la Bibliothèque nationale de France : gratuit, sans clé. */
class Bnf
{
    /** Titre du livre d'après son code-barres (ISBN), ou null s'il est inconnu. */
    public static function title(string $isbn): ?string
    {
        $url = (getenv('BNF_URL') ?: 'https://catalogue.bnf.fr/api/SRU') . '?' . http_build_query([
            'version' => '1.2',
            'operation' => 'searchRetrieve',
            'query' => "bib.fuzzyISBN adj \"$isbn\"",
            'recordSchema' => 'dublincore',
            'maximumRecords' => 1,
        ]);

        $curl = curl_init($url);
        curl_setopt_array($curl, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10]);
        $body = curl_exec($curl);
        $status = curl_getinfo($curl, CURLINFO_RESPONSE_CODE);

        $xml = new DOMDocument();
        if ($body === false || $status !== 200 || !@$xml->loadXML($body)) {
            throw new RuntimeException("BnF : réponse $status " . curl_error($curl));
        }
        $node = $xml->getElementsByTagNameNS('http://purl.org/dc/elements/1.1/', 'title')->item(0);
        if ($node === null) {
            return null;
        }

        // « Le petit prince / Antoine de Saint-Exupéry » : on garde le titre seul
        return mb_substr(trim(explode(' / ', $node->textContent)[0]), 0, 150);
    }
}
