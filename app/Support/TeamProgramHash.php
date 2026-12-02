<?php

namespace App\Support;

/**
 * Ekip programlarının kanonik metni ve SHA-256 özeti. team-engine.js içindeki canonical()/programsHash() ile birebir aynı
 * metni üretmelidir (tests/fixtures/team-hash-sample.json ile her iki tarafta da denetlenir).
 */
class TeamProgramHash
{
    public const ENGINE_VERSION = 1;

    public static function normCode(?string $code): string
    {
        return str_replace(["\r\n", "\r"], "\n", (string) $code);
    }

    /** @param array<int, array{lang?: string, code?: string}> $programs robot sırasıyla */
    public static function canonical(string $levelId, int $levelVersion, array $programs): string
    {
        $p = [];
        foreach (array_values($programs) as $s => $pr) {
            $p[] = [
                's' => $s,
                'lang' => ($pr['lang'] ?? '') === 'blocks' ? 'blocks' : 'python',
                'code' => self::normCode($pr['code'] ?? ''),
            ];
        }

        return json_encode(
            ['e' => self::ENGINE_VERSION, 'l' => $levelId, 'v' => max(1, $levelVersion), 'p' => $p],
            JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_LINE_TERMINATORS | JSON_THROW_ON_ERROR
        );
    }

    public static function hash(string $levelId, int $levelVersion, array $programs): string
    {
        return hash('sha256', self::canonical($levelId, $levelVersion, $programs));
    }
}
