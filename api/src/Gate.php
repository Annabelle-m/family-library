<?php

/** Mot de passe d'entrée du jeu quand il est en ligne (variable APP_PASSWORD). */
class Gate
{
    private const COOKIE = 'entree';
    private const DURATION = 31_536_000; // un an : demandé une fois sur la tablette

    public static function password(): string
    {
        return (string) getenv('APP_PASSWORD');
    }

    /** À la maison sans mot de passe, la porte reste ouverte. En ligne, jamais. */
    public static function isNeeded(): bool
    {
        // TIDB_HOST : la base en ligne est branchée, on ferme même si VERCEL n'est pas transmis
        return self::password() !== '' || getenv('VERCEL') !== false || getenv('TIDB_HOST') !== false;
    }

    public static function isOpen(): bool
    {
        if (!self::isNeeded()) {
            return true;
        }
        [$until, $signature] = explode('.', ($_COOKIE[self::COOKIE] ?? '') . '.', 3);

        return self::password() !== '' && (int) $until > time() && hash_equals(self::sign($until), $signature);
    }

    /** Vérifie le mot de passe ; renvoie le code HTTP de la réponse. */
    public static function enter(PDO $db, string $password): int
    {
        if (self::password() === '') {
            return 503;
        }
        // 10 erreurs en un quart d'heure : on attend, pour qu'on ne puisse pas tout essayer
        $db->exec('CREATE TABLE IF NOT EXISTS gate_failures (at INT NOT NULL)');
        $db->prepare('DELETE FROM gate_failures WHERE at < ?')->execute([time() - 900]);
        if ($db->query('SELECT COUNT(*) FROM gate_failures')->fetchColumn() >= 10) {
            return 429;
        }
        if (!hash_equals(self::password(), $password)) {
            $db->prepare('INSERT INTO gate_failures (at) VALUES (?)')->execute([time()]);
            sleep(1);

            return 401;
        }
        $until = (string) (time() + self::DURATION);
        setcookie(self::COOKIE, "$until." . self::sign($until), [
            'expires' => (int) $until,
            'path' => '/',
            'secure' => getenv('VERCEL') !== false,
            'httponly' => true,
            'samesite' => 'Lax',
        ]);

        return 200;
    }

    private static function sign(string $until): string
    {
        return hash_hmac('sha256', $until, self::password());
    }
}
