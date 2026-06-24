import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  CreateClipSchema,
  ListClipsQuerySchema,
  type BlobUploadTicket,
  type Clip,
  type CreateClip,
  type ListClipsQuery,
} from "@allclip/core";
import { CurrentUser } from "../auth/current-user.decorator";
import type { AuthenticatedUser } from "../auth/jwt-access.strategy";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { ClipboardService } from "./clipboard.service";

@Controller("clips")
@UseGuards(JwtAuthGuard)
export class ClipboardController {
  constructor(private readonly clips: ClipboardService) {}

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(CreateClipSchema)) dto: CreateClip,
  ): Promise<Clip> {
    return this.clips.create(user.userId, user.deviceId, dto);
  }

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(ListClipsQuerySchema)) query: ListClipsQuery,
  ): Promise<Clip[]> {
    return this.clips.list(user.userId, query);
  }

  @Delete(":id")
  @HttpCode(204)
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.clips.delete(user.userId, id);
  }

  /** Get a signed upload target for an encrypted image/file blob. */
  @Post("blobs/upload")
  createBlobUpload(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<BlobUploadTicket> {
    return this.clips.createBlobUpload(user.userId);
  }

  /** Get a signed download URL for a clip's blob. */
  @Get(":id/blob")
  async createBlobDownload(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<{ downloadUrl: string }> {
    return { downloadUrl: await this.clips.createBlobDownload(user.userId, id) };
  }
}
