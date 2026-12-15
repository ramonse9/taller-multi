import { Body, Controller, Get, Header, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { WorkshopAdministration } from '../workshop-administration.decorator';
import {
  UpdateWorkshopInformationDto,
  WorkshopInformationResponseDto,
} from './dto/workshop-information.dto';
import { WorkshopInformationService } from './workshop-information.service';

@ApiTags('workshop-information')
@ApiBearerAuth()
@WorkshopAdministration()
@Controller('company/information')
export class WorkshopInformationController {
  constructor(private readonly information: WorkshopInformationService) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'Consultar la información del taller de la sesión' })
  @ApiOkResponse({ type: WorkshopInformationResponseDto })
  get(@CurrentUser() user: AuthenticatedUser): Promise<WorkshopInformationResponseDto> {
    return this.information.get(user);
  }

  @Patch()
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({
    summary: 'Actualizar la información del taller de la sesión',
    description:
      'Los campos omitidos se conservan. Envía null o un texto vacío para limpiar un campo.',
  })
  @ApiOkResponse({ type: WorkshopInformationResponseDto })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: UpdateWorkshopInformationDto,
  ): Promise<WorkshopInformationResponseDto> {
    return this.information.update(user, input);
  }
}
