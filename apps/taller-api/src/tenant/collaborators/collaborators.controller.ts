import { Body, Controller, Get, Header, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { JwtAuthGuard } from '../../auth/roles';
import { PermissionGuard, RequiresAnyPermission } from '../../permissions/permission.guard';
import { RequiresAnyFeature, SubscriptionGuard } from '../../subscriptions/subscription.guard';
import { WorkshopAdministration } from '../workshop-administration.decorator';
import { CollaboratorsService } from './collaborators.service';
import {
  CollaboratorResponseDto,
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
  @ApiOkResponse({ type: CollaboratorResponseDto, isArray: true })
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.collaborators.list(user);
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
