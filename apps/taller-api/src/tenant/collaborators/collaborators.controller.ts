import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { SensitiveRateLimit } from '../../common/decorators/sensitive-rate-limit.decorator';
import { ResetPasswordDto } from '../../platform-users/dto/user.dto';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { JwtAuthGuard } from '../../auth/roles';
import {
  PermissionGuard,
  RequiresAnyPermission,
  RequiresPermissions,
} from '../../permissions/permission.guard';
import { RequiresAnyFeature, SubscriptionGuard } from '../../subscriptions/subscription.guard';
import { WorkshopAdministration } from '../workshop-administration.decorator';
import { CollaboratorsService } from './collaborators.service';
import {
  CollaboratorResponseDto,
  CollaboratorDirectoryDto,
  CreateWorkerAccountDto,
  WorkerAccountStatusDto,
  WorkerAccountDto,
  CreateCollaboratorDto,
  UpdateCollaboratorDto,
} from './dto/collaborator.dto';

@ApiTags('collaborators')
@ApiBearerAuth()
@Controller('collaborators')
export class CollaboratorsController {
  constructor(private readonly collaborators: CollaboratorsService) {}

  @Get('order-options')
  @UseGuards(JwtAuthGuard, SubscriptionGuard, PermissionGuard)
  @RequiresAnyFeature('service_orders', 'history_orders')
  @RequiresAnyPermission('orders.view', 'orders.edit')
  @Header('Cache-Control', 'private, no-store')
  @ApiOkResponse({ type: CollaboratorResponseDto, isArray: true })
  orderOptions(@CurrentUser() user: AuthenticatedUser) {
    return this.collaborators.list(user);
  }

  @Get()
  @WorkshopAdministration()
  @Header('Cache-Control', 'private, no-store')
  @ApiOkResponse({ type: CollaboratorDirectoryDto, isArray: true })
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.collaborators.list(user, true);
  }

  @Post(':id/account')
  @UseGuards(PermissionGuard)
  @WorkshopAdministration()
  @RequiresPermissions('users.manage')
  @ApiCreatedResponse({ type: WorkerAccountDto })
  createAccount(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() input: CreateWorkerAccountDto,
  ) {
    return this.collaborators.account(user, id, input);
  }

  @Patch(':id/account')
  @UseGuards(PermissionGuard)
  @WorkshopAdministration()
  @RequiresPermissions('users.manage')
  @ApiOkResponse({ type: WorkerAccountDto })
  changeAccess(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() input: WorkerAccountStatusDto,
  ) {
    return this.collaborators.account(user, id, input);
  }

  @Patch(':id/account/password')
  @UseGuards(PermissionGuard)
  @WorkshopAdministration()
  @RequiresPermissions('users.manage')
  @SensitiveRateLimit()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  resetPassword(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() input: ResetPasswordDto,
  ) {
    return this.collaborators.resetPassword(user, id, input.password);
  }

  @Post()
  @WorkshopAdministration()
  @ApiCreatedResponse({ type: CollaboratorResponseDto })
  create(@CurrentUser() user: AuthenticatedUser, @Body() input: CreateCollaboratorDto) {
    return this.collaborators.create(user, input);
  }

  @Patch(':id')
  @WorkshopAdministration()
  @ApiOkResponse({ type: CollaboratorResponseDto })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() input: UpdateCollaboratorDto,
  ) {
    return this.collaborators.update(user, id, input);
  }
}
