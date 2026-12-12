<?php

class Database
{
    public static function connect(): PDO
    {
        $host = getenv('DB_HOST') ?: '127.0.0.1';
        $name = getenv('DB_NAME') ?: 'library';

        $db = new PDO(
            "mysql:host=$host;dbname=$name;charset=utf8mb4",
            getenv('DB_USER') ?: 'library',
            getenv('DB_PASSWORD') ?: 'library',
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            ]
        );

        // ajoute la colonne aux bases créées avant les cartes à code-barres, sans rien effacer
        if (!$db->query("SHOW COLUMNS FROM readers LIKE 'code'")->fetch()) {
            $db->exec('ALTER TABLE readers ADD code VARCHAR(20) NULL UNIQUE');
        }

        return $db;
    }
}
