import {
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Put,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard, Roles, RolesGuard } from '../../auth/roles';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { PlatformRole } from '../../platform-users/entities/platform-user.entity';
import { RequiresSubscription, SubscriptionGuard } from '../../subscriptions/subscription.guard';
import { CompanyLogoService } from './company-logo.service';
import { MAX_LOGO_BYTES } from './logo-image';

@ApiTags('company-logo')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, SubscriptionGuard)
@Roles(PlatformRole.CompanyAdmin, PlatformRole.Admin)
@RequiresSubscription()
@Controller('company/logo')
export class CompanyLogoController {
  constructor(private readonly logos: CompanyLogoService) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  @ApiProduces('image/png')
  @ApiOkResponse({ schema: { type: 'string', format: 'binary' } })
  @ApiNotFoundResponse({ description: 'El taller aún no tiene logotipo' })
  async get(@CurrentUser() user: AuthenticatedUser): Promise<StreamableFile> {
    return new StreamableFile(await this.logos.read(user), { type: 'image/png' });
  }

  @Put()
  @HttpCode(204)
  @ApiNoContentResponse()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['logo'],
      properties: { logo: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(
    FileInterceptor('logo', {
      limits: { files: 1, fields: 0, parts: 2, fileSize: MAX_LOGO_BYTES + 1 },
    }),
  )
  replace(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file?: { buffer: Buffer },
  ): Promise<void> {
    return this.logos.replace(user, file?.buffer);
  }

  @Delete()
  @HttpCode(204)
  @ApiNoContentResponse()
  remove(@CurrentUser() user: AuthenticatedUser): Promise<void> {
    return this.logos.remove(user);
  }
}
