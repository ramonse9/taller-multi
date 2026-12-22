import { WorkerOrdersService } from './orders/worker-orders.service';
import { WorkerOrdersController } from './orders/worker-orders.controller';
import { Global, Module } from '@nestjs/common';
import { TenantSessionService } from './tenant-session.service';
import { AuthModule } from '../auth/auth.module';
import { PlatformUsersModule } from '../platform-users/platform-users.module';
import { ClientsController } from './clients/clients.controller';
import { CollaboratorsController } from './collaborators/collaborators.controller';
import { CollaboratorsService } from './collaborators/collaborators.service';
import { ClientsService } from './clients/clients.service';
import { VehicleHistoryController, VehiclesController } from './vehicles/vehicles.controller';
import { VehiclesService } from './vehicles/vehicles.service';
import { ServiceHistoryService } from './orders/service-history.service';
import { ServiceHistoryController } from './orders/service-history.controller';
import { HistoryOrdersController } from './orders/history-orders.controller';
import { HistoryOrdersService } from './orders/history-orders.service';
import { OrdersController } from './orders/orders.controller';
import { OrderAssignmentService } from './orders/order-assignment.service';
import { OrdersService } from './orders/orders.service';
import { ConceptCatalogController } from './concept-catalog/concept-catalog.controller';
import { ConceptCatalogService } from './concept-catalog/concept-catalog.service';
import { InventoryController } from './inventory/inventory.controller';
import { InventoryService } from './inventory/inventory.service';
import { SuppliersController } from './suppliers/suppliers.controller';
import { SuppliersService } from './suppliers/suppliers.service';
import { PurchasesController } from './purchases/purchases.controller';
import { PurchasesService } from './purchases/purchases.service';
import { ExpensesController } from './expenses/expenses.controller';
import { ExpensesService } from './expenses/expenses.service';
import { ProfitabilityController } from './profitability/profitability.controller';
import { ProfitabilityService } from './profitability/profitability.service';
import { ProfitabilityWorkbookService } from './profitability/profitability-workbook.service';
import { DashboardController } from './dashboard/dashboard.controller';
import { DashboardService } from './dashboard/dashboard.service';
import {
  InvoiceSettingsController,
  PlatformInvoiceModeController,
} from './invoicing/invoice-settings.controller';
import { InvoiceSettingsService } from './invoicing/invoice-settings.service';
import { SimulatedInvoicesController } from './invoicing/simulated-invoices.controller';
import { SimulatedInvoicesService } from './invoicing/simulated-invoices.service';
import { BillingReconciliationService } from './invoicing/billing-reconciliation.service';
import { BillingReconciliationQueryService } from './invoicing/billing-reconciliation-query.service';
import { CompanyLogoController } from './company-logo/company-logo.controller';
import { CompanyLogoService } from './company-logo/company-logo.service';
import { CloudinaryLogoService } from './company-logo/cloudinary-logo.service';
import { LogoCleanupService } from './company-logo/logo-cleanup.service';
import { WorkshopInformationController } from './workshop-information/workshop-information.controller';
import { WorkshopInformationService } from './workshop-information/workshop-information.service';
import { OrderRemindersController } from './order-reminders/order-reminders.controller';
import { OrderRemindersService } from './order-reminders/order-reminders.service';

@Global()
@Module({
  imports: [AuthModule, PlatformUsersModule],
  controllers: [
    CompanyLogoController,
    WorkshopInformationController,
    CollaboratorsController,
    ClientsController,
    VehiclesController,
    VehicleHistoryController,
    WorkerOrdersController,
    OrdersController,
    HistoryOrdersController,
    OrderRemindersController,
    ServiceHistoryController,
    ConceptCatalogController,
    InventoryController,
    SuppliersController,
    PurchasesController,
    ExpensesController,
    ProfitabilityController,
    DashboardController,
    InvoiceSettingsController,
    PlatformInvoiceModeController,
    SimulatedInvoicesController,
  ],
  providers: [
    CloudinaryLogoService,
    CompanyLogoService,
    WorkshopInformationService,
    CollaboratorsService,
    LogoCleanupService,
    TenantSessionService,
    ClientsService,
    VehiclesService,
    WorkerOrdersService,
    OrdersService,
    OrderAssignmentService,
    HistoryOrdersService,
    OrderRemindersService,
    ServiceHistoryService,
    ConceptCatalogService,
    InventoryService,
    SuppliersService,
    PurchasesService,
    ExpensesService,
    ProfitabilityService,
    ProfitabilityWorkbookService,
    DashboardService,
    InvoiceSettingsService,
    SimulatedInvoicesService,
    BillingReconciliationService,
    BillingReconciliationQueryService,
  ],
  exports: [CompanyLogoService, TenantSessionService, BillingReconciliationService, BillingReconciliationQueryService],
})
export class TenantModule {}
