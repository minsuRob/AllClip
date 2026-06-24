import { Module } from "@nestjs/common";
import { RetentionModule } from "../retention/retention.module";
import { RolesGuard } from "../auth/roles.guard";
import { AdminController } from "./admin.controller";

@Module({
  imports: [RetentionModule],
  controllers: [AdminController],
  providers: [RolesGuard],
})
export class AdminModule {}
