import { Module } from '@nestjs/common';
import { AutoSeedService } from './auto-seed.service';

@Module({ providers: [AutoSeedService] })
export class AutoSeedModule {}
