<?php

class Database
{
    public static function connect(): PDO
    {
        // à la maison : DB_... ; en ligne : les TIDB_... ajoutées par Vercel
        $tidb = getenv('TIDB_HOST') ?: '';
        $host = $tidb ?: (getenv('DB_HOST') ?: '127.0.0.1');
        $port = getenv('TIDB_PORT') ?: (getenv('DB_PORT') ?: '3306');
        $name = getenv('TIDB_DATABASE') ?: (getenv('DB_NAME') ?: 'library');
        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ];
        // TiDB n'accepte que les connexions chiffrées : on cherche les certificats du système
        if ($tidb !== '') {
            foreach (['/etc/pki/tls/certs/ca-bundle.crt', '/etc/ssl/certs/ca-certificates.crt'] as $file) {
                if (is_file($file)) {
                    $options[PDO::MYSQL_ATTR_SSL_CA] = $file;
                    break;
                }
            }
        }

        $db = new PDO(
            "mysql:host=$host;port=$port;dbname=$name;charset=utf8mb4",
            getenv('TIDB_USER') ?: (getenv('DB_USER') ?: 'library'),
            getenv('TIDB_PASSWORD') ?: (getenv('DB_PASSWORD') ?: 'library'),
            $options
        );

        // ajoute les colonnes récentes aux bases déjà créées, sans rien effacer
        if (!$db->query("SHOW COLUMNS FROM readers LIKE 'code'")->fetch()) {
            $db->exec('ALTER TABLE readers ADD code VARCHAR(20) NULL UNIQUE');
        }
        if (!$db->query("SHOW COLUMNS FROM readers LIKE 'photo'")->fetch()) {
            $db->exec('ALTER TABLE readers ADD photo MEDIUMTEXT NULL');
        }

        if (!$db->query("SHOW COLUMNS FROM books LIKE 'isbn'")->fetch()) {
            $db->exec('ALTER TABLE books ADD isbn VARCHAR(20) NULL');
        }

        return $db;
    }
}
