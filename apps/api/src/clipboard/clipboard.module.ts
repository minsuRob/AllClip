import { Module } from "@nestjs/common";
import { SyncModule } from "../sync/sync.module";
import { ClipboardController } from "./clipboard.controller";
import { ClipboardService } from "./clipboard.service";

@Module({
  imports: [SyncModule],
  controllers: [ClipboardController],
  providers: [ClipboardService],
})
export class ClipboardModule {}
