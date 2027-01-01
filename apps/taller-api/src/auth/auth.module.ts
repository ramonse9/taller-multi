import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Company } from '../companies/entities/company.entity';
import { PlatformUser } from '../platform-users/entities/platform-user.entity';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';
import { JwtAuthGuard, RolesGuard } from './roles';
import { AllowedOriginGuard } from './allowed-origin.guard';
import { PhoneDeviceService } from './phone-device.service';
import { WorkerLocationService } from './worker-location.service';
import { WorkerLocationGuard } from './worker-location.guard';

@Module({
  imports: [
    PassportModule,
    JwtModule.register({}),
    TypeOrmModule.forFeature([PlatformUser, Company]),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    JwtAuthGuard,
    RolesGuard,
    AllowedOriginGuard,
    PhoneDeviceService,
    WorkerLocationService,
    WorkerLocationGuard,
  ],
  exports: [
    JwtModule,
    JwtAuthGuard,
    RolesGuard,
    PhoneDeviceService,
    WorkerLocationService,
    WorkerLocationGuard,
  ],
})
export class AuthModule {}
