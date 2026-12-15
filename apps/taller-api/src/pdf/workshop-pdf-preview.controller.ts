import {
  Body,
  Controller,
  Header,
  HttpCode,
  Post,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiExtraModels,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
  ApiUnauthorizedResponse,
  getSchemaPath,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { MAX_LOGO_BYTES, normalizeLogo } from '../tenant/company-logo/logo-image';
import { WorkshopAdministration } from '../tenant/workshop-administration.decorator';
import { UpdateWorkshopInformationDto } from '../tenant/workshop-information/dto/workshop-information.dto';
import { PdfService } from './pdf.service';

@ApiTags('workshop-information')
@ApiBearerAuth()
@WorkshopAdministration()
@Controller('company/information')
export class WorkshopPdfPreviewController {
  constructor(private readonly pdf: PdfService) {}

  @Post('preview')
  @HttpCode(200)
  @Header('Cache-Control', 'private, no-store')
  @ApiConsumes('multipart/form-data')
  @ApiProduces('application/pdf')
  @ApiOperation({
    summary: 'Previsualizar el encabezado PDF con los datos del taller',
    description:
      'Los campos omitidos usan su valor guardado y los campos vacíos lo limpian en la muestra. ' +
      'Si se omite el archivo, se usa el logotipo actual cuando está disponible. La vista previa no guarda cambios.',
  })
  @ApiExtraModels(UpdateWorkshopInformationDto)
  @ApiBody({
    schema: {
      allOf: [
        { $ref: getSchemaPath(UpdateWorkshopInformationDto) },
        { type: 'object', properties: { logo: { type: 'string', format: 'binary' } } },
      ],
    },
  })
  @ApiOkResponse({ schema: { type: 'string', format: 'binary' } })
  @ApiUnauthorizedResponse({ description: 'Autenticación requerida' })
  @ApiForbiddenResponse({ description: 'Rol o suscripción insuficiente' })
  @UseInterceptors(
    FileInterceptor('logo', {
      limits: { files: 1, fields: 4, parts: 6, fieldSize: 2048, fileSize: MAX_LOGO_BYTES + 1 },
    }),
  )
  async preview(
    @CurrentUser() user: AuthenticatedUser,
    @Body() draft: UpdateWorkshopInformationDto,
    @UploadedFile() file?: { buffer: Buffer },
  ): Promise<StreamableFile> {
    const temporaryLogo = file ? await normalizeLogo(file.buffer) : undefined;
    const buffer = await this.pdf.generate(
      user,
      (layout) => {
        layout.section('Vista previa del encabezado');
        layout.text('Documento de muestra');
      },
      { draft, temporaryLogo },
    );
    return new StreamableFile(buffer, {
      type: 'application/pdf',
      disposition: 'inline; filename="vista-previa-taller.pdf"',
      length: buffer.length,
    });
  }
}
