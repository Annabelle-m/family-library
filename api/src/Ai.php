<?php

/** Lecture d'une photo par Cloudflare Workers AI. La clé reste sur le serveur. */
class Ai
{
    public static function isReady(): bool
    {
        return (bool) getenv('CLOUDFLARE_API_TOKEN') && (bool) getenv('CLOUDFLARE_ACCOUNT_ID');
    }

    /** Pose une question sur une image et renvoie la réponse JSON du modèle. */
    public static function ask(string $question, string $image): array
    {
        $url = getenv('AI_URL') ?: 'https://api.cloudflare.com/client/v4/accounts/'
            . getenv('CLOUDFLARE_ACCOUNT_ID') . '/ai/v1/chat/completions';

        $curl = curl_init($url);
        curl_setopt_array($curl, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 30,
            CURLOPT_HTTPHEADER => [
                'Authorization: Bearer ' . getenv('CLOUDFLARE_API_TOKEN'),
                'Content-Type: application/json',
            ],
            CURLOPT_POSTFIELDS => json_encode([
                'model' => getenv('AI_MODEL') ?: '@cf/google/gemma-4-26b-a4b-it',
                'max_tokens' => 300,
                'temperature' => 0,
                // réponse directe, sans long raisonnement
                'chat_template_kwargs' => ['enable_thinking' => false],
                'messages' => [[
                    'role' => 'user',
                    'content' => [
                        ['type' => 'text', 'text' => $question],
                        ['type' => 'image_url', 'image_url' => ['url' => $image]],
                    ],
                ]],
            ]),
        ]);

        $body = curl_exec($curl);
        $status = curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
        if ($body === false || $status !== 200) {
            throw new RuntimeException("IA : réponse $status " . curl_error($curl) . ' ' . substr((string) $body, 0, 500));
        }

        // le modèle entoure parfois son JSON de texte : on garde ce qui est entre accolades
        $text = json_decode($body, true)['choices'][0]['message']['content'] ?? '';
        preg_match('/\{.*\}/s', (string) $text, $match);

        return json_decode($match[0] ?? '', true) ?: [];
    }
}
