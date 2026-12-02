<?php

namespace Tests\Unit;

use App\Services\TeamCompetitionService;
use App\Support\TeamLevelCatalog;
use PHPUnit\Framework\TestCase;

class EkipBoyutTest extends TestCase
{
    public function test_ekip_boyutlari_dengeli_ve_en_fazla_dort(): void
    {
        $this->assertSame([2, 2], TeamCompetitionService::teamSizes(4, 2));
        $this->assertSame([3, 2], TeamCompetitionService::teamSizes(5, 2));
        $this->assertSame([4], TeamCompetitionService::teamSizes(4, 4));
        foreach ([5, 7, 9, 13, 30] as $n) {
            $this->assertLessThanOrEqual(4, max(TeamCompetitionService::teamSizes($n, 4)));
            $this->assertSame($n, array_sum(TeamCompetitionService::teamSizes($n, 3)));
        }
    }

    public function test_her_ekip_buyuklugunde_100_bolum_vardir(): void
    {
        foreach ([2, 3, 4] as $k) {
            $this->assertSame(100, TeamLevelCatalog::countFor($k));
        }
    }
}
