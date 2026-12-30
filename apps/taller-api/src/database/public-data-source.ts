import { HistoryOrderTracking1700000053000 } from './migrations/public/1700000053000-history-order-tracking';
import { HistoryTrackingSettings1700000052000 } from './migrations/public/1700000052000-history-tracking-settings';
import { VehicleSerialLength1700000051000 } from './migrations/public/1700000051000-vehicle-serial-length';
import 'dotenv/config';
import { DataSource } from 'typeorm';
import { PUBLIC_ENTITIES } from './database-options';
import { PublicBaseline1700000000000 } from './migrations/public/1700000000000-public-baseline';
import { GeneratedSchemasAndTemporaryPasswords1700000001000 } from './migrations/public/1700000001000-generated-schemas-and-temporary-passwords';
import { TenantLoginIdentities1700000002000 } from './migrations/public/1700000002000-tenant-identities-and-sessions';
import { AuthSessions1700000003000 } from './migrations/public/1700000003000-auth-sessions';
import { MobilePasswordRecovery1700000004000 } from './migrations/public/1700000004000-mobile-password-recovery';
import { VehicleCatalogAudit1700000005000 } from './migrations/public/1700000005000-vehicle-catalog-audit';
import { TenantVehicleProfile1700000006000 } from './migrations/public/1700000006000-tenant-vehicle-profile';
import { UnifiedCustomers1700000007000 } from './migrations/public/1700000007000-unified-customers';
import { SubscriptionPlans1700000008000 } from './migrations/public/1700000008000-subscription-plans';
import { BasicServiceOrders1700000009000 } from './migrations/public/1700000009000-basic-service-orders';
import { SimplifiedOrderStatuses1700000010000 } from './migrations/public/1700000010000-simplified-order-statuses';
import { ConceptCatalog1700000011000 } from './migrations/public/1700000011000-concept-catalog';
import { Inventory1700000012000 } from './migrations/public/1700000012000-inventory';
import { OrderCatalogIntegration1700000013000 } from './migrations/public/1700000013000-order-catalog-integration';
import { RemoveHourUnit1700000014000 } from './migrations/public/1700000014000-remove-hour-unit';
import { InventoryCostLots1700000015000 } from './migrations/public/1700000015000-inventory-cost-lots';
import { InventoryMovementReversals1700000016000 } from './migrations/public/1700000016000-inventory-movement-reversals';
import { SupplierCatalog1700000017000 } from './migrations/public/1700000017000-supplier-catalog';
import { PurchaseModel1700000018000 } from './migrations/public/1700000018000-purchase-model';
import { PurchaseInventoryTraceability1700000019000 } from './migrations/public/1700000019000-purchase-inventory-traceability';
import { PurchaseStatusHistory1700000020000 } from './migrations/public/1700000020000-purchase-status-history';
import { ExpenseModel1700000021000 } from './migrations/public/1700000021000-expense-model';
import { TenantAdminRole1700000022000 } from './migrations/public/1700000022000-tenant-admin-role';
import { UserPermissions1700000023000 } from './migrations/public/1700000023000-user-permissions';
import { SensitiveActionPermissions1700000024000 } from './migrations/public/1700000024000-sensitive-action-permissions';
import { OrderItemKind1700000025000 } from './migrations/public/1700000025000-order-item-kind';
import { OptionalOrderItemCosts1700000026000 } from './migrations/public/1700000026000-optional-order-item-costs';
import { AdministrativePasswordResets1700000027000 } from './migrations/public/1700000027000-administrative-password-resets';
import { RetireMobilePasswordRecovery1700000028000 } from './migrations/public/1700000028000-retire-mobile-password-recovery';
import { OrderItemBillingBehavior1700000029000 } from './migrations/public/1700000029000-order-item-billing-behavior';
import { OrderExternalFolio1700000030000 } from './migrations/public/1700000030000-order-external-folio';
import { OrderPaymentDate1700000031000 } from './migrations/public/1700000031000-order-payment-date';
import { ConfirmedExpenseEditing1700000032000 } from './migrations/public/1700000032000-confirmed-expense-editing';
import { ServiceCostProfitability1700000033000 } from './migrations/public/1700000033000-service-cost-profitability';
import { RefreshTokenSessions1700000034000 } from './migrations/public/1700000034000-refresh-token-sessions';
import { PlatformAdminSecurityEvents1700000035000 } from './migrations/public/1700000035000-platform-admin-security-events';
import { RemoveSubscriptionTrials1700000036000 } from './migrations/public/1700000036000-remove-subscription-trials';
import { PlatformCompanyUserEvents1700000037000 } from './migrations/public/1700000037000-platform-company-user-events';
import { CustomerFiscalProfile1700000038000 } from './migrations/public/1700000038000-customer-fiscal-profile';
import { CfdiUseCatalog1700000039000 } from './migrations/public/1700000039000-cfdi-use-catalog';
import { CustomerRfcValidation1700000040000 } from './migrations/public/1700000040000-customer-rfc-validation';
import { PlatformCompanyUserLifecycle1700000041000 } from './migrations/public/1700000041000-platform-company-user-lifecycle';
import { SimulatedInvoicingSettings1700000042000 } from './migrations/public/1700000042000-simulated-invoicing-settings';
import { RenameBasicPlanToEssential1700000043000 } from './migrations/public/1700000043000-rename-basic-plan-to-essential';
import { DefinitiveSubscriptionPlanMatrix1700000044000 } from './migrations/public/1700000044000-definitive-subscription-plan-matrix';
import { SimulatedInvoiceDocuments1700000045000 } from './migrations/public/1700000045000-simulated-invoice-documents';
import { SimulatedInvoiceTransitions1700000046000 } from './migrations/public/1700000046000-simulated-invoice-transitions';
import { AccountingPermissionTemplate1700000047000 } from './migrations/public/1700000047000-accounting-permission-template';
import { HistoryPlan1700000048000 } from './migrations/public/1700000048000-history-plan';
import { HistoryOrders1700000049000 } from './migrations/public/1700000049000-history-orders';
import { OrderMileage1700000050000 } from './migrations/public/1700000050000-order-mileage';
import { CompanyLogo1700000054000 } from './migrations/public/1700000054000-company-logo';
import { CompanyLogoCleanup1700000055000 } from './migrations/public/1700000055000-company-logo-cleanup';
import { OrderReminders1700000056000 } from './migrations/public/1700000056000-order-reminders';
import { WorkshopInformation1700000057000 } from './migrations/public/1700000057000-workshop-information';
import { WorkshopLogoSize1700000058000 } from './migrations/public/1700000058000-workshop-logo-size';
import { OrderAssignmentSettings1700000059000 } from './migrations/public/1700000059000-order-assignment-settings';
import { CollaboratorRegistry1700000060000 } from './migrations/public/1700000060000-collaborator-registry';
import { OrderAssignee1700000061000 } from './migrations/public/1700000061000-order-assignee';
import { WorkerAccounts1700000062000 } from './migrations/public/1700000062000-worker-accounts';
import { OrderSupplyRequests1700000063000 } from './migrations/public/1700000063000-order-supply-requests';
import { OrderObservations1700000064000 } from './migrations/public/1700000064000-order-observations';
import { WorkerLocationSettings1700000065000 } from './migrations/public/1700000065000-worker-location-settings';
import { OrderWorkOverride1700000066000 } from './migrations/public/1700000066000-order-work-override';

export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: true } : false,
  entities: PUBLIC_ENTITIES,
  migrations: [
    PublicBaseline1700000000000,
    GeneratedSchemasAndTemporaryPasswords1700000001000,
    TenantLoginIdentities1700000002000,
    AuthSessions1700000003000,
    MobilePasswordRecovery1700000004000,
    VehicleCatalogAudit1700000005000,
    TenantVehicleProfile1700000006000,
    UnifiedCustomers1700000007000,
    SubscriptionPlans1700000008000,
    BasicServiceOrders1700000009000,
    SimplifiedOrderStatuses1700000010000,
    ConceptCatalog1700000011000,
    Inventory1700000012000,
    OrderCatalogIntegration1700000013000,
    RemoveHourUnit1700000014000,
    InventoryCostLots1700000015000,
    InventoryMovementReversals1700000016000,
    SupplierCatalog1700000017000,
    PurchaseModel1700000018000,
    PurchaseInventoryTraceability1700000019000,
    PurchaseStatusHistory1700000020000,
    ExpenseModel1700000021000,
    TenantAdminRole1700000022000,
    UserPermissions1700000023000,
    SensitiveActionPermissions1700000024000,
    OrderItemKind1700000025000,
    OptionalOrderItemCosts1700000026000,
    AdministrativePasswordResets1700000027000,
    RetireMobilePasswordRecovery1700000028000,
    OrderItemBillingBehavior1700000029000,
    OrderExternalFolio1700000030000,
    OrderPaymentDate1700000031000,
    ConfirmedExpenseEditing1700000032000,
    ServiceCostProfitability1700000033000,
    RefreshTokenSessions1700000034000,
    PlatformAdminSecurityEvents1700000035000,
    RemoveSubscriptionTrials1700000036000,
    PlatformCompanyUserEvents1700000037000,
    CustomerFiscalProfile1700000038000,
    CfdiUseCatalog1700000039000,
    CustomerRfcValidation1700000040000,
    PlatformCompanyUserLifecycle1700000041000,
    SimulatedInvoicingSettings1700000042000,
    RenameBasicPlanToEssential1700000043000,
    DefinitiveSubscriptionPlanMatrix1700000044000,
    SimulatedInvoiceDocuments1700000045000,
    SimulatedInvoiceTransitions1700000046000,
    AccountingPermissionTemplate1700000047000,
    HistoryPlan1700000048000,
    HistoryOrders1700000049000,
    OrderMileage1700000050000,
    VehicleSerialLength1700000051000,
    HistoryTrackingSettings1700000052000,
    HistoryOrderTracking1700000053000,
    CompanyLogo1700000054000,
    CompanyLogoCleanup1700000055000,
    OrderReminders1700000056000,
    WorkshopInformation1700000057000,
    WorkshopLogoSize1700000058000,
    OrderAssignmentSettings1700000059000,
    CollaboratorRegistry1700000060000,
    OrderAssignee1700000061000,
    WorkerAccounts1700000062000,
    OrderSupplyRequests1700000063000,
    OrderObservations1700000064000,
    WorkerLocationSettings1700000065000,
    OrderWorkOverride1700000066000,
  ],
  migrationsTableName: 'public_schema_migrations',
  synchronize: false,
});
