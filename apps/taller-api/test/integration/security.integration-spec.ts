import { workshopClock } from '../../src/tenant/workshop-clock';
import type {
  AdminOrderObservationDto,
  OrderObservationDto,
} from '../../src/tenant/orders/dto/order-observation.dto';
import { AuthenticatedUser } from '../../src/common/types/authenticated-user';
import { CompanyLogoService } from '../../src/tenant/company-logo/company-logo.service';
import { TenantSessionService } from '../../src/tenant/tenant-session.service';
import { SubscriptionsService } from '../../src/subscriptions/subscriptions.service';
import { PermissionsService } from '../../src/permissions/permissions.service';
import { OrderPdfPolicyService } from '../../src/pdf/order-pdf-policy.service';
import { OrderPdfDataService } from '../../src/pdf/order-pdf-data.service';
import { VehicleHistoryPdfDataService } from '../../src/pdf/vehicle-history-pdf-data.service';
import { VehicleHistoryCustomersDto } from '../../src/pdf/vehicle-history-pdf-data';
import { pdfText } from '../helpers/pdf-text';
import { CompanyLogo1700000054000 } from '../../src/database/migrations/public/1700000054000-company-logo';
import { CompanyLogoCleanup1700000055000 } from '../../src/database/migrations/public/1700000055000-company-logo-cleanup';
import { OrderReminders1700000056000 } from '../../src/database/migrations/public/1700000056000-order-reminders';
import { WorkshopInformation1700000057000 } from '../../src/database/migrations/public/1700000057000-workshop-information';
import { WorkshopLogoSize1700000058000 } from '../../src/database/migrations/public/1700000058000-workshop-logo-size';
import { OrderAssignmentSettings1700000059000 } from '../../src/database/migrations/public/1700000059000-order-assignment-settings';
import { CollaboratorRegistry1700000060000 } from '../../src/database/migrations/public/1700000060000-collaborator-registry';
import { OrderAssignee1700000061000 } from '../../src/database/migrations/public/1700000061000-order-assignee';
import { WorkerAccounts1700000062000 } from '../../src/database/migrations/public/1700000062000-worker-accounts';
import { OrderSupplyRequests1700000063000 } from '../../src/database/migrations/public/1700000063000-order-supply-requests';
import { OrderObservations1700000064000 } from '../../src/database/migrations/public/1700000064000-order-observations';
import { WorkerLocationSettings1700000065000 } from '../../src/database/migrations/public/1700000065000-worker-location-settings';
import { OrderWorkOverride1700000066000 } from '../../src/database/migrations/public/1700000066000-order-work-override';
import type { OrderReminderNotificationsDto } from '../../src/tenant/order-reminders/dto/order-reminder-notifications.dto';
import { CloudinaryLogoService } from '../../src/tenant/company-logo/cloudinary-logo.service';
import { LogoCleanupService } from '../../src/tenant/company-logo/logo-cleanup.service';
import { HistoryOrderTracking1700000053000 } from '../../src/database/migrations/public/1700000053000-history-order-tracking';
import { HistoryTrackingSettings1700000052000 } from '../../src/database/migrations/public/1700000052000-history-tracking-settings';
import { VehicleSerialLength1700000051000 } from '../../src/database/migrations/public/1700000051000-vehicle-serial-length';
import 'reflect-metadata';
import { BadGatewayException, INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as argon2 from 'argon2';
import { Workbook } from 'exceljs';
import { get as httpGet } from 'node:http';
import { AddressInfo } from 'node:net';
import { DataSource } from 'typeorm';
import { ExpensesService } from '../../src/tenant/expenses/expenses.service';
import { OrdersService } from '../../src/tenant/orders/orders.service';
import { WorkerOrderPageDto } from '../../src/tenant/orders/dto/worker-order.dto';
import { AppModule } from '../../src/app.module';
import { HttpExceptionFilter } from '../../src/common/filters/http-exception.filter';
import { PUBLIC_ENTITIES } from '../../src/database/database-options';
import { PublicBaseline1700000000000 } from '../../src/database/migrations/public/1700000000000-public-baseline';
import { GeneratedSchemasAndTemporaryPasswords1700000001000 } from '../../src/database/migrations/public/1700000001000-generated-schemas-and-temporary-passwords';
import { TenantLoginIdentities1700000002000 } from '../../src/database/migrations/public/1700000002000-tenant-identities-and-sessions';
import { AuthSessions1700000003000 } from '../../src/database/migrations/public/1700000003000-auth-sessions';
import { MobilePasswordRecovery1700000004000 } from '../../src/database/migrations/public/1700000004000-mobile-password-recovery';
import { VehicleCatalogAudit1700000005000 } from '../../src/database/migrations/public/1700000005000-vehicle-catalog-audit';
import { TenantVehicleProfile1700000006000 } from '../../src/database/migrations/public/1700000006000-tenant-vehicle-profile';
import { UnifiedCustomers1700000007000 } from '../../src/database/migrations/public/1700000007000-unified-customers';
import { SubscriptionPlans1700000008000 } from '../../src/database/migrations/public/1700000008000-subscription-plans';
import { BasicServiceOrders1700000009000 } from '../../src/database/migrations/public/1700000009000-basic-service-orders';
import { SimplifiedOrderStatuses1700000010000 } from '../../src/database/migrations/public/1700000010000-simplified-order-statuses';
import { ConceptCatalog1700000011000 } from '../../src/database/migrations/public/1700000011000-concept-catalog';
import { Inventory1700000012000 } from '../../src/database/migrations/public/1700000012000-inventory';
import { OrderCatalogIntegration1700000013000 } from '../../src/database/migrations/public/1700000013000-order-catalog-integration';
import { RemoveHourUnit1700000014000 } from '../../src/database/migrations/public/1700000014000-remove-hour-unit';
import { InventoryCostLots1700000015000 } from '../../src/database/migrations/public/1700000015000-inventory-cost-lots';
import { InventoryMovementReversals1700000016000 } from '../../src/database/migrations/public/1700000016000-inventory-movement-reversals';
import { SupplierCatalog1700000017000 } from '../../src/database/migrations/public/1700000017000-supplier-catalog';
import { PurchaseModel1700000018000 } from '../../src/database/migrations/public/1700000018000-purchase-model';
import { PurchaseInventoryTraceability1700000019000 } from '../../src/database/migrations/public/1700000019000-purchase-inventory-traceability';
import { PurchaseStatusHistory1700000020000 } from '../../src/database/migrations/public/1700000020000-purchase-status-history';
import { ExpenseModel1700000021000 } from '../../src/database/migrations/public/1700000021000-expense-model';
import { TenantAdminRole1700000022000 } from '../../src/database/migrations/public/1700000022000-tenant-admin-role';
import { UserPermissions1700000023000 } from '../../src/database/migrations/public/1700000023000-user-permissions';
import { SensitiveActionPermissions1700000024000 } from '../../src/database/migrations/public/1700000024000-sensitive-action-permissions';
import { AdministrativePasswordResets1700000027000 } from '../../src/database/migrations/public/1700000027000-administrative-password-resets';
import { RetireMobilePasswordRecovery1700000028000 } from '../../src/database/migrations/public/1700000028000-retire-mobile-password-recovery';
import { OrderItemBillingBehavior1700000029000 } from '../../src/database/migrations/public/1700000029000-order-item-billing-behavior';
import { RefreshTokenSessions1700000034000 } from '../../src/database/migrations/public/1700000034000-refresh-token-sessions';
import { PlatformAdminSecurityEvents1700000035000 } from '../../src/database/migrations/public/1700000035000-platform-admin-security-events';
import { RemoveSubscriptionTrials1700000036000 } from '../../src/database/migrations/public/1700000036000-remove-subscription-trials';
import { PlatformCompanyUserEvents1700000037000 } from '../../src/database/migrations/public/1700000037000-platform-company-user-events';
import { CustomerFiscalProfile1700000038000 } from '../../src/database/migrations/public/1700000038000-customer-fiscal-profile';
import { CfdiUseCatalog1700000039000 } from '../../src/database/migrations/public/1700000039000-cfdi-use-catalog';
import { CustomerRfcValidation1700000040000 } from '../../src/database/migrations/public/1700000040000-customer-rfc-validation';
import { PlatformCompanyUserLifecycle1700000041000 } from '../../src/database/migrations/public/1700000041000-platform-company-user-lifecycle';
import { SimulatedInvoicingSettings1700000042000 } from '../../src/database/migrations/public/1700000042000-simulated-invoicing-settings';
import { RenameBasicPlanToEssential1700000043000 } from '../../src/database/migrations/public/1700000043000-rename-basic-plan-to-essential';
import { DefinitiveSubscriptionPlanMatrix1700000044000 } from '../../src/database/migrations/public/1700000044000-definitive-subscription-plan-matrix';
import { SimulatedInvoiceDocuments1700000045000 } from '../../src/database/migrations/public/1700000045000-simulated-invoice-documents';
import { SimulatedInvoiceTransitions1700000046000 } from '../../src/database/migrations/public/1700000046000-simulated-invoice-transitions';
import { AccountingPermissionTemplate1700000047000 } from '../../src/database/migrations/public/1700000047000-accounting-permission-template';
import type {
  HistoryOrderDetailDto,
  PaginatedHistoryOrdersDto,
  VehicleServiceHistoryDto,
} from '../../src/tenant/orders/dto/history-order.dto';
import type { SubscriptionPlanCode } from '../../src/subscriptions/subscription.types';
import type { CollaboratorResponseDto } from '../../src/tenant/collaborators/dto/collaborator.dto';
import type { SubscriptionPlanResponseDto } from '../../src/subscriptions/dto/subscription.dto';
import { HistoryPlan1700000048000 } from '../../src/database/migrations/public/1700000048000-history-plan';
import { TENANT_BASE_VERSION } from '../../src/database/tenant/tenant-migrator';
import { HistoryOrders1700000049000 } from '../../src/database/migrations/public/1700000049000-history-orders';
import { OrderMileage1700000050000 } from '../../src/database/migrations/public/1700000050000-order-mileage';
import { quoteIdentifier } from '../../src/database/schema-name';
import { seedPublicCatalogs } from '../../src/database/seeds/public-catalogs.seed';
import { changePlatformAdminPassword } from '../../src/platform-users/change-platform-admin-password';

const PLATFORM_EMAIL = 'platform.integration@test.local';
const PLATFORM_PASSWORD = 'PlatformIntegration-2026!';
const TENANT_PASSWORD = 'Temp26a';
// Two reads of an otherwise unchanged order can straddle a minute boundary.
const workshopTime: unknown = expect.stringMatching(/^([01]\d|2[0-3]):[0-5]\d$/);
const USER_PASSWORD = 'User26a';
const PERMANENT_PASSWORD = 'Clave27b';

interface LoginResponse {
  accessToken: string;
  user: {
    id: string;
    email: string | null;
    username: string | null;
    loginName: string;
    role: string;
    companyId: string | null;
    companyName: string | null;
    mustChangePassword: boolean;
    permissions: string[];
    subscription: {
      planCode: SubscriptionPlanCode;
      status: 'active' | 'past_due' | 'suspended' | 'canceled';
      usable: boolean;
      readOnlyFeatures: string[];
    } | null;
  };
}

interface ProvisionedTenant extends LoginResponse {
  company: CompanyResponse;
}

interface CompanyResponse {
  id: string;
  name: string;
  schemaName: string;
  loginCode: string;
  admin: { id: string; email: string | null; loginName: string };
}

interface UserResponse {
  id: string;
  email: string | null;
  username: string;
  loginName: string;
  role: string;
  phone: string | null;
  companyId: string;
  isActive: boolean;
  mustChangePassword: boolean;
}

interface PaginatedUsersResponse {
  totalItems: number;
  items: UserResponse[];
}

interface PermissionTemplateResponse {
  code: string;
  permissionCodes: string[];
}

interface UserPermissionProfileResponse {
  userId: string;
  role: string;
  templateCode: string | null;
  isCustomized: boolean;
  automatic: boolean;
  permissionCodes: string[];
}

interface ClientResponse {
  id: string;
  type: 'person' | 'company';
  displayName: string;
  legalName: string | null;
  contactName: string | null;
  taxId: string | null;
  fiscalName: string | null;
  fiscalPostalCode: string | null;
  fiscalRegimeCode: string | null;
  preferredCfdiUseCode: string | null;
  fiscalReadiness: {
    isFiscalProfileComplete: boolean;
    isReadyToInvoice: boolean;
    missingFields: Array<{ code: string; field: string; message: string }>;
    validationIssues: Array<{ code: string; field: string; message: string }>;
  };
  createdByUserId: string;
  updatedByUserId: string;
}

interface PaginatedClients {
  totalItems: number;
  items: ClientResponse[];
}

interface FiscalRegimeResponse {
  code: string;
  name: string;
  supportsPerson: boolean;
  supportsCompany: boolean;
}

interface CfdiUseResponse {
  code: string;
  description: string;
  supportsPerson: boolean;
  supportsCompany: boolean;
  validFrom: string;
  validTo: string | null;
  isActive: boolean;
}

interface HttpResult<T> {
  status: number;
  body: T;
  setCookie: string | null;
}

interface InvoiceSettingsResponse {
  mode: 'disabled' | 'simulation';
  issuerType: 'person' | 'company' | null;
  fiscalName: string | null;
  taxId: string | null;
  fiscalRegimeCode: string | null;
  fiscalPostalCode: string | null;
  defaultSeries: string;
  nextInternalFolio: number;
  pricesIncludeTax: boolean | null;
  currencyCode: 'MXN';
  isActive: boolean;
  readiness: {
    isIssuerProfileComplete: boolean;
    missingFields: Array<{ code: string; field: string; message: string }>;
    validationIssues: Array<{ code: string; field: string; message: string }>;
  };
}

interface PlatformInvoiceModeResponse {
  companyId: string;
  mode: 'disabled' | 'simulation';
  isActive: boolean;
  isIssuerProfileComplete: boolean;
}

interface SubscriptionSummaryResponse {
  companyId: string;
  planCode: SubscriptionPlanCode;
  planName: string;
  status: string;
  usable: boolean;
  features: string[];
  readOnlyFeatures: string[];
}

interface SimulatedInvoiceResponse {
  id: string;
  orderId: string;
  orderFolio: string;
  status: 'draft' | 'issued' | 'cancelled' | 'discarded';
  series: string | null;
  folio: number | null;
  documentLabel: string;
  collectionStatus: 'pending' | 'paid';
  orderPaidAt: string | null;
  cfdiUseCode: string;
  paymentFormCode: string;
  paymentMethodCode: string;
  subtotal: string;
  transferredTax: string;
  total: string;
  items: Array<{
    orderItemId: string | null;
    taxObjectCode: string;
    taxCode: string | null;
    factorTypeCode: string | null;
    taxRate: string | null;
    baseAmount: string;
    taxAmount: string;
    total: string;
  }>;
  events: Array<{ eventType: string }>;
}

interface InvoiceReconciliationResponse {
  pendingToInvoiceCount: number;
  pendingToInvoiceOperationalAmount: string;
  activeDraftCount: number;
  activeDraftOperationalAmount: string;
  issuedSimulationCount: number;
  issuedSimulationSubtotal: string;
  issuedSimulationTax: string;
  issuedSimulationTotal: string;
  cancelledSimulationCount: number;
  cancelledSimulatedTotal: string;
  ppdPendingCollectionCount: number;
  ppdPendingCollectionOperationalAmount: string;
}

interface ProfitabilityBillingReconciliationResponse {
  completedOrderCount: number;
  generatedOperationalAmount: string;
  issuedOrderCount: number;
  issuedOrderOperationalAmount: string;
  pendingToInvoiceCount: number;
  pendingToInvoiceOperationalAmount: string;
  collectedOperationalAmount: string;
  pendingCollectionOperationalAmount: string;
  issuedSimulationSubtotal: string;
  issuedSimulationTax: string;
  issuedSimulationTotal: string;
}

interface BinaryHttpResult {
  status: number;
  body: Buffer;
  contentType: string | null;
  contentDisposition: string | null;
  cacheControl: string | null;
}

interface PoolStats {
  totalCount: number;
  idleCount: number;
  waitingCount: number;
}

interface VehicleBrandResponse {
  id: string;
  name: string;
  isActive: boolean;
  createdByUserId: string | null;
}

interface VehicleModelResponse extends VehicleBrandResponse {
  brandId: string;
  brandName: string;
}

interface PaginatedCatalog<T> {
  totalItems: number;
  items: T[];
}

interface MeasurementUnitResponse {
  id: string;
  name: string;
  symbol: string;
  satCode: string | null;
  allowsDecimals: boolean;
  isActive: boolean;
}

interface ConceptResponse {
  id: string;
  kind: 'product' | 'service';
  sku: string | null;
  name: string;
  description: string | null;
  unit: MeasurementUnitResponse;
  cost: string | null;
  lastCost: string | null;
  averageCost: string | null;
  price: string;
  tracksInventory: boolean;
  stock: string;
  minimumStock: string;
  isLowStock: boolean;
  satProductServiceCode: string | null;
  isActive: boolean;
}

interface InventoryMovementResponse {
  id: string;
  productId: string;
  productName: string;
  type: 'entry' | 'exit' | 'adjustment';
  quantity: string;
  previousStock: string;
  resultingStock: string;
  unitCost: string | null;
  reason: string;
  createdByUserId: string;
  createdByName: string;
  createdAt: string;
}

interface InventoryProductResponse {
  id: string;
  stock: string;
  minimumStock: string;
  lastCost: string | null;
  averageCost: string | null;
  isLowStock: boolean;
}

interface SupplierResponse {
  id: string;
  commercialName: string;
  legalName: string | null;
  taxId: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
  isActive: boolean;
  isDefault: boolean;
}

interface PurchaseResponse {
  id: string;
  folio: string;
  status: 'draft' | 'confirmed' | 'cancelled';
  supplier: { id: string; commercialName: string; isDefault: boolean };
  reference: string | null;
  notes: string | null;
  total: string;
  itemCount: number;
  confirmedAt: string | null;
  cancelledAt: string | null;
  statusHistory: Array<{
    previousStatus: 'draft' | 'confirmed' | 'cancelled' | null;
    newStatus: 'draft' | 'confirmed' | 'cancelled';
    changedByUserId: string;
  }>;
  items: Array<{
    productId: string;
    inventoryMovementId: string | null;
    inventoryLotId: string | null;
    productName: string;
    quantity: string;
    unitCost: string;
    amount: string;
  }>;
}

interface ExpenseCategoryResponse {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  isSystem: boolean;
}

interface ExpenseResponse {
  id: string;
  category: ExpenseCategoryResponse;
  supplier: { id: string; commercialName: string; isDefault: boolean };
  status: 'draft' | 'confirmed' | 'cancelled';
  recurrenceType: 'one_time' | 'recurring';
  occurredOn: string;
  description: string;
  reference: string | null;
  amount: string;
  notes: string | null;
  receiptFileKey: string | null;
  confirmedAt: string | null;
  cancelledAt: string | null;
  statusHistory: Array<{
    previousStatus: 'draft' | 'confirmed' | 'cancelled' | null;
    newStatus: 'draft' | 'confirmed' | 'cancelled';
    changedByUserId: string;
  }>;
  changeHistory: Array<{
    changedFields: string[];
    previousValues: Record<string, string | null>;
    newValues: Record<string, string | null>;
    changedByUserId: string;
  }>;
}

interface ExpenseMonthlySummaryResponse {
  month: string;
  previousMonth: string;
  confirmedCount: number;
  confirmedAmount: string;
  previousConfirmedCount: number;
  previousConfirmedAmount: string;
  changeAmount: string;
  changePercent: string | null;
  direction: 'increase' | 'decrease' | 'same';
  draftCount: number;
  draftAmount: string;
  byCategory: Array<{ category: ExpenseCategoryResponse; count: number; amount: string }>;
  recentExpenses: ExpenseResponse[];
}

interface ProfitabilityReportResponse {
  occurredFrom: string;
  occurredTo: string;
  totals: {
    completedOrderCount: number;
    incompleteOrderCount: number;
    missingPriceOrderCount: number;
    missingCostOrderCount: number;
    paidCompletedOrderCount: number;
    unpaidCompletedOrderCount: number;
    receivableOrderCount: number;
    income: string;
    collectedIncome: string;
    outstandingIncome: string;
    receivableAmount: string;
    directCost: string;
    fifoProductCost: string;
    grossProfit: string;
    collectedGrossProfit: string;
    operatingExpenses: string;
    netProfit: string;
    collectedNetResult: string;
    grossMarginPercent: string | null;
    netMarginPercent: string | null;
    isComplete: boolean;
  };
  byDay: Array<{
    period: string;
    income: string;
    collectedIncome: string;
    outstandingIncome: string;
    operatingExpenses: string;
    netProfit: string;
    collectedNetResult: string;
  }>;
  byMonth: Array<{
    period: string;
    income: string;
    collectedIncome: string;
    outstandingIncome: string;
    operatingExpenses: string;
    netProfit: string;
    collectedNetResult: string;
  }>;
  byCustomer: Array<{
    customerId: string;
    customerName: string;
    completedOrderCount: number;
    income: string;
    collectedIncome: string;
    outstandingIncome: string;
    directCost: string;
    grossProfit: string;
  }>;
  byServiceType: Array<{
    type: 'service' | 'product';
    name: string;
    itemCount: number;
    income: string;
    directCost: string;
    grossProfit: string;
  }>;
  orders: Array<{
    id: string;
    folio: string;
    isPaid: boolean;
    fifoProductCost: string;
    grossProfit: string | null;
    hasMissingPrice: boolean;
    hasUnknownProductCost: boolean;
    isComplete: boolean;
  }>;
}

interface ProfitabilityAnalyticsResponse {
  months: 6 | 12;
  occurredFrom: string;
  occurredTo: string;
  summary: {
    period: string;
    generatedIncome: string;
    generatedDirectCost: string;
    generatedGrossProfit: string;
    operatingExpenses: string;
    generatedNetProfit: string;
    collectedIncome: string;
    collectedDirectCost: string;
    collectedGrossProfit: string;
    collectedNetResult: string;
    isComplete: boolean;
  };
  series: Array<{ period: string; generatedIncome: string; collectedIncome: string }>;
  collection: {
    paidOrderCount: number;
    paidAmount: string;
    pendingOrderCount: number;
    pendingAmount: string;
  };
  expensesByCategory: Array<{
    categoryCode: string;
    expenseCount: number;
    amount: string;
    percentage: string | null;
  }>;
}

interface MonthlyProfitabilityReportResponse {
  period: string;
  label: string;
  startsOn: string;
  endsOn: string;
  timezoneCode: string;
  summary: {
    completedOrderCount: number;
    paidOrderCount: number;
    pendingOrderCount: number;
    incompleteCostOrderCount: number;
    generatedIncome: string;
    collectedIncome: string;
    outstandingIncome: string;
    directCost: string;
    grossProfit: string;
    operatingExpenses: string;
    netProfit: string;
    isComplete: boolean;
  };
  orders: Array<{
    id: string;
    folio: string;
    externalFolio: string | null;
    completedOn: string;
    paidOn: string | null;
    customerId: string;
    customerName: string;
    vehicleId: string;
    vehicleBrand: string;
    vehicleModel: string;
    vehicleYear: number;
    vehicleColor: string;
    isPaid: boolean;
    income: string;
    directCost: string;
    grossProfit: string | null;
    hasUnknownProductCost: boolean;
    isCostComplete: boolean;
    concepts: Array<{
      description: string;
      type: 'product' | 'service';
      quantity: string;
      affectsOrderTotal: boolean;
    }>;
  }>;
}

interface DashboardSummaryResponse {
  period: { month: string; startsOn: string; endsOn: string };
  access: {
    planCode: 'essential' | 'control' | 'invoicing';
    planName: string;
    includesFinancials: boolean;
    includesLowStock: boolean;
    includesBillingReconciliation: boolean;
  };
  orders: {
    inProgressCount: number;
    unpaidCount: number;
    completedUnpaidCount: number;
    completedPaidCount: number;
  };
  revenue: { generated: string; collected: string; outstanding: string; receivable: string };
  financials: null | {
    directCost: string;
    grossProfit: string;
    operatingExpenses: string;
    operatingProfit: string;
    incompleteOrderCount: number;
    missingPriceOrderCount: number;
    missingCostOrderCount: number;
    isComplete: boolean;
  };
  lowStock: null | {
    totalProducts: number;
    products: Array<{
      id: string;
      sku: string | null;
      name: string;
      unitSymbol: string;
      stock: string;
      minimumStock: string;
    }>;
  };
  billingReconciliation: null | {
    pendingToInvoiceCount: number;
    pendingToInvoiceOperationalAmount: string;
    activeDraftCount: number;
    issuedThisPeriodCount: number;
    issuedThisPeriodSimulatedTotal: string;
    ppdPendingCollectionCount: number;
  };
}

interface DashboardActivityResponse {
  recentOrders: Array<{
    id: string;
    folio: string;
    status: string;
    isPaid: boolean;
    total: string | null;
  }>;
  oldestInProgress: Array<{
    id: string;
    folio: string;
    openedAt: string;
    daysOpen: number;
  }>;
  pendingCollection: Array<{
    id: string;
    folio: string;
    status: 'in_progress' | 'completed';
    total: string | null;
    openedAt: string;
    completedAt: string | null;
  }>;
  recentPurchases: null | Array<{
    id: string;
    folio: string;
    status: string;
    total: string;
  }>;
  recentExpenses: null | Array<{
    id: string;
    description: string;
    status: string;
    amount: string;
  }>;
  recentInventoryMovements: null | Array<{
    id: string;
    productId: string;
    type: string;
    quantity: string;
    resultingStock: string;
  }>;
  lowStock: DashboardSummaryResponse['lowStock'];
}

interface InventoryLotResponse {
  id: string;
  productId: string;
  receivedQuantity: string;
  remainingQuantity: string;
  unitCost: string;
  sourceType: string;
  sourceReference: string | null;
}

interface VehicleResponse {
  id: string;
  customerId: string;
  brandId: string;
  brandName: string;
  modelId: string;
  modelName: string;
  year: number;
  color: string;
  numeroSerie: string | null;
  licensePlate: string | null;
}

interface VehicleHistoryResponse {
  numeroSerie: string;
  totalClients: number;
  totalVehicles: number;
  totalOrders: number;
  matches: Array<{
    id: string;
    customerId: string;
    customerName: string;
    orders: Array<{ id: string; folio: string; status: string }>;
  }>;
}

interface OrderResponse {
  openedAt: string;
  closedAt: string | null;
  id: string;
  folio: string;
  externalFolio: string | null;
  status: string;
  billingStatus: 'not_invoiced' | 'draft' | 'issued' | 'cancelled' | 'discarded';
  activeInvoiceId: string | null;
  invoiceSeries: string | null;
  invoiceFolio: number | null;
  invoiceIssuedAt: string | null;
  paymentMethodCode: 'PUE' | 'PPD' | null;
  isPaid: boolean;
  paidAt: string | null;
  customer: { id: string; type: string; displayName: string };
  vehicle: { id: string; brandName: string; modelName: string };
  subtotal: string | null;
  total: string | null;
  totalCost: string | null;
  grossProfit: string | null;
  inventoryAppliedAt: string | null;
  hasUnpricedItems: boolean;
  hasUnknownCosts: boolean;
  isFinanciallyComplete: boolean;
  items: Array<{
    id: string;
    productServiceId: string | null;
    kind: 'product' | 'service';
    affectsOrderTotal: boolean;
    position: number;
    description: string;
    quantity: string;
    unitPrice: string | null;
    amount: string | null;
    unitName: string;
    unitSymbol: string;
    unitCost: string | null;
    costAmount: string | null;
    tracksInventory: boolean;
    costLayers: Array<{
      lotId: string;
      quantity: string;
      unitCost: string;
      costAmount: string;
    }>;
  }>;
  notes: Array<{ body: string; createdByUserId: string }>;
  statusHistory: Array<{
    previousStatus: string | null;
    newStatus: string;
  }>;
}

describe('Integracion y seguridad multi-tenant con PostgreSQL real', () => {
  let app: INestApplication;
  let control: DataSource;
  let baseUrl: string;
  let platformToken: string;

  const logoFiles = new Map<string, Buffer>();
  const logoStorage = {
    configured: false,
    assertConfigured: jest.fn(),
    upload: jest.fn((id: string, png: Buffer) => {
      logoFiles.set(id, png);
      return Promise.resolve();
    }),
    read: jest.fn((id: string) => Promise.resolve(logoFiles.get(id)!)),
    remove: jest.fn((id: string) => {
      logoFiles.delete(id);
      return Promise.resolve();
    }),
  };

  const testDatabaseUrl = process.env.TEST_DATABASE_URL!;

  beforeAll(async () => {
    control = new DataSource({
      type: 'postgres',
      url: testDatabaseUrl,
      applicationName: 'taller-integration-control',
    });
    await control.initialize();
    await resetPublicSchema(control);

    const migrations = new DataSource({
      type: 'postgres',
      url: testDatabaseUrl,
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
        AdministrativePasswordResets1700000027000,
        RetireMobilePasswordRecovery1700000028000,
        OrderItemBillingBehavior1700000029000,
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
    await migrations.initialize();
    try {
      await migrations.runMigrations();
      const runner = migrations.createQueryRunner();
      await runner.connect();
      try {
        await runner.startTransaction();
        await seedPublicCatalogs(runner);
        const passwordHash = await argon2.hash(PLATFORM_PASSWORD, { type: argon2.argon2id });
        await runner.query(
          `INSERT INTO public.users(email, password_hash, full_name, role, company_id)
           VALUES ($1, $2, $3, 'platform_admin', NULL)`,
          [PLATFORM_EMAIL, passwordHash, 'Administrador de integración'],
        );
        await runner.commitTransaction();
      } catch (error: unknown) {
        if (runner.isTransactionActive) await runner.rollbackTransaction();
        throw error;
      } finally {
        await runner.release();
      }
    } finally {
      await migrations.destroy();
    }

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(CloudinaryLogoService)
      .useValue(logoStorage)
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: false },
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    app.setGlobalPrefix('api');
    await app.listen(0, '127.0.0.1');
    const server = app.getHttpServer() as { address(): AddressInfo | string | null };
    const address = server.address();
    if (!address || typeof address === 'string')
      throw new Error('No se pudo resolver el puerto HTTP');
    baseUrl = `http://127.0.0.1:${address.port}/api`;

    platformToken = (await login(PLATFORM_EMAIL, PLATFORM_PASSWORD)).body.accessToken;
  });

  it('captures 10 or 17 serial characters in a new tenant and preserves edit semantics', async () => {
    const t = await provisionAndLogin('Series completas', 'series@test.local', 'history');
    const token = t.accessToken;
    const b = await request<any>('POST', '/catalogs/vehicle-brands', {
      token: platformToken,
      body: { name: 'Marca series' },
    });
    const m = await request<any>('POST', '/catalogs/vehicle-models', {
      token: platformToken,
      body: { brandId: b.body.id, name: 'Modelo series' },
    });
    const c = await request<any>('POST', '/clients', {
      token,
      body: { type: 'person', displayName: 'Cliente series' },
    });
    const path = `/clients/${c.body.id}/vehicles`;
    const base = { brandId: b.body.id, modelId: m.body.id, year: 2020, color: 'Gris' };
    const created = await request<any>('POST', path, {
      token,
      body: { ...base, numeroSerie: ' 1hgbh41jxmn109186 ' },
    });
    expect(created.status).toBe(201);
    expect(created.body.numeroSerie).toBe('1HGBH41JXMN109186');
    const edit = (body: object) =>
      request<any>('PATCH', `${path}/${created.body.id}`, { token, body });
    expect((await edit({ color: 'Azul' })).body.numeroSerie).toBe('1HGBH41JXMN109186');
    expect((await edit({ numeroSerie: ' jxmn109186 ' })).body.numeroSerie).toBe('JXMN109186');
    expect((await edit({ numeroSerie: null })).body.numeroSerie).toBeNull();
    expect((await edit({ numeroSerie: '1HGBH41JXMN109186' })).body.numeroSerie).toBe(
      '1HGBH41JXMN109186',
    );
    expect((await edit({ numeroSerie: '   ' })).body.numeroSerie).toBeNull();
    expect((await request<any>('POST', path, { token, body: base })).body.numeroSerie).toBeNull();
    for (const numeroSerie of [
      'A'.repeat(9),
      'A'.repeat(11),
      'A'.repeat(16),
      'A'.repeat(18),
      'I123456789',
      'A1234 6789',
    ]) {
      expect((await request('POST', path, { token, body: { ...base, numeroSerie } })).status).toBe(
        400,
      );
      expect((await edit({ numeroSerie })).status).toBe(400);
    }
    expect(
      (await request<any>('GET', path, { token })).body.find((v: any) => v.id === created.body.id)
        .numeroSerie,
    ).toBeNull();
  });

  it('searches literal serial fragments in orders and service history without mixing tenants', async () => {
    const b = await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
      token: platformToken,
      body: { name: 'Marca Fragmentos' },
    });
    const m = await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
      token: platformToken,
      body: { brandId: b.body.id, name: 'Modelo Fragmentos' },
    });
    const tenants = [];
    for (const plan of ['history', 'essential'] as SubscriptionPlanCode[]) {
      const t = await provisionAndLogin(
        'Fragmentos ' + plan,
        plan + '.fragmentos@test.local',
        plan,
      );
      if (plan === 'history')
        await request('PATCH', `/subscriptions/companies/${t.company.id}`, {
          token: platformToken,
          body: {
            planCode: 'history',
            status: 'active',
            historyTrackOperationalStatus: true,
            historyTrackPayment: true,
          },
        });
      const token = t.accessToken;
      const records = [];
      for (const [index, numeroSerie] of [
        'ABCDEFG1234567890',
        'RSTUVWX1234567890',
        '1234567890',
      ].entries()) {
        const c = await request<ClientResponse>('POST', '/clients', {
          token,
          body: {
            type: 'person',
            displayName: 'Cliente fragmentos ' + index,
            phone: index < 2 ? '+52 (667) 104-32-81' : null,
          },
        });
        const v = await request<VehicleResponse>('POST', `/clients/${c.body.id}/vehicles`, {
          token,
          body: {
            brandId: b.body.id,
            modelId: m.body.id,
            year: 2020,
            color: 'Gris',
            licensePlate: 'PLZ-' + index,
            numeroSerie,
          },
        });
        expect(v.status).toBe(201);
        const o = await request<{ id: string }>(
          'POST',
          plan === 'history' ? '/history-orders' : '/orders',
          {
            token,
            body: {
              customerId: c.body.id,
              vehicleId: v.body.id,
              ...(plan === 'history'
                ? { workPerformed: 'Revisión' }
                : { items: [{ description: 'Revisión', quantity: 1, unitPrice: 100 }] }),
            },
          },
        );
        expect(o.status).toBe(201);
        records.push({ id: o.body.id, vehicleId: v.body.id, customerId: c.body.id });
      }
      tenants.push({ token, plan, records, companyId: t.company.id });
    }
    for (const { token, plan, records } of tenants) {
      for (const endpoint of [
        plan === 'history' ? '/history-orders' : '/orders',
        '/service-history',
      ]) {
        const list = async (search: string, extra = '') => {
          const r = await request<{
            items: Array<{ id: string; openedAt: string }>;
            hasNextPage: boolean;
          }>('GET', `${endpoint}?search=${encodeURIComponent(search)}${extra}`, { token });
          expect(r.status).toBe(200);
          return r.body;
        };
        for (const phone of ['710432', '3281', '6671043281', '+52 (667) 104-32-81', ' 710432 ']) {
          expect((await list(phone)).items.map((v) => v.id).sort()).toEqual(records.slice(0, 2).map((v) => v.id).sort());
          expect((await list(phone, `&vehicleId=${records[2]!.vehicleId}`)).items).toEqual([]);
          expect((await list(phone, '&status=cancelled')).items).toEqual([]);
        }
        for (const phone of ['Ana710432', '710%432', '---', '+ ()', '7-10']) {
          expect((await list(phone)).items).toEqual([]);
        }
        const phonePage = await list('710432', '&limit=1&page=1');
        expect(phonePage.items).toHaveLength(1);
        expect(phonePage.hasNextPage).toBe(true);
        const phoneNext = await list('710432', '&limit=1&page=2');
        expect(phoneNext.items).toHaveLength(1);
        expect(phoneNext.items[0]!.id).not.toBe(phonePage.items[0]!.id);
        for (const fragment of ['abc', 'cdefg', '  ABCDEFG1234567890  ']) {
          expect((await list(fragment)).items.map((v) => v.id)).toEqual([records[0]!.id]);
        }
        for (const fragment of ['7890', '1234567890', '890']) {
          expect((await list(fragment)).items.map((v) => v.id).sort()).toEqual(
            records.map((v) => v.id).sort(),
          );
        }
        for (const fragment of [
          'ZZZZZ',
          '%%%',
          '___',
          String.fromCharCode(92).repeat(3),
          "' OR true --",
          'ABCDEFG12345678901',
        ])
          expect((await list(fragment)).items).toEqual([]);
        for (const fragment of ['Cl', 'PL', 'A', 'AB', '  A  ', ' AB ', '%', '_']) {
          const shortSearch = await request<{ items: unknown[] }>(
            'GET',
            `${endpoint}?search=${encodeURIComponent(fragment)}`,
            { token },
          );
          expect(shortSearch.status).toBe(400);
        }
        for (const fragment of ['cli', 'plz', '', '  ', ' cli '])
          expect((await list(fragment)).items.length).toBe(3);
        const absent = await request<{ items: unknown[] }>('GET', endpoint, { token });
        expect(absent.status).toBe(200);
        expect(absent.body.items).toHaveLength(3);
        for (const text of ['', '   ']) {
          expect(
            (await list(text, `&vehicleId=${records[2]!.vehicleId}&status=in_progress`)).items.map(
              (v) => v.id,
            ),
          ).toEqual([records[2]!.id]);
          expect(
            (await list(text, `&customerId=${records[1]!.customerId}`)).items.map((v) => v.id),
          ).toEqual([records[1]!.id]);
          expect((await list(text, '&status=cancelled')).items).toEqual([]);
          const payment = endpoint === '/orders' ? 'isPaid=true' : 'paymentStatus=paid';
          expect((await list(text, '&' + payment)).items).toEqual([]);
          const page1 = await list(text, '&page=1&limit=1');
          const page2 = await list(text, '&page=2&limit=1');
          expect(page1.items).toHaveLength(1);
          expect(page2.items).toHaveLength(1);
          expect(page1.items[0]!.id).not.toBe(page2.items[0]!.id);
        }
        expect(
          (await list('1234567890', `&vehicleId=${records[2]!.vehicleId}`)).items.map((v) => v.id),
        ).toEqual([records[2]!.id]);
        expect(
          (await list('1234567890', `&customerId=${records[1]!.customerId}`)).items.map(
            (v) => v.id,
          ),
        ).toEqual([records[1]!.id]);
        expect((await list('1234567890', '&status=cancelled')).items).toEqual([]);
        if (plan === 'history')
          expect((await list('1234567890', '&paymentStatus=paid')).items).toEqual([]);
        const first = await list('1234567890', '&limit=1&page=1');
        const second = await list('1234567890', '&limit=1&page=2');
        expect(first.items).toHaveLength(1);
        expect(first.hasNextPage).toBe(true);
        expect(second.items).toHaveLength(1);
        expect(second.items[0]!.id).not.toBe(first.items[0]!.id);
        const customerPhones = await request<{
          items: Array<{ customer: { id: string; phone: string | null } }>;
        }>('GET', endpoint, { token });
        expect(customerPhones.status).toBe(200);
        for (const item of customerPhones.body.items) {
          expect(item.customer.phone).toBe(
            item.customer.id !== records[2]!.customerId ? '+52 (667) 104-32-81' : null,
          );
        }
        const visits = (await list('1234567890')).items;
        if (endpoint !== '/orders')
          expect(visits.map((v) => v.openedAt)).toEqual(
            visits
              .map((v) => v.openedAt)
              .sort()
              .reverse(),
          );
      }
    }
    for (const tenant of tenants) {
      const { token, plan, records, companyId } = tenant;
      const other = tenants.find((t) => t !== tenant)!;
      const candidates = await request<VehicleServiceHistoryDto>(
        'GET',
        '/service-history?search=1234567890',
        { token },
      );
      expect(candidates.status).toBe(200);
      for (const record of records) {
        const candidate = candidates.body.items.find((v) => v.vehicle.id === record.vehicleId)!;
        expect(candidate.customer.id).toBe(record.customerId);
        expect(candidate.customer.displayName).toContain('Cliente fragmentos');
        expect(candidate.vehicle).toMatchObject({
          brandName: 'Marca Fragmentos',
          modelName: 'Modelo Fragmentos',
        });
        expect(candidate.vehicle.licensePlate).toMatch(/^PLZ-/);
        expect(candidate.vehicle.numeroSerie).toBeTruthy();
        const visits = await request<VehicleServiceHistoryDto>(
          'GET',
          `/vehicles/${candidate.vehicle.id}/service-history`,
          { token },
        );
        expect(visits.status).toBe(200);
        expect(visits.body.items.map((v) => v.id)).toEqual([record.id]);
        expect(
          visits.body.items.every(
            (v) => v.vehicle.id === record.vehicleId && v.customer.id === record.customerId,
          ),
        ).toBe(true);
      }
      expect(
        (
          await request('GET', `/vehicles/${other.records[0]!.vehicleId}/service-history`, {
            token,
          })
        ).status,
      ).toBe(404);
      expect(
        (await request('GET', `/service-history/${other.records[0]!.id}`, { token })).status,
      ).toBe(404);
      for (const [serie, index] of [
        ['ABCDEFG1234567890', 0],
        ['RSTUVWX1234567890', 1],
        ['1234567890', 2],
      ] as const) {
        const shared = await request<VehicleHistoryResponse>(
          'GET',
          `/vehicles/history?numeroSerie=${serie.toLowerCase()}`,
          { token },
        );
        expect(shared.status).toBe(200);
        expect(shared.body.matches.map((v) => v.id)).toEqual([records[index]!.vehicleId]);
        expect(shared.body.matches[0]!.orders.map((o) => o.id)).toEqual([records[index]!.id]);
      }
      expect((await request('GET', '/vehicles/history?numeroSerie=7890', { token })).status).toBe(
        400,
      );
      const vehiclesOnly = await createViewer(companyId, ['vehicles.view'], 'solo_vehiculos');
      expect(
        (await request('GET', '/service-history?search=1234567890', { token: vehiclesOnly }))
          .status,
      ).toBe(403);
      expect(
        (
          await request('GET', `/vehicles/${records[0]!.vehicleId}/service-history`, {
            token: vehiclesOnly,
          })
        ).status,
      ).toBe(403);
      const sharedWithoutOrders = await request<VehicleHistoryResponse>(
        'GET',
        '/vehicles/history?numeroSerie=ABCDEFG1234567890',
        { token: vehiclesOnly },
      );
      expect(sharedWithoutOrders.status).toBe(200);
      expect(sharedWithoutOrders.body.totalOrders).toBe(0);
      expect(sharedWithoutOrders.body.matches[0]!.orders).toEqual([]);
      const reader = await createViewer(
        companyId,
        ['vehicles.view', 'orders.view'],
        'consulta_visitas',
      );
      expect(
        (
          await request('GET', `/vehicles/${records[0]!.vehicleId}/service-history`, {
            token: reader,
          })
        ).status,
      ).toBe(200);
      if (plan === 'essential') {
        expect(
          (
            await request('PATCH', `/subscriptions/companies/${companyId}`, {
              token: platformToken,
              body: { planCode: 'history', status: 'active' },
            })
          ).status,
        ).toBe(200);
        for (const path of [
          '/service-history?search=1234567890',
          `/vehicles/${records[0]!.vehicleId}/service-history`,
        ]) {
          const visits = await request<VehicleServiceHistoryDto>('GET', path, { token });
          expect(visits.status).toBe(200);
          expect(visits.body.items.length).toBeGreaterThan(0);
          for (const visit of visits.body.items) {
            expect(visit.mode).toBe('monetary');
            expect(visit.paymentStatus).toBeNull();
            expect(visit.workPerformed).toBe('Revisión');
            for (const key of [
              'total',
              'subtotal',
              'unitPrice',
              'unitCost',
              'items',
              'isPaid',
              'profit',
            ])
              expect(visit).not.toHaveProperty(key);
          }
        }
      }
    }
  });

  it.each(['history', 'essential'] as const)(
    'asigna responsables de forma aislada en %s',
    async (planCode) => {
      const tenant = await provisionAndLogin(
        'Responsable ' + planCode,
        planCode + '.responsable@test.local',
        planCode,
      );
      const other = await provisionAndLogin(
        'Otro responsable ' + planCode,
        planCode + '.otro@test.local',
        planCode,
      );
      const token = tenant.accessToken;
      const configure = async (company: ProvisionedTenant, enabled: boolean, required: boolean) => {
        const result = await request('PATCH', '/subscriptions/companies/' + company.company.id, {
          token: platformToken,
          body: {
            planCode,
            status: 'active',
            orderAssignmentOverrides: { enabled, assigneeRequired: required },
          },
        });
        expect(result.status).toBe(200);
      };
      const brand = await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
        token: platformToken,
        body: { name: 'Marca responsable ' + planCode },
      });
      const model = await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
        token: platformToken,
        body: { brandId: brand.body.id, name: 'Modelo responsable' },
      });
      const client = await request<ClientResponse>('POST', '/clients', {
        token,
        body: { type: 'person', displayName: 'Cliente asignación' },
      });
      const vehicle = await request<VehicleResponse>(
        'POST',
        '/clients/' + client.body.id + '/vehicles',
        {
          token,
          body: {
            brandId: brand.body.id,
            modelId: model.body.id,
            year: 2020,
            color: 'Gris',
            licensePlate: 'ABC-321',
          },
        },
      );
      const path = planCode === 'history' ? '/history-orders' : '/orders';
      const base = {
        customerId: client.body.id,
        vehicleId: vehicle.body.id,
        ...(planCode === 'history'
          ? { workPerformed: 'Revisión' }
          : { items: [{ description: 'Revisión', quantity: 1, unitPrice: 100 }] }),
      };
      type Assigned = { id: string; assignee: CollaboratorResponseDto | null };
      const create = (fields: object, actor = token) =>
        request<Assigned>('POST', path, { token: actor, body: { ...base, ...fields } });
      const old = await create({});
      expect(old.status).toBe(201);
      expect(old.body.assignee).toBeNull();
      const mode = planCode === 'history' ? 'simple' : 'monetary';
      const assignmentPath = `/service-history/${mode}/${old.body.id}/assignee`;
      const assign = (assigneeId: string | null, actor = token) =>
        request('PATCH', assignmentPath, { token: actor, body: { assigneeId } });
      const edit = (fields: object, actor = token) =>
        request<Assigned>('PATCH', path + '/' + old.body.id, { token: actor, body: fields });
      await configure(tenant, true, true);
      await configure(other, true, false);
      const worker = async (name: string, actor = token) => {
        const r = await request<CollaboratorResponseDto>('POST', '/collaborators', {
          token: actor,
          body: { fullName: name },
        });
        expect(r.status).toBe(201);
        return r.body;
      };
      const first = await worker('Rosa'),
        second = await worker('Luis'),
        foreign = await worker('Rosa', other.accessToken);
      const reader = await createViewer(
        tenant.company.id,
        ['orders.view', 'orders.create'],
        'registrador',
      );
      const optionsPath = '/collaborators/order-options';
      const options = await request<CollaboratorResponseDto[]>('GET', optionsPath, { token: reader });
      expect(options.status).toBe(200);
      expect(options.body).toEqual([second, first]);
      expect((await request('GET', '/collaborators', { token: reader })).status).toBe(403);
      expect((await request('GET', optionsPath)).status).toBe(401);
      expect((await create({})).status).toBe(400);
      expect((await create({ assigneeId: null })).status).toBe(400);
      expect((await create({ assigneeId: foreign.id })).status).toBe(422);
      expect((await create({ assigneeId: first.id }, reader)).status).toBe(403);
      expect((await edit({ assigneeId: first.id }, reader)).status).toBe(403);
      expect((await assign(first.id, reader)).status).toBe(403);
      expect((await assign(foreign.id, other.accessToken)).status).toBe(404);
      expect((await assign(foreign.id)).status).toBe(422);
      expect((await edit({ assigneeId: first.id, mileageKm: 500 })).status).toBe(400);
      for (const body of [{}, { assigneeId: '' }, { assigneeId: first.id, mileageKm: 0 }]) {
        expect((await request('PATCH', assignmentPath, { token, body })).status).toBe(400);
      }
      expect((await request<{ totalItems: number }>('GET', path, { token })).body.totalItems).toBe(
        1,
      );
      expect((await edit({ externalFolio: 'Anterior' })).body.assignee).toBeNull();
      expect((await create({ assigneeId: first.id })).body.assignee).toEqual(first);
      expect((await edit({ assigneeId: first.id })).body.assignee).toEqual(first);
      expect((await edit({ assigneeId: null })).status).toBe(400);
      expect((await assign(null)).status).toBe(400);
      expect((await edit({ assigneeId: foreign.id })).status).toBe(422);
      expect(
        (await request('PATCH', '/collaborators/' + first.id, { token, body: { isActive: false } }))
          .status,
      ).toBe(200);
      expect((await create({ assigneeId: first.id })).status).toBe(422);
      expect((await assign(first.id)).status).toBe(422);
      expect((await edit({ mileageKm: 300 })).body.assignee).toEqual({ ...first, isActive: false });
      expect((await edit({ assigneeId: second.id })).body.assignee).toEqual(second);
      const projectionPath = '/service-history/' + old.body.id;
      expect((await request('GET', projectionPath, { token: reader })).body).not.toHaveProperty('observations');
      const observationsPath = '/service-history/' + (planCode === 'history' ? 'simple' : 'monetary') + '/' + old.body.id + '/observations';
      expect((await request('GET', observationsPath, { token: reader })).status).toBe(403);
      await configure(tenant, false, false);
      expect((await request('GET', observationsPath, { token })).status).toBe(403);
      expect((await request('GET', projectionPath, { token })).body).not.toHaveProperty('observations');
      expect((await request('GET', optionsPath, { token })).status).toBe(403);
      for (const route of [path, '/service-history']) {
        expect((await request('GET', route + '?assigneeId=unassigned', { token })).status).toBe(403);
      }
      expect((await edit({ assigneeId: null })).status).toBe(403);
      expect((await assign(second.id)).status).toBe(403);
      expect((await create({ assigneeId: second.id })).status).toBe(403);
      expect((await edit({ externalFolio: 'Guardado' })).body.assignee).toBeNull();
      await configure(tenant, true, false);
      for (const listPath of [path, '/service-history']) {
        const list = await request<{ items: Assigned[] }>('GET', listPath, { token });
        expect(list.body.items.find((order) => order.id === old.body.id)?.assignee).toEqual(second);
        const restricted = await request<{ items: Assigned[] }>('GET', listPath, { token: reader });
        expect(restricted.body.items.length).toBeGreaterThan(0);
        for (const item of restricted.body.items) {
          expect(item).not.toHaveProperty('assigneeHasObservations');
          expect(item).not.toHaveProperty('observationCount');
        }
      }
      expect((await edit({ assigneeId: null })).body.assignee).toBeNull();
      expect((await create({})).status).toBe(201);
      for (const route of [path, '/service-history']) {
        const list = (id: string, page = 1) =>
          request<{ items: Assigned[]; totalItems: number; hasNextPage: boolean }>(
            'GET', route + '?limit=1&assigneeId=' + id + '&page=' + page, { token: reader },
          );
        const pageOne = await list('unassigned');
        const pageTwo = await list('unassigned', 2);
        expect(pageOne.body).toMatchObject({ totalItems: 2, hasNextPage: true, items: [{ assignee: null }] });
        expect(pageTwo.body).toMatchObject({ totalItems: 2, hasNextPage: false, items: [{ assignee: null }] });
        expect(pageOne.body.items[0]!.id).not.toBe(pageTwo.body.items[0]!.id);
        expect((await list(first.id)).body).toMatchObject({
          totalItems: 1, items: [{ assignee: { ...first, isActive: false } }],
        });
        expect((await list(foreign.id)).body).toMatchObject({ totalItems: 0, items: [] });
        expect((await list('otro')).status).toBe(400);
      }
    },
  );

  it.each(['history', 'essential'] as const)(
    'restringe el acceso individual y revoca las sesiones del trabajador en %s',
    async (planCode) => {
      const tenant = await provisionAndLogin(
        'Equipo ' + planCode,
        planCode + '.worker@test.local',
        planCode,
      );
      const token = tenant.accessToken;
      const configure = async (enabled: boolean) => {
        const response = await request('PATCH', '/subscriptions/companies/' + tenant.company.id, {
          token: platformToken,
          body: {
            planCode,
            status: 'active',
            orderAssignmentOverrides: { enabled: true, workerAccessEnabled: enabled },
          },
        });
        expect(response.status).toBe(200);
      };
      await configure(false);
      const employee = async (fullName: string) =>
        (
          await request<CollaboratorResponseDto>('POST', '/collaborators', {
            token,
            body: { fullName },
          })
        ).body.id;
      const first = await employee('Ana');
      const second = await employee('Eva');
      const third = await employee('Sara');
      const account = (id: string) => '/collaborators/' + id + '/account';
      const create = (id: string, username: string, actor = token) =>
        request<{ loginName: string }>('POST', account(id), {
          token: actor,
          body: { username, password: USER_PASSWORD },
        });
      const activate = (id: string, isActive: boolean) =>
        request('PATCH', account(id), { token, body: { isActive } });
      expect((await create(first, 'ana')).status).toBe(403);
      await configure(true);
      const created = await create(first, 'ana');
      expect(created.status).toBe(201);
      expect((await create(first, 'otra')).status).toBe(409);
      expect((await create(second, 'ana')).status).toBe(409);
      expect(
        (
          await request('POST', account(second), {
            token,
            body: { username: 'eva', password: USER_PASSWORD, role: 'company_admin' },
          })
        ).status,
      ).toBe(400);
      const attempts = await Promise.all([create(second, 'eva'), create(third, 'sara')]);
      expect(attempts.map((r) => r.status).sort()).toEqual([201, 409]);
      const last = attempts[0].status === 201 ? second : third;
      expect((await activate(last, false)).status).toBe(200);
      const other = await provisionAndLogin(
        'Ajenos ' + planCode,
        planCode + '.otherworker@test.local',
        planCode,
      );
      const otherAdmin = other.accessToken;
      expect(
        (
          await request('PATCH', '/subscriptions/companies/' + other.company.id, {
            token: platformToken,
            body: {
              planCode,
              status: 'active',
              orderAssignmentOverrides: { enabled: true, workerAccessEnabled: true },
            },
          })
        ).status,
      ).toBe(200);
      expect((await create(first, 'ana', otherAdmin)).status).toBe(404);
      const loginName = created.body.loginName;
      const temporary = await login(loginName, USER_PASSWORD);
      expect(temporary.body.user).toMatchObject({
        role: 'worker',
        permissions: [],
        mustChangePassword: true,
      });
      expect(
        (await request('GET', '/worker-orders', { token: temporary.body.accessToken })).status,
      ).toBe(403);
      expect(
        (
          await request('PATCH', '/users/me/password', {
            token: temporary.body.accessToken,
            body: { currentPassword: USER_PASSWORD, newPassword: PERMANENT_PASSWORD },
          })
        ).status,
      ).toBe(204);
      const session = await login(loginName, PERMANENT_PASSWORD);
      const worker = session.body.accessToken;
      expect((await request('GET', '/auth/me', { token: worker })).status).toBe(200);
      expect((await request('GET', '/worker-orders', { token })).status).toBe(403);
      for (const path of [
        '/users',
        '/orders',
        '/service-history',
        '/history-orders',
        '/clients',
        '/collaborators',
        '/collaborators/order-options',
        '/order-reminders/notifications',
      ]) {
        expect((await request('GET', path, { token: worker })).status).toBe(403);
      }
      expect((await create(second, 'otra', worker)).status).toBe(403);
      const workerId = session.body.user.id;
      expect(
        (
          await request('PUT', '/permissions/users/' + workerId, {
            token,
            body: { permissionCodes: ['orders.view'] },
          })
        ).status,
      ).toBe(403);
      const directory = await request<Array<{ id: string; account?: { loginName: string } }>>(
        'GET',
        '/collaborators',
        { token },
      );
      expect(directory.body.find((row) => row.id === first)?.account).toEqual({
        loginName,
        isActive: true,
      });
      const options = await request<CollaboratorResponseDto[]>(
        'GET',
        '/collaborators/order-options',
        { token },
      );
      expect(options.body.find((row) => row.id === first)).not.toHaveProperty('account');
      expect(
        (await request('PATCH', '/users/' + workerId, { token, body: { role: 'admin' } })).status,
      ).toBe(403);
      expect(
        (
          await request('PATCH', '/companies/' + tenant.company.id + '/users/' + workerId, {
            token: platformToken,
            body: { permissionCodes: ['orders.view'] },
          })
        ).status,
      ).toBe(403);
      const brand = (
        await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
          token: platformToken,
          body: { name: 'Marca equipo ' + planCode },
        })
      ).body;
      const model = (
        await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
          token: platformToken,
          body: { brandId: brand.id, name: 'Modelo equipo' },
        })
      ).body;
      const client = (
        await request<ClientResponse>('POST', '/clients', {
          token,
          body: { type: 'person', displayName: 'Cliente privado' },
        })
      ).body;
      const vehicle = (
        await request<VehicleResponse>('POST', '/clients/' + client.id + '/vehicles', {
          token,
          body: {
            brandId: brand.id,
            modelId: model.id,
            year: 2024,
            color: 'Azul',
            licensePlate: 'XYZ-123',
          },
        })
      ).body;
      const path = planCode === 'history' ? '/history-orders' : '/orders';
      const order = async (assigneeId?: string) =>
        (
          await request<{ id: string }>('POST', path, {
            token,
            body: {
              customerId: client.id,
              vehicleId: vehicle.id,
              assigneeId,
              ...(planCode === 'history'
                ? { workPerformed: 'Cambio' }
                : { items: [{ description: 'Cambio', quantity: 1, unitPrice: 100 }] }),
            },
          })
        ).body;
      const assigned = await order(first);
      await order(last);
      await order();
      const list = (accessToken: string) =>
        request<{ items: Array<{ id: string }> }>('GET', '/worker-orders', { token: accessToken });
      const result = await list(worker);
      expect(result.body.items).toEqual([
        {
          id: assigned.id,
          folio: '1',
          vehicle: brand.name + ' ' + model.name + ' 2024',
          licensePlate: 'XYZ-123',
          numeroSerie: null,
          hasOwnObservations: false,
          observationCount: 0,
        },
      ]);
      expect((await request('GET', path + '/' + assigned.id, { token: worker })).status).toBe(403);
      expect(
        (await request('GET', '/worker-orders?assigneeId=' + last, { token: worker })).status,
      ).toBe(400);
      expect(
        (await request('PATCH', path + '/' + assigned.id, { token, body: { assigneeId: last } }))
          .status,
      ).toBe(200);
      expect((await list(worker)).body.items).toEqual([]);
      const revoked = async (current: HttpResult<LoginResponse>) => {
        expect((await list(current.body.accessToken)).status).toBe(401);
        expect(
          (await request('POST', '/auth/refresh', { cookie: cookiePair(current.setCookie!) }))
            .status,
        ).toBe(401);
        expect((await login(loginName, PERMANENT_PASSWORD)).status).toBe(401);
      };
      expect(
        (await request('PATCH', '/collaborators/' + first, { token, body: { isActive: false } }))
          .status,
      ).toBe(200);
      await revoked(session);
      expect((await activate(first, true)).status).toBe(409);
      await request('PATCH', '/collaborators/' + first, { token, body: { isActive: true } });
      expect((await activate(first, true)).status).toBe(200);
      expect((await list(worker)).status).toBe(401);
      const enabledSession = await login(loginName, PERMANENT_PASSWORD);
      const rotated = await request<{ accessToken: string }>('POST', '/auth/refresh', {
        cookie: cookiePair(enabledSession.setCookie!),
      });
      expect(rotated.status).toBe(200);
      expect((await list(rotated.body.accessToken)).status).toBe(200);
      expect((await activate(first, false)).status).toBe(200);
      expect((await list(rotated.body.accessToken)).status).toBe(401);
      expect((await activate(first, true)).status).toBe(200);
      const next = await login(loginName, PERMANENT_PASSWORD);
      expect(next.status).toBe(200);
      await configure(false);
      await revoked(next);
      await configure(true);
      expect((await activate(first, true)).status).toBe(200);
      expect((await list(next.body.accessToken)).status).toBe(401);
    },
  );

  it('usa el reloj del taller, incluso al cambiar la fecha respecto de UTC', async () => {
    const local = await provisionAndLogin('Reloj', 'reloj@test.local', 'history');
    const runner = control.createQueryRunner();
    await runner.connect();
    try {
      const instant = new Date('2026-12-22T05:35:00Z');
      expect(await workshopClock(runner, local.company.id, instant)).toEqual({
        localTime: '22:35', localDate: '2026-12-21', upcomingFrom: '2026-12-28',
      });
    } finally {
      await runner.release();
    }
  });

  async function workerOrderSetup(planCode: 'history' | 'essential', prefix: string) {
    const simple = planCode === 'history';
    const path = simple ? '/history-orders' : '/orders';
    const brand = await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
      token: platformToken,
      body: { name: prefix + ' ' + planCode },
    });
    const model = await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
      token: platformToken,
      body: { brandId: brand.body.id, name: 'Modelo operativo' },
    });
    const workshop = async (code: string) => {
      const tenant = await provisionAndLogin('Operativo ' + code, code + '@test.local', planCode);
      const token = tenant.accessToken;
      const configure = (tracking: boolean) =>
        request('PATCH', '/subscriptions/companies/' + tenant.company.id, {
          token: platformToken,
          body: {
            planCode,
            status: 'active',
            ...(simple ? { historyTrackOperationalStatus: tracking } : {}),
            orderAssignmentOverrides: { enabled: true, workerAccessEnabled: true },
          },
        });
      expect((await configure(true)).status).toBe(200);
      const client = await request<ClientResponse>('POST', '/clients', {
        token,
        body: { type: 'person', displayName: 'Cliente privado' },
      });
      const vehicle = await request<VehicleResponse>(
        'POST',
        '/clients/' + client.body.id + '/vehicles',
        {
          token,
          body: {
            brandId: brand.body.id,
            modelId: model.body.id,
            year: 2024,
            color: 'Gris',
            licensePlate: 'MIS-789',
            numeroSerie: '1HGBH41JXMN109186',
          },
        },
      );
      const worker = async (username: string) => {
        const employee = await request<CollaboratorResponseDto>('POST', '/collaborators', {
          token,
          body: { fullName: username },
        });
        const id = employee.body.id;
        const account = await request<{ loginName: string }>(
          'POST',
          '/collaborators/' + id + '/account',
          {
            token,
            body: { username, password: USER_PASSWORD },
          },
        );
        expect(account.status).toBe(201);
        const temp = await login(account.body.loginName, USER_PASSWORD);
        expect(
          (
            await request('PATCH', '/users/me/password', {
              token: temp.body.accessToken,
              body: { currentPassword: USER_PASSWORD, newPassword: PERMANENT_PASSWORD },
            })
          ).status,
        ).toBe(204);
        const session = await login(account.body.loginName, PERMANENT_PASSWORD);
        return {
          id,
          userId: session.body.user.id,
          token: session.body.accessToken,
          loginName: account.body.loginName,
          cookie: cookiePair(session.setCookie!),
        };
      };
      const order = async (assigneeId?: string) => {
        const created = await request<{ id: string; openedAt: string; folio: string }>(
          'POST',
          path,
          {
            token,
            body: {
              customerId: client.body.id,
              vehicleId: vehicle.body.id,
              assigneeId,
              mileageKm: 83000,
              ...(simple
                ? { workPerformed: 'Cambiar balatas' }
                : {
                    items: [
                      {
                        description: 'Cambiar balatas',
                        quantity: 1,
                        unitPrice: 90,
                        unitCost: 55,
                      },
                      { description: 'Balatas', kind: 'product', quantity: 2, unitCost: 17 },
                    ],
                  }),
            },
          },
        );
        expect(created.status).toBe(201);
        return created.body;
      };
      return {
        token,
        worker,
        order,
        configure,
        clientId: client.body.id,
        vehicleId: vehicle.body.id,
        companyId: tenant.company.id,
        schema: tenant.company.schemaName,
        adminId: tenant.company.admin.id,
      };
    };
    return { simple, path, brand, model, workshop };
  }

  it.each(['history', 'essential'] as const)(
    'Contraseña de colaborador en %s cierra sesiones, exige el cambio y conserva la orden y sus observaciones',
    async (planCode) => {
      const { workshop } = await workerOrderSetup(planCode, 'Restablecimiento');
      const local = await workshop('clave' + planCode);
      const ana = await local.worker('ana');
      const eva = await local.worker('eva');
      const second = await login(ana.loginName, PERMANENT_PASSWORD);
      const order = await local.order(ana.id);
      const path = '/worker-orders/' + order.id;
      const detail = (token: string) => request('GET', path, { token });
      const item = { observation: 'Revisar filtro' };
      const observations = await request('POST', path + '/observations', {
        token: ana.token,
        body: { items: [item] },
      });
      expect(observations.status).toBe(201);
      const before = await detail(ana.token);
      expect(before.status).toBe(200);
      const password = 'Temporal81';
      const reset = await request('PATCH', '/collaborators/' + ana.id + '/account/password', {
        token: local.token,
        body: { password },
      });
      expect(reset.status).toBe(204);
      expect(reset.body).toBeUndefined();
      expect((await detail(ana.token)).status).toBe(401);
      expect((await detail(second.body.accessToken)).status).toBe(401);
      for (const cookie of [ana.cookie, cookiePair(second.setCookie!)]) {
        expect((await request('POST', '/auth/refresh', { cookie })).status).toBe(401);
      }
      expect((await request('GET', '/worker-orders', { token: eva.token })).status).toBe(200);
      expect((await login(ana.loginName, PERMANENT_PASSWORD)).status).toBe(401);
      const temp = await login(ana.loginName, password);
      expect(temp.body.user).toMatchObject({
        id: ana.userId,
        role: 'worker',
        mustChangePassword: true,
      });
      expect((await detail(temp.body.accessToken)).status).toBe(403);
      const newPassword = 'Definitiva82';
      const changed = await request('PATCH', '/users/me/password', {
        token: temp.body.accessToken,
        body: { currentPassword: password, newPassword },
      });
      expect(changed.status).toBe(204);
      expect((await login(ana.loginName, password)).status).toBe(401);
      const current = await login(ana.loginName, newPassword);
      expect(current.body.user.mustChangePassword).toBe(false);
      expect((await detail(current.body.accessToken)).body).toEqual(before.body);
      const audit = await control.query<Record<string, string>[]>(
        'SELECT * FROM public.password_reset_events WHERE company_id = $1',
        [local.companyId],
      );
      expect(audit).toMatchObject([
        {
          target_user_id: ana.userId,
          target_role: 'worker',
          reset_by_user_id: local.adminId,
          reset_by_role: 'company_admin',
          source: 'tenant_admin',
        },
      ]);
      expect(JSON.stringify(audit)).not.toContain(password);
    },
  );

  it.each(['history', 'essential'] as const)(
    'Contraseña de colaborador en %s exige permisos, taller, acceso contratado y cuenta activa',
    async (planCode) => {
      const { workshop } = await workerOrderSetup(planCode, 'Permisos clave');
      const local = await workshop('seguridad' + planCode);
      const other = await workshop('ajeno' + planCode);
      const ana = await local.worker('ana');
      const foreign = await other.worker('ana');
      const viewer = await createViewer(local.companyId, ['orders.view']);
      const password = 'Temporal81';
      const reset = (token?: string, id = ana.id, body: unknown = { password }) =>
        request('PATCH', '/collaborators/' + id + '/account/password', { token, body });
      expect((await reset()).status).toBe(401);
      for (const token of [ana.token, platformToken, viewer]) {
        expect((await reset(token)).status).toBe(403);
      }
      expect((await reset(other.token)).status).toBe(404);
      expect((await reset(local.token, foreign.id)).status).toBe(404);
      expect((await reset(local.token, local.adminId)).status).toBe(404);
      expect((await reset(local.token, ana.userId)).status).toBe(404);
      const generic = await request('PATCH', '/users/' + ana.userId + '/password', {
        token: local.token,
        body: { password },
      });
      expect(generic.status).toBe(403);
      for (const body of [
        {},
        { password: 'Ab1' },
        { password: 'sinmayuscula1' },
        { password: 'SinNumero' },
        { password: 'DemasiadoLarga123' },
        { password, userId: local.adminId },
        { password, companyId: other.companyId },
      ]) {
        expect((await reset(local.token, ana.id, body)).status).toBe(400);
      }
      const unlinked = await request<CollaboratorResponseDto>('POST', '/collaborators', {
        token: local.token,
        body: { fullName: 'Sin acceso' },
      });
      expect((await reset(local.token, unlinked.body.id)).status).toBe(404);
      for (const token of [ana.token, foreign.token]) {
        expect((await request('GET', '/worker-orders', { token })).status).toBe(200);
      }
      const deactivate = (suffix: string) =>
        request('PATCH', '/collaborators/' + ana.id + suffix, {
          token: local.token,
          body: { isActive: false },
        });
      expect((await deactivate('/account')).status).toBe(200);
      expect((await reset(local.token)).status).toBe(400);
      expect((await deactivate('')).status).toBe(200);
      expect((await reset(local.token)).status).toBe(409);
      const disabled = await request('PATCH', '/subscriptions/companies/' + other.companyId, {
        token: platformToken,
        body: {
          planCode,
          status: 'active',
          orderAssignmentOverrides: { enabled: true, workerAccessEnabled: false },
        },
      });
      expect(disabled.status).toBe(200);
      expect((await reset(other.token, foreign.id)).status).toBe(403);
      expect(
        await control.query(
          'SELECT id FROM public.password_reset_events WHERE company_id IN ($1, $2)',
          [local.companyId, other.companyId],
        ),
      ).toEqual([]);
    },
  );

  it.each(['history', 'essential'] as const)(
    'Mis órdenes aísla búsqueda, detalle, PDF y reasignaciones en %s',
    async (planCode) => {
      const { simple, path, brand, model, workshop } = await workerOrderSetup(
        planCode,
        'Marca operativa',
      );
      const local = await workshop('local' + planCode);
      const other = await workshop('otro' + planCode);
      const ana = await local.worker('ana');
      const eva = await local.worker('eva');
      const foreign = await other.worker('ana');
      const own = await local.order(ana.id);
      const another = await local.order(eva.id);
      const unassigned = await local.order();
      const outside = await other.order(foreign.id);
      const list = (token: string, params = '') =>
        request<{ items: Array<{ id: string }>; hasNextPage: boolean }>(
          'GET',
          '/worker-orders' + params,
          { token },
        );
      const detail = (token: string, id: string) =>
        request<{ status: string | null; message?: string }>('GET', '/worker-orders/' + id, {
          token,
        });
      const direct = '/worker-orders/' + own.id;
      expect((await request('GET', direct)).status).toBe(401);
      expect((await detail(local.token, own.id)).status).toBe(403);
      expect((await detail(ana.token, 'invalid')).status).toBe(400);
      for (const id of [
        another.id,
        unassigned.id,
        outside.id,
        '00000000-0000-4000-8000-000000000000',
      ]) {
        const denied = await detail(ana.token, id);
        expect(denied.status).toBe(404);
        expect(denied.body.message).toBe('Orden no encontrada');
      }
      expect((await detail(foreign.token, own.id)).status).toBe(404);
      expect((await detail(foreign.token, outside.id)).status).toBe(200);
      const assigned = await detail(ana.token, own.id);
      expect(assigned.status).toBe(200);
      expect(assigned.body).toEqual({
        canAddObservations: true,
        observations: [],
        id: own.id,
        folio: own.folio,
        openedAt: own.openedAt,
        externalFolio: null,
        vehicle: brand.body.name + ' ' + model.body.name + ' 2024',
        licensePlate: 'MIS-789',
        numeroSerie: '1HGBH41JXMN109186',
        color: 'Gris',
        mileageKm: 83000,
        status: 'in_progress',
        ...(simple
          ? { mode: 'simple', workPerformed: 'Cambiar balatas' }
          : {
              mode: 'monetary',
              items: [
                {
                  kind: 'service',
                  description: 'Cambiar balatas',
                  quantity: '1.000',
                  unitSymbol: 'serv',
                },
                { kind: 'product', description: 'Balatas', quantity: '2.000', unitSymbol: 'u' },
              ],
            }),
      });
      for (const route of ['/worker-orders', direct]) {
        expect((await requestBinary(route, ana.token)).cacheControl).toBe('private, no-store');
      }
      if (simple) {
        expect((await local.configure(false)).status).toBe(200);
        expect((await detail(ana.token, own.id)).body.status).toBeNull();
      }
      for (const query of ['mis-789', 'modelo', '2024']) {
        const result = await list(ana.token, '?limit=1&search=' + query);
        expect(result.body.items[0]).toHaveProperty('numeroSerie', '1HGBH41JXMN109186');
        expect(result.body.items.map((row) => row.id)).toEqual([own.id]);
        expect(result.body.hasNextPage).toBe(false);
      }
      for (const query of ['privado', 'M_S', 'M%25S', '%25%25%25']) {
        expect((await list(ana.token, '?search=' + query)).body.items).toEqual([]);
      }
      for (const filter of [
        'companyId=' + other.companyId,
        'assigneeId=' + eva.id,
        'limit=101',
        'search=ab',
        'search=abc%00',
        'search=' + 'a'.repeat(101),
      ]) {
        expect((await list(ana.token, '?' + filter)).status).toBe(400);
      }
      for (const route of [
        '/orders?search=MIS-789',
        '/history-orders?search=MIS-789',
        '/service-history?search=MIS-789',
        '/vehicles/history?numeroSerie=1234567890',
        '/service-history/' + another.id,
        path + '/' + another.id,
        '/vehicles/' + local.vehicleId + '/service-history',
        '/vehicles/' + local.vehicleId + '/service-history/customers',
        '/order-reminders/' + (simple ? 'simple' : 'monetary') + '/' + another.id,
      ]) {
        expect((await request('GET', route, { token: ana.token })).status).toBe(403);
      }
      for (const pdf of [
        path + '/' + own.id + '/pdf',
        path + '/' + another.id + '/pdf',
        path + '/' + outside.id + '/pdf',
        '/vehicles/' + local.vehicleId + '/orders/pdf',
      ]) {
        const response = await requestBinary(pdf, ana.token);
        expect(response.status).toBe(403);
        expect(response.contentType).not.toContain('application/pdf');
      }
      const assign = (assigneeId: string | null, token = local.token) =>
        request('PATCH', path + '/' + own.id, { token, body: { assigneeId } });
      expect((await assign(eva.id, ana.token)).status).toBe(403);
      expect((await detail(eva.token, own.id)).status).toBe(404);
      expect((await assign(eva.id)).status).toBe(200);
      expect((await detail(ana.token, own.id)).status).toBe(404);
      expect((await list(ana.token, '?search=MIS-789')).body.items).toEqual([]);
      expect((await detail(eva.token, own.id)).status).toBe(200);
      const page1 = await list(eva.token, '?limit=1');
      const page2 = await list(eva.token, '?limit=1&page=2');
      expect(page1.body.hasNextPage).toBe(true);
      expect(page2.body.hasNextPage).toBe(false);
      expect([...page1.body.items, ...page2.body.items].map((row) => row.id).sort()).toEqual(
        [own.id, another.id].sort(),
      );
      expect((await assign(null)).status).toBe(200);
      expect((await detail(eva.token, own.id)).status).toBe(404);
      expect((await list(eva.token)).body.items.map((row) => row.id)).toEqual([another.id]);
    },
  );

  it.each(['history', 'essential'] as const)(
    'Mis órdenes conserva las asignaciones y observaciones al salir de %s',
    async (planCode) => {
      const { workshop, path, simple } = await workerOrderSetup(planCode, 'Visitas mixtas');
      const local = await workshop('asignaciones' + planCode);
      const ana = await local.worker('ana');
      const eva = await local.worker('eva');
      const token = local.token;
      const active = await local.order(ana.id);
      const finished = await local.order(ana.id);
      const cancelled = await local.order(ana.id);
      const unassigned = await local.order();
      const originalMode = simple ? 'simple' : 'monetary';
      const next = simple ? 'essential' : 'history';
      const url = (id: string) => '/worker-orders/' + id;
      const body = { items: [{ observation: 'Revisar frenos' }] };
      const submit = (id: string, actor = ana.token) =>
        request('POST', url(id) + '/observations', { token: actor, body });
      const detail = (id: string, actor = ana.token) => request('GET', url(id), { token: actor });
      const list = (actor: string, params = '') =>
        request<WorkerOrderPageDto>('GET', '/worker-orders' + params, { token: actor });
      expect((await submit(cancelled.id)).status).toBe(201);
      for (const [id, status] of [
        [finished.id, 'completed'],
        [cancelled.id, 'cancelled'],
      ] as const) {
        const result = await request('POST', path + '/' + id + '/status', {
          token,
          body: { status },
        });
        expect(result.status).toBe(200);
      }
      const configure = async (settings: object) => {
        const response = await request('PATCH', '/subscriptions/companies/' + local.companyId, {
          token: platformToken,
          body: { planCode: next, status: 'active', ...settings },
        });
        expect(response.status).toBe(200);
      };
      await configure(simple ? {} : { historyTrackOperationalStatus: false });
      const current = await request<{ id: string }>(
        'POST',
        simple ? '/orders' : '/history-orders',
        {
          token,
          body: {
            vehicleId: local.vehicleId,
            customerId: local.clientId,
            assigneeId: ana.id,
            ...(simple
              ? { items: [{ description: 'Servicio actual', quantity: 1, unitPrice: 95 }] }
              : { workPerformed: 'Servicio actual' }),
          },
        },
      );
      expect(current.status).toBe(201);
      const pages = await Promise.all(
        [1, 2].map((page) => list(ana.token, '?search=MIS&limit=2&page=' + page)),
      );
      expect(pages.map((result) => result.body.hasNextPage)).toEqual([true, false]);
      expect(pages.flatMap((result) => result.body.items.map((item) => item.id)).sort()).toEqual(
        [active.id, finished.id, cancelled.id, current.body.id].sort(),
      );
      expect((await submit(current.body.id)).status).toBe(201);
      expect((await detail(unassigned.id)).status).toBe(404);
      expect((await detail(active.id, eva.token)).status).toBe(404);
      expect((await submit(active.id, eva.token)).status).toBe(404);
      if (!simple) {
        expect(
          (
            await request('PATCH', '/service-history/monetary/' + active.id, {
              token,
              body: { workPerformed: 'Trabajo corregido' },
            })
          ).status,
        ).toBe(204);
      }
      const previous = await detail(active.id);
      expect(previous.body).toMatchObject({
        mode: originalMode,
        status: simple ? 'in_progress' : null,
        canAddObservations: true,
        workPerformed: simple ? 'Cambiar balatas' : 'Trabajo corregido',
      });
      expect((await detail(finished.id)).body).toMatchObject({
        mode: originalMode,
        status: simple ? 'completed' : null,
        canAddObservations: true,
        workPerformed: simple ? 'Cambiar balatas' : 'Cambiar balatas\nBalatas',
      });
      expect(JSON.stringify(previous.body)).not.toMatch(
        /"items"|"customer"|cost|price|amount|total|invoice|payment|isPaid/i,
      );
      expect((await submit(active.id)).status).toBe(201);
      expect((await submit(finished.id)).status).toBe(201);
      expect((await detail(cancelled.id)).body).toMatchObject({
        mode: originalMode,
        status: simple ? 'cancelled' : null,
        canAddObservations: false,
        observations: [{ observation: 'Revisar frenos' }],
      });
      expect((await submit(cancelled.id)).status).toBe(400);
      const assigned = await list(ana.token);
      expect(assigned.body.items).toHaveLength(4);
      for (const item of assigned.body.items) {
        expect(item).toMatchObject({ observationCount: 1, hasOwnObservations: true });
      }
      const reassignment = '/service-history/' + originalMode + '/' + finished.id + '/assignee';
      expect(
        (await request('PATCH', reassignment, { token, body: { assigneeId: eva.id } })).status,
      ).toBe(204);
      expect((await detail(finished.id)).status).toBe(404);
      expect((await submit(finished.id)).status).toBe(404);
      const summary = url(finished.id) + '/observations';
      expect((await request('GET', summary, { token: ana.token })).status).toBe(404);
      expect((await list(eva.token)).body.items).toMatchObject([
        { id: finished.id, observationCount: 1, hasOwnObservations: false },
      ]);
      expect((await submit(finished.id, eva.token)).status).toBe(201);
      expect((await request('GET', summary, { token: eva.token })).body).toMatchObject({
        observations: [
          { createdByName: 'ana', isCurrent: false },
          { createdByName: 'eva', isCurrent: true },
        ],
      });
      const authors = '/service-history/' + originalMode + '/' + finished.id + '/observations';
      expect((await request('GET', authors, { token })).body).toMatchObject({
        observations: [{ createdByEmployeeId: ana.id }, { createdByEmployeeId: eva.id }],
      });
      await configure({ workerLocation: { enabled: true, latitude: 15, longitude: -100 } });
      expect((await list(eva.token)).status).toBe(403);
      expect((await detail(finished.id, eva.token)).status).toBe(403);
      expect((await request('GET', summary, { token: eva.token })).status).toBe(403);
      expect((await submit(finished.id, eva.token)).status).toBe(403);
      const headers = {
        'User-Agent':
          'Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3 Mobile/15E148 Safari/604.1',
        'X-Worker-Latitude': '15',
        'X-Worker-Longitude': '-100',
        'X-Worker-Accuracy': '5',
        'X-Worker-Timestamp': String(Date.now()),
      };
      expect((await request('POST', summary, { token: eva.token, headers, body })).status).toBe(
        201,
      );
      await configure({ orderAssignmentOverrides: { enabled: true, workerAccessEnabled: false } });
      expect((await detail(finished.id, eva.token)).status).toBe(401);
      expect((await submit(finished.id, eva.token)).status).toBe(401);
    },
  );

  it('corrige servicios anteriores desde Historial sin tocar conceptos, pagos ni otros talleres', async () => {
    const { workshop } = await workerOrderSetup('essential', 'Corrección operativa');
    const local = await workshop('correccionlocal');
    const other = await workshop('correccionajena');
    const { token } = local;
    const worker = await local.worker('ana');
    const viewer = await createViewer(local.companyId, ['orders.view']);
    const order = await local.order(worker.id);
    const path = '/orders/' + order.id;
    const changePlan = async (planCode: 'history' | 'essential', companyId = local.companyId) => {
      const result = await request('PATCH', '/subscriptions/companies/' + companyId, {
        token: platformToken,
        body: {
          planCode,
          status: 'active',
          ...(planCode === 'history'
            ? { historyTrackPayment: false, historyTrackOperationalStatus: false }
            : {}),
        },
      });
      expect(result.status).toBe(200);
    };
    const correct = (body: object, actor = token, id = order.id) =>
      request('PATCH', '/service-history/monetary/' + id, { token: actor, body });
    const detail = (actor = token, id = order.id) =>
      request('GET', '/service-history/' + id, { token: actor });
    const schema = quoteIdentifier(local.schema);
    const snapshot = () =>
      control.query<unknown[]>(
        `SELECT to_jsonb(o) - ARRAY['external_folio','mileage_km','work_performed_override',
            'updated_at','updated_by_user_id'] AS original,
          (SELECT jsonb_agg(i ORDER BY i.id) FROM ${schema}.order_items i WHERE i.order_id=o.id) AS items
         FROM ${schema}.orders o WHERE o.id=$1`,
        [order.id],
      );
    const original = await request<OrderResponse>('PATCH', path, {
      token,
      body: {
        items: [{ description: 'Concepto inicial', quantity: 2, unitPrice: 125, unitCost: 35 }],
      },
    });
    expect(original.status).toBe(200);
    const before = await snapshot();
    const blocked = [];
    for (const status of ['completed', 'cancelled']) {
      const { id } = await local.order();
      const result = await request('POST', '/orders/' + id + '/status', {
        token,
        body: { status },
      });
      expect(result.status).toBe(200);
      blocked.push(id);
    }
    const edit = { externalFolio: '  EXT-01  ', mileageKm: 0 };
    expect((await correct(edit)).status).toBe(403);
    // The same session was authorized under Esencial, then downgraded before the write.
    const orders = app.get(OrdersService);
    const update = orders.update.bind(orders);
    const stale = jest.spyOn(orders, 'update').mockImplementationOnce(async (actor, id, input) => {
      expect(actor.subscription?.planCode).toBe('essential');
      await changePlan('history');
      return update(actor, id, input);
    });
    try {
      const result = await request('PATCH', path, {
        token,
        body: { items: [{ description: 'No guardar', quantity: 1, unitPrice: 999 }] },
      });
      expect(result.status).toBe(403);
      expect(stale).toHaveBeenCalledTimes(1);
    } finally {
      stale.mockRestore();
    }
    expect(await snapshot()).toEqual(before);
    await changePlan('history', other.companyId);
    const simple = await request<{ id: string }>('POST', '/history-orders', {
      token,
      body: { customerId: local.clientId, vehicleId: local.vehicleId, workPerformed: 'Revision' },
    });
    expect(simple.status).toBe(201);
    expect((await correct(edit, token, simple.body.id)).status).toBe(404);
    expect((await correct(edit, other.token)).status).toBe(404);
    for (const actor of [viewer, worker.token]) {
      expect((await correct(edit, actor)).status).toBe(403);
    }
    expect((await detail(viewer)).body).not.toHaveProperty('actions.edit', true);
    expect((await request('PATCH', path, { token, body: edit })).status).toBe(403);
    for (const field of [
      'unitPrice',
      'unitCost',
      'total',
      'subtotal',
      'tax',
      'amount',
      'totalCost',
      'grossProfit',
      'paidAt',
      'paymentStatus',
      'inventoryAppliedAt',
      'tracksInventory',
      'billingStatus',
      'activeInvoiceId',
      'invoiceFolio',
      'paymentMethodCode',
      'work_performed_override',
    ]) {
      const body = { ...edit, [field]: null };
      expect((await correct(body)).status).toBe(400);
      expect(
        (await request('PATCH', '/history-orders/' + simple.body.id, { token, body })).status,
      ).toBe(400);
    }
    const assignPath = '/service-history/monetary/' + order.id + '/assignee';
    const combined = { assigneeId: null, items: [{ unitPrice: 0, unitCost: 0 }] };
    expect((await request('PATCH', assignPath, { token, body: combined })).status).toBe(400);
    expect((await request('PATCH', path, { token, body: { assigneeId: null } })).status).toBe(403);
    expect((await request('GET', '/service-history?isPaid=true', { token })).status).toBe(400);
    expect((await request('GET', '/service-history?pendingInvoicing=true', { token })).status).toBe(
      400,
    );
    for (const id of blocked) {
      expect((await detail(token, id)).body).not.toHaveProperty('actions.edit', true);
      expect((await correct(edit, token, id)).status).toBe(400);
    }
    for (const invalid of [
      {},
      { workPerformed: ' \n ' },
      { workPerformed: null },
      { workPerformed: 'x'.repeat(4001) },
      { mileageKm: -1 },
      { mileageKm: 2147483648 },
      { externalFolio: 'x'.repeat(51) },
      { externalFolio: 'abc\u0000' },
      { workPerformed: 'abc\u0000' },
      { ...edit, items: [] },
      { ...edit, customerId: local.clientId },
      { ...edit, isPaid: true },
      { ...edit, status: 'completed' },
      { ...edit, assigneeId: null },
    ]) {
      expect((await correct(invalid)).status).toBe(400);
    }
    expect((await detail()).body).toMatchObject({
      mode: 'monetary',
      mileageKm: 83000,
      externalFolio: null,
      workPerformed: 'Concepto inicial',
      actions: { edit: true, changePayment: false, allowedStatuses: [] },
    });
    expect((await correct(edit)).status).toBe(204);
    expect((await detail()).body).toMatchObject({
      externalFolio: 'EXT-01',
      mileageKm: 0,
      workPerformed: 'Concepto inicial',
    });
    expect(
      (await correct({ externalFolio: ' ', mileageKm: null, workPerformed: 'x'.repeat(4000) }))
        .status,
    ).toBe(204);
    expect((await detail()).body).toMatchObject({
      externalFolio: null,
      mileageKm: null,
      workPerformed: 'x'.repeat(4000),
    });
    const workPerformed = 'Correccion operativa\nAjuste de frenos';
    expect((await correct({ workPerformed: '  ' + workPerformed + '  ' })).status).toBe(204);
    expect((await correct(edit)).status).toBe(204);
    const saved = (await detail()).body;
    expect(saved).toMatchObject({
      workPerformed,
      externalFolio: 'EXT-01',
      mileageKm: 0,
      paymentStatus: null,
      assignee: { id: worker.id },
    });
    for (const key of ['isPaid', 'total', 'items', 'unitCost', 'work_performed_override']) {
      expect(saved).not.toHaveProperty(key);
    }
    const list = await request<VehicleServiceHistoryDto>('GET', '/service-history?search=EXT-01', {
      token,
    });
    expect(list.body.items).toMatchObject([{ id: order.id, workPerformed, mileageKm: 0 }]);
    const historyPdf = '/vehicles/' + local.vehicleId + '/orders/pdf';
    for (const route of [path + '/pdf', historyPdf, historyPdf + '?clientId=' + local.clientId]) {
      const pdf = await requestBinary(route, token);
      expect(pdf.status).toBe(200);
      const text = pdfText(pdf.body);
      expect(text).toContain('Correccion operativa');
      expect(text).not.toContain('Concepto inicial');
      expect(text).not.toMatch(/125\.00|250\.00|35\.00|70\.00|180\.00/);
    }
    expect(await snapshot()).toEqual(before);
    await changePlan('essential');
    expect(await snapshot()).toEqual(before);
    const restored = await request<OrderResponse>('GET', path, { token });
    expect(restored.body.items).toEqual(original.body.items);
    expect(restored.body.total).toEqual(original.body.total);
    expect(pdfText((await requestBinary(path + '/pdf', token)).body)).toContain('Concepto inicial');
    const payment = await request('PATCH', path + '/payment-status', {
      token,
      body: { isPaid: true },
    });
    expect(payment.status).toBe(200);
    await changePlan('history');
    const paid = await snapshot();
    expect((await correct({ workPerformed: 'Cambio denegado' })).status).toBe(400);
    expect((await detail()).body).toMatchObject({ workPerformed, paymentStatus: null });
    expect((await detail()).body).not.toHaveProperty('actions.edit', true);
    expect(await snapshot()).toEqual(paid);
  });

  it.each(['history', 'essential'] as const)(
    'cambia solo el responsable de órdenes pagadas y de paquetes anteriores en %s',
    async (planCode) => {
      const { workshop, simple, path } = await workerOrderSetup(
        planCode,
        'Asignación independiente',
      );
      const local = await workshop('independiente' + planCode);
      const { token } = local;
      const ana = await local.worker('ana');
      const eva = await local.worker('eva');
      const mode = simple ? 'simple' : 'monetary';
      const switchPlan = async (next: 'history' | 'essential') => {
        const result = await request('PATCH', '/subscriptions/companies/' + local.companyId, {
          token: platformToken,
          body: {
            planCode: next,
            status: 'active',
            ...(next === 'history'
              ? { historyTrackPayment: true, historyTrackOperationalStatus: true }
              : {}),
          },
        });
        expect(result.status).toBe(200);
      };
      if (simple) await switchPlan('history');
      const order = await local.order();
      const openOrder = await local.order();
      const detail = path + '/' + order.id;
      const assignment = `/service-history/${mode}/${order.id}/assignee`;
      const assign = (assigneeId: string | null, actor = token) =>
        request('PATCH', assignment, { token: actor, body: { assigneeId } });
      const patch = (body: object) => request('PATCH', detail, { token, body });
      const schema = quoteIdentifier(local.schema);
      const table = simple ? 'history_orders' : 'orders';
      const events = simple ? 'history_order_events' : 'order_status_history';
      const snapshot = async () => {
        const [row] = await control.query<Array<{ assignee: string | null; data: unknown }>>(
          `SELECT o.assignee_id AS assignee, jsonb_build_object(
             'order', to_jsonb(o) - 'assignee_id',
             'events', (SELECT jsonb_agg(e ORDER BY e.id) FROM ${schema}.${events} e WHERE e.order_id=o.id),
             'items', (SELECT jsonb_agg(i ORDER BY i.id) FROM ${schema}.order_items i WHERE i.order_id=o.id),
             'movements', (SELECT count(*) FROM ${schema}.inventory_movements),
             'invoices', (SELECT count(*) FROM ${schema}.simulated_invoices)
           ) AS data FROM ${schema}.${table} o WHERE o.id=$1`,
          [order.id],
        );
        return row!;
      };
      if (!simple) {
        expect(
          (await patch({ items: [{ description: 'Servicio', quantity: 1, unitPrice: 90 }] }))
            .status,
        ).toBe(200);
      }
      expect(
        (
          await request('PATCH', detail + '/payment-status', {
            token,
            body: simple ? { paymentStatus: 'paid' } : { isPaid: true },
          })
        ).status,
      ).toBe(200);
      const paid = await snapshot();
      expect((await assign(ana.id, eva.token)).status).toBe(403);
      expect((await assign(ana.id)).status).toBe(204);
      expect(await snapshot()).toEqual({ ...paid, assignee: ana.id });
      expect(
        (
          await request('POST', detail + '/status', {
            token,
            body: { status: 'completed' },
          })
        ).status,
      ).toBe(200);
      const completed = await snapshot();
      expect((await patch({ assigneeId: eva.id, externalFolio: null })).status).toBe(400);
      expect((await patch({ mileageKm: 55 })).status).toBe(400);
      expect((await patch({ assigneeId: eva.id })).status).toBe(200);
      expect(await snapshot()).toEqual({ ...completed, assignee: eva.id });

      await switchPlan(simple ? 'essential' : 'history');
      const previous = `/service-history/${mode}/${openOrder.id}/assignee`;
      expect(
        (
          await request('PATCH', previous, {
            token,
            body: { assigneeId: eva.id },
          })
        ).status,
      ).toBe(204);
      const visit = await request('GET', '/service-history/' + openOrder.id, { token });
      expect(visit.body).toMatchObject({ mode, status: 'in_progress', assignee: { id: eva.id } });
      if (!simple) expect((await patch({ assigneeId: ana.id })).status).toBe(403);
      const changed = await assign(ana.id);
      expect(changed.status).toBe(204);
      expect(changed.body).toBeUndefined();
      expect(await snapshot()).toEqual(completed);
      expect((await assign(null)).status).toBe(204);
      expect(await snapshot()).toEqual({ ...completed, assignee: null });
      await switchPlan(planCode);
      expect(await snapshot()).toEqual({ ...completed, assignee: null });
      expect((await request('GET', detail, { token })).body).toMatchObject({
        assignee: null,
        status: 'completed',
        ...(simple ? { paymentStatus: 'paid' } : { isPaid: true }),
      });
    },
  );

  it.each(['history', 'essential'] as const)(
    'separa consulta, edición y captura al cancelar una orden en %s',
    async (planCode) => {
      const { workshop, path } = await workerOrderSetup(planCode, 'Permisos de orden');
      const local = await workshop('permisosorden' + planCode);
      const worker = await local.worker('ana');
      const order = await local.order(worker.id);
      const detail = path + '/' + order.id;
      const assigned = '/worker-orders/' + order.id;
      const capture = () =>
        request('POST', assigned + '/observations', {
          token: worker.token,
          body: { items: [{ observation: 'Revisión previa' }] },
        });
      expect((await capture()).status).toBe(201);
      const cancelled = await request('POST', detail + '/status', {
        token: local.token,
        body: { status: 'cancelled' },
      });
      expect(cancelled.status).toBe(200);
      const mode = planCode === 'history' ? 'simple' : 'monetary';
      const assignment = `/service-history/${mode}/${order.id}/assignee`;
      expect(
        (
          await request('PATCH', assignment, {
            token: local.token,
            body: { assigneeId: null },
          })
        ).status,
      ).toBe(400);
      expect((await request('GET', detail, { token: local.token })).status).toBe(200);
      for (const body of [{ mileageKm: 10 }, { assigneeId: null }]) {
        expect((await request('PATCH', detail, { token: local.token, body })).status).toBe(400);
      }
      expect((await capture()).status).toBe(400);
      for (const url of [assigned, assigned + '/observations']) {
        const result = await request<{ observations: OrderObservationDto[] }>('GET', url, {
          token: worker.token,
        });
        expect(result.status).toBe(200);
        if (url === assigned)
          expect(result.body).toMatchObject({ canAddObservations: false, status: 'cancelled' });
        expect(result.body.observations).toHaveLength(1);
      }
    },
  );

  it.each(['history', 'essential'] as const)(
    'Observaciones conservan autoría, aislamiento y cobros en %s',
    async (planCode) => {
      const { path, workshop, simple } = await workerOrderSetup(planCode, 'Observaciones');
      const local = await workshop('observaciones' + planCode);
      const other = await workshop('externo' + planCode);
      const ana = await local.worker('ana');
      const eva = await local.worker('eva');
      const own = await local.order(ana.id);
      const unassigned = await local.order();
      const outside = await other.order();
      if (simple) expect((await local.configure(false)).status).toBe(200);
      const item = { observation: 'Filtro interno' };
      const assigned = async (token: string) => {
        const result = await request<{ items: { id: string; hasOwnObservations: boolean }[] }>(
          'GET', '/worker-orders', { token },
        );
        expect(result.status).toBe(200);
        return result.body.items.find((row) => row.id === own.id);
      };
      const observationsUrl = '/service-history/' + (simple ? 'simple' : 'monetary') + '/' + own.id + '/observations';
      expect((await request('GET', observationsUrl, { token: ana.token })).status).toBe(403);
      expect((await request('GET', observationsUrl, { token: other.token })).status).toBe(404);
      const workerSummary = (token: string, id = own.id) =>
        request<{ observations: (OrderObservationDto & { authorGroup: string; isCurrent: boolean })[] }>(
          'GET', '/worker-orders/' + id + '/observations', { token },
        );
      expect((await workerSummary(local.token)).status).toBe(403);
      expect((await workerSummary(eva.token)).status).toBe(404);
      expect((await workerSummary(ana.token, outside.id)).status).toBe(404);
      expect((await workerSummary(ana.token, unassigned.id)).status).toBe(404);
      const checkBadge = async (expected: boolean, count: number, token = ana.token) => {
        const listing = await assigned(token);
        expect(listing).toMatchObject({ hasOwnObservations: expected, observationCount: count });
        expect(listing).not.toHaveProperty('observations');
        const worker = await workerSummary(token);
        expect(worker.status).toBe(200);
        expect(worker.body.observations).toHaveLength(count);
        const summary = await request<{ observations: AdminOrderObservationDto[] }>(
          'GET', observationsUrl, { token: local.token },
        );
        expect(summary.status).toBe(200);
        expect(summary.body.observations).toHaveLength(count);
        for (const route of [path, '/service-history']) {
          const result = await request<{ items: { id: string; assigneeHasObservations: boolean }[] }>(
            'GET', route, { token: local.token },
          );
          expect(result.status).toBe(200);
          const row = result.body.items.find((order) => order.id === own.id);
          expect(row?.assigneeHasObservations).toBe(expected);
          expect(row).toHaveProperty('observationCount', count);
          expect(row).not.toHaveProperty('observations');
          expect(result.body.items.find((order) => order.id === unassigned.id)?.assigneeHasObservations).toBe(false);
        }
      };
      await checkBadge(false, 0);
      expect((await assigned(ana.token))?.hasOwnObservations).toBe(false);
      const submit = (token: string, items: unknown = [item], id = own.id) =>
        request<OrderObservationDto[]>('POST', '/worker-orders/' + id + '/observations', {
          token,
          body: { items },
        });
      const admin = () =>
        request<{ observations: AdminOrderObservationDto[] }>('GET', path + '/' + own.id, {
          token: local.token,
        });
      const detail = (token: string) =>
        request<{ observations: OrderObservationDto[] }>('GET', '/worker-orders/' + own.id, {
          token,
        });
      expect((await submit(local.token)).status).toBe(403);
      expect((await submit(eva.token)).status).toBe(404);
      expect((await submit(ana.token, [item], outside.id)).status).toBe(404);
      expect((await submit(ana.token, [item], unassigned.id)).status).toBe(404);
      for (const invalid of [
        [],
        Array(51).fill(item),
        null,
        [null],
        [[item]],
        [{ description: 'Solo texto' }],
        ...[
          { observation: '' },
          { observation: ' \t\n\u00a0 ' },
          { observation: null },
          { observation: true },
          { observation: 123 },
          { observation: 'a'.repeat(501) },
          { observation: 'a'.repeat(499) + '✈️' },
          { observation: 'x\u0000' },
          { quantity: 2 },
          { unit: 'pza' },
          { createdByName: 'Eva' },
          { createdByEmployeeId: eva.id },
          { unitPrice: 30 },
          { createdByUserId: eva.userId },
          { createdAt: new Date() },
        ].map((change) => [item, { ...item, ...change }]),
      ])
        expect((await submit(ana.token, invalid)).status).toBe(400);

      const schema = quoteIdentifier(local.schema);
      await control.query(
        `INSERT INTO ${schema}.products_services
        (name,kind,stock,tracks_inventory,unit_id,created_by_user_id,updated_by_user_id)
        SELECT $1,'product',15,true,id,$2,$2 FROM ${schema}.measurement_units WHERE symbol='pza'`,
        [item.observation, local.adminId],
      );
      const balances = () =>
        control.query<Array<Record<string, string>>>(
          `SELECT
        (SELECT stock FROM ${schema}.products_services WHERE name=$1) AS stock,
        (SELECT count(*) FROM ${schema}.inventory_movements) AS movements,
        (SELECT count(*) FROM ${schema}.simulated_invoices) AS invoices,
        (SELECT count(*) FROM ${schema}.order_items) AS items`,
          [item.observation],
        );
      const before = (await admin()).body;
      expect(before).toHaveProperty('workshopTime', workshopTime);
      expect(before.observations).toEqual([]);
      const initial = await balances();
      expect(initial).toMatchObject([{ stock: '15.000', movements: '0', invoices: '0' }]);
      const first = await submit(ana.token, [
        item,
        { observation: '  Aceite interno\nRevisar mañana.  ' },
      ]);
      expect(first.status).toBe(201);
      const [filterId, oilId] = first.body.map(({ id }) => id);
      expect(filterId).toMatch(/^\d+$/);
      expect(oilId).toMatch(/^\d+$/);
      expect(filterId).not.toBe(oilId);
      const captured = first.body[0]!.createdAt;
      expect(new Date(captured).toISOString()).toBe(captured);
      expect(first.body).toEqual([
        { ...item, id: filterId, createdByName: 'ana', createdAt: captured },
        {
          id: oilId,
          observation: 'Aceite interno\nRevisar mañana.',
          createdByName: 'ana',
          createdAt: captured,
        },
      ]);
      expect((await detail(ana.token)).body.observations).toEqual(first.body);
      expect((await assigned(ana.token))?.hasOwnObservations).toBe(true);
      await checkBadge(true, 2);
      const saved = first.body.map((row) => ({
        ...row,
        createdByUserId: ana.userId,
        createdByEmployeeId: ana.id,
      }));
      expect((await admin()).body).toEqual({ ...before, workshopTime, observations: saved });
      expect(await balances()).toEqual(initial);
      expect((await request('GET', path + '/' + own.id, { token: other.token })).status).toBe(404);
      expect(
        (
          await request('PATCH', path + '/' + own.id, {
            token: local.token,
            body: { assigneeId: eva.id },
          })
        ).status,
      ).toBe(200);
      expect((await submit(ana.token)).status).toBe(404);
      expect((await detail(eva.token)).body.observations).toEqual(first.body);
      expect(await assigned(ana.token)).toBeUndefined();
      expect((await assigned(eva.token))?.hasOwnObservations).toBe(false);
      expect((await workerSummary(ana.token)).status).toBe(404);
      await checkBadge(false, 2, eva.token);
      const maxText = 'Seguimiento privado ' + '🚙'.repeat(480);
      const second = await submit(eva.token, [{ observation: maxText }]);
      expect(second.status).toBe(201);
      expect(second.body[0]?.observation).toBe(maxText);
      expect((await assigned(eva.token))?.hasOwnObservations).toBe(true);
      await checkBadge(true, 3, eva.token);
      const captures = (await workerSummary(eva.token)).body.observations;
      expect(captures[0]?.authorGroup).not.toBe(captures[2]?.authorGroup);
      expect(captures).toEqual([
        ...first.body.map(row => ({ ...row, authorGroup: expect.any(String), isCurrent: false })),
        { ...second.body[0], authorGroup: expect.any(String), isCurrent: true },
      ]);
      expect(captures[0]?.authorGroup).toBe(captures[1]?.authorGroup);
      expect((await request('GET', observationsUrl, { token: local.token })).body).toMatchObject({
        assignee: { id: eva.id },
        observations: [
          { createdByEmployeeId: ana.id },
          { createdByEmployeeId: ana.id },
          { createdByEmployeeId: eva.id },
        ],
      });
      expect(
        (
          await request('PATCH', '/collaborators/' + ana.id, {
            token: local.token,
            body: { fullName: 'Nombre nuevo', isActive: false },
          })
        ).status,
      ).toBe(200);
      expect((await admin()).body.observations).toEqual([
        ...saved,
        {
          ...second.body[0],
          createdByName: 'eva',
          createdByUserId: eva.userId,
          createdByEmployeeId: eva.id,
        },
      ]);
      // A legacy supply converted by v38 must share the same counts and text-only projection.
      await control.query(
        `INSERT INTO ${schema}.order_supply_requests
           (${simple ? 'history_order_id' : 'service_order_id'}, description, quantity, unit,
            created_by_user_id, created_by_employee_id, created_by_name)
         VALUES ($1, 'Aceite reservado', 1.500, 'L', $2, $3, 'Ana')`,
        [own.id, ana.userId, ana.id],
      );
      const legacy = (await detail(eva.token)).body.observations[3];
      expect(legacy).toEqual({
        id: expect.any(String),
        observation: 'Aceite reservado — 1.5 L',
        createdByName: 'Ana',
        createdAt: expect.any(String),
      });
      await checkBadge(true, 4, eva.token);
      const projected = await request<{ observations: OrderObservationDto[] }>(
        'GET', '/service-history/' + own.id, { token: local.token },
      );
      expect(projected.status).toBe(200);
      expect(projected.body.observations).toEqual([...first.body, ...second.body, legacy]);
      const historyPdf = `/vehicles/${local.vehicleId}/orders/pdf`;
      for (const route of [
        `${path}/${own.id}/pdf`,
        historyPdf,
        `${historyPdf}?clientId=${local.clientId}`,
      ]) {
        const pdf = await requestBinary(route, local.token);
        expect(pdf.status).toBe(200);
        const text = pdfText(pdf.body);
        expect(text).toContain('Cambiar balatas');
        expect(text).not.toMatch(/Filtro interno|Aceite interno|Seguimiento privado|Aceite reservado/);
      }
      expect(await balances()).toEqual(initial);
      expect((await submit(ana.token)).status).toBe(401);
      expect(
        (
          await request('PATCH', '/subscriptions/companies/' + local.companyId, {
            token: platformToken,
            body: {
              planCode,
              status: 'active',
              orderAssignmentOverrides: { enabled: true, workerAccessEnabled: false },
            },
          })
        ).status,
      ).toBe(200);
      expect((await submit(eva.token)).status).toBe(401);
      expect((await workerSummary(eva.token)).status).toBe(401);
      expect((await admin()).body.observations).toHaveLength(4);
    },
  );

  it('gestiona colaboradores sin cuenta, conserva su identidad y aísla los talleres', async () => {
    const alpha = await provisionAndLogin(
      'Colaboradores Alpha',
      'alpha.colab@test.local',
      'history',
    );
    const beta = await provisionAndLogin('Colaboradores Beta', 'beta.colab@test.local', 'control');
    const configure = async (
      tenant: ProvisionedTenant,
      planCode: SubscriptionPlanCode,
      enabled: boolean,
    ) => {
      const result = await request('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
        token: platformToken,
        body: { planCode, status: 'active', orderAssignmentOverrides: { enabled } },
      });
      expect(result.status).toBe(200);
    };
    const list = (token: string) =>
      request<CollaboratorResponseDto[]>('GET', '/collaborators', { token });
    const create = (token: string, body: object) =>
      request<CollaboratorResponseDto>('POST', '/collaborators', { token, body });
    const update = (token: string, id: string, body: object) =>
      request<CollaboratorResponseDto>('PATCH', `/collaborators/${id}`, { token, body });
    const countUsers = () =>
      control.query('SELECT count(*) FROM public.users WHERE company_id = $1', [alpha.company.id]);
    const token = alpha.accessToken;
    expect((await list(token)).status).toBe(403);
    expect((await create(token, { fullName: 'Deshabilitado' })).status).toBe(403);
    await configure(alpha, 'history', true);
    await configure(beta, 'control', true);
    const viewer = await createViewer(
      alpha.company.id,
      ['orders.view', 'orders.create'],
      'trabajador',
    );
    const before = await countUsers();
    const created = await create(token, { fullName: "  Ana  María O'Neill " });
    expect(created.status).toBe(201);
    const id = created.body.id;
    expect(created.body).toEqual({
      id: expect.any(String),
      fullName: "Ana María O'Neill",
      isActive: true,
    });
    expect((await list(token)).body).toEqual([created.body]);
    expect((await list(beta.accessToken)).body).toEqual([]);
    expect((await update(beta.accessToken, id, { fullName: 'Ajeno' })).status).toBe(404);
    expect((await request('GET', '/collaborators')).status).toBe(401);
    for (const denied of [viewer, platformToken]) {
      expect((await list(denied)).status).toBe(403);
      expect((await create(denied, { fullName: 'Otro' })).status).toBe(403);
      expect((await update(denied, id, { isActive: false })).status).toBe(403);
    }
    for (const fullName of [null, ' ', 'a'.repeat(181), 123, 'a\u0000b']) {
      expect((await create(token, { fullName })).status).toBe(400);
      expect((await update(token, id, { fullName })).status).toBe(400);
    }
    for (const body of [{}, { isActive: null }, { isActive: 'false' }, { baseSalary: 100 }]) {
      expect((await update(token, id, body)).status).toBe(400);
    }
    const schema = quoteIdentifier(alpha.company.schemaName);
    await control.query(
      `WITH period AS (
      INSERT INTO ${schema}.payroll_periods (starts_on, ends_on, created_by_user_id)
      VALUES (CURRENT_DATE, CURRENT_DATE, $2) RETURNING id)
      INSERT INTO ${schema}.payroll_movements (period_id, employee_id, movement_type, concept, amount, created_by_user_id)
      SELECT id, $1, 'earning', 'Prueba', 1, $2 FROM period`,
      [id, alpha.company.admin.id],
    );
    const renamed = await update(token, id, { fullName: 'Ana López' });
    expect(renamed.body).toEqual({ id, fullName: 'Ana López', isActive: true });
    const inactive = await update(token, id, { isActive: false });
    expect(inactive.body).toEqual({ ...renamed.body, isActive: false });
    expect((await list(token)).body).toEqual([inactive.body]);
    expect(await countUsers()).toEqual(before);
    expect(
      await control.query(
        `SELECT employee_id FROM ${schema}.payroll_movements WHERE employee_id = $1`,
        [id],
      ),
    ).toEqual([{ employee_id: id }]);
    await configure(alpha, 'history', false);
    expect((await update(token, id, { isActive: true })).status).toBe(403);
    await configure(alpha, 'history', true);
    expect((await list(token)).body).toEqual([inactive.body]);
    expect((await update(token, id, { isActive: true })).body).toEqual(renamed.body);
  });

  it('migra la configuración de asignación manteniendo la suscripción existente', async () => {
    const tenant = await provisionAndLogin(
      'Asignación previa',
      'asigna.previa@test.local',
      'history',
    );
    const migration = new OrderAssignmentSettings1700000059000();
    const runner = control.createQueryRunner();
    await runner.connect();
    await runner.startTransaction();
    try {
      await migration.down(runner);
      const subscription = async () => {
        const rows = (await runner.query(
          'SELECT * FROM public.company_subscriptions WHERE company_id = $1',
          [tenant.company.id],
        )) as Array<Record<string, unknown>>;
        return rows[0];
      };
      const original = await subscription();
      await migration.up(runner);
      expect(await subscription()).toEqual({
        ...original,
        order_assignment_enabled_override: null,
        order_assignee_required_override: null,
        worker_order_access_enabled_override: null,
      });
      const plans = (await runner.query(`SELECT code FROM public.subscription_plans
        WHERE NOT order_assignment_enabled AND NOT order_assignee_required AND NOT worker_order_access_enabled ORDER BY code`)) as Array<{
        code: string;
      }>;
      expect(plans).toEqual(
        ['control', 'essential', 'history', 'invoicing'].map((code) => ({ code })),
      );
      await migration.down(runner);
      expect(await subscription()).toEqual(original);
    } finally {
      await runner.rollbackTransaction();
      await runner.release();
    }
  });

  it.each(['history', 'essential'] as const)(
    'verifica el teléfono y la ubicación en cada petición de Mis órdenes y observaciones en %s',
    async (planCode) => {
      const { workshop, path } = await workerOrderSetup(planCode, 'Validación geográfica');
      const local = await workshop('radio' + planCode);
      const other = await workshop('remoto' + planCode);
      const ana = await local.worker('ana');
      const own = await local.order(ana.id);
      const point = { latitude: 12.3456, longitude: -103.4567 };
      const configure = async (workerLocation: object) => {
        const result = await request('PATCH', '/subscriptions/companies/' + local.companyId, {
          token: platformToken,
          body: { planCode, status: 'active', workerLocation },
        });
        expect(result.status).toBe(200);
      };
      const list = '/worker-orders';
      const detail = list + '/' + own.id;
      const observations = detail + '/observations';
      const body = { items: [{ observation: 'Prueba de acceso' }] };
      const desktop = {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36',
        'Sec-CH-UA-Mobile': '?0',
      };
      const location = () => ({
        'X-Worker-Latitude': String(point.latitude),
        'X-Worker-Longitude': String(point.longitude),
        'X-Worker-Accuracy': '50',
        'X-Worker-Timestamp': String(Date.now()),
      });
      const headers = () => ({
        ...location(),
        'User-Agent':
          'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
        'Sec-CH-UA-Mobile': '?1',
      });
      const north = (meters: number, accuracy = 50) => ({
        ...headers(),
        'X-Worker-Latitude': String(point.latitude + (meters / 6_371_000) * (180 / Math.PI)),
        'X-Worker-Accuracy': String(accuracy),
      });
      const denied = (result: HttpResult<unknown>, url: string) => {
        expect(result.status).toBe(403);
        expect(result.body).toEqual({
          statusCode: 403,
          code: 'WORKER_LOCATION_DENIED',
          message: 'Información no disponible',
          path: '/api' + url.split('?')[0],
          timestamp: expect.any(String) as unknown,
        });
      };

      const token = ana.token;
      expect((await request('GET', list, { token, headers: desktop })).status).toBe(200);
      await configure({ enabled: true, ...point });
      // This helper logs in, changes the temporary password and logs in again without location.
      const eva = await local.worker('eva');
      const remote = await other.worker('ana');
      const outside = await other.order(remote.id);
      expect((await request('GET', '/auth/me', { token })).status).toBe(200);
      expect((await request('GET', list, { token: remote.token })).status).toBe(200);
      expect((await request('GET', list, { headers: headers() })).status).toBe(401);
      const admin = await request('GET', list, { token: local.token, headers: headers() });
      expect(admin.status).toBe(403);
      expect(admin.body).not.toHaveProperty('code');

      // Use node:http to send separate header lines, without fetch merging them.
      const withAgents = (agents: string[]) =>
        new Promise<number | undefined>((resolve, reject) => {
          const options = {
            headers: { Authorization: 'Bearer ' + token, ...location(), 'User-Agent': agents },
          };
          httpGet(baseUrl + list, options, (response) => {
            response.resume();
            resolve(response.statusCode);
          }).on('error', reject);
        });
      const iphone =
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X) AppleWebKit/605.1.15 Version/18.3 Mobile/15E148 Safari/604.1';
      expect(await withAgents([iphone])).toBe(200);
      expect(await withAgents([])).toBe(403);
      expect(await withAgents([iphone, desktop['User-Agent']])).toBe(403);

      for (const url of [
        list,
        list + '?search=MIS',
        list + '?page=2&limit=1',
        detail,
        observations,
      ]) {
        for (const meters of [79, 80]) {
          expect((await request('GET', url, { token, headers: north(meters) })).status).toBe(200);
        }
        denied(await request('GET', url, { token, headers: { ...location(), ...desktop } }), url);
        denied(await request('GET', url, { token, headers: location() }), url);
        denied(await request('GET', url, { token, headers: north(81) }), url);
        denied(await request('GET', url, { token, headers: north(79, 50.01) }), url);
        denied(await request('GET', url, { token }), url);
      }
      for (const missing of Object.keys(location())) {
        const incomplete: Record<string, string> = headers();
        delete incomplete[missing];
        denied(await request('GET', detail, { token, headers: incomplete }), detail);
      }
      const invalidHeaders: Record<string, string>[] = [
        desktop,
        { 'User-Agent': 'Mozilla/5.0 (Android 14; Tablet; rv:133.0) Gecko/133.0 Firefox/133.0' },
        { 'User-Agent': '' },
        { 'Sec-CH-UA-Mobile': '?0' },
        { 'Sec-CH-UA-Platform': '"Windows"' },
        { 'X-Worker-Latitude': '' },
        { 'X-Worker-Latitude': '12.3456, 12.3456' },
        { 'X-Worker-Longitude': '-103.4567x' },
        { 'X-Worker-Longitude': '-103.458' },
        { 'X-Worker-Accuracy': '0x10' },
        { 'X-Worker-Accuracy': '50.01' },
        { 'X-Worker-Timestamp': String(Date.now() - 61_000) },
        { 'X-Worker-Timestamp': String(Date.now() + 60_000) },
      ];
      for (const invalid of invalidHeaders) {
        denied(
          await request('POST', observations, {
            token,
            headers: { ...headers(), ...invalid },
            body,
          }),
          observations,
        );
      }
      denied(await request('POST', observations, { token, body }), observations);
      denied(
        await request('POST', observations, { token, headers: north(81), body }),
        observations,
      );
      expect((await request('GET', observations, { token, headers: headers() })).body).toEqual({
        observations: [],
      });
      expect(
        (await request('POST', observations, { token, headers: north(80), body })).status,
      ).toBe(201);
      denied(
        await request('POST', observations, {
          token,
          headers: { ...location(), ...desktop },
          body,
        }),
        observations,
      );
      denied(await request('GET', observations, { token }), observations);
      for (const url of [list + '/' + outside.id, detail]) {
        const actor = url === detail ? eva.token : token;
        expect((await request('GET', url, { token: actor, headers: headers() })).status).toBe(404);
        expect(
          (
            await request('POST', url + '/observations', {
              token: actor,
              headers: headers(),
              body,
            })
          ).status,
        ).toBe(404);
      }
      expect(
        (
          await request('PATCH', path + '/' + own.id, {
            token: local.token,
            body: { assigneeId: eva.id },
          })
        ).status,
      ).toBe(200);
      expect((await request('GET', detail, { token, headers: headers() })).status).toBe(404);
      const assigned = await request('GET', detail, { token: eva.token, headers: headers() });
      expect(assigned.body).toMatchObject({ observations: body.items });

      await configure({ ...point, latitude: 13 });
      denied(await request('GET', list, { token, headers: headers() }), list);
      expect(
        (
          await request('GET', list, {
            token,
            headers: { ...headers(), 'X-Worker-Latitude': '13' },
          })
        ).status,
      ).toBe(200);
      const refresh = await request('POST', '/auth/refresh', { cookie: eva.cookie });
      expect(refresh.status).toBe(200);
      expect(
        (
          await request('POST', '/auth/logout', {
            cookie: cookiePair(refresh.setCookie!),
          })
        ).status,
      ).toBe(204);
      await configure({ enabled: false });
      expect((await request('GET', list, { token, headers: desktop })).status).toBe(200);
    },
  );

  it('valida la ubicación contra el acceso efectivo y exige un par de coordenadas válido', async () => {
    const tenant = await provisionAndLogin('Punto del taller', 'punto@test.local', 'history');
    const update = (workerLocation: unknown, orderAssignmentOverrides?: object) =>
      request('PATCH', '/subscriptions/companies/' + tenant.company.id, {
        token: platformToken,
        body: { planCode: 'history', status: 'active', workerLocation, orderAssignmentOverrides },
      });
    const access = { enabled: true, workerAccessEnabled: true };
    const point = { enabled: true, latitude: 0, longitude: 0 };
    expect((await update(point)).status).toBe(400);
    expect((await update({ enabled: true }, access)).status).toBe(400);
    for (const invalid of [
      null,
      [],
      '24, -107',
      { enabled: 'true' },
      { enabled: null },
      { ...point, latitude: '0' },
      { ...point, longitude: null },
      { ...point, latitude: -90.01 },
      { ...point, latitude: 90.01 },
      { ...point, longitude: -180.01 },
      { ...point, longitude: 180.01 },
      { ...point, radius: 100 },
    ]) {
      expect((await update(invalid, access)).status).toBe(400);
    }
    expect((await update(undefined)).body).toMatchObject({
      workerLocation: { enabled: false, latitude: null, longitude: null },
      orderAssignment: { workerAccessEnabled: false },
    });
    expect((await update(point, access)).body).toMatchObject({ workerLocation: point });
    expect((await update({ latitude: 10 })).status).toBe(400);
    expect((await update({ longitude: 20 })).status).toBe(400);
    expect((await update({ enabled: true }, { workerAccessEnabled: false })).status).toBe(400);
    expect((await update(undefined)).body).toMatchObject({ workerLocation: point });
    for (const sign of [1, -1]) {
      const coords = { latitude: sign * 90, longitude: sign * 180 };
      expect((await update(coords)).body).toMatchObject({
        workerLocation: { enabled: true, ...coords },
      });
    }
    expect((await update(undefined, { enabled: false })).body).toMatchObject({
      workerLocation: { enabled: false, latitude: -90, longitude: -180 },
    });
  });

  it.each(['history', 'essential'] as const)(
    'reserva la ubicación a plataforma y solo comunica el indicador al colaborador de %s',
    async (planCode) => {
      const { workshop } = await workerOrderSetup(planCode, 'Ubicación');
      const local = await workshop('ubicacion' + planCode);
      const other = await workshop('otraubicacion' + planCode);
      const ana = await local.worker('ana');
      const juan = await other.worker('juan');
      const point = { enabled: true, latitude: 12.34567890123456, longitude: -123.45678901234567 };
      const path = '/subscriptions/companies';
      const update = (workerLocation: object, token = platformToken) =>
        request('PATCH', path + '/' + local.companyId, {
          token,
          body: { planCode, status: 'active', workerLocation },
        });
      const me = async (token: string) => {
        const response = await request<LoginResponse['user']>('GET', '/auth/me', { token });
        expect(response.status).toBe(200);
        return response.body.subscription;
      };
      for (const token of [local.token, other.token, ana.token, juan.token]) {
        expect((await request('GET', path, { token })).status).toBe(403);
        expect((await update(point, token)).status).toBe(403);
      }
      const before = await me(ana.token);
      expect(before).toHaveProperty('workerLocationRequired', false);
      expect((await update(point)).body).toMatchObject({ workerLocation: point });
      const companies = await request<Array<{ companyId: string }>>('GET', path, {
        token: platformToken,
      });
      expect(companies.body.find((c) => c.companyId === local.companyId)).toMatchObject({
        workerLocation: point,
      });
      expect(companies.body.find((c) => c.companyId === other.companyId)).toMatchObject({
        workerLocation: { enabled: false, latitude: null, longitude: null },
      });
      const required = { ...before, workerLocationRequired: true };
      expect(await me(ana.token)).toEqual(required);
      expect(await me(juan.token)).toHaveProperty('workerLocationRequired', false);
      const session = await login(ana.loginName, PERMANENT_PASSWORD);
      expect(session.body.user.subscription).toEqual(required);
      const current = await request('GET', '/subscriptions/current', { token: local.token });
      expect(current.body).toEqual(await me(local.token));
      expect(current.body).not.toHaveProperty('workerLocationRequired');
      for (const data of [current.body, session.body, await me(ana.token)]) {
        expect(JSON.stringify(data)).not.toMatch(
          /"workerLocation"|latitude|longitude|radius|12\.34567|123\.45678/i,
        );
      }
      expect((await update({ enabled: false })).body).toMatchObject({
        workerLocation: { ...point, enabled: false },
      });
      expect(await me(ana.token)).toEqual(before);
      expect((await update({ enabled: true })).body).toMatchObject({ workerLocation: point });
      expect(await me(ana.token)).toEqual(required);
    },
  );

  it('hereda los valores de asignación del paquete y conserva los ajustes de cada taller', async () => {
    const first = await provisionAndLogin('Asignación A', 'asigna.a@test.local', 'history');
    const second = await provisionAndLogin('Asignación B', 'asigna.b@test.local', 'history');
    const disabled = { enabled: false, assigneeRequired: false, workerAccessEnabled: false };
    const defaults = { enabled: true, assigneeRequired: false, workerAccessEnabled: true };
    const inherited = { enabled: null, assigneeRequired: null, workerAccessEnabled: null };
    const path = `/subscriptions/companies/${first.company.id}`;
    const update = (body: object, token = platformToken) =>
      request('PATCH', path, { token, body: { planCode: 'history', status: 'active', ...body } });
    const current = (token: string) => request('GET', '/subscriptions/current', { token });
    const plans = () =>
      request<SubscriptionPlanResponseDto[]>('GET', '/subscriptions/plans', {
        token: platformToken,
      });
    expect((await plans()).body.map((plan) => plan.orderAssignment)).toEqual(
      Array(4).fill(disabled),
    );
    expect((await current(first.accessToken)).body).toMatchObject({ orderAssignment: disabled });

    await control.query(`UPDATE public.subscription_plans
      SET order_assignment_enabled = true, worker_order_access_enabled = true WHERE code = 'history'`);
    try {
      expect((await plans()).body.find((plan) => plan.code === 'history')?.orderAssignment).toEqual(
        defaults,
      );
      expect((await current(first.accessToken)).body).toMatchObject({ orderAssignment: defaults });
      const workerLocation = { enabled: true, latitude: 12, longitude: -34 };
      expect((await update({ workerLocation })).body).toMatchObject({
        workerLocation,
        orderAssignmentOverrides: inherited,
      });
      expect((await update({ planCode: 'essential', workerLocation })).status).toBe(400);
      expect(
        (
          await update({
            orderAssignmentOverrides: { assigneeRequired: true, workerAccessEnabled: false },
          })
        ).body,
      ).toMatchObject({
        workerLocation: { ...workerLocation, enabled: false },
        orderAssignment: { enabled: true, assigneeRequired: true, workerAccessEnabled: false },
        orderAssignmentOverrides: {
          enabled: null,
          assigneeRequired: true,
          workerAccessEnabled: false,
        },
      });
      expect((await current(second.accessToken)).body).toMatchObject({ orderAssignment: defaults });

      const off = await update({ orderAssignmentOverrides: { enabled: false } });
      expect(off.body).toMatchObject({ orderAssignment: disabled });
      const invalid = await update({ orderAssignmentOverrides: { workerAccessEnabled: true } });
      expect(invalid.status).toBe(400);
      expect(
        (await update({ orderAssignmentOverrides: { enabled: null, workerAccessEnabled: null } }))
          .body,
      ).toMatchObject({
        orderAssignment: { ...defaults, assigneeRequired: true },
        orderAssignmentOverrides: { ...inherited, assigneeRequired: true },
      });
      expect((await update({ planCode: 'essential' })).body).toMatchObject({
        orderAssignment: disabled,
        orderAssignmentOverrides: { ...inherited, assigneeRequired: true },
      });
      expect(
        (await update({ orderAssignmentOverrides: { assigneeRequired: null } })).body,
      ).toMatchObject({ orderAssignment: defaults, orderAssignmentOverrides: inherited });
      const context = await request('GET', '/auth/me', { token: first.accessToken });
      expect(context.body).toMatchObject({ subscription: { orderAssignment: defaults } });
      expect((await current(first.accessToken)).body).not.toHaveProperty(
        'orderAssignmentOverrides',
      );
      const companies = await request<Array<{ companyId: string }>>(
        'GET',
        '/subscriptions/companies',
        { token: platformToken },
      );
      expect(companies.body.find(({ companyId }) => companyId === first.company.id)).toMatchObject({
        orderAssignment: defaults,
        orderAssignmentOverrides: inherited,
      });
    } finally {
      await control.query(`UPDATE public.subscription_plans
        SET order_assignment_enabled = false, worker_order_access_enabled = false WHERE code = 'history'`);
    }
  });

  it('valida la configuración de asignación y reserva su edición a plataforma', async () => {
    const tenant = await provisionAndLogin('Asignación C', 'asigna.c@test.local', 'essential');
    const client = await request<ClientResponse>('POST', '/clients', {
      token: tenant.accessToken,
      body: { type: 'person', displayName: 'Cliente con historial' },
    });
    expect(client.status).toBe(201);
    const path = `/subscriptions/companies/${tenant.company.id}`;
    const change = (orderAssignmentOverrides: unknown, token = platformToken) =>
      request('PATCH', path, {
        token,
        body: { planCode: 'essential', status: 'active', orderAssignmentOverrides },
      });
    expect((await change({ enabled: true }, tenant.accessToken)).status).toBe(403);
    for (const invalid of [
      { assigneeRequired: true },
      { workerAccessEnabled: true },
      { enabled: false, assigneeRequired: true },
      { enabled: 'true' },
      { assigneeRequired: 1 },
      { workerAccessEnabled: 'false' },
      { other: true },
      null,
      [],
    ]) {
      expect((await change(invalid)).status).toBe(400);
    }
    await expect(
      control.query(`UPDATE public.subscription_plans
      SET order_assignee_required = true WHERE code = 'essential'`),
    ).rejects.toMatchObject({ code: '23514' });
    for (const settings of [
      { enabled: true, assigneeRequired: false, workerAccessEnabled: false },
      { enabled: true, assigneeRequired: false, workerAccessEnabled: true },
      { enabled: true, assigneeRequired: true, workerAccessEnabled: false },
      { enabled: true, assigneeRequired: true, workerAccessEnabled: true },
    ]) {
      const updated = await change(settings);
      expect(updated.status).toBe(200);
      expect(updated.body).toMatchObject({
        orderAssignment: settings,
        orderAssignmentOverrides: settings,
      });
    }
    expect((await change({ enabled: false })).body).toMatchObject({
      orderAssignment: { enabled: false, assigneeRequired: false, workerAccessEnabled: false },
      orderAssignmentOverrides: { enabled: false, assigneeRequired: true, workerAccessEnabled: true },
    });
    const existing = await request<ClientResponse>('GET', `/clients/${client.body.id}`, {
      token: tenant.accessToken,
    });
    expect(existing.status).toBe(200);
    expect(existing.body).toMatchObject({ id: client.body.id, displayName: client.body.displayName });
    expect((await change({ enabled: true })).body).toMatchObject({
      orderAssignment: { enabled: true, assigneeRequired: true, workerAccessEnabled: true },
    });
  });

  it('configures independent history tracking only through platform and exposes it to the tenant', async () => {
    const tenant = await provisionAndLogin(
      'Tracking History',
      'tracking.history@test.local',
      'history',
    );
    const path = `/subscriptions/companies/${tenant.company.id}`;
    const current = () =>
      request<Record<string, unknown>>('GET', '/subscriptions/current', {
        token: tenant.accessToken,
      });
    expect((await current()).body).toMatchObject({
      historyTrackOperationalStatus: false,
      historyTrackPayment: false,
    });
    for (const [statusTracking, paymentTracking] of [
      [true, false],
      [false, true],
      [true, true],
      [false, false],
    ]) {
      const settings = {
        historyTrackOperationalStatus: statusTracking,
        historyTrackPayment: paymentTracking,
      };
      const result = await request('PATCH', path, {
        token: platformToken,
        body: { planCode: 'history', status: 'active', ...settings },
      });
      expect(result.status).toBe(200);
      expect(result.body).toMatchObject(settings);
      expect((await current()).body).toMatchObject(settings);
      const context = await request<{ subscription: unknown }>('GET', '/auth/me', {
        token: tenant.accessToken,
      });
      expect(context.body.subscription).toMatchObject(settings);
    }
    const denied = await request('PATCH', path, {
      token: tenant.accessToken,
      body: { planCode: 'history', status: 'active', historyTrackPayment: true },
    });
    expect(denied.status).toBe(403);
    for (const invalid of [null, 'true', 1]) {
      expect(
        (
          await request('PATCH', path, {
            token: platformToken,
            body: { planCode: 'history', status: 'active', historyTrackPayment: invalid },
          })
        ).status,
      ).toBe(400);
    }
    await request('PATCH', path, {
      token: platformToken,
      body: { planCode: 'history', status: 'active', historyTrackPayment: true },
    });
    expect((await current()).body).toMatchObject({
      historyTrackOperationalStatus: false,
      historyTrackPayment: true,
    });
    for (const planCode of ['essential', 'control', 'invoicing', 'history']) {
      const changed = await request('PATCH', path, {
        token: platformToken,
        body: { planCode, status: 'active' },
      });
      expect(changed.status).toBe(200);
      expect(changed.body).toMatchObject({
        historyTrackOperationalStatus: false,
        historyTrackPayment: true,
      });
    }
    expect(
      (
        await request('PATCH', path, {
          token: platformToken,
          body: { planCode: 'essential', status: 'active', historyTrackPayment: false },
        })
      ).status,
    ).toBe(400);
    const explicit = await createCompany(
      'Tracking Explicit',
      'tracking.explicit@test.local',
      'history',
      { historyTrackOperationalStatus: true, historyTrackPayment: false },
    );
    expect(explicit.status).toBe(201);
    const companies = await request<Array<Record<string, unknown>>>(
      'GET',
      '/subscriptions/companies',
      { token: platformToken },
    );
    expect(companies.body.find((c) => c.companyId === explicit.body.id)).toMatchObject({
      historyTrackOperationalStatus: true,
      historyTrackPayment: false,
    });
    expect(
      (
        await createCompany('Tracking Invalid', 'tracking.invalid@test.local', 'essential', {
          historyTrackPayment: true,
        })
      ).status,
    ).toBe(400);
    const swagger = SwaggerModule.createDocument(app, new DocumentBuilder().build());
    for (const schema of [
      'SubscriptionResponseDto',
      'CompanySubscriptionResponseDto',
      'CreateCompanyDto',
      'ChangeSubscriptionDto',
    ]) {
      expect(JSON.stringify(swagger.components?.schemas?.[schema])).toContain(
        'historyTrackOperationalStatus',
      );
      expect(JSON.stringify(swagger.components?.schemas?.[schema])).toContain(
        'historyTrackPayment',
      );
    }
  });

  it('enforces independent tracking, persists untracked visits and preserves historical values across toggles', async () => {
    const tenant = await provisionAndLogin(
      'Tracking Orders',
      'tracking.orders@test.local',
      'history',
    );
    const token = tenant.accessToken;
    const subscription = `/subscriptions/companies/${tenant.company.id}`;
    const settings = async (operational: boolean, payment: boolean) => {
      expect(
        (
          await request('PATCH', subscription, {
            token: platformToken,
            body: {
              planCode: 'history',
              status: 'active',
              historyTrackOperationalStatus: operational,
              historyTrackPayment: payment,
            },
          })
        ).status,
      ).toBe(200);
    };
    const brand = await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
      token: platformToken,
      body: { name: 'Tracking Brand' },
    });
    const model = await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
      token: platformToken,
      body: { brandId: brand.body.id, name: 'Tracking Model' },
    });
    const client = await request<ClientResponse>('POST', '/clients', {
      token,
      body: { type: 'person', displayName: 'Tracking Client' },
    });
    const vehicle = await request<VehicleResponse>('POST', `/clients/${client.body.id}/vehicles`, {
      token,
      body: {
        brandId: brand.body.id,
        modelId: model.body.id,
        year: 2020,
        color: 'Gris',
        licensePlate: 'TRK-001',
        numeroSerie: 'ABCDEFG1234567890',
      },
    });
    const payload = {
      customerId: client.body.id,
      vehicleId: vehicle.body.id,
      workPerformed: 'Trabajo registrado',
    };
    const create = () =>
      request<HistoryOrderDetailDto>('POST', '/history-orders', { token, body: payload });
    const created: HistoryOrderDetailDto[] = [];
    for (const [operational, payment] of [
      [false, false],
      [true, false],
      [false, true],
      [true, true],
    ]) {
      await settings(operational!, payment!);
      const result = await create();
      expect(result.status).toBe(201);
      created.push(result.body);
      expect(result.body).toMatchObject({
        status: operational ? 'in_progress' : null,
        paymentStatus: payment ? 'pending' : null,
        tracking: { operationalStatusEnabled: operational, paymentEnabled: payment },
        actions: { edit: true, changePayment: payment },
      });
      const path = `/history-orders/${result.body.id}`;
      const changedPayment = await request<HistoryOrderDetailDto>(
        'PATCH',
        path + '/payment-status',
        { token, body: { paymentStatus: 'paid' } },
      );
      expect(changedPayment.status).toBe(payment ? 200 : 400);
      if (payment) expect(changedPayment.body.status).toBe(operational ? 'in_progress' : null);
      const changedStatus = await request<HistoryOrderDetailDto>('POST', path + '/status', {
        token,
        body: { status: 'completed' },
      });
      expect(changedStatus.status).toBe(operational ? 200 : 400);
      if (operational) expect(changedStatus.body.paymentStatus).toBe(payment ? 'paid' : null);
      for (const endpoint of ['/history-orders', '/service-history']) {
        expect((await request('GET', endpoint + '?status=completed', { token })).status).toBe(
          operational ? 200 : 400,
        );
        expect((await request('GET', endpoint + '?paymentStatus=paid', { token })).status).toBe(
          payment ? 200 : 400,
        );
        expect(
          (await request('GET', endpoint + '?vehicleId=' + vehicle.body.id, { token })).status,
        ).toBe(200);
      }
    }
    const empty = created[0]!;
    const original = created[3]!;
    const originalPath = `/history-orders/${original.id}`;
    await settings(false, false);
    const edit = await request<HistoryOrderDetailDto>('PATCH', originalPath, {
      token,
      body: { workPerformed: 'Corregido sin reabrir', externalFolio: 'EXT', mileageKm: 0 },
    });
    expect(edit.status).toBe(200);
    expect(edit.body).toMatchObject({
      status: 'completed',
      paymentStatus: null,
      mileageKm: 0,
      actions: { edit: true, changePayment: false, allowedStatuses: [] },
    });
    expect(
      edit.body.events.every((e) => e.paymentStatus === null && e.eventType !== 'payment'),
    ).toBe(true);
    for (const path of [originalPath, '/service-history/' + original.id]) {
      const result = await request('GET', path, { token });
      expect(result.body).toMatchObject({ paymentStatus: null });
      expect(JSON.stringify(result.body)).not.toMatch(/"paid"|"deposit"|"pending"|"payment"/);
    }
    for (const path of [
      '/history-orders',
      '/service-history',
      '/vehicles/' + vehicle.body.id + '/service-history',
    ]) {
      const list = await request<VehicleServiceHistoryDto>('GET', path, { token });
      expect(list.body.items.find((item) => item.id === original.id)).toMatchObject({
        paymentStatus: null,
      });
    }
    for (const bad of [{ status: 'completed' }, { paymentStatus: 'paid' }]) {
      expect((await request('PATCH', originalPath, { token, body: bad })).status).toBe(400);
      expect(
        (await request('POST', '/history-orders', { token, body: { ...payload, ...bad } })).status,
      ).toBe(400);
    }
    const shared = await request<{
      matches: Array<{ orders: Array<{ id: string; status: string | null }> }>;
    }>('GET', '/vehicles/history?numeroSerie=ABCDEFG1234567890', { token });
    expect(shared.body.matches[0]!.orders).toContainEqual(
      expect.objectContaining({ id: empty.id, status: null }),
    );
    await settings(true, true);
    const reloaded = await request<HistoryOrderDetailDto>('GET', `/history-orders/${empty.id}`, {
      token,
    });
    expect(reloaded.body).toMatchObject({
      status: null,
      paymentStatus: null,
      actions: { edit: true, changePayment: true },
    });
    expect(reloaded.body.actions.allowedStatuses).toContain('in_progress');
    const visits = await request<VehicleServiceHistoryDto>(
      'GET',
      `/vehicles/${vehicle.body.id}/service-history`,
      { token },
    );
    expect(visits.body.items.find((v) => v.id === empty.id)).toMatchObject({
      status: null,
      paymentStatus: null,
      tracking: { operationalStatusEnabled: true, paymentEnabled: true },
    });
    const initialized = await request<HistoryOrderDetailDto>(
      'POST',
      `/history-orders/${empty.id}/status`,
      { token, body: { status: 'completed' } },
    );
    expect(initialized.body).toMatchObject({ status: 'completed', paymentStatus: null });
    const payment = await request<HistoryOrderDetailDto>(
      'PATCH',
      `/history-orders/${empty.id}/payment-status`,
      { token, body: { paymentStatus: 'deposit' } },
    );
    expect(payment.body).toMatchObject({ status: 'completed', paymentStatus: 'deposit' });
    expect((await create()).body).toMatchObject({
      status: 'in_progress',
      paymentStatus: 'pending',
    });
    const visibleAgain = await request<HistoryOrderDetailDto>('GET', originalPath, { token });
    expect(visibleAgain.body.events).toContainEqual(
      expect.objectContaining({
        eventType: 'payment',
        paymentStatus: 'paid',
      }),
    );
    expect(visibleAgain.body).toMatchObject({
      status: 'completed',
      paymentStatus: 'paid',
      workPerformed: 'Corregido sin reabrir',
      actions: { edit: false },
    });
    const viewer = await createViewer(tenant.company.id, ['orders.view', 'vehicles.view']);
    expect(
      (await request<HistoryOrderDetailDto>('GET', originalPath, { token: viewer })).body.actions,
    ).toEqual({ edit: false, changePayment: false, allowedStatuses: [] });
    expect(
      (
        await request('POST', originalPath + '/status', {
          token: viewer,
          body: { status: 'in_progress' },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await request('PATCH', originalPath + '/payment-status', {
          token: viewer,
          body: { paymentStatus: 'paid' },
        })
      ).status,
    ).toBe(403);
    await request('PATCH', subscription, {
      token: platformToken,
      body: { planCode: 'history', status: 'suspended' },
    });
    expect((await request('GET', originalPath, { token })).status).toBe(401);
  });

  afterAll(async () => {
    if (app) await app.close();
    if (control?.isInitialized) {
      await resetPublicSchema(control);
      await control.destroy();
    }
  });

  it('prepara sesiones con historial seguro de rotación de refresh tokens', async () => {
    const columns = await control.query<Array<{ column_name: string }>>(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'auth_refresh_tokens'
       ORDER BY ordinal_position`,
    );
    expect(columns.map(({ column_name }) => column_name)).toEqual([
      'id',
      'session_id',
      'token_hash',
      'generation',
      'issued_at',
      'expires_at',
      'consumed_at',
      'revoked_at',
      'replaced_by_token_id',
    ]);

    const rawTokenColumn = await control.query<Array<{ column_name: string }>>(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name = 'auth_refresh_tokens'
         AND column_name IN ('token', 'token_value')`,
    );
    expect(rawTokenColumn).toHaveLength(0);
  });

  it('retira la recuperación OTP y su almacenamiento', async () => {
    const challengeTable = await control.query<Array<{ table_name: string | null }>>(
      "SELECT to_regclass('public.password_recovery_challenges')::text AS table_name",
    );
    expect(challengeTable[0]?.table_name).toBeNull();

    for (const path of [
      '/auth/password-recovery/request',
      '/auth/password-recovery/verify',
      '/auth/password-recovery/complete',
    ]) {
      expect((await request<unknown>('POST', path, { body: {} })).status).toBe(404);
    }

    const swagger = SwaggerModule.createDocument(app, new DocumentBuilder().build());
    expect(Object.keys(swagger.paths).some((path) => path.includes('password-recovery'))).toBe(
      false,
    );
  });

  it('documents the minimum search length in Swagger', () => {
    const swagger = SwaggerModule.createDocument(app, new DocumentBuilder().build());
    for (const path of ['/api/orders', '/api/history-orders', '/api/service-history']) {
      const parameters = swagger.paths[path]!.get!.parameters!;
      const search = parameters.find((p) => 'name' in p && p.name === 'search');
      expect(search).toMatchObject({
        name: 'search',
        required: false,
        schema: { default: '', maxLength: 100 },
      });
      expect(JSON.stringify(search)).toContain('desde tres caracteres');
    }
  });

  it('documenta en Swagger el comportamiento cobrable de cada concepto', () => {
    const swagger = SwaggerModule.createDocument(app, new DocumentBuilder().build());
    const inputSchema = JSON.stringify(swagger.components?.schemas?.OrderItemInputDto);
    const responseSchema = JSON.stringify(swagger.components?.schemas?.OrderItemResponseDto);

    expect(inputSchema).toContain('affectsOrderTotal');
    expect(inputSchema).toContain('true para servicios y false para productos');
    expect(responseSchema).toContain('forma parte del total por cobrar');
    expect(responseSchema).toContain('null significa desconocido');

    const createOrderSchema = JSON.stringify(swagger.components?.schemas?.CreateOrderDto);
    const orderSchema = JSON.stringify(swagger.components?.schemas?.OrderResponseDto);
    expect(createOrderSchema).toContain('externalFolio');
    expect(createOrderSchema).toContain('maxLength');
    expect(orderSchema).toContain('sistema externo');
  });

  it('aísla la configuración simulada, exige plan Facturación y audita sus cambios', async () => {
    const invoicing = await provisionAndLogin(
      'Facturación Simulada Alpha',
      'invoice.alpha@test.local',
      'invoicing',
    );
    const essential = await provisionAndLogin(
      'Facturación Simulada Esencial',
      'invoice.essential@test.local',
      'essential',
    );

    expect(
      (await request<unknown>('GET', '/invoices/settings', { token: essential.accessToken }))
        .status,
    ).toBe(403);
    expect(
      (
        await request<unknown>('PATCH', `/companies/${essential.company.id}/invoicing-mode`, {
          token: platformToken,
          body: { mode: 'simulation' },
        })
      ).status,
    ).toBe(403);

    const initial = await request<InvoiceSettingsResponse>('GET', '/invoices/settings', {
      token: invoicing.accessToken,
    });
    expect(initial.status).toBe(200);
    expect(initial.body).toMatchObject({
      mode: 'disabled',
      issuerType: 'person',
      currencyCode: 'MXN',
      isActive: false,
      readiness: { isIssuerProfileComplete: false },
    });

    const enabled = await request<PlatformInvoiceModeResponse>(
      'PATCH',
      `/companies/${invoicing.company.id}/invoicing-mode`,
      { token: platformToken, body: { mode: 'simulation' } },
    );
    expect(enabled.status).toBe(200);
    expect(enabled.body).toMatchObject({
      companyId: invoicing.company.id,
      mode: 'simulation',
      isIssuerProfileComplete: false,
    });

    const updated = await request<InvoiceSettingsResponse>('PATCH', '/invoices/settings', {
      token: invoicing.accessToken,
      body: {
        fiscalName: 'Persona Física de Demostración',
        taxId: 'LOPA900101AB1',
        fiscalRegimeCode: '612',
        fiscalPostalCode: '80000',
        defaultSeries: 'SIM',
        nextInternalFolio: 100,
        pricesIncludeTax: true,
        isActive: true,
      },
    });
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({
      mode: 'simulation',
      fiscalName: 'PERSONA FÍSICA DE DEMOSTRACIÓN',
      taxId: 'LOPA900101AB1',
      fiscalRegimeCode: '612',
      fiscalPostalCode: '80000',
      defaultSeries: 'SIM',
      nextInternalFolio: 100,
      pricesIncludeTax: true,
      currencyCode: 'MXN',
      isActive: true,
      readiness: {
        isIssuerProfileComplete: true,
        missingFields: [],
        validationIssues: [],
      },
    });

    const readOnlyAdmin = await request<{ user: UserResponse }>(
      'POST',
      `/companies/${invoicing.company.id}/users`,
      {
        token: platformToken,
        body: {
          fullName: 'Administrador fiscal de consulta',
          username: 'admin_fiscal_consulta',
          phone: '+526671119901',
          password: USER_PASSWORD,
          timezoneCode: 'America/Mazatlan',
          role: 'admin',
          templateCode: null,
          permissionCodes: ['invoices.view'],
        },
      },
    );
    expect(readOnlyAdmin.status).toBe(201);
    const temporaryAdmin = await login(readOnlyAdmin.body.user.loginName, USER_PASSWORD);
    expect(temporaryAdmin.status).toBe(200);
    expect(
      (
        await request<unknown>('PATCH', '/users/me/password', {
          token: temporaryAdmin.body.accessToken,
          body: { currentPassword: USER_PASSWORD, newPassword: PERMANENT_PASSWORD },
        })
      ).status,
    ).toBe(204);
    const activeAdmin = await login(readOnlyAdmin.body.user.loginName, PERMANENT_PASSWORD);
    expect(
      (await request<unknown>('GET', '/invoices/settings', { token: activeAdmin.body.accessToken }))
        .status,
    ).toBe(403);
    expect(
      (
        await request<unknown>('PATCH', '/invoices/settings', {
          token: activeAdmin.body.accessToken,
          body: { defaultSeries: 'NO' },
        })
      ).status,
    ).toBe(403);

    const schemas = await control.query<Array<{ id: string; schema_name: string }>>(
      'SELECT id::text, schema_name FROM public.companies WHERE id = ANY($1::uuid[])',
      [[invoicing.company.id, essential.company.id]],
    );
    const byId = new Map(schemas.map((row) => [row.id, row.schema_name]));
    const invoicingSchema = quoteIdentifier(byId.get(invoicing.company.id)!);
    const essentialSchema = quoteIdentifier(byId.get(essential.company.id)!);
    const invoicingRows = await control.query<Array<{ tax_id: string | null }>>(
      `SELECT tax_id FROM ${invoicingSchema}.invoice_settings WHERE id = 1`,
    );
    const essentialRows = await control.query<Array<{ tax_id: string | null }>>(
      `SELECT tax_id FROM ${essentialSchema}.invoice_settings WHERE id = 1`,
    );
    const auditRows = await control.query<Array<{ event_type: string }>>(
      `SELECT event_type FROM ${invoicingSchema}.invoice_settings_events ORDER BY created_at, id`,
    );
    expect(invoicingRows[0]?.tax_id).toBe('LOPA900101AB1');
    expect(essentialRows[0]?.tax_id).toBeNull();
    expect(auditRows.map(({ event_type }) => event_type)).toEqual([
      'mode_changed',
      'profile_updated',
    ]);

    const swagger = SwaggerModule.createDocument(app, new DocumentBuilder().build());
    expect(swagger.paths['/api/invoices/settings']).toBeDefined();
    expect(swagger.paths['/api/companies/{companyId}/invoicing-mode']).toBeDefined();
    const settingsSchema = JSON.stringify(swagger.components?.schemas?.InvoiceSettingsResponseDto);
    const readinessSchema = JSON.stringify(swagger.components?.schemas?.IssuerReadinessResponseDto);
    expect(settingsSchema).toContain('IssuerReadinessResponseDto');
    expect(readinessSchema).toContain('isIssuerProfileComplete');
    expect(settingsSchema).not.toContain('certificate');
    expect(settingsSchema).not.toContain('privateKey');
  });

  it('crea, recalcula, emite y cancela una simulación desde una orden terminada', async () => {
    const tenant = await provisionAndLogin(
      'Documentos Simulados Integration',
      'invoice.documents@test.local',
      'invoicing',
    );
    const tenantInvoiceSchema = quoteIdentifier(tenant.company.schemaName);
    const reconciliationIndexes = await control.query<Array<{ indexname: string }>>(
      `SELECT indexname
       FROM pg_indexes
       WHERE schemaname=$1
         AND indexname IN (
           'orders_paid_at_idx',
           'expenses_status_date_idx',
           'simulated_invoices_open_order_unique',
           'simulated_invoices_status_date_idx'
         )
       ORDER BY indexname`,
      [tenant.company.schemaName],
    );
    expect(reconciliationIndexes.map(({ indexname }) => indexname)).toEqual([
      'expenses_status_date_idx',
      'orders_paid_at_idx',
      'simulated_invoices_open_order_unique',
      'simulated_invoices_status_date_idx',
    ]);
    const controlPlan = await provisionAndLogin(
      'Control Sin Facturación Integration',
      'invoice.control@test.local',
      'control',
    );

    expect(
      (await request<unknown>('GET', '/invoices/catalogs', { token: controlPlan.accessToken }))
        .status,
    ).toBe(403);

    const controlUpgrade = await request<{
      planCode: string;
      features: string[];
      readOnlyFeatures: string[];
    }>('PATCH', `/subscriptions/companies/${controlPlan.company.id}`, {
      token: platformToken,
      body: {
        planCode: 'invoicing',
        status: 'active',
        reason: 'Validar habilitación inmediata de Facturación',
      },
    });
    expect(controlUpgrade.status).toBe(200);
    expect(controlUpgrade.body).toMatchObject({
      planCode: 'invoicing',
      readOnlyFeatures: [],
    });
    expect(controlUpgrade.body.features).toContain('invoicing');
    const incompleteSettings = await request<InvoiceSettingsResponse>('GET', '/invoices/settings', {
      token: controlPlan.accessToken,
    });
    expect(incompleteSettings.status).toBe(200);
    expect(incompleteSettings.body).toMatchObject({
      mode: 'simulation',
      isActive: false,
      readiness: { isIssuerProfileComplete: false },
    });
    expect(
      (
        await request<unknown>('POST', '/invoices', {
          token: controlPlan.accessToken,
          body: {
            orderId: '00000000-0000-4000-8000-000000000001',
            cfdiUseCode: 'G03',
            paymentFormCode: '03',
            paymentMethodCode: 'PUE',
          },
        })
      ).status,
    ).toBe(422);

    expect(
      (
        await request<PlatformInvoiceModeResponse>(
          'PATCH',
          `/companies/${tenant.company.id}/invoicing-mode`,
          { token: platformToken, body: { mode: 'simulation' } },
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await request<InvoiceSettingsResponse>('PATCH', '/invoices/settings', {
          token: tenant.accessToken,
          body: {
            fiscalName: 'Taller Emisor de Simulación',
            taxId: 'LOPA900101AB1',
            fiscalRegimeCode: '612',
            fiscalPostalCode: '80000',
            defaultSeries: 'SIM',
            nextInternalFolio: 25,
            pricesIncludeTax: true,
            isActive: true,
          },
        })
      ).status,
    ).toBe(200);

    const customer = await request<ClientResponse>('POST', '/clients', {
      token: tenant.accessToken,
      body: {
        type: 'person',
        displayName: 'Receptor de Simulación',
        taxId: 'GODE561231GR8',
        fiscalName: 'Receptor de Simulación',
        fiscalPostalCode: '80000',
        fiscalRegimeCode: '612',
        preferredCfdiUseCode: 'G03',
      },
    });
    expect(customer.status).toBe(201);
    expect(customer.body.fiscalReadiness.isReadyToInvoice).toBe(true);

    const brand = await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
      token: tenant.accessToken,
      body: { name: 'Marca Simulación Integration' },
    });
    const model = await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
      token: tenant.accessToken,
      body: { brandId: brand.body.id, name: 'Modelo Simulación Integration' },
    });
    const vehicle = await request<VehicleResponse>(
      'POST',
      `/clients/${customer.body.id}/vehicles`,
      {
        token: tenant.accessToken,
        body: {
          brandId: brand.body.id,
          modelId: model.body.id,
          year: 2026,
          color: 'Azul',
        },
      },
    );
    const order = await request<OrderResponse>('POST', '/orders', {
      token: tenant.accessToken,
      body: {
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        items: [
          {
            kind: 'service',
            description: 'Servicio demostrativo con IVA incluido',
            quantity: 1,
            unitPrice: 1160,
          },
        ],
      },
    });
    expect(order.status).toBe(201);
    expect(order.body).toMatchObject({
      billingStatus: 'not_invoiced',
      activeInvoiceId: null,
      invoiceSeries: null,
      invoiceFolio: null,
      invoiceIssuedAt: null,
      paymentMethodCode: null,
      isPaid: false,
    });

    const inProgress = await request<unknown>('POST', '/invoices', {
      token: tenant.accessToken,
      body: {
        orderId: order.body.id,
        cfdiUseCode: 'G03',
        paymentFormCode: '03',
        paymentMethodCode: 'PUE',
      },
    });
    expect(inProgress.status).toBe(422);

    const cancelledOrder = await request<OrderResponse>('POST', '/orders', {
      token: tenant.accessToken,
      body: {
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        items: [
          {
            kind: 'service',
            description: 'Orden cancelada no facturable',
            quantity: 1,
            unitPrice: 100,
          },
        ],
      },
    });
    expect(
      (
        await request<OrderResponse>('POST', `/orders/${cancelledOrder.body.id}/status`, {
          token: tenant.accessToken,
          body: { status: 'cancelled' },
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await request<unknown>('POST', '/invoices', {
          token: tenant.accessToken,
          body: {
            orderId: cancelledOrder.body.id,
            cfdiUseCode: 'G03',
            paymentFormCode: '03',
            paymentMethodCode: 'PUE',
          },
        })
      ).status,
    ).toBe(422);

    const completed = await request<OrderResponse>('POST', `/orders/${order.body.id}/status`, {
      token: tenant.accessToken,
      body: { status: 'completed' },
    });
    expect(completed.status).toBe(200);
    const pendingBeforeDraft = await request<{ items: OrderResponse[] }>(
      'GET',
      '/orders?pendingInvoicing=true',
      { token: tenant.accessToken },
    );
    expect(pendingBeforeDraft.status).toBe(200);
    expect(pendingBeforeDraft.body.items.map(({ id }) => id)).toContain(order.body.id);

    const created = await request<SimulatedInvoiceResponse>('POST', '/invoices', {
      token: tenant.accessToken,
      body: {
        orderId: order.body.id,
        cfdiUseCode: 'G03',
        paymentFormCode: '03',
        paymentMethodCode: 'PUE',
      },
    });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      orderId: order.body.id,
      status: 'draft',
      series: null,
      folio: null,
      documentLabel: 'Simulación sin validez fiscal',
      collectionStatus: 'pending',
      orderPaidAt: null,
      subtotal: '1000.00',
      transferredTax: '160.00',
      total: '1160.00',
      items: [
        expect.objectContaining({
          taxObjectCode: '02',
          taxCode: '002',
          factorTypeCode: 'Tasa',
          taxRate: '0.160000',
          baseAmount: '1000.00',
          taxAmount: '160.00',
          total: '1160.00',
        }),
      ],
    });
    expect(created.body).not.toHaveProperty('uuid');
    expect(created.body).not.toHaveProperty('satSeal');
    expect(created.body).not.toHaveProperty('xml');

    const draftReconciliation = await request<InvoiceReconciliationResponse>(
      'GET',
      '/invoices/summary?occurredFrom=2026-09-01&occurredTo=2026-10-31',
      { token: tenant.accessToken },
    );
    expect(draftReconciliation.status).toBe(200);
    expect(draftReconciliation.body).toMatchObject({
      pendingToInvoiceCount: 1,
      pendingToInvoiceOperationalAmount: '1160.00',
      activeDraftCount: 1,
      activeDraftOperationalAmount: '1160.00',
      issuedSimulationCount: 0,
      ppdPendingCollectionCount: 0,
    });

    const orderWithDraft = await request<OrderResponse>('GET', `/orders/${order.body.id}`, {
      token: tenant.accessToken,
    });
    expect(orderWithDraft.body).toMatchObject({
      billingStatus: 'draft',
      activeInvoiceId: created.body.id,
      invoiceSeries: null,
      invoiceFolio: null,
      invoiceIssuedAt: null,
      paymentMethodCode: 'PUE',
      isPaid: false,
    });
    const listedWithDraft = await request<{ items: OrderResponse[] }>('GET', '/orders', {
      token: tenant.accessToken,
    });
    expect(listedWithDraft.body.items.find(({ id }) => id === order.body.id)).toMatchObject({
      billingStatus: 'draft',
      activeInvoiceId: created.body.id,
    });
    const pendingWithDraft = await request<{ items: OrderResponse[] }>(
      'GET',
      '/orders?pendingInvoicing=true',
      { token: tenant.accessToken },
    );
    expect(pendingWithDraft.body.items.map(({ id }) => id)).not.toContain(order.body.id);

    expect(
      (
        await request<unknown>('POST', '/invoices', {
          token: tenant.accessToken,
          body: {
            orderId: order.body.id,
            cfdiUseCode: 'G03',
            paymentFormCode: '03',
            paymentMethodCode: 'PUE',
          },
        })
      ).status,
    ).toBe(409);

    const rejectedPueIssue = await request<unknown>(
      'POST',
      `/invoices/${created.body.id}/issue-simulation`,
      { token: tenant.accessToken },
    );
    expect(rejectedPueIssue.status).toBe(422);
    expect(JSON.stringify(rejectedPueIssue.body)).toContain('PUE');
    const unchangedDraft = await request<SimulatedInvoiceResponse>(
      'GET',
      `/invoices/${created.body.id}`,
      { token: tenant.accessToken },
    );
    expect(unchangedDraft.body.status).toBe('draft');
    expect(unchangedDraft.body.events.map(({ eventType }) => eventType)).toEqual(['created']);

    for (const status of ['in_progress', 'cancelled']) {
      const blocked = await request<unknown>('POST', `/orders/${order.body.id}/status`, {
        token: tenant.accessToken,
        body: { status },
      });
      expect(blocked.status).toBe(409);
      expect(JSON.stringify(blocked.body)).toContain(created.body.id);
    }

    const edited = await request<SimulatedInvoiceResponse>(
      'PATCH',
      `/invoices/${created.body.id}`,
      {
        token: tenant.accessToken,
        body: { paymentMethodCode: 'PPD', paymentFormCode: '99' },
      },
    );
    expect(edited.status).toBe(200);
    expect(edited.body).toMatchObject({ paymentMethodCode: 'PPD', paymentFormCode: '99' });

    const issued = await request<SimulatedInvoiceResponse>(
      'POST',
      `/invoices/${created.body.id}/issue-simulation`,
      { token: tenant.accessToken },
    );
    expect(issued.status).toBe(200);
    expect(issued.body).toMatchObject({
      status: 'issued',
      series: 'SIM',
      folio: 25,
      documentLabel: 'Simulación sin validez fiscal',
      collectionStatus: 'pending',
      orderPaidAt: null,
    });
    expect(issued.body.events.map(({ eventType }) => eventType)).toEqual([
      'created',
      'updated',
      'issued',
    ]);
    const orderWithIssuedSimulation = await request<OrderResponse>(
      'GET',
      `/orders/${order.body.id}`,
      { token: tenant.accessToken },
    );
    expect(orderWithIssuedSimulation.body).toMatchObject({
      billingStatus: 'issued',
      activeInvoiceId: created.body.id,
      invoiceSeries: 'SIM',
      invoiceFolio: 25,
      paymentMethodCode: 'PPD',
      isPaid: false,
    });
    expect(orderWithIssuedSimulation.body.invoiceIssuedAt).toBeTruthy();
    const repeatedIssue = await request<SimulatedInvoiceResponse>(
      'POST',
      `/invoices/${created.body.id}/issue-simulation`,
      { token: tenant.accessToken },
    );
    expect(repeatedIssue.status).toBe(200);
    expect(repeatedIssue.body.events.map(({ eventType }) => eventType)).toEqual([
      'created',
      'updated',
      'issued',
    ]);
    await control.query(
      `UPDATE ${tenantInvoiceSchema}.orders
       SET closed_at='2026-09-28T18:00:00.000Z'
       WHERE id=$1`,
      [order.body.id],
    );
    await control.query(
      `UPDATE ${tenantInvoiceSchema}.simulated_invoices
       SET issued_at='2026-10-04T18:00:00.000Z'
       WHERE id=$1`,
      [created.body.id],
    );
    const septemberProfitability = await request<ProfitabilityBillingReconciliationResponse>(
      'GET',
      '/profitability/billing-reconciliation?occurredFrom=2026-09-01&occurredTo=2026-09-30',
      { token: tenant.accessToken },
    );
    expect(septemberProfitability.status).toBe(200);
    expect(septemberProfitability.body).toMatchObject({
      completedOrderCount: 1,
      generatedOperationalAmount: '1160.00',
      issuedOrderCount: 1,
      issuedOrderOperationalAmount: '1160.00',
      pendingToInvoiceCount: 0,
      issuedSimulationSubtotal: '1000.00',
      issuedSimulationTax: '160.00',
      issuedSimulationTotal: '1160.00',
    });
    const octoberIssuance = await request<InvoiceReconciliationResponse>(
      'GET',
      '/invoices/summary?occurredFrom=2026-10-01&occurredTo=2026-10-31',
      { token: tenant.accessToken },
    );
    expect(octoberIssuance.body).toMatchObject({
      pendingToInvoiceCount: 0,
      activeDraftCount: 0,
      issuedSimulationCount: 1,
      issuedSimulationSubtotal: '1000.00',
      issuedSimulationTax: '160.00',
      issuedSimulationTotal: '1160.00',
      ppdPendingCollectionCount: 1,
      ppdPendingCollectionOperationalAmount: '1160.00',
    });
    const repeatedOctoberIssuance = await request<InvoiceReconciliationResponse>(
      'GET',
      '/invoices/summary?occurredFrom=2026-10-01&occurredTo=2026-10-31',
      { token: tenant.accessToken },
    );
    expect(repeatedOctoberIssuance.body).toEqual(octoberIssuance.body);
    const isolatedReconciliation = await request<InvoiceReconciliationResponse>(
      'GET',
      '/invoices/summary?occurredFrom=2026-10-01&occurredTo=2026-10-31',
      { token: controlPlan.accessToken },
    );
    expect(isolatedReconciliation.body).toMatchObject({
      pendingToInvoiceCount: 0,
      activeDraftCount: 0,
      issuedSimulationCount: 0,
      cancelledSimulationCount: 0,
      ppdPendingCollectionCount: 0,
    });
    for (const status of ['in_progress', 'cancelled']) {
      const blocked = await request<unknown>('POST', `/orders/${order.body.id}/status`, {
        token: tenant.accessToken,
        body: { status },
      });
      expect(blocked.status).toBe(409);
      expect(JSON.stringify(blocked.body)).toContain(created.body.id);
    }
    const paidWithPpd = await request<OrderResponse>(
      'PATCH',
      `/orders/${order.body.id}/payment-status`,
      { token: tenant.accessToken, body: { isPaid: true } },
    );
    expect(paidWithPpd.body.isPaid).toBe(true);
    expect(
      (
        await request<InvoiceReconciliationResponse>(
          'GET',
          '/invoices/summary?occurredFrom=2026-10-01&occurredTo=2026-10-31',
          { token: tenant.accessToken },
        )
      ).body.ppdPendingCollectionCount,
    ).toBe(0);
    const pendingWithPpd = await request<OrderResponse>(
      'PATCH',
      `/orders/${order.body.id}/payment-status`,
      { token: tenant.accessToken, body: { isPaid: false } },
    );
    expect(pendingWithPpd.body.isPaid).toBe(false);
    expect(
      (
        await request<unknown>('PATCH', `/invoices/${created.body.id}`, {
          token: tenant.accessToken,
          body: { cfdiUseCode: 'G03' },
        })
      ).status,
    ).toBe(400);

    const cancelled = await request<SimulatedInvoiceResponse>(
      'POST',
      `/invoices/${created.body.id}/cancel-simulation`,
      { token: tenant.accessToken },
    );
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.status).toBe('cancelled');
    expect(cancelled.body.events.map(({ eventType }) => eventType)).toEqual([
      'created',
      'updated',
      'issued',
      'cancelled',
    ]);
    await control.query(
      `UPDATE ${tenantInvoiceSchema}.simulated_invoices
       SET cancelled_at='2026-10-15T18:00:00.000Z'
       WHERE id=$1`,
      [created.body.id],
    );
    const cancelledReconciliation = await request<InvoiceReconciliationResponse>(
      'GET',
      '/invoices/summary?occurredFrom=2026-10-01&occurredTo=2026-10-31',
      { token: tenant.accessToken },
    );
    expect(cancelledReconciliation.body).toMatchObject({
      pendingToInvoiceCount: 1,
      activeDraftCount: 0,
      issuedSimulationCount: 0,
      cancelledSimulationCount: 1,
      cancelledSimulatedTotal: '1160.00',
      ppdPendingCollectionCount: 0,
    });
    const orderWithCancelledSimulation = await request<OrderResponse>(
      'GET',
      `/orders/${order.body.id}`,
      { token: tenant.accessToken },
    );
    expect(orderWithCancelledSimulation.body).toMatchObject({
      billingStatus: 'cancelled',
      activeInvoiceId: null,
      invoiceSeries: 'SIM',
      invoiceFolio: 25,
      paymentMethodCode: 'PPD',
    });
    expect(orderWithCancelledSimulation.body.invoiceIssuedAt).toBeTruthy();
    const pendingAfterCancellation = await request<{ items: OrderResponse[] }>(
      'GET',
      '/orders?pendingInvoicing=true',
      { token: tenant.accessToken },
    );
    expect(pendingAfterCancellation.body.items.map(({ id }) => id)).toContain(order.body.id);
    const repeatedCancellation = await request<SimulatedInvoiceResponse>(
      'POST',
      `/invoices/${created.body.id}/cancel-simulation`,
      { token: tenant.accessToken },
    );
    expect(repeatedCancellation.status).toBe(200);
    expect(repeatedCancellation.body.events.map(({ eventType }) => eventType)).toEqual([
      'created',
      'updated',
      'issued',
      'cancelled',
    ]);

    const schema = quoteIdentifier(tenant.company.schemaName);
    const stored = await control.query<
      Array<{ fiscal_uuid: string | null; sat_seal: string | null; xml: string | null }>
    >(
      `SELECT
         to_jsonb(invoice)->>'fiscal_uuid' AS fiscal_uuid,
         to_jsonb(invoice)->>'sat_seal' AS sat_seal,
         to_jsonb(invoice)->>'xml' AS xml
       FROM ${schema}.simulated_invoices invoice WHERE id=$1`,
      [created.body.id],
    );
    expect(stored[0]).toEqual({ fiscal_uuid: null, sat_seal: null, xml: null });

    const replacementDraft = await request<SimulatedInvoiceResponse>('POST', '/invoices', {
      token: tenant.accessToken,
      body: {
        orderId: order.body.id,
        cfdiUseCode: 'G03',
        paymentFormCode: '99',
        paymentMethodCode: 'PPD',
      },
    });
    expect(replacementDraft.status).toBe(201);
    const orderWithReplacementDraft = await request<OrderResponse>(
      'GET',
      `/orders/${order.body.id}`,
      { token: tenant.accessToken },
    );
    expect(orderWithReplacementDraft.body).toMatchObject({
      billingStatus: 'draft',
      activeInvoiceId: replacementDraft.body.id,
      invoiceSeries: null,
      invoiceFolio: null,
      invoiceIssuedAt: null,
      paymentMethodCode: 'PPD',
    });
    expect(
      (
        await request<InvoiceReconciliationResponse>(
          'GET',
          '/invoices/summary?occurredFrom=2026-09-01&occurredTo=2026-10-31',
          { token: tenant.accessToken },
        )
      ).body,
    ).toMatchObject({ pendingToInvoiceCount: 1, activeDraftCount: 1 });
    const pendingWithReplacementDraft = await request<{ items: OrderResponse[] }>(
      'GET',
      '/orders?pendingInvoicing=true',
      { token: tenant.accessToken },
    );
    expect(pendingWithReplacementDraft.body.items.map(({ id }) => id)).not.toContain(order.body.id);
    const cancelDraft = await request<unknown>(
      'POST',
      `/invoices/${replacementDraft.body.id}/cancel-simulation`,
      { token: tenant.accessToken },
    );
    expect(cancelDraft.status).toBe(400);
    expect(JSON.stringify(cancelDraft.body)).toContain('descartarse');
    const discarded = await request<SimulatedInvoiceResponse>(
      'POST',
      `/invoices/${replacementDraft.body.id}/discard-draft`,
      { token: tenant.accessToken },
    );
    expect(discarded.status).toBe(200);
    expect(discarded.body.status).toBe('discarded');
    expect(discarded.body.events.map(({ eventType }) => eventType)).toEqual([
      'created',
      'discarded',
    ]);
    const repeatedDiscard = await request<SimulatedInvoiceResponse>(
      'POST',
      `/invoices/${replacementDraft.body.id}/discard-draft`,
      { token: tenant.accessToken },
    );
    expect(repeatedDiscard.status).toBe(200);
    expect(repeatedDiscard.body.events.map(({ eventType }) => eventType)).toEqual([
      'created',
      'discarded',
    ]);
    const reopenedAfterDiscard = await request<OrderResponse>(
      'POST',
      `/orders/${order.body.id}/status`,
      { token: tenant.accessToken, body: { status: 'in_progress' } },
    );
    expect(reopenedAfterDiscard.status).toBe(200);
    expect(
      (
        await request<InvoiceReconciliationResponse>(
          'GET',
          '/invoices/summary?occurredFrom=2026-09-01&occurredTo=2026-10-31',
          { token: tenant.accessToken },
        )
      ).body,
    ).toMatchObject({ pendingToInvoiceCount: 0, activeDraftCount: 0 });
    expect(
      (
        await request<OrderResponse>('POST', `/orders/${order.body.id}/status`, {
          token: tenant.accessToken,
          body: { status: 'completed' },
        })
      ).status,
    ).toBe(200);
    const paidOrder = await request<OrderResponse>(
      'PATCH',
      `/orders/${order.body.id}/payment-status`,
      { token: tenant.accessToken, body: { isPaid: true } },
    );
    expect(paidOrder.body.isPaid).toBe(true);
    const pueDraftRequests = await Promise.all([
      request<SimulatedInvoiceResponse>('POST', '/invoices', {
        token: tenant.accessToken,
        body: {
          orderId: order.body.id,
          cfdiUseCode: 'G03',
          paymentFormCode: '03',
          paymentMethodCode: 'PUE',
        },
      }),
      request<SimulatedInvoiceResponse>('POST', '/invoices', {
        token: tenant.accessToken,
        body: {
          orderId: order.body.id,
          cfdiUseCode: 'G03',
          paymentFormCode: '03',
          paymentMethodCode: 'PUE',
        },
      }),
    ]);
    expect(pueDraftRequests.map(({ status }) => status).sort()).toEqual([201, 409]);
    const pueDraft = pueDraftRequests.find(({ status }) => status === 201)!;
    const pueIssued = await request<SimulatedInvoiceResponse>(
      'POST',
      `/invoices/${pueDraft.body.id}/issue-simulation`,
      { token: tenant.accessToken },
    );
    expect(pueIssued.body).toMatchObject({
      status: 'issued',
      paymentMethodCode: 'PUE',
      collectionStatus: 'paid',
    });
    await control.query(
      `UPDATE ${tenantInvoiceSchema}.simulated_invoices SET issued_at='2026-10-20T18:00:00Z' WHERE id=$1`,
      [pueDraft.body.id],
    );
    expect(
      (
        await request<InvoiceReconciliationResponse>(
          'GET',
          '/invoices/summary?occurredFrom=2026-09-01&occurredTo=2026-10-31',
          { token: tenant.accessToken },
        )
      ).body,
    ).toMatchObject({
      pendingToInvoiceCount: 0,
      activeDraftCount: 0,
      issuedSimulationCount: 1,
      ppdPendingCollectionCount: 0,
    });
    const blockedPending = await request<unknown>(
      'PATCH',
      `/orders/${order.body.id}/payment-status`,
      { token: tenant.accessToken, body: { isPaid: false } },
    );
    expect(blockedPending.status).toBe(409);
    expect(JSON.stringify(blockedPending.body)).toContain(pueDraft.body.id);
    expect(
      (
        await request<unknown>('POST', `/invoices/${pueDraft.body.id}/cancel-simulation`, {
          token: tenant.accessToken,
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await request<OrderResponse>('PATCH', `/orders/${order.body.id}/payment-status`, {
          token: tenant.accessToken,
          body: { isPaid: false },
        })
      ).body.isPaid,
    ).toBe(false);
    expect(
      (
        await request<unknown>('GET', `/orders/${order.body.id}`, {
          token: controlPlan.accessToken,
        })
      ).status,
    ).toBe(404);

    const downgraded = await request<{
      planCode: string;
      features: string[];
      readOnlyFeatures: string[];
    }>('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: {
        planCode: 'control',
        status: 'active',
        reason: 'Conservar simulaciones como historial de solo lectura',
      },
    });
    expect(downgraded.status).toBe(200);
    expect(downgraded.body.planCode).toBe('control');
    expect(downgraded.body.features).not.toContain('invoicing');
    expect(downgraded.body.readOnlyFeatures).toEqual(['invoicing']);

    const currentAfterDowngrade = await request<SubscriptionSummaryResponse>(
      'GET',
      '/subscriptions/current',
      { token: tenant.accessToken },
    );
    expect(currentAfterDowngrade.status).toBe(200);
    expect(currentAfterDowngrade.body).toMatchObject({
      planCode: 'control',
      readOnlyFeatures: ['invoicing'],
    });
    expect((await request<unknown>('GET', '/invoices', { token: tenant.accessToken })).status).toBe(
      200,
    );
    expect(
      (
        await request<unknown>('GET', '/profitability/billing-reconciliation', {
          token: tenant.accessToken,
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await request<SimulatedInvoiceResponse>('GET', `/invoices/${created.body.id}`, {
          token: tenant.accessToken,
        })
      ).body.status,
    ).toBe('cancelled');
    expect(
      (await request<unknown>('GET', '/invoices/settings', { token: tenant.accessToken })).status,
    ).toBe(403);
    expect(
      (
        await request<unknown>('PATCH', `/invoices/${created.body.id}`, {
          token: tenant.accessToken,
          body: { cfdiUseCode: 'G03' },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await request<unknown>('POST', `/invoices/${created.body.id}/issue-simulation`, {
          token: tenant.accessToken,
        })
      ).status,
    ).toBe(403);

    const essential = await request<{
      planCode: string;
      readOnlyFeatures: string[];
    }>('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: {
        planCode: 'essential',
        status: 'active',
        reason: 'Ocultar módulos avanzados sin eliminar información',
      },
    });
    expect(essential.body).toMatchObject({ planCode: 'essential', readOnlyFeatures: [] });
    expect((await request<unknown>('GET', '/invoices', { token: tenant.accessToken })).status).toBe(
      403,
    );
    expect(
      (
        await request<unknown>('GET', '/profitability/billing-reconciliation', {
          token: tenant.accessToken,
        })
      ).status,
    ).toBe(403);
    expect(
      (await request<unknown>('GET', '/catalogs/concepts', { token: tenant.accessToken })).status,
    ).toBe(403);

    const restored = await request<{
      planCode: string;
      readOnlyFeatures: string[];
    }>('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: {
        planCode: 'invoicing',
        status: 'active',
        reason: 'Restaurar Facturación sin perder datos',
      },
    });
    expect(restored.body).toMatchObject({ planCode: 'invoicing', readOnlyFeatures: [] });
    expect(
      (
        await request<InvoiceSettingsResponse>('GET', '/invoices/settings', {
          token: tenant.accessToken,
        })
      ).body.mode,
    ).toBe('simulation');

    const planHistory = await control.query<
      Array<{ previous_plan_code: string | null; new_plan_code: string; reason: string | null }>
    >(
      `SELECT previous_plan_code, new_plan_code, reason
       FROM public.company_subscription_history
       WHERE company_id=$1 ORDER BY changed_at,id`,
      [tenant.company.id],
    );
    expect(planHistory).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          previous_plan_code: 'invoicing',
          new_plan_code: 'control',
        }),
        expect.objectContaining({
          previous_plan_code: 'control',
          new_plan_code: 'essential',
        }),
        expect.objectContaining({
          previous_plan_code: 'essential',
          new_plan_code: 'invoicing',
        }),
      ]),
    );

    const swagger = SwaggerModule.createDocument(app, new DocumentBuilder().build());
    expect(swagger.paths['/api/invoices']).toBeDefined();
    expect(swagger.paths['/api/invoices/catalogs']).toBeDefined();
    expect(swagger.paths['/api/invoices/{id}/issue-simulation']).toBeDefined();
    expect(swagger.paths['/api/invoices/{id}/cancel-simulation']).toBeDefined();
    expect(swagger.paths['/api/invoices/{id}/discard-draft']).toBeDefined();
    const documentSchema = JSON.stringify(swagger.components?.schemas?.SimulatedInvoiceResponseDto);
    const orderSchema = JSON.stringify(swagger.components?.schemas?.OrderResponseDto);
    expect(documentSchema).toContain('Simulación sin validez fiscal');
    expect(documentSchema).toContain('collectionStatus');
    expect(documentSchema).toContain('orderPaidAt');
    expect(orderSchema).toContain('billingStatus');
    expect(orderSchema).toContain('activeInvoiceId');
    expect(orderSchema).toContain('invoiceSeries');
    expect(orderSchema).toContain('invoiceFolio');
    expect(orderSchema).toContain('invoiceIssuedAt');
    expect(orderSchema).toContain('paymentMethodCode');
    expect(documentSchema).not.toContain('fiscalUuid');
    expect(documentSchema).not.toContain('satSeal');
  });

  it('revierte compañía, schema y versión si falla el aprovisionamiento', async () => {
    const schemasBefore = await tenantSchemaNames();
    const result = await createCompany('Rollback Integration', PLATFORM_EMAIL);

    expect(result.status).toBe(409);
    const companyRows = await control.query<unknown[]>(
      'SELECT 1 FROM public.companies WHERE name = $1',
      ['Rollback Integration'],
    );
    const versionRows = await control.query<unknown[]>(
      `SELECT 1 FROM public.tenant_schema_versions v
       JOIN public.companies c ON c.id = v.company_id
       WHERE c.name = $1`,
      ['Rollback Integration'],
    );
    expect(await tenantSchemaNames()).toEqual(schemasBefore);
    expect(companyRows).toHaveLength(0);
    expect(versionRows).toHaveLength(0);
  });

  it('rechaza un schema físico duplicado sin registrar la compañía', async () => {
    await control.query('CREATE SCHEMA "_9999_mul_duplicate_integration"');
    await control.query("SELECT setval('public.tenant_schema_number_seq', 9999, false)");
    const duplicate = await createCompany('Duplicate Integration', 'duplicate.attempt@test.local');
    expect(duplicate.status).toBe(409);

    const companies = await control.query<unknown[]>(
      'SELECT 1 FROM public.companies WHERE name = $1',
      ['Duplicate Integration'],
    );
    const attemptedUsers = await control.query<unknown[]>(
      'SELECT 1 FROM public.users WHERE email = $1',
      ['duplicate.attempt@test.local'],
    );
    expect(companies).toHaveLength(0);
    expect(attemptedUsers).toHaveLength(0);
  });

  it('aísla los clientes de dos tenants incluso al consultar un id ajeno', async () => {
    const alpha = await provisionAndLogin('Alpha Integration', 'alpha.admin@test.local');
    const beta = await provisionAndLogin('Beta Integration', 'beta.admin@test.local');

    const alphaClient = await request<ClientResponse>('POST', '/clients', {
      token: alpha.accessToken,
      body: { type: 'person', displayName: 'Cliente exclusivo Alpha' },
    });
    const betaClient = await request<ClientResponse>('POST', '/clients', {
      token: beta.accessToken,
      body: { type: 'person', displayName: 'Cliente exclusivo Beta' },
    });
    expect(alphaClient.status).toBe(201);
    expect(betaClient.status).toBe(201);

    const alphaList = await listClients(alpha.accessToken);
    const betaList = await listClients(beta.accessToken);
    expect(alphaList.body.items.map((client) => client.id)).toEqual([alphaClient.body.id]);
    expect(betaList.body.items.map((client) => client.id)).toEqual([betaClient.body.id]);

    const foreignLookup = await request<unknown>('GET', `/clients/${betaClient.body.id}`, {
      token: alpha.accessToken,
    });
    expect(foreignLookup.status).toBe(404);

    const [alphaRows, betaRows] = await Promise.all([
      control.query<Array<{ display_name: string }>>(
        `SELECT display_name FROM ${quoteIdentifier(alpha.company.schemaName)}.customers`,
      ),
      control.query<Array<{ display_name: string }>>(
        `SELECT display_name FROM ${quoteIdentifier(beta.company.schemaName)}.customers`,
      ),
    ]);
    expect(alphaRows).toEqual([{ display_name: 'Cliente exclusivo Alpha' }]);
    expect(betaRows).toEqual([{ display_name: 'Cliente exclusivo Beta' }]);
  });

  it('busca teléfonos normalizados sin alterar texto, paginación ni aislamiento', async () => {
    const alpha = await provisionAndLogin('Phone Alpha', 'phone.alpha@test.local', 'history');
    const beta = await provisionAndLogin('Phone Beta', 'phone.beta@test.local');
    const create = async (token: string, displayName: string, phone: string | null) => {
      const response = await request<ClientResponse>('POST', '/clients', {
        token,
        body: { type: 'person', displayName, phone },
      });
      expect(response.status).toBe(201);
      return response.body.id;
    };
    const first = await create(alpha.accessToken, 'Teléfono principal', '+52 (667) 123-45-67');
    const second = await create(alpha.accessToken, 'Teléfono compartido', '6671234567');
    const inactive = await create(alpha.accessToken, 'Teléfono inactivo', '667 123 45 67');
    expect(
      (
        await request('PATCH', `/clients/${inactive}`, {
          token: alpha.accessToken,
          body: { isActive: false },
        })
      ).status,
    ).toBe(200);
    const literal = await create(alpha.accessToken, "Ana1234 O'Connor 100%_\\", null);
    await create(beta.accessToken, 'Otro taller', '+52 (667) 123-45-67');
    const search = (term: string, extra = '') =>
      request<PaginatedClients>('GET', `/clients?search=${encodeURIComponent(term)}${extra}`, {
        token: alpha.accessToken,
      });
    for (const term of ['6671234567', '(667) 123-45-67', '4567', '45-67']) {
      const result = await search(term);
      expect(result.status).toBe(200);
      expect(result.body.totalItems).toBe(2);
      expect(new Set(result.body.items.map((item) => item.id))).toEqual(new Set([first, second]));
    }
    for (const term of ['+52 667 123 45 67', '526671234567']) {
      expect((await search(term)).body.items.map((item) => item.id)).toEqual([first]);
    }
    const page1 = await search('45-67', '&limit=1&page=1');
    const page2 = await search('45-67', '&limit=1&page=2');
    expect(page1.body.totalItems).toBe(2);
    expect(page2.body.totalItems).toBe(2);
    expect([...page1.body.items, ...page2.body.items].map((item) => item.id)).toEqual([
      second,
      first,
    ]);
    expect((await search('45-67', '&isActive=false')).body.items.map((item) => item.id)).toEqual([
      inactive,
    ]);
    for (const term of ['Ana1234', "O'Connor", '100%', '%_\\']) {
      const result = await search(term);
      expect(result.body.items.map((item) => item.id)).toEqual([literal]);
    }
    for (const term of ['+ - ()', '----', '12+34567', '1234 ext 56', '4-56']) {
      expect((await search(term)).body.totalItems).toBe(0);
    }
    for (const term of ['', '   ']) expect((await search(term)).body.totalItems).toBe(3);
    expect((await search('x'.repeat(100))).status).toBe(200);
    expect((await search('x'.repeat(101))).status).toBe(400);
    const stored = await control.query<Array<{ phone: string | null }>>(
      `SELECT phone FROM ${quoteIdentifier(alpha.company.schemaName)}.customers WHERE id = $1`,
      [first],
    );
    expect(stored[0]?.phone).toBe('+52 (667) 123-45-67');
  });

  it('normaliza el perfil fiscal y valida el régimen para personas físicas y morales', async () => {
    const alpha = await provisionAndLogin('Fiscal Alpha Integration', 'fiscal.alpha@test.local');
    const beta = await provisionAndLogin('Fiscal Beta Integration', 'fiscal.beta@test.local');

    const personRegimes = await request<FiscalRegimeResponse[]>(
      'GET',
      '/clients/fiscal-regimes?customerType=person',
      { token: alpha.accessToken },
    );
    expect(personRegimes.status).toBe(200);
    expect(personRegimes.body.some((regime) => regime.code === '612')).toBe(true);
    expect(personRegimes.body.some((regime) => regime.code === '601')).toBe(false);

    const personUses = await request<CfdiUseResponse[]>(
      'GET',
      '/clients/cfdi-uses?customerType=person&fiscalRegimeCode=612',
      { token: alpha.accessToken },
    );
    expect(personUses.status).toBe(200);
    expect(personUses.body.map(({ code }) => code)).toEqual(
      expect.arrayContaining(['G01', 'G03', 'S01', 'CP01']),
    );
    expect(personUses.body.map(({ code }) => code)).not.toContain('CN01');
    expect(personUses.body.every(({ isActive }) => isActive)).toBe(true);

    const companyUses = await request<CfdiUseResponse[]>(
      'GET',
      '/clients/cfdi-uses?customerType=company&fiscalRegimeCode=601',
      { token: alpha.accessToken },
    );
    expect(companyUses.status).toBe(200);
    expect(companyUses.body.map(({ code }) => code)).toEqual(
      expect.arrayContaining(['G01', 'G03', 'S01', 'CP01']),
    );
    expect(companyUses.body.map(({ code }) => code)).not.toContain('D01');

    const payrollUses = await request<CfdiUseResponse[]>(
      'GET',
      '/clients/cfdi-uses?customerType=person&fiscalRegimeCode=605',
      { token: alpha.accessToken },
    );
    expect(payrollUses.status).toBe(200);
    expect(payrollUses.body.map(({ code }) => code)).toEqual(
      expect.arrayContaining(['D01', 'S01', 'CP01', 'CN01']),
    );
    expect(payrollUses.body.map(({ code }) => code)).not.toContain('G01');

    const created = await request<ClientResponse>('POST', '/clients', {
      token: alpha.accessToken,
      body: {
        type: 'person',
        displayName: 'Cliente Fiscal Alpha',
        taxId: 'lopa900101ab1',
        fiscalName: '  Ana   López Pérez ',
        fiscalPostalCode: '80000',
        fiscalRegimeCode: '612',
        preferredCfdiUseCode: 'g03',
      },
    });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      fiscalName: 'ANA LÓPEZ PÉREZ',
      fiscalPostalCode: '80000',
      fiscalRegimeCode: '612',
      preferredCfdiUseCode: 'G03',
      fiscalReadiness: {
        isFiscalProfileComplete: true,
        isReadyToInvoice: true,
        missingFields: [],
        validationIssues: [],
      },
    });

    const companyCreated = await request<ClientResponse>('POST', '/clients', {
      token: alpha.accessToken,
      body: {
        type: 'company',
        displayName: 'Empresa Fiscal Alpha',
        taxId: 'fsa010101ab1',
        fiscalName: '  Empresa Fiscal Alpha, S.A. de C.V. ',
        fiscalPostalCode: '80000',
        fiscalRegimeCode: '601',
        preferredCfdiUseCode: 'G03',
      },
    });
    expect(companyCreated.status).toBe(201);
    expect(companyCreated.body).toMatchObject({
      type: 'company',
      taxId: 'FSA010101AB1',
      fiscalRegimeCode: '601',
      preferredCfdiUseCode: 'G03',
      fiscalReadiness: {
        isFiscalProfileComplete: true,
        isReadyToInvoice: true,
      },
    });

    const partial = await request<ClientResponse>('POST', '/clients', {
      token: alpha.accessToken,
      body: { type: 'person', displayName: 'Cliente fiscal pendiente' },
    });
    expect(partial.status).toBe(201);
    expect(partial.body.fiscalReadiness).toMatchObject({
      isFiscalProfileComplete: false,
      isReadyToInvoice: false,
      validationIssues: [],
    });
    expect(partial.body.fiscalReadiness.missingFields.map(({ code }) => code)).toEqual([
      'RFC_REQUIRED',
      'FISCAL_NAME_REQUIRED',
      'FISCAL_POSTAL_CODE_REQUIRED',
      'FISCAL_REGIME_REQUIRED',
      'CFDI_USE_REQUIRED',
    ]);

    const incompatible = await request<unknown>('POST', '/clients', {
      token: alpha.accessToken,
      body: {
        type: 'person',
        displayName: 'Régimen incompatible',
        fiscalRegimeCode: '601',
      },
    });
    expect(incompatible.status).toBe(400);

    const missingRegime = await request<unknown>('POST', '/clients', {
      token: alpha.accessToken,
      body: {
        type: 'person',
        displayName: 'Uso sin régimen',
        preferredCfdiUseCode: 'G03',
      },
    });
    expect(missingRegime.status).toBe(400);

    const unknownUse = await request<unknown>('POST', '/clients', {
      token: alpha.accessToken,
      body: {
        type: 'person',
        displayName: 'Uso inexistente',
        fiscalRegimeCode: '612',
        preferredCfdiUseCode: 'ZZZ',
      },
    });
    expect(unknownUse.status).toBe(400);

    const incompatiblePersonType = await request<unknown>('POST', '/clients', {
      token: alpha.accessToken,
      body: {
        type: 'company',
        displayName: 'Uso personal en empresa',
        fiscalRegimeCode: '601',
        preferredCfdiUseCode: 'D01',
      },
    });
    expect(incompatiblePersonType.status).toBe(400);

    const incompatibleUseRegime = await request<unknown>('POST', '/clients', {
      token: alpha.accessToken,
      body: {
        type: 'person',
        displayName: 'Uso incompatible con régimen',
        fiscalRegimeCode: '605',
        preferredCfdiUseCode: 'G01',
      },
    });
    expect(incompatibleUseRegime.status).toBe(400);

    await control.query("UPDATE public.sat_cfdi_uses SET is_active = false WHERE code = 'S01'");
    try {
      const inactiveUse = await request<unknown>('POST', '/clients', {
        token: alpha.accessToken,
        body: {
          type: 'person',
          displayName: 'Uso inactivo',
          fiscalRegimeCode: '612',
          preferredCfdiUseCode: 'S01',
        },
      });
      expect(inactiveUse.status).toBe(400);
    } finally {
      await control.query("UPDATE public.sat_cfdi_uses SET is_active = true WHERE code = 'S01'");
    }

    const cleared = await request<ClientResponse>('PATCH', `/clients/${created.body.id}`, {
      token: alpha.accessToken,
      body: { preferredCfdiUseCode: null },
    });
    expect(cleared.status).toBe(200);
    expect(cleared.body.preferredCfdiUseCode).toBeNull();
    expect(cleared.body.fiscalReadiness).toMatchObject({
      isFiscalProfileComplete: true,
      isReadyToInvoice: false,
    });
    expect(cleared.body.fiscalReadiness.missingFields).toEqual([
      expect.objectContaining({ code: 'CFDI_USE_REQUIRED', field: 'preferredCfdiUseCode' }),
    ]);

    await control.query(
      "UPDATE public.sat_fiscal_regimes SET is_active = false WHERE code = '612'",
    );
    try {
      const inactiveRegime = await request<ClientResponse>('GET', `/clients/${created.body.id}`, {
        token: alpha.accessToken,
      });
      expect(inactiveRegime.status).toBe(200);
      expect(inactiveRegime.body.fiscalReadiness.validationIssues).toContainEqual(
        expect.objectContaining({ code: 'FISCAL_REGIME_INACTIVE' }),
      );
      expect(inactiveRegime.body.fiscalReadiness.isFiscalProfileComplete).toBe(false);

      const ordinaryEditWithStaleCatalog = await request<ClientResponse>(
        'PATCH',
        `/clients/${created.body.id}`,
        {
          token: alpha.accessToken,
          body: {
            type: 'person',
            displayName: 'Cliente Fiscal Alpha actualizado',
            taxId: 'LOPA900101AB1',
            fiscalName: 'ANA LÓPEZ PÉREZ',
            fiscalPostalCode: '80000',
            fiscalRegimeCode: '612',
            preferredCfdiUseCode: null,
          },
        },
      );
      expect(ordinaryEditWithStaleCatalog.status).toBe(200);
      expect(ordinaryEditWithStaleCatalog.body.fiscalReadiness.validationIssues).toContainEqual(
        expect.objectContaining({ code: 'FISCAL_REGIME_INACTIVE' }),
      );
    } finally {
      await control.query(
        "UPDATE public.sat_fiscal_regimes SET is_active = true WHERE code = '612'",
      );
    }

    await request<ClientResponse>('PATCH', `/clients/${created.body.id}`, {
      token: alpha.accessToken,
      body: { preferredCfdiUseCode: 'G03' },
    });
    await control.query(
      "DELETE FROM public.sat_cfdi_use_fiscal_regimes WHERE cfdi_use_code = 'G03' AND fiscal_regime_code = '612'",
    );
    try {
      const incompatibleStoredUse = await request<ClientResponse>(
        'GET',
        `/clients/${created.body.id}`,
        { token: alpha.accessToken },
      );
      expect(incompatibleStoredUse.status).toBe(200);
      expect(incompatibleStoredUse.body.fiscalReadiness.validationIssues).toContainEqual(
        expect.objectContaining({ code: 'CFDI_USE_INCOMPATIBLE_WITH_FISCAL_REGIME' }),
      );
      expect(incompatibleStoredUse.body.fiscalReadiness.isReadyToInvoice).toBe(false);
    } finally {
      await control.query(
        `INSERT INTO public.sat_cfdi_use_fiscal_regimes
          (cfdi_use_code, fiscal_regime_code)
         VALUES ('G03', '612')
         ON CONFLICT DO NOTHING`,
      );
    }

    const readinessColumns = await control.query<Array<{ column_name: string }>>(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = $1 AND table_name = 'customers'
         AND column_name IN ('is_fiscal_profile_complete', 'is_ready_to_invoice')`,
      [alpha.company.schemaName],
    );
    expect(readinessColumns).toEqual([]);

    const foreignLookup = await request<unknown>('GET', `/clients/${created.body.id}`, {
      token: beta.accessToken,
    });
    expect(foreignLookup.status).toBe(404);
    const foreignUpdate = await request<unknown>('PATCH', `/clients/${created.body.id}`, {
      token: beta.accessToken,
      body: { fiscalPostalCode: '81000' },
    });
    expect(foreignUpdate.status).toBe(404);

    const betaList = await listClients(beta.accessToken);
    expect(betaList.body.items).toHaveLength(0);

    const swagger = SwaggerModule.createDocument(app, new DocumentBuilder().build());
    const fiscalRegimesPath = Object.entries(swagger.paths).find(([path]) =>
      path.endsWith('/clients/fiscal-regimes'),
    )?.[1];
    const cfdiUsesPath = Object.entries(swagger.paths).find(([path]) =>
      path.endsWith('/clients/cfdi-uses'),
    )?.[1];
    expect(fiscalRegimesPath?.get).toBeDefined();
    expect(cfdiUsesPath?.get).toBeDefined();
    expect(JSON.stringify(fiscalRegimesPath?.get?.parameters)).toContain('customerType');
    expect(JSON.stringify(cfdiUsesPath?.get?.parameters)).toContain('customerType');
    expect(JSON.stringify(cfdiUsesPath?.get?.parameters)).toContain('fiscalRegimeCode');

    const schemas = swagger.components?.schemas as
      | Record<
          string,
          {
            properties?: Record<
              string,
              { nullable?: boolean; minLength?: number; maxLength?: number }
            >;
          }
        >
      | undefined;
    const expectedFiscalFields = {
      fiscalName: { minLength: 2, maxLength: 180 },
      fiscalPostalCode: { minLength: 5, maxLength: 5 },
      fiscalRegimeCode: { minLength: 3, maxLength: 3 },
      preferredCfdiUseCode: { minLength: 3, maxLength: 4 },
    };
    for (const schemaName of ['CreateClientDto', 'UpdateClientDto', 'ClientResponseDto']) {
      for (const [field, limits] of Object.entries(expectedFiscalFields)) {
        expect(schemas?.[schemaName]?.properties?.[field]).toMatchObject({
          nullable: true,
          ...limits,
        });
      }
    }
    const cfdiUseSchema = JSON.stringify(swagger.components?.schemas?.CfdiUseResponseDto);
    expect(cfdiUseSchema).toContain('description');
    expect(cfdiUseSchema).toContain('validFrom');
    const readinessSchema = JSON.stringify(swagger.components?.schemas?.FiscalReadinessResponseDto);
    expect(readinessSchema).toContain('isFiscalProfileComplete');
    expect(readinessSchema).toContain('isReadyToInvoice');
    expect(readinessSchema).toContain('missingFields');
    expect(readinessSchema).toContain('validationIssues');
  });

  it('valida la estructura y el tipo del RFC sin consultar el padrón del SAT', async () => {
    const alpha = await provisionAndLogin('RFC Alpha Integration', 'rfc.alpha@test.local');
    const beta = await provisionAndLogin('RFC Beta Integration', 'rfc.beta@test.local');

    const person = await request<ClientResponse>('POST', '/clients', {
      token: alpha.accessToken,
      body: {
        type: 'person',
        displayName: 'Persona con RFC',
        taxId: '  lopa900101ab1  ',
      },
    });
    expect(person.status).toBe(201);
    expect(person.body.taxId).toBe('LOPA900101AB1');

    const company = await request<ClientResponse>('POST', '/clients', {
      token: alpha.accessToken,
      body: { type: 'company', displayName: 'Empresa con RFC', taxId: 'mda010101ab1' },
    });
    expect(company.status).toBe(201);
    expect(company.body.taxId).toBe('MDA010101AB1');

    const genericNational = await request<ClientResponse>('POST', '/clients', {
      token: alpha.accessToken,
      body: {
        type: 'company',
        displayName: 'Público general',
        taxId: 'XAXX010101000',
      },
    });
    expect(genericNational.status).toBe(201);
    expect(genericNational.body.fiscalReadiness.missingFields).not.toContainEqual(
      expect.objectContaining({ field: 'taxId' }),
    );
    expect(genericNational.body.fiscalReadiness.validationIssues).not.toContainEqual(
      expect.objectContaining({ field: 'taxId' }),
    );

    const genericForeign = await request<ClientResponse>('POST', '/clients', {
      token: alpha.accessToken,
      body: {
        type: 'person',
        displayName: 'Residente extranjero',
        taxId: 'XEXX010101000',
      },
    });
    expect(genericForeign.status).toBe(201);
    expect(genericForeign.body.fiscalReadiness.missingFields).not.toContainEqual(
      expect.objectContaining({ field: 'taxId' }),
    );
    expect(genericForeign.body.fiscalReadiness.validationIssues).not.toContainEqual(
      expect.objectContaining({ field: 'taxId' }),
    );

    const emptyRfc = await request<ClientResponse>('POST', '/clients', {
      token: alpha.accessToken,
      body: { type: 'person', displayName: 'RFC vacío', taxId: '' },
    });
    expect(emptyRfc.status).toBe(201);
    expect(emptyRfc.body.taxId).toBeNull();

    const nullRfc = await request<ClientResponse>('POST', '/clients', {
      token: alpha.accessToken,
      body: { type: 'company', displayName: 'RFC nulo', taxId: null },
    });
    expect(nullRfc.status).toBe(201);
    expect(nullRfc.body.taxId).toBeNull();

    const invalidStructure = await request<unknown>('POST', '/clients', {
      token: alpha.accessToken,
      body: { type: 'person', displayName: 'RFC inválido', taxId: 'INVALIDO123' },
    });
    expect(invalidStructure.status).toBe(400);

    const moralAsPerson = await request<unknown>('POST', '/clients', {
      token: alpha.accessToken,
      body: { type: 'person', displayName: 'Moral como física', taxId: 'ABC010101AB1' },
    });
    expect(moralAsPerson.status).toBe(400);

    const personAsCompany = await request<unknown>('POST', '/clients', {
      token: alpha.accessToken,
      body: { type: 'company', displayName: 'Física como moral', taxId: 'CAMR900101AB1' },
    });
    expect(personAsCompany.status).toBe(400);

    const changing = await request<ClientResponse>('POST', '/clients', {
      token: alpha.accessToken,
      body: { type: 'person', displayName: 'Cambio de tipo', taxId: 'CAMR900101AB1' },
    });
    expect(changing.status).toBe(201);
    expect(
      (
        await request<unknown>('PATCH', `/clients/${changing.body.id}`, {
          token: alpha.accessToken,
          body: { type: 'company' },
        })
      ).status,
    ).toBe(400);

    const changedTogether = await request<ClientResponse>('PATCH', `/clients/${changing.body.id}`, {
      token: alpha.accessToken,
      body: { type: 'company', taxId: ' mec010101ab1 ' },
    });
    expect(changedTogether.status).toBe(200);
    expect(changedTogether.body).toMatchObject({ type: 'company', taxId: 'MEC010101AB1' });

    const removed = await request<ClientResponse>('PATCH', `/clients/${changing.body.id}`, {
      token: alpha.accessToken,
      body: { type: 'person', taxId: null },
    });
    expect(removed.status).toBe(200);
    expect(removed.body).toMatchObject({ type: 'person', taxId: null });

    const regimeClient = await request<ClientResponse>('POST', '/clients', {
      token: alpha.accessToken,
      body: {
        type: 'person',
        displayName: 'Cambio con régimen',
        fiscalRegimeCode: '612',
      },
    });
    expect(regimeClient.status).toBe(201);
    expect(
      (
        await request<unknown>('PATCH', `/clients/${regimeClient.body.id}`, {
          token: alpha.accessToken,
          body: { type: 'company' },
        })
      ).status,
    ).toBe(400);

    await expect(
      control.query(
        `UPDATE ${quoteIdentifier(alpha.company.schemaName)}.customers
         SET tax_id = 'RFC-INVALIDO' WHERE id = $1`,
        [person.body.id],
      ),
    ).rejects.toMatchObject({ code: '23514' });
    await expect(
      control.query(
        `UPDATE ${quoteIdentifier(alpha.company.schemaName)}.customers
         SET customer_type = 'company' WHERE id = $1`,
        [person.body.id],
      ),
    ).rejects.toMatchObject({ code: '23514' });

    const foreignLookup = await request<unknown>('GET', `/clients/${person.body.id}`, {
      token: beta.accessToken,
    });
    expect(foreignLookup.status).toBe(404);

    const swagger = SwaggerModule.createDocument(app, new DocumentBuilder().build());
    const createClientSchema = JSON.stringify(swagger.components?.schemas?.CreateClientDto);
    expect(createClientSchema).toContain('13 caracteres para persona física');
    expect(createClientSchema).toContain('XAXX010101000');
    expect(createClientSchema).toContain('XEXX010101000');
  });

  it('reutiliza el pool y libera las conexiones tenant después de cada solicitud', async () => {
    const tenant = await provisionAndLogin('Pool Integration', 'pool.admin@test.local');
    await listClients(tenant.accessToken);

    const dataSource = app.get(DataSource);
    const pool = (dataSource.driver as unknown as { master: PoolStats }).master;
    const initialTotal = pool.totalCount;

    for (let index = 0; index < 25; index += 1) {
      const response = await listClients(tenant.accessToken);
      expect(response.status).toBe(200);
    }
    await new Promise((resolve) => setTimeout(resolve, 25));

    expect(pool.totalCount).toBe(initialTotal);
    expect(pool.waitingCount).toBe(0);
    expect(pool.idleCount).toBe(pool.totalCount);
  });

  it('emite access tokens de 15 minutos y rechaza sesiones inactivas por más de 14 días', async () => {
    const tenant = await provisionAndLogin('Session Integration', 'session.admin@test.local');
    const active = await listClients(tenant.accessToken);
    expect(active.status).toBe(200);
    expect(active.setCookie).toBeNull();
    const payload = JSON.parse(
      Buffer.from(tenant.accessToken.split('.')[1]!, 'base64url').toString('utf8'),
    ) as { exp: number; iat: number; typ: string };
    expect(payload.exp - payload.iat).toBe(15 * 60);
    expect(payload.typ).toBe('access');

    await control.query(
      `UPDATE public.auth_sessions SET last_used_at = now() - interval '15 days'
       WHERE id = (
         SELECT id FROM public.auth_sessions WHERE user_id = $1
         ORDER BY created_at DESC LIMIT 1
       )`,
      [tenant.user.id],
    );
    expect((await listClients(tenant.accessToken)).status).toBe(401);
  });

  it('rota refresh tokens, detecta reutilización y revoca toda la sesión', async () => {
    const authenticated = await login(PLATFORM_EMAIL, PLATFORM_PASSWORD);
    expect(authenticated.status).toBe(200);
    expect(authenticated.setCookie).toContain('taller_refresh_token=');
    expect(authenticated.setCookie).toContain('HttpOnly');
    expect(authenticated.setCookie).toContain('SameSite=Lax');
    expect(authenticated.setCookie).toContain('Path=/api/auth');
    const firstCookie = cookiePair(authenticated.setCookie!);

    const rotated = await request<{ accessToken: string }>('POST', '/auth/refresh', {
      cookie: firstCookie,
      origin: 'http://127.0.0.1:4200',
    });
    expect(rotated.status).toBe(200);
    const secondCookie = cookiePair(rotated.setCookie!);
    expect(secondCookie).not.toBe(firstCookie);
    const sessionPayload = JSON.parse(
      Buffer.from(authenticated.body.accessToken.split('.')[1]!, 'base64url').toString('utf8'),
    ) as { jti: string };

    const tokenRows = await control.query<
      Array<{ generation: number; consumed_at: Date | null; token_hash: string }>
    >(
      `SELECT generation, consumed_at, token_hash
       FROM public.auth_refresh_tokens refresh
       JOIN public.auth_sessions session ON session.id = refresh.session_id
       WHERE session.id = $1
       ORDER BY refresh.generation`,
      [sessionPayload.jti],
    );
    expect(tokenRows.map(({ generation }) => generation).sort()).toEqual([1, 2]);
    expect(tokenRows.some(({ consumed_at }) => consumed_at !== null)).toBe(true);
    expect(tokenRows.every(({ token_hash }) => !firstCookie.includes(token_hash))).toBe(true);

    const reused = await request<unknown>('POST', '/auth/refresh', { cookie: firstCookie });
    expect(reused.status).toBe(401);
    expect((await request<unknown>('POST', '/auth/refresh', { cookie: secondCookie })).status).toBe(
      401,
    );
    expect(
      (
        await request<unknown>('GET', '/auth/me', {
          token: rotated.body.accessToken,
        })
      ).status,
    ).toBe(401);
  });

  it('restaura una sesión al reabrir el navegador sin persistir el access token', async () => {
    const authenticated = await login(PLATFORM_EMAIL, PLATFORM_PASSWORD);
    const persistedBrowserCookie = cookiePair(authenticated.setCookie!);

    // El access token vive sólo en memoria: al cerrar la pestaña se descarta.
    const restored = await request<{ accessToken: string }>('POST', '/auth/refresh', {
      cookie: persistedBrowserCookie,
    });
    expect(restored.status).toBe(200);
    expect(cookiePair(restored.setCookie!)).not.toBe(persistedBrowserCookie);
    expect(
      (
        await request<LoginResponse['user']>('GET', '/auth/me', {
          token: restored.body.accessToken,
        })
      ).status,
    ).toBe(200);
  });

  it('rechaza refresh tokens expirados y revoca su sesión', async () => {
    const authenticated = await login(PLATFORM_EMAIL, PLATFORM_PASSWORD);
    const cookie = cookiePair(authenticated.setCookie!);
    const payload = JSON.parse(
      Buffer.from(authenticated.body.accessToken.split('.')[1]!, 'base64url').toString('utf8'),
    ) as { jti: string };
    await control.query(
      `UPDATE public.auth_refresh_tokens
       SET issued_at = now() - interval '2 seconds',
           expires_at = now() - interval '1 second'
       WHERE session_id = $1`,
      [payload.jti],
    );

    expect((await request<unknown>('POST', '/auth/refresh', { cookie })).status).toBe(401);
    const sessions = await control.query<Array<{ revoked_at: Date | null }>>(
      'SELECT revoked_at FROM public.auth_sessions WHERE id = $1',
      [payload.jti],
    );
    expect(sessions[0]?.revoked_at).not.toBeNull();
  });

  it('revoca la sesión al cerrar sesión y rechaza orígenes no permitidos', async () => {
    const authenticated = await login(PLATFORM_EMAIL, PLATFORM_PASSWORD);
    const cookie = cookiePair(authenticated.setCookie!);

    const forbiddenOrigin = await request<LoginResponse>('POST', '/auth/login', {
      origin: 'https://sitio-malicioso.example',
      body: { identifier: PLATFORM_EMAIL, password: PLATFORM_PASSWORD },
    });
    expect(forbiddenOrigin.status).toBe(403);
    const missingOrigin = await request<LoginResponse>('POST', '/auth/login', {
      origin: null,
      body: { identifier: PLATFORM_EMAIL, password: PLATFORM_PASSWORD },
    });
    expect(missingOrigin.status).toBe(403);

    const loggedOut = await request<unknown>('POST', '/auth/logout', {
      cookie,
      origin: 'http://127.0.0.1:4200',
    });
    expect(loggedOut.status).toBe(204);
    expect(loggedOut.setCookie).toContain('taller_refresh_token=;');
    expect(
      (await request<unknown>('GET', '/auth/me', { token: authenticated.body.accessToken })).status,
    ).toBe(401);
    expect((await request<unknown>('POST', '/auth/refresh', { cookie })).status).toBe(401);
  });

  it('documenta el refresh token como cookie y la protección de origen', () => {
    const swagger = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .addCookieAuth('taller_refresh_token', { type: 'apiKey', in: 'cookie' }, 'refreshCookie')
        .build(),
    );
    expect(swagger.components?.securitySchemes?.refreshCookie).toMatchObject({
      type: 'apiKey',
      in: 'cookie',
      name: 'taller_refresh_token',
    });
    const refreshPath = Object.entries(swagger.paths).find(([path]) =>
      path.endsWith('/auth/refresh'),
    )?.[1];
    expect(refreshPath?.post?.security).toContainEqual({ refreshCookie: [] });
    expect(refreshPath?.post?.responses).toHaveProperty('403');
    const schemas = swagger.components?.schemas as
      | Record<
          string,
          {
            properties?: Record<string, { enum?: string[]; items?: { enum?: string[] } }>;
          }
        >
      | undefined;
    for (const schema of ['CreateCompanyDto', 'ChangeSubscriptionDto', 'SubscriptionResponseDto']) {
      expect(schemas?.[schema]?.properties?.planCode?.enum).toContain('history');
    }
    expect(schemas?.CreateCompanyDto?.properties).not.toHaveProperty('trialDays');
    expect(schemas?.SubscriptionResponseDto?.properties).not.toHaveProperty('trialStartsAt');
    expect(schemas?.SubscriptionResponseDto?.properties).not.toHaveProperty('trialEndsAt');
    expect(schemas?.SubscriptionResponseDto?.properties).not.toHaveProperty(
      'currentPeriodStartsAt',
    );
    expect(schemas?.SubscriptionResponseDto?.properties).not.toHaveProperty('currentPeriodEndsAt');
    expect(schemas?.ChangeSubscriptionDto?.properties).not.toHaveProperty('trialEndsAt');
    expect(schemas?.ChangeSubscriptionDto?.properties).not.toHaveProperty('currentPeriodEndsAt');
    expect(schemas?.ChangeSubscriptionDto?.properties?.status?.enum).not.toContain('trialing');
    expect(schemas?.SubscriptionResponseDto?.properties?.features?.items?.enum).toEqual(
      expect.arrayContaining([
        'dashboard',
        'history_orders',
        'vehicle_catalog',
        'user_management',
        'suppliers',
        'purchases',
      ]),
    );
    const platformCompanyUsersPath = Object.entries(swagger.paths).find(([path]) =>
      path.endsWith('/companies/{companyId}/users'),
    )?.[1];
    expect(platformCompanyUsersPath?.get?.responses).toHaveProperty('200');
    expect(platformCompanyUsersPath?.post?.responses).toHaveProperty('201');
    expect(schemas?.CreatePlatformCompanyUserDto?.properties?.role?.enum).toEqual([
      'company_admin',
      'admin',
      'user',
    ]);
  });

  it('publica en Swagger el contrato de órdenes simples y monetarias', () => {
    const swagger = SwaggerModule.createDocument(app, new DocumentBuilder().build());
    for (const [route, example] of [
      ['history-orders', 'simple'],
      ['orders', 'monetary'],
    ]) {
      const operations = Object.entries(swagger.paths).find(([path]) =>
        path.endsWith('/' + route),
      )?.[1];
      expect(operations?.post?.requestBody).toHaveProperty([
        'content',
        'application/json',
        'examples',
        example,
        'value',
      ]);
    }
    for (const dto of [
      'CreateHistoryOrderDto',
      'UpdateHistoryOrderDto',
      'CreateOrderDto',
      'UpdateOrderDto',
    ]) {
      expect(swagger.components?.schemas?.[dto]).toMatchObject({
        properties: {
          mileageKm: { type: 'integer', minimum: 0, maximum: 2147483647, nullable: true },
          externalFolio: { type: 'string', maxLength: 50, nullable: true },
        },
      });
    }
    expect(swagger.components?.schemas?.CreateHistoryOrderDto).toMatchObject({
      properties: { workPerformed: { maxLength: 4000 } },
      required: ['customerId', 'vehicleId', 'workPerformed'],
    });
    expect(swagger.components?.schemas?.HistoryOrderDetailDto).not.toHaveProperty(
      'properties.total',
    );
    expect(swagger.components?.schemas?.VehicleServiceVisitDto).toMatchObject({
      properties: {
        externalFolio: { type: 'string', nullable: true },
        mileageKm: { type: 'integer', nullable: true },
        view: { enum: ['service_history'] },
        mode: { enum: ['simple', 'monetary'] },
        paymentStatus: { nullable: true },
      },
    });
    expect(swagger.components?.schemas?.ChangeHistoryPaymentDto).toHaveProperty(
      'properties.paymentStatus.enum',
      ['pending', 'deposit', 'paid'],
    );
  });

  it('aprovisiona kilometraje opcional por orden en las dos modalidades', async () => {
    const tenant = await provisionAndLogin(
      'Kilometraje nuevo',
      'kilometraje@test.local',
      'history',
    );
    const columns = await control.query(
      `SELECT table_name, data_type, is_nullable, column_default FROM information_schema.columns
       WHERE table_schema = $1 AND column_name = 'mileage_km' ORDER BY table_name`,
      [tenant.company.schemaName],
    );
    expect(columns).toEqual(
      ['history_orders', 'orders'].map((table_name) => ({
        table_name,
        data_type: 'integer',
        is_nullable: 'YES',
        column_default: null,
      })),
    );
    const versions = await control.query(
      'SELECT version FROM public.tenant_schema_versions WHERE company_id = $1',
      [tenant.company.id],
    );
    expect(versions).toEqual([{ version: TENANT_BASE_VERSION }]);
  });

  it.each(['history', 'essential'] as const)('aprovisiona recordatorios en el plan %s', async (plan) => {
    const tenant = await provisionAndLogin(`Recordatorios ${plan}`, `${plan}.avisos@test.local`, plan);
    const columns = await control.query(
      `SELECT column_name, data_type FROM information_schema.columns
       WHERE table_schema = $1 AND table_name = 'order_reminders'
         AND column_name IN ('due_on', 'service_order_id', 'history_order_id')
       ORDER BY column_name`,
      [tenant.company.schemaName],
    );
    expect(columns).toEqual([
      { column_name: 'due_on', data_type: 'date' },
      { column_name: 'history_order_id', data_type: 'uuid' },
      { column_name: 'service_order_id', data_type: 'uuid' },
    ]);
  });

  it.each(['history', 'essential'] as const)(
    'guarda orden y recordatorio juntos en %s y revierte el alta si falla el recordatorio',
    async (plan) => {
      const simple = plan === 'history';
      const mode = simple ? 'simple' : 'monetary';
      const endpoint = simple ? '/history-orders' : '/orders';
      const tenant = await provisionAndLogin(
        `Alta avisos ${plan}`,
        `${plan}.alta.avisos@test.local`,
        plan,
      );
      const token = tenant.accessToken;
      const brand = await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
        token: platformToken,
        body: { name: `Marca Alta Avisos ${plan}` },
      });
      const model = await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
        token: platformToken,
        body: { brandId: brand.body.id, name: 'Modelo Alta Avisos' },
      });
      const customer = await request<ClientResponse>('POST', '/clients', {
        token,
        body: { type: 'person', displayName: 'Cliente de alta con recordatorio' },
      });
      const vehicle = await request<VehicleResponse>(
        'POST',
        `/clients/${customer.body.id}/vehicles`,
        {
          token,
          body: { brandId: brand.body.id, modelId: model.body.id, year: 2020, color: 'Gris' },
        },
      );
      const orderInput = {
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        ...(simple
          ? { workPerformed: 'Revisión de frenos' }
          : {
              items: [
                { kind: 'service', description: 'Revisión de frenos', quantity: 1, unitPrice: 100 },
              ],
            }),
      };
      const create = (body: object, actor = token) =>
        request<{ id: string }>('POST', endpoint, {
          token: actor,
          body: { ...orderInput, ...body },
        });
      const path = (orderId: string) => `/order-reminders/${mode}/${orderId}`;
      const reminder = { message: '  Revisar balatas  ', dueOn: '2028-02-29' };
      const withReminder = await create({ reminder });
      expect(withReminder.status).toBe(201);
      expect((await request('GET', path(withReminder.body.id), { token })).body).toMatchObject([
        {
          orderId: withReminder.body.id,
          orderMode: mode,
          message: 'Revisar balatas',
          dueOn: '2028-02-29',
          status: 'pending',
        },
      ]);
      const creator = await createViewer(
        tenant.company.id,
        ['orders.create', 'orders.view'],
        'alta_sin_gestion',
      );
      const withoutReminder = await create({}, creator);
      expect(withoutReminder.status).toBe(201);
      expect((await request('GET', path(withoutReminder.body.id), { token })).body).toEqual([]);
      expect((await create({ reminder }, creator)).status).toBe(403);
      expect(
        (
          await request('PATCH', `${endpoint}/${withReminder.body.id}`, {
            token,
            body: { reminder },
          })
        ).status,
      ).toBe(400);

      const schema = quoteIdentifier(tenant.company.schemaName);
      const tables = simple
        ? ['history_orders', 'history_order_events', 'order_reminders']
        : ['orders', 'order_items', 'order_status_history', 'order_reminders'];
      const snapshot = () =>
        Promise.all(
          tables.map((table) =>
            control.query<Array<{ total: number }>>(
              `SELECT count(*)::int AS total FROM ${schema}.${table}`,
            ),
          ),
        );
      const before = await snapshot();
      for (const invalid of [
        null,
        [],
        [reminder],
        {},
        { ...reminder, message: ' ' },
        { ...reminder, message: 'x'.repeat(201) },
        { ...reminder, dueOn: '2027-02-29' },
        { ...reminder, status: 'attended' },
      ]) {
        expect((await create({ reminder: invalid })).status).toBe(400);
      }
      expect(await snapshot()).toEqual(before);

      // Fail inside PostgreSQL after the order has been inserted, not during DTO validation.
      await control.query(`ALTER TABLE ${schema}.order_reminders
        ADD CONSTRAINT reminder_fixture_failure CHECK (message <> 'Fallo simulado de persistencia')`);
      try {
        const failed = await create({
          reminder: { ...reminder, message: 'Fallo simulado de persistencia' },
        });
        expect(failed.status).toBe(500);
        expect(await snapshot()).toEqual(before);
      } finally {
        await control.query(
          `ALTER TABLE ${schema}.order_reminders DROP CONSTRAINT reminder_fixture_failure`,
        );
      }
      const retried = await create({ reminder });
      expect(retried.status).toBe(201);
      expect((await request('GET', path(retried.body.id), { token })).body).toMatchObject([
        { orderId: retried.body.id, status: 'pending' },
      ]);
    },
  );

  it('gestiona recordatorios por orden en Historial y Esencial sin cambiar una orden terminada', async () => {
    const brand = await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
      token: platformToken,
      body: { name: 'Marca Recordatorios' },
    });
    const model = await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
      token: platformToken,
      body: { brandId: brand.body.id, name: 'Modelo Recordatorios' },
    });
    const workshops = [];
    const input = { message: '  Revisar balatas  ', dueOn: '2028-02-29' };
    for (const mode of ['simple', 'monetary'] as const) {
      const simple = mode === 'simple';
      const plan = simple ? 'history' : 'essential';
      const tenant = await provisionAndLogin(
        `Avisos ${mode}`,
        `${mode}.reminders@test.local`,
        plan,
      );
      const token = tenant.accessToken;
      if (simple) {
        expect(
          (
            await request('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
              token: platformToken,
              body: { planCode: plan, status: 'active', historyTrackOperationalStatus: true },
            })
          ).status,
        ).toBe(200);
      }
      const customer = await request<ClientResponse>('POST', '/clients', {
        token,
        body: { type: 'person', displayName: 'Cliente de recordatorios' },
      });
      const vehicle = await request<VehicleResponse>(
        'POST',
        `/clients/${customer.body.id}/vehicles`,
        {
          token,
          body: { brandId: brand.body.id, modelId: model.body.id, year: 2020, color: 'Gris' },
        },
      );
      const endpoint = simple ? '/history-orders' : '/orders';
      const orderInput = {
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        ...(simple
          ? { workPerformed: 'Revisión' }
          : { items: [{ description: 'Revisión', quantity: 1, unitPrice: 100 }] }),
      };
      const order = await request<{ id: string }>('POST', endpoint, { token, body: orderInput });
      const otherOrder = await request<{ id: string }>('POST', endpoint, {
        token,
        body: orderInput,
      });
      expect(order.status).toBe(201);
      expect(otherOrder.status).toBe(201);
      const orderId = order.body.id;
      const path = `/order-reminders/${mode}/${orderId}`;
      const orderStatus = () =>
        control.query(
          `SELECT status, closed_at, updated_at FROM ${quoteIdentifier(tenant.company.schemaName)}.${simple ? 'history_orders' : 'orders'} WHERE id = $1`,
          [orderId],
        );
      expect(
        (
          await request('POST', `${endpoint}/${orderId}/status`, {
            token,
            body: { status: 'completed' },
          })
        ).status,
      ).toBe(200);
      const before = await orderStatus();
      expect(before).toMatchObject([{ status: 'completed' }]);
      expect((await request('GET', path, { token })).body).toEqual([]);
      for (const invalid of [
        { message: '   ' },
        { message: 'x'.repeat(201) },
        { message: 'x\0' },
        { dueOn: '2027-02-29' },
        { dueOn: '0000-01-01' },
        { dueOn: '2028-02-29T20:00:00Z' },
        { status: 'attended' },
        { companyId: tenant.company.id },
      ]) {
        expect(
          (await request('POST', path, { token, body: { ...input, ...invalid } })).status,
        ).toBe(400);
      }
      const viewer = await createViewer(tenant.company.id, ['orders.view'], 'visor_avisos');
      const editor = await createViewer(
        tenant.company.id,
        ['orders.view', 'orders.edit'],
        'edita_avisos',
      );
      expect((await request('GET', path, { token: viewer })).status).toBe(200);
      expect((await request('GET', path)).status).toBe(401);
      expect((await request('GET', path, { token: platformToken })).status).toBe(403);
      expect((await request('POST', path, { token: viewer, body: input })).status).toBe(403);
      const first = await request<{ id: string }>('POST', path, { token: editor, body: input });
      const second = await request<{ id: string }>('POST', path, { token: editor, body: input });
      expect(first.status).toBe(201);
      expect(second.status).toBe(201);
      expect(first.body).toMatchObject({
        orderId,
        orderMode: mode,
        message: 'Revisar balatas',
        dueOn: '2028-02-29',
        status: 'pending',
      });
      const reminderPath = `${path}/${first.body.id}`;
      const secondPath = `${path}/${second.body.id}`;
      const patch = (end: string, body: object, actor = editor) =>
        request('PATCH', end, { token: actor, body });
      expect((await patch(reminderPath, { dueOn: '2029-01-01' }, viewer)).status).toBe(403);
      expect((await patch(`${reminderPath}/status`, { status: 'attended' }, viewer)).status).toBe(
        403,
      );
      expect((await patch(`${reminderPath}/status`, { status: 'pending' })).status).toBe(400);
      expect((await patch(reminderPath, { dueOn: null })).status).toBe(400);
      expect((await patch(reminderPath, { message: null })).status).toBe(400);
      expect((await patch(reminderPath, {})).status).toBe(400);
      expect(
        (
          await patch(`/order-reminders/${mode}/${otherOrder.body.id}/${first.body.id}`, {
            message: 'Otra orden',
          })
        ).status,
      ).toBe(404);
      expect(
        (
          await request('GET', `/order-reminders/${simple ? 'monetary' : 'simple'}/${orderId}`, {
            token,
          })
        ).status,
      ).toBe(404);
      const edited = await patch(reminderPath, { message: 'Ajustar frenos' });
      expect(edited.status).toBe(200);
      expect(edited.body).toMatchObject({ message: 'Ajustar frenos', dueOn: '2028-02-29' });
      const rescheduled = await patch(reminderPath, { dueOn: '2000-01-01' });
      expect(rescheduled.body).toMatchObject({
        message: 'Ajustar frenos',
        dueOn: '2000-01-01',
        timing: 'overdue',
      });
      const attended = await patch(`${reminderPath}/status`, { status: 'attended' });
      expect(attended.status).toBe(200);
      expect(attended.body).toMatchObject({ status: 'attended', timing: null });
      expect((await patch(reminderPath, { message: 'No editable' })).status).toBe(409);
      const attempts = await Promise.all([
        patch(`${secondPath}/status`, { status: 'cancelled' }),
        patch(`${secondPath}/status`, { status: 'cancelled' }),
      ]);
      expect(attempts.map(({ status }) => status).sort()).toEqual([200, 409]);
      const listed = await request('GET', path, { token: viewer });
      expect(listed.body).toMatchObject([
        { id: first.body.id, status: 'attended', timing: null },
        { id: second.body.id, status: 'cancelled', timing: null },
      ]);
      expect(await orderStatus()).toEqual(before);
      workshops.push({
        tenant,
        path,
        reminderPath,
        viewer,
        orderId,
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
      });
    }
    const [alpha, beta] = workshops;
    if (!alpha || !beta) throw new Error('Se requieren los dos talleres de prueba');
    expect((await request('GET', alpha.path, { token: beta.tenant.accessToken })).status).toBe(404);
    expect(
      (
        await request('PATCH', beta.reminderPath, {
          token: alpha.tenant.accessToken,
          body: { dueOn: '2029-01-01' },
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await request('PATCH', `/subscriptions/companies/${beta.tenant.company.id}`, {
          token: platformToken,
          body: { planCode: 'history', status: 'active', reason: 'Vista técnica' },
        })
      ).status,
    ).toBe(200);
    expect((await request('GET', beta.path, { token: beta.tenant.accessToken })).status).toBe(200);
    const feed = '/order-reminders/notifications';
    const betaToken = beta.tenant.accessToken;
    const empty = await request<OrderReminderNotificationsDto>('GET', feed, { token: beta.viewer });
    expect(empty.status).toBe(200);
    expect(empty.body).toMatchObject({ dueCount: 0, today: [], overdue: [], pending: [], upcoming: [] });
    const [clock] = await control.query<Array<{ local_date: string; day_six: string; day_seven: string }>>(
      `SELECT to_char(local_date, 'YYYY-MM-DD') AS local_date,
              to_char(local_date + 6, 'YYYY-MM-DD') AS day_six,
              to_char(local_date + 7, 'YYYY-MM-DD') AS day_seven
       FROM (SELECT (CURRENT_TIMESTAMP AT TIME ZONE 'America/Mazatlan')::date AS local_date) clock`,
    );
    expect(empty.body.localDate).toBe(clock!.local_date);

    const simple = await request<{ id: string; folio: string }>('POST', '/history-orders', {
      token: betaToken,
      body: {
        customerId: beta.customerId,
        vehicleId: beta.vehicleId,
        externalFolio: 'EXT-AVISO',
        workPerformed: 'Seguimiento de frenos',
      },
    });
    expect(simple.status).toBe(201);
    const createNotice = async (path: string, token: string, message: string, dueOn: string) => {
      const result = await request<{ id: string; timing: string }>('POST', path, {
        token,
        body: { message, dueOn },
      });
      expect(result.status).toBe(201);
      return result.body;
    };
    const { id: todayId } = await createNotice(beta.path, betaToken, 'Revisar hoy', clock!.local_date);
    const simplePath = `/order-reminders/simple/${simple.body.id}`;
    const { id: overdueId } = await createNotice(simplePath, betaToken, 'Revisión vencida', '2000-01-01');
    const pending = await createNotice(simplePath, betaToken, 'Revisar en seis días', clock!.day_six);
    const upcoming = await createNotice(beta.path, betaToken, 'Revisar en una semana', clock!.day_seven);
    expect(pending.timing).toBe('pending');
    expect(upcoming.timing).toBe('upcoming');
    const { id: foreignId } = await createNotice(
      alpha.path,
      alpha.tenant.accessToken,
      'Otro taller',
      '2000-01-01',
    );
    const notices = await request<OrderReminderNotificationsDto>('GET', feed, {
      token: beta.viewer,
    });
    expect(notices.status).toBe(200);
    expect(notices.body).toEqual({
      localDate: clock!.local_date,
      upcomingFrom: clock!.day_seven,
      dueCount: 1,
      today: [
        expect.objectContaining({
          id: todayId,
          message: 'Revisar hoy',
          dueOn: clock!.local_date,
          order: {
            id: beta.orderId,
            mode: 'monetary',
            folio: expect.any(String),
            externalFolio: null,
          },
          customer: { id: beta.customerId, displayName: 'Cliente de recordatorios' },
          vehicle: {
            id: beta.vehicleId,
            brandName: 'Marca Recordatorios',
            modelName: 'Modelo Recordatorios',
            year: 2020,
            licensePlate: null,
          },
        }),
      ],
      overdue: [
        expect.objectContaining({
          id: overdueId,
          message: 'Revisión vencida',
          dueOn: '2000-01-01',
          order: {
            id: simple.body.id,
            mode: 'simple',
            folio: simple.body.folio,
            externalFolio: 'EXT-AVISO',
          },
        }),
      ],
      pending: [expect.objectContaining({ id: pending.id, dueOn: clock!.day_six })],
      upcoming: [expect.objectContaining({ id: upcoming.id, dueOn: clock!.day_seven })],
    });
    expect(
      (await request<OrderReminderNotificationsDto>('GET', feed, { token: alpha.viewer })).body,
    ).toMatchObject({ dueCount: 1, today: [], overdue: [{ id: foreignId }], pending: [], upcoming: [] });
    expect((await request('GET', feed, { token: platformToken })).status).toBe(403);
    expect((await request('GET', feed)).status).toBe(401);
    expect(
      (
        await request('PATCH', `${simplePath}/${overdueId}/status`, {
          token: betaToken,
          body: { status: 'attended' },
        })
      ).status,
    ).toBe(200);
    expect(
      (await request<OrderReminderNotificationsDto>('GET', feed, { token: beta.viewer })).body,
    ).toMatchObject({
      dueCount: 0,
      today: [{ id: todayId }],
      overdue: [],
      pending: [{ id: pending.id }],
      upcoming: [{ id: upcoming.id }],
    });
    expect(
      (
        await request('PATCH', `/subscriptions/companies/${beta.tenant.company.id}`, {
          token: platformToken,
          body: { planCode: 'history', status: 'suspended', reason: 'Prueba de avisos' },
        })
      ).status,
    ).toBe(200);
    expect((await request('GET', beta.path, { token: beta.tenant.accessToken })).status).toBe(401);
    expect((await request('GET', feed, { token: betaToken })).status).toBe(401);
  });

  it('registra órdenes simples aisladas, corrige su pago y consulta visitas sin número de serie', async () => {
    const tenant = await provisionAndLogin('Servicio historial', 'visitas@test.local', 'history');
    await request('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: {
        planCode: 'history',
        status: 'active',
        historyTrackOperationalStatus: true,
        historyTrackPayment: true,
      },
    });
    const token = tenant.accessToken;
    const other = await provisionAndLogin('Otro historial', 'otro@test.local', 'history');
    const brand = await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
      token: platformToken,
      body: { name: 'Marca de visitas' },
    });
    const model = await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
      token: platformToken,
      body: { brandId: brand.body.id, name: 'Modelo visitas' },
    });
    const client = await request<ClientResponse>('POST', '/clients', {
      token,
      body: { type: 'person', displayName: 'Lucía Historial' },
    });
    const second = await request<ClientResponse>('POST', '/clients', {
      token,
      body: { type: 'person', displayName: 'Segundo cliente' },
    });
    const vehicle = await request<VehicleResponse>('POST', `/clients/${client.body.id}/vehicles`, {
      token,
      body: {
        brandId: brand.body.id,
        modelId: model.body.id,
        year: 2020,
        color: 'Gris',
        licensePlate: 'ABC-712',
      },
    });
    expect(vehicle.status).toBe(201);
    expect(vehicle.body.numeroSerie).toBeNull();
    const ids = { customerId: client.body.id, vehicleId: vehicle.body.id };
    const create = (fields: object, actor = token) =>
      request<HistoryOrderDetailDto>('POST', '/history-orders', {
        token: actor,
        body: { ...ids, ...fields },
      });
    const valid = { workPerformed: 'Se cambió la bomba de agua y se revisaron las mangueras' };
    for (const invalid of [{}, { workPerformed: '  \n\t' }, { workPerformed: 'x'.repeat(4001) }]) {
      expect((await create(invalid)).status).toBe(400);
    }
    for (const forbidden of [
      { items: [] },
      { quantity: 0 },
      { unitCost: 0 },
      { unitPrice: 0 },
      { discount: 0 },
      { total: 0 },
      { isPaid: false },
      { mode: 'monetary' },
    ]) {
      expect((await create({ ...valid, ...forbidden })).status).toBe(400);
    }
    expect((await create({ ...valid, customerId: second.body.id })).status).toBe(422);
    expect((await create(valid, other.accessToken)).status).toBe(422);
    const first = await create(valid);
    expect(first.status).toBe(201);
    expect(first.body).toMatchObject({
      mode: 'simple',
      folio: '1',
      status: 'in_progress',
      paymentStatus: 'pending',
      ...valid,
    });
    for (const field of ['items', 'isPaid', 'total', 'totalCost', 'subtotal', 'grossProfit'])
      expect(first.body).not.toHaveProperty(field);
    const path = `/history-orders/${first.body.id}`;
    const readOnly = await createViewer(tenant.company.id, ['orders.view', 'vehicles.view']);
    expect((await request('GET', path, { token: readOnly })).status).toBe(200);
    expect(
      (
        await request('PATCH', path + '/payment-status', {
          token: readOnly,
          body: { paymentStatus: 'paid' },
        })
      ).status,
    ).toBe(403);
    const payment = (paymentStatus: string) =>
      request<HistoryOrderDetailDto>('PATCH', path + '/payment-status', {
        token,
        body: { paymentStatus },
      });
    const status = (status: string) =>
      request<HistoryOrderDetailDto>('POST', path + '/status', { token, body: { status } });
    expect((await payment('other')).status).toBe(400);
    expect(
      (
        await request('PATCH', path + '/payment-status', {
          token,
          body: { paymentStatus: 'paid', amount: 0 },
        })
      ).status,
    ).toBe(400);
    expect((await request('PATCH', path, { token, body: { unitPrice: 0 } })).status).toBe(400);
    expect((await request('PATCH', path, { token, body: { workPerformed: null } })).status).toBe(
      400,
    );
    expect(
      (await request('PATCH', path, { token, body: { customerId: second.body.id } })).status,
    ).toBe(422);
    for (const paymentStatus of ['deposit', 'paid']) {
      expect((await payment(paymentStatus)).body).toMatchObject({
        paymentStatus,
        status: 'in_progress',
      });
      const persisted = await request<HistoryOrderDetailDto>('GET', path, { token });
      expect(persisted.body).toMatchObject({
        folio: '1',
        ...valid,
        paymentStatus,
        status: 'in_progress',
      });
    }
    const update = await request<HistoryOrderDetailDto>('PATCH', path, {
      token,
      body: { workPerformed: valid.workPerformed + '\nPrueba final.' },
    });
    expect(update.body.workPerformed).toBe(valid.workPerformed + '\nPrueba final.');
    expect((await request('PATCH', path, { token, body: valid })).status).toBe(200);
    expect((await payment('deposit')).body).toMatchObject({
      paymentStatus: 'deposit',
      status: 'in_progress',
    });
    expect((await status('completed')).body).toMatchObject({
      paymentStatus: 'deposit',
      status: 'completed',
    });
    expect((await payment('paid')).body).toMatchObject({
      paymentStatus: 'paid',
      status: 'completed',
    });
    expect((await payment('pending')).body).toMatchObject({
      paymentStatus: 'pending',
      status: 'completed',
    });
    const saved = await request<HistoryOrderDetailDto>('GET', path, { token });
    expect(saved.body.workPerformed).toBe(valid.workPerformed);
    expect(saved.body.events.map((e) => e.eventType)).toEqual([
      'created',
      'payment',
      'payment',
      'edited',
      'edited',
      'payment',
      'status',
      'payment',
      'payment',
    ]);
    for (const [method, suffix, body] of [
      ['GET', '', undefined],
      ['PATCH', '/payment-status', { paymentStatus: 'paid' }],
    ] as const) {
      expect(
        (await request(method, path + suffix, { token: other.accessToken, body })).status,
      ).toBe(404);
    }
    expect(first.body).toMatchObject({ mileageKm: null, externalFolio: null });
    for (const mileageKm of [-1, 1.5, 2147483648, '0', '']) {
      expect((await create({ ...valid, mileageKm })).status).toBe(400);
    }
    expect((await create({ ...valid, externalFolio: 'F'.repeat(51) })).status).toBe(400);
    const next = await create({
      workPerformed: 'x'.repeat(4000),
      mileageKm: 0,
      externalFolio: '  T   084  ',
    });
    expect(next.body).toMatchObject({ mileageKm: 0, externalFolio: 'T 084' });
    const nextPath = '/history-orders/' + next.body.id;
    const patch = (body: object) =>
      request<HistoryOrderDetailDto>('PATCH', nextPath, { token, body });
    expect(
      (await request('PATCH', nextPath, { token: readOnly, body: { mileageKm: 1 } })).status,
    ).toBe(403);
    expect(
      (
        await request('PATCH', nextPath + '/payment-status', {
          token,
          body: { paymentStatus: 'deposit' },
        })
      ).status,
    ).toBe(200);
    expect((await patch({ mileageKm: 2147483647 })).body).toMatchObject({
      mileageKm: 2147483647,
      externalFolio: 'T 084',
    });
    expect((await patch({ externalFolio: '   ' })).body).toMatchObject({
      mileageKm: 2147483647,
      externalFolio: null,
    });
    expect((await patch({ mileageKm: null })).status).toBe(200);
    expect((await request('GET', nextPath, { token })).body).toMatchObject({
      folio: '2',
      mileageKm: null,
      externalFolio: null,
      workPerformed: 'x'.repeat(4000),
      status: 'in_progress',
      paymentStatus: 'deposit',
    });
    expect(next.status).toBe(201);
    expect(next.body.folio).toBe('2');
    const timeline = `/vehicles/${vehicle.body.id}/service-history`;
    for (const lookup of [
      '/history-orders?search=ABC-712',
      '/history-orders?search=Luc%C3%ADa',
      timeline,
    ]) {
      const list = await request<PaginatedHistoryOrdersDto>('GET', lookup, { token });
      expect(list.status).toBe(200);
      expect(list.body.items.map((o) => o.id)).toEqual([next.body.id, first.body.id]);
      expect(list.body.items[1]?.workPerformed).toBe(valid.workPerformed);
    }
    expect((await request('GET', timeline, { token: other.accessToken })).status).toBe(404);
    const schema = quoteIdentifier(tenant.company.schemaName);
    for (const table of ['orders', 'order_items', 'inventory_movements', 'simulated_invoices']) {
      expect(await control.query(`SELECT count(*)::int AS n FROM ${schema}.${table}`)).toEqual([
        { n: 0 },
      ]);
    }
    expect((await patch({ externalFolio: 'VIS-002', mileageKm: 0 })).status).toBe(200);
    const upgraded = await request('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: { planCode: 'essential', status: 'active' },
    });
    expect(upgraded.status).toBe(200);
    expect((await create(valid)).status).toBe(403);
    expect((await request<HistoryOrderDetailDto>('GET', path, { token })).body.mode).toBe('simple');
    expect((await request('GET', nextPath, { token })).body).toMatchObject({
      mode: 'simple',
      folio: '2',
      externalFolio: 'VIS-002',
      mileageKm: 0,
      workPerformed: 'x'.repeat(4000),
      paymentStatus: 'deposit',
    });
    const monetary = await request<OrderResponse>('POST', '/orders', {
      token,
      body: {
        ...ids,
        externalFolio: 'VIS-003',
        mileageKm: 82500,
        items: [{ description: 'Afinación', quantity: 1, unitPrice: 50, unitCost: 15 }],
      },
    });
    expect(monetary.status).toBe(201);
    expect(monetary.body).toMatchObject({
      mode: 'monetary',
      folio: '3',
      total: '50.00',
      isPaid: false,
    });
    expect((await request('GET', '/orders/' + monetary.body.id, { token })).body).toMatchObject({
      mode: 'monetary',
      folio: '3',
      externalFolio: 'VIS-003',
      mileageKm: 82500,
    });
    for (const route of [
      timeline,
      '/service-history?search=ABC-712',
      '/service-history?search=Luc%C3%ADa',
      '/service-history?customerId=' + client.body.id,
    ]) {
      const response = await request<VehicleServiceHistoryDto>('GET', route, { token });
      expect(response.status).toBe(200);
      expect(
        response.body.items.map(({ id, folio, externalFolio, mileageKm }) => ({
          id,
          folio,
          externalFolio,
          mileageKm,
        })),
      ).toEqual([
        { id: monetary.body.id, folio: '3', externalFolio: 'VIS-003', mileageKm: 82500 },
        { id: next.body.id, folio: '2', externalFolio: 'VIS-002', mileageKm: 0 },
        { id: first.body.id, folio: '1', externalFolio: null, mileageKm: null },
      ]);
    }
    const paid = await request<OrderResponse>(
      'PATCH',
      `/orders/${monetary.body.id}/payment-status`,
      { token, body: { isPaid: true } },
    );
    expect(paid.body.isPaid).toBe(true);
    const mixed = await request<VehicleServiceHistoryDto>('GET', timeline + '?limit=1', { token });
    expect(mixed.body).toMatchObject({
      totalItems: 3,
      hasNextPage: true,
      items: [{ mode: 'monetary', workPerformed: 'Afinación', paymentStatus: 'paid' }],
    });
  });

  it('protege las finanzas y restaura órdenes y facturas al cambiar entre Historial, Facturación y Control', async () => {
    const tenant = await provisionAndLogin('Cambios Historial', 'cambios@test.local', 'history');
    await request('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: {
        planCode: 'history',
        status: 'active',
        historyTrackOperationalStatus: true,
        historyTrackPayment: true,
      },
    });
    const token = tenant.accessToken;
    const subscription = `/subscriptions/companies/${tenant.company.id}`;
    const change = async (planCode: SubscriptionPlanCode, status = 'active') => {
      expect(
        (await request('PATCH', subscription, { token: platformToken, body: { planCode, status } }))
          .status,
      ).toBe(200);
    };
    const viewer = await createViewer(tenant.company.id, [
      'orders.view',
      'vehicles.view',
      'profitability.view',
    ]);
    const brand = await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
      token: platformToken,
      body: { name: 'Marca B3' },
    });
    const model = await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
      token: platformToken,
      body: { brandId: brand.body.id, name: 'Modelo B3' },
    });
    const client = await request<ClientResponse>('POST', '/clients', {
      token,
      body: {
        type: 'person',
        displayName: 'Cliente B3',
        fiscalName: 'Cliente B3',
        taxId: 'GODE561231GR8',
        fiscalPostalCode: '80000',
        fiscalRegimeCode: '612',
        preferredCfdiUseCode: 'G03',
      },
    });
    const vehicle = await request<VehicleResponse>('POST', `/clients/${client.body.id}/vehicles`, {
      token,
      body: {
        brandId: brand.body.id,
        modelId: model.body.id,
        year: 2024,
        color: 'Azul',
        licensePlate: 'B3-111',
        numeroSerie: 'A123456789',
      },
    });
    expect(vehicle.status).toBe(201);
    const ids = { customerId: client.body.id, vehicleId: vehicle.body.id };
    const simple = async (paymentStatus: 'paid' | 'deposit') => {
      const created = await request<HistoryOrderDetailDto>('POST', '/history-orders', {
        token,
        body: { ...ids, workPerformed: 'Revisión de frenos' },
      });
      expect(created.status).toBe(201);
      const path = `/history-orders/${created.body.id}`;
      expect(
        (await request('PATCH', path + '/payment-status', { token, body: { paymentStatus } }))
          .status,
      ).toBe(200);
      expect(
        (await request('POST', path + '/status', { token, body: { status: 'completed' } })).status,
      ).toBe(200);
      return created.body.id;
    };
    const paidId = await simple('paid');
    await simple('deposit');
    const configureTracking = async (operational: boolean, payment: boolean) => {
      expect(
        (
          await request('PATCH', subscription, {
            token: platformToken,
            body: {
              planCode: 'history',
              status: 'active',
              historyTrackOperationalStatus: operational,
              historyTrackPayment: payment,
            },
          })
        ).status,
      ).toBe(200);
    };
    // Before disabling: paid/completed visits above. During: persist unknown status/payment.
    await configureTracking(false, false);
    const untracked = await request<HistoryOrderDetailDto>('POST', '/history-orders', {
      token,
      body: {
        ...ids,
        workPerformed: 'Visita sin seguimiento',
        externalFolio: 'SIN-SEG',
        mileageKm: 80000,
      },
    });
    expect(untracked.status).toBe(201);
    expect(untracked.body).toMatchObject({ status: null, paymentStatus: null });
    // After re-enabling: only newly created visits acquire initial states.
    await configureTracking(true, true);
    const afterTracking = await request<HistoryOrderDetailDto>('POST', '/history-orders', {
      token,
      body: { ...ids, workPerformed: 'Visita posterior' },
    });
    expect(afterTracking.status).toBe(201);
    expect(afterTracking.body).toMatchObject({ status: 'in_progress', paymentStatus: 'pending' });
    const untrackedSnapshot = await request<HistoryOrderDetailDto>(
      'GET',
      `/history-orders/${untracked.body.id}`,
      { token },
    );
    expect(untrackedSnapshot.body).toMatchObject({ status: null, paymentStatus: null });
    for (const higherPlan of ['essential', 'control', 'invoicing'] as SubscriptionPlanCode[]) {
      await change(higherPlan);
      const simpleVisit = await request<HistoryOrderDetailDto>(
        'GET',
        `/history-orders/${untracked.body.id}`,
        { token },
      );
      expect(simpleVisit.body).toEqual({ ...untrackedSnapshot.body, workshopTime });
      expect(
        (
          await request('POST', '/history-orders', {
            token,
            body: { ...ids, workPerformed: 'No autorizado' },
          })
        ).status,
      ).toBe(403);
      const current = await request('GET', '/subscriptions/current', { token });
      expect(current.body).toMatchObject({
        planCode: higherPlan,
        historyTrackOperationalStatus: true,
        historyTrackPayment: true,
      });
      expect((await request('GET', '/orders', { token })).body).toMatchObject({
        items: [],
        totalItems: 0,
      });
    }

    expect(
      (await request('GET', `/history-orders/${paidId}`, { token: viewer })).body,
    ).toMatchObject({ mode: 'simple', paymentStatus: 'paid', workPerformed: 'Revisión de frenos' });
    const order = await request<OrderResponse>('POST', '/orders', {
      token,
      body: {
        ...ids,
        externalFolio: 'T-084',
        mileageKm: 89100,
        items: [{ description: 'Cambio de aceite', quantity: 2, unitPrice: 100, unitCost: 30 }],
      },
    });
    expect(order.status).toBe(201);
    const path = `/orders/${order.body.id}`;
    expect(
      (await request('POST', path + '/notes', { token, body: { body: 'Cobro privado 200' } }))
        .status,
    ).toBe(201);
    expect(
      (await request('POST', path + '/status', { token, body: { status: 'completed' } })).status,
    ).toBe(200);
    expect(
      (await request('PATCH', path + '/payment-status', { token, body: { isPaid: true } })).status,
    ).toBe(200);
    const report = await request<ProfitabilityReportResponse>('GET', '/profitability', {
      token: viewer,
    });
    expect(report.status).toBe(200);
    expect(report.body.totals).toMatchObject({
      completedOrderCount: 1,
      paidCompletedOrderCount: 1,
      incompleteOrderCount: 0,
      missingPriceOrderCount: 0,
      income: '200.00',
      collectedIncome: '200.00',
      outstandingIncome: '0.00',
      directCost: '60.00',
      grossProfit: '140.00',
      netProfit: '140.00',
      grossMarginPercent: '70.00',
    });
    const dashboard = await request<DashboardSummaryResponse>('GET', '/dashboard/summary', {
      token,
    });
    expect(dashboard.body).toMatchObject({
      orders: { completedPaidCount: 1, completedUnpaidCount: 0 },
      revenue: { generated: '200.00', collected: '200.00', outstanding: '0.00' },
      financials: { grossProfit: '140.00', incompleteOrderCount: 0 },
    });
    const paymentDate = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Mazatlan',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(order.body.openedAt));
    const [year, month] = paymentDate.split('-');
    const period = `year=${year}&month=${month}`;
    const monthly = await request<MonthlyProfitabilityReportResponse>(
      'GET',
      '/profitability/monthly-report?' + period,
      { token },
    );
    expect(monthly.body.orders.map((o) => o.id)).toEqual([order.body.id]);
    expect(monthly.body.summary).toMatchObject({
      paidOrderCount: 1,
      pendingOrderCount: 0,
      generatedIncome: '200.00',
      grossProfit: '140.00',
    });
    const exportPath = '/profitability/monthly-report.xlsx?' + period;
    const exported = await requestBinary(exportPath, token);
    expect(exported.status).toBe(200);
    const workbook = new Workbook();
    await workbook.xlsx.load(Uint8Array.from(exported.body).buffer);
    expect(workbook.worksheets[1]!.getCell('A6').value).toBe(order.body.folio);
    for (const folio of ['1', '2', untracked.body.folio, afterTracking.body.folio])
      expect(workbook.worksheets[1]!.getColumn(1).values).not.toContain(folio);
    const billingQueue = await request<{ items: OrderResponse[] }>(
      'GET',
      '/orders?pendingInvoicing=true',
      { token },
    );
    expect(billingQueue.body.items.map((o) => o.id)).toEqual([order.body.id]);
    expect((await request('GET', '/invoices/summary', { token })).body).toMatchObject({
      pendingToInvoiceCount: 1,
    });
    const schema = quoteIdentifier(tenant.company.schemaName);
    expect(
      await control.query(`SELECT count(*)::int AS n FROM ${schema}.inventory_movements`),
    ).toEqual([{ n: 0 }]);
    expect(
      (
        await request('PATCH', '/invoices/settings', {
          token,
          body: {
            fiscalName: 'Emisor B3',
            taxId: 'LOPA900101AB1',
            fiscalRegimeCode: '612',
            fiscalPostalCode: '80000',
            defaultSeries: 'SIM',
            nextInternalFolio: 1,
            pricesIncludeTax: true,
            isActive: true,
          },
        })
      ).status,
    ).toBe(200);
    const invoicePayload = { cfdiUseCode: 'G03', paymentFormCode: '03', paymentMethodCode: 'PUE' };
    expect(
      (await request('POST', '/invoices', { token, body: { ...invoicePayload, orderId: paidId } }))
        .status,
    ).toBe(404);
    const draft = await request<SimulatedInvoiceResponse>('POST', '/invoices', {
      token,
      body: { ...invoicePayload, orderId: order.body.id },
    });
    expect(draft.status).toBe(201);
    const invoicePath = `/invoices/${draft.body.id}`;
    const original = await request<OrderResponse>('GET', path, { token });
    expect(original.body).toMatchObject({
      total: '200.00',
      totalCost: '60.00',
      grossProfit: '140.00',
      isPaid: true,
      activeInvoiceId: draft.body.id,
    });
    await change('control');
    expect((await request('GET', invoicePath, { token })).body).toEqual(draft.body);
    expect((await request('PATCH', invoicePath, { token, body: invoicePayload })).status).toBe(403);
    expect((await request('GET', path, { token })).body).toMatchObject({
      billingStatus: 'draft',
      activeInvoiceId: draft.body.id,
    });
    const checkHiddenBilling = async (actor: string) => {
      const response = await request('GET', path, { token: actor });
      const page = await request<{ items: OrderResponse[] }>('GET', '/orders', { token: actor });
      expect(response.status).toBe(200);
      expect(page.status).toBe(200);
      const listed = page.body.items.find((item) => item.id === order.body.id);
      for (const result of [response.body, listed]) {
        expect(result).toMatchObject({ id: order.body.id, total: '200.00' });
        for (const key of [
          'activeInvoiceId',
          'billingStatus',
          'invoiceSeries',
          'invoiceFolio',
          'invoiceIssuedAt',
          'paymentMethodCode',
        ])
          expect(result).not.toHaveProperty(key);
      }
      expect((await request('GET', '/orders?pendingInvoicing=true', { token: actor })).status).toBe(
        403,
      );
    };
    await checkHiddenBilling(viewer);
    await change('essential');
    await checkHiddenBilling(token);
    const reopen = await request('POST', path + '/status', {
      token,
      body: { status: 'in_progress' },
    });
    expect(reopen.status).toBe(409);
    expect(JSON.stringify(reopen.body)).not.toContain(draft.body.id);
    expect(JSON.stringify(reopen.body)).not.toMatch(/borrador|factura|simulación/i);
    await change('history');

    const projection = {
      assignee: null,
      view: 'service_history',
      id: order.body.id,
      mode: 'monetary',
      folio: order.body.folio,
      externalFolio: 'T-084',
      mileageKm: 89100,
      openedAt: original.body.openedAt,
      closedAt: original.body.closedAt,
      status: 'completed',
      customer: { id: ids.customerId, type: 'person', displayName: 'Cliente B3', phone: null },
      vehicle: {
        id: ids.vehicleId,
        brandName: 'Marca B3',
        modelName: 'Modelo B3',
        year: 2024,
        color: 'Azul',
        licensePlate: 'B3-111',
        numeroSerie: 'A123456789',
      },
      workPerformed: 'Cambio de aceite',
      paymentStatus: null,
    };
    const detailProjection = { ...projection, workshopTime };
    const safePath = `/service-history/${order.body.id}`;
    for (const route of [
      safePath,
      '/service-history',
      `/vehicles/${ids.vehicleId}/service-history`,
    ]) {
      const response = await requestBinary(route, token);
      expect(response.status).toBe(200);
      expect(response.cacheControl).toBe('private, no-store');
      expect(response.body.toString()).not.toContain(draft.body.id);
      expect(response.body.toString()).not.toMatch(
        /Cobro privado|"(?:activeInvoiceId|unitPrice|unitCost|totalCost|inventoryAppliedAt|billingStatus|isPaid|paidAt)":/,
      );
    }
    expect((await request('GET', safePath, { token: viewer })).body).toEqual(detailProjection);
    for (const lookup of [
      '/service-history?search=B3-111',
      '/service-history?search=Cliente%20B3',
      `/service-history?customerId=${ids.customerId}`,
      `/vehicles/${ids.vehicleId}/service-history`,
    ]) {
      const result = await request<VehicleServiceHistoryDto>('GET', lookup, { token: viewer });
      expect(result.body.totalItems).toBe(5);
      expect(result.body.items[0]).toEqual(projection);
    }
    const filtered = await request<VehicleServiceHistoryDto>(
      'GET',
      '/service-history?paymentStatus=paid',
      { token: viewer },
    );
    expect(filtered.body.items.map((o) => o.id)).toEqual([paidId]);
    await configureTracking(false, false);
    expect((await request('GET', safePath, { token })).body).toEqual(detailProjection);
    expect((await request('GET', '/service-history?paymentStatus=paid', { token })).status).toBe(
      400,
    );
    expect((await request('GET', '/service-history?status=completed', { token })).status).toBe(400);
    const unknownDisabled = await request<HistoryOrderDetailDto>(
      'GET',
      `/history-orders/${untracked.body.id}`,
      { token },
    );
    expect(unknownDisabled.body).toMatchObject({
      mode: 'simple',
      status: null,
      paymentStatus: null,
      tracking: { operationalStatusEnabled: false, paymentEnabled: false },
      actions: { edit: true, changePayment: false, allowedStatuses: [] },
    });
    expect(
      (
        await request('PATCH', `/history-orders/${order.body.id}/payment-status`, {
          token,
          body: { paymentStatus: 'paid' },
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await request('POST', `/history-orders/${order.body.id}/status`, {
          token,
          body: { status: 'in_progress' },
        })
      ).status,
    ).toBe(404);

    const serial = await request<{ matches: Array<{ orders: unknown[] }> }>(
      'GET',
      '/vehicles/history?numeroSerie=A123456789',
      { token: viewer },
    );
    expect(serial.body.matches[0]!.orders).toContainEqual({
      id: order.body.id,
      folio: order.body.folio,
      status: 'completed',
      openedAt: original.body.openedAt,
      closedAt: original.body.closedAt,
    });
    const vehicleViewer = await createViewer(tenant.company.id, ['vehicles.view'], 'vehiculos');
    for (const route of [
      '/service-history',
      safePath,
      `/vehicles/${ids.vehicleId}/service-history`,
    ]) {
      expect((await request('GET', route, { token: vehicleViewer })).status).toBe(403);
    }
    expect(
      (await request('GET', '/vehicles/history?numeroSerie=A123456789', { token: vehicleViewer }))
        .body,
    ).toMatchObject({ totalOrders: 0, matches: [{ id: ids.vehicleId, orders: [] }] });
    const clients = await listClients(token);
    expect(clients.body.items[0]).toMatchObject({ id: ids.customerId, orderCount: 5 });
    for (const response of [
      clients.body.items[0],
      (await request('GET', '/clients/' + ids.customerId, { token })).body,
    ]) {
      expect(JSON.stringify(response)).not.toMatch(
        /"(?:totalCost|unitPrice|grossProfit|income|total|balance|isPaid|items|amount|invoices)":/,
      );
    }
    expect((await request('GET', '/profitability', { token: viewer })).status).toBe(403);
    expect(
      (
        await request('PATCH', `/history-orders/${paidId}/payment-status`, {
          token: viewer,
          body: { paymentStatus: 'pending' },
        })
      ).status,
    ).toBe(403);
    for (const route of [
      path,
      '/orders?pendingInvoicing=true',
      '/expenses/summary',
      '/profitability/analytics',
      '/profitability/monthly-report?' + period,
      '/profitability/billing-reconciliation',
      '/dashboard/activity',
      '/invoices',
      invoicePath,
      '/invoices/summary',
      '/inventory/movements',
      '/purchases/indicators',
      '/catalogs/concepts',
      '/suppliers',
    ]) {
      expect({ route, status: (await request('GET', route, { token })).status }).toEqual({
        route,
        status: 403,
      });
    }
    expect((await requestBinary(exportPath, token)).status).toBe(403);
    for (const [method, route, body] of [
      ['PATCH', path, { items: [] }],
      ['PATCH', path + '/payment-status', { isPaid: false }],
      ['POST', path + '/status', { status: 'in_progress' }],
      ['POST', path + '/notes', { body: 'Nota' }],
      ['PATCH', invoicePath, invoicePayload],
      ['POST', '/invoices', { ...invoicePayload, orderId: order.body.id }],
      ['POST', '/expenses', {}],
      ['POST', '/inventory/movements', {}],
      ['POST', '/purchases', {}],
    ] as const) {
      expect({ route, status: (await request(method, route, { token, body })).status }).toEqual({
        route,
        status: 403,
      });
    }
    expect(
      (
        await request('PATCH', `/history-orders/${order.body.id}`, {
          token,
          body: { workPerformed: 'No permitido' },
        })
      ).status,
    ).toBe(404);
    const foreign = await provisionAndLogin('Historia aislada B3', 'aislada@test.local', 'history');
    expect((await request('GET', safePath, { token: foreign.accessToken })).status).toBe(404);
    expect(
      (await request('GET', '/service-history?search=B3-111', { token: foreign.accessToken })).body,
    ).toMatchObject({ items: [], totalItems: 0 });
    await change('invoicing');
    expect((await request('GET', path, { token })).body).toEqual({
      ...original.body,
      workshopTime,
    });
    expect((await request('GET', invoicePath, { token })).body).toEqual(draft.body);
    const restoredReport = await request<ProfitabilityReportResponse>('GET', '/profitability', {
      token: viewer,
    });
    expect(restoredReport.body.totals).toEqual(report.body.totals);
    expect((await request('GET', '/subscriptions/current', { token })).body).toMatchObject({
      historyTrackOperationalStatus: false,
      historyTrackPayment: false,
    });
    expect((await request('GET', `/history-orders/${untracked.body.id}`, { token })).body).toEqual({
      ...unknownDisabled.body,
      workshopTime,
    });
    expect((await request('GET', `/history-orders/${paidId}`, { token })).body).toMatchObject({
      status: 'completed',
      paymentStatus: 'paid',
    });
    expect(
      (await request('GET', `/history-orders/${afterTracking.body.id}`, { token })).body,
    ).toMatchObject({ status: 'in_progress', paymentStatus: 'pending' });
    await change('history');
    expect((await request('GET', '/subscriptions/current', { token })).body).toMatchObject({
      historyTrackOperationalStatus: false,
      historyTrackPayment: false,
    });
    expect((await request('GET', safePath, { token })).body).toEqual(detailProjection);
    await configureTracking(true, true);
    expect((await request('GET', `/history-orders/${untracked.body.id}`, { token })).body).toEqual({
      ...untrackedSnapshot.body,
      workshopTime,
    });
    await change('history', 'suspended');
    for (const route of [safePath, '/service-history', '/history-orders', invoicePath]) {
      expect((await request('GET', route, { token: viewer })).status).toBe(401);
    }
  });

  it('revalida una lectura financiera si el plan cambia después del guard', async () => {
    const tenant = await provisionAndLogin(
      'Cambio concurrente',
      'concurrente@test.local',
      'essential',
    );
    const expenses = app.get(ExpensesService);
    const list = expenses.list.bind(expenses);
    const call = jest.spyOn(expenses, 'list').mockImplementationOnce(async (user, query) => {
      expect(user.subscription?.planCode).toBe('essential');
      const downgrade = await request('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
        token: platformToken,
        body: { planCode: 'history', status: 'active' },
      });
      expect(downgrade.status).toBe(200);
      return list(user, query);
    });
    try {
      expect((await request('GET', '/expenses', { token: tenant.accessToken })).status).toBe(403);
      expect(call).toHaveBeenCalledTimes(1);
    } finally {
      call.mockRestore();
    }
  });

  it('asigna Historial con capacidades limitadas y revoca el acceso al suspenderlo', async () => {
    const plans = await request<SubscriptionPlanResponseDto[]>('GET', '/subscriptions/plans', {
      token: platformToken,
    });
    expect(plans.status).toBe(200);
    expect(plans.body.map((plan) => plan.code)).toEqual([
      'history',
      'essential',
      'control',
      'invoicing',
    ]);
    const access = {
      features: ['customer_history', 'history_orders', 'user_management', 'vehicle_history'],
      readOnlyFeatures: ['vehicle_catalog'],
      limits: { max_users: 3, max_branches: 1, max_monthly_invoices: 0 },
    };
    expect(plans.body[0]).toMatchObject({ name: 'Historial', ...access });
    for (const plan of plans.body.slice(1)) {
      expect(plan.features).not.toContain('history_orders');
      expect(plan.readOnlyFeatures).toEqual([]);
    }

    const tenant = await provisionAndLogin('Taller historial', 'historial@test.local');
    expect(tenant.user.subscription?.planCode).toBe('essential');
    const target = `/subscriptions/companies/${tenant.company.id}`;
    const assigned = await request<SubscriptionSummaryResponse>('PATCH', target, {
      token: platformToken,
      body: { planCode: 'history', status: 'active' },
    });
    expect(assigned.status).toBe(200);
    expect(assigned.body).toMatchObject({ planCode: 'history', usable: true, ...access });
    const current = await request<SubscriptionSummaryResponse>('GET', '/subscriptions/current', {
      token: tenant.accessToken,
    });
    expect(current.status).toBe(200);
    expect(current.body).toMatchObject({ planCode: 'history', ...access });
    const auth = await login(tenant.company.admin.loginName, PERMANENT_PASSWORD);
    expect(auth.body.user.subscription).toMatchObject({ planCode: 'history', ...access });
    const token = auth.body.accessToken;
    const companies = await request<SubscriptionSummaryResponse[]>(
      'GET',
      '/subscriptions/companies',
      { token: platformToken },
    );
    expect(companies.body.find(({ companyId }) => companyId === tenant.company.id)).toMatchObject({
      planCode: 'history',
      ...access,
    });

    const brand = await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
      token: platformToken,
      body: { name: 'Marca Historial' },
    });
    const model = await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
      token: platformToken,
      body: { brandId: brand.body.id, name: 'Modelo Historial' },
    });
    expect(brand.status).toBe(201);
    expect(model.status).toBe(201);
    for (const path of [
      '/users',
      '/catalogs/vehicle-brands',
      `/catalogs/vehicle-models?brandId=${brand.body.id}`,
    ]) {
      expect((await request<unknown>('GET', path, { token })).status).toBe(200);
    }
    const client = await request<ClientResponse>('POST', '/clients', {
      token,
      body: { type: 'person', displayName: 'Cliente Historial' },
    });
    expect(client.status).toBe(201);
    const vehicle = await request<VehicleResponse>('POST', `/clients/${client.body.id}/vehicles`, {
      token,
      body: { brandId: brand.body.id, modelId: model.body.id, year: 2026, color: 'Azul' },
    });
    expect(vehicle.status).toBe(201);
    for (const path of [
      '/orders',
      '/catalogs/concepts',
      '/inventory/products',
      '/suppliers',
      '/purchases',
      '/expenses/categories',
      '/profitability',
      '/invoices/settings',
      '/dashboard/summary',
    ]) {
      expect((await request<unknown>('GET', path, { token })).status).toBe(403);
    }
    for (const path of ['/catalogs/vehicle-brands', '/catalogs/vehicle-models']) {
      expect(
        (await request<unknown>('POST', path, { token, body: { name: 'Sin acceso' } })).status,
      ).toBe(403);
    }
    const suspended = await request<SubscriptionSummaryResponse>('PATCH', target, {
      token: platformToken,
      body: { planCode: 'history', status: 'suspended' },
    });
    expect(suspended.status).toBe(200);
    expect(suspended.body).toMatchObject({
      planCode: 'history',
      status: 'suspended',
      usable: false,
    });
    expect((await request<unknown>('GET', '/clients', { token })).status).toBe(401);
    expect((await login(tenant.company.admin.loginName, PERMANENT_PASSWORD)).status).toBe(401);
  });

  it('cambia de plan sin borrar datos y bloquea capacidades cuando se suspende', async () => {
    const tenant = await provisionAndLogin('Subscription Integration', 'plans.admin@test.local');
    const initial = await request<{
      planCode: string;
      status: string;
      features: string[];
      limits: { max_users: number };
    }>('GET', '/subscriptions/current', { token: tenant.accessToken });
    expect(initial.status).toBe(200);
    expect(initial.body).toMatchObject({
      planCode: 'essential',
      status: 'active',
      limits: { max_users: 3 },
    });
    expect(initial.body).not.toHaveProperty('trialStartsAt');
    expect(initial.body).not.toHaveProperty('trialEndsAt');
    expect(initial.body.features).toEqual(
      expect.arrayContaining([
        'dashboard',
        'customer_history',
        'vehicle_history',
        'vehicle_catalog',
        'service_orders',
        'free_order_items',
        'expenses',
        'profitability',
        'user_management',
      ]),
    );
    for (const unavailable of [
      'item_catalog',
      'suppliers',
      'purchases',
      'inventory',
      'invoicing',
    ]) {
      expect(initial.body.features).not.toContain(unavailable);
    }
    expect(
      (await request<unknown>('GET', '/expenses/categories', { token: tenant.accessToken })).status,
    ).toBe(200);
    expect(
      (
        await request<unknown>(
          'GET',
          '/profitability?occurredFrom=2026-10-01&occurredTo=2026-10-31',
          { token: tenant.accessToken },
        )
      ).status,
    ).toBe(200);
    for (const path of ['/catalogs/concepts', '/suppliers', '/purchases', '/inventory/products']) {
      expect((await request<unknown>('GET', path, { token: tenant.accessToken })).status).toBe(403);
    }

    const subscriptionColumns = await control.query<Array<{ column_name: string }>>(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'company_subscriptions'`,
    );
    expect(subscriptionColumns.map(({ column_name }) => column_name)).not.toEqual(
      expect.arrayContaining(['trial_starts_at', 'trial_ends_at']),
    );

    for (const username of ['limite_uno', 'limite_dos']) {
      const created = await request<UserResponse>('POST', '/users', {
        token: tenant.accessToken,
        body: {
          fullName: `Usuario ${username}`,
          username,
          phone: username === 'limite_uno' ? '+526671110001' : '+526671110002',
          password: USER_PASSWORD,
          timezoneCode: 'America/Mazatlan',
          role: 'user',
        },
      });
      expect(created.status).toBe(201);
    }
    const overLimit = await request<unknown>('POST', '/users', {
      token: tenant.accessToken,
      body: {
        fullName: 'Usuario fuera del límite',
        username: 'limite_tres',
        phone: '+526671110003',
        password: USER_PASSWORD,
        timezoneCode: 'America/Mazatlan',
        role: 'user',
      },
    });
    expect(overLimit.status).toBe(409);

    const permissionsBeforePlanChanges = await control.query<
      Array<{ user_id: string; permission_code: string }>
    >(
      `SELECT permission_profile.user_id::text, permission_profile.permission_code
       FROM public.user_permissions permission_profile
       JOIN public.users user_account ON user_account.id = permission_profile.user_id
       WHERE user_account.company_id = $1
       ORDER BY permission_profile.user_id, permission_profile.permission_code`,
      [tenant.company.id],
    );

    const client = await request<ClientResponse>('POST', '/clients', {
      token: tenant.accessToken,
      body: { type: 'person', displayName: 'Cliente conservado por suscripción' },
    });
    expect(client.status).toBe(201);
    const brand = await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
      token: tenant.accessToken,
      body: { name: 'Marca conservada por suscripción' },
    });
    const model = await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
      token: tenant.accessToken,
      body: { brandId: brand.body.id, name: 'Modelo conservado por suscripción' },
    });
    const vehicle = await request<VehicleResponse>('POST', `/clients/${client.body.id}/vehicles`, {
      token: tenant.accessToken,
      body: {
        brandId: brand.body.id,
        modelId: model.body.id,
        year: 2026,
        color: 'Azul',
      },
    });
    expect(vehicle.status).toBe(201);

    const upgraded = await request<{
      planCode: string;
      status: string;
      features: string[];
    }>('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: { planCode: 'control', status: 'active', reason: 'Prueba de integración' },
    });
    expect(upgraded.status).toBe(200);
    expect(upgraded.body.planCode).toBe('control');
    expect(upgraded.body.features).toEqual(
      expect.arrayContaining([
        'item_catalog',
        'suppliers',
        'purchases',
        'inventory',
        'expenses',
        'profitability',
      ]),
    );

    const units = await request<MeasurementUnitResponse[]>('GET', '/catalogs/units', {
      token: tenant.accessToken,
    });
    const serviceUnit = units.body.find(({ name }) => name === 'Servicio')!;
    const catalogService = await request<ConceptResponse>('POST', '/catalogs/concepts', {
      token: tenant.accessToken,
      body: {
        kind: 'service',
        name: 'Servicio histórico conservado',
        unitId: serviceUnit.id,
        cost: 100,
        price: 500,
        tracksInventory: false,
      },
    });
    expect(catalogService.status).toBe(201);
    const catalogOrder = await request<OrderResponse>('POST', '/orders', {
      token: tenant.accessToken,
      body: {
        customerId: client.body.id,
        vehicleId: vehicle.body.id,
        items: [{ productServiceId: catalogService.body.id, quantity: 1 }],
      },
    });
    expect(catalogOrder.status).toBe(201);

    const downgraded = await request<{ planCode: string; features: string[] }>(
      'PATCH',
      `/subscriptions/companies/${tenant.company.id}`,
      {
        token: platformToken,
        body: { planCode: 'essential', status: 'active', reason: 'Validar descenso seguro' },
      },
    );
    expect(downgraded.status).toBe(200);
    expect(downgraded.body.planCode).toBe('essential');
    expect(downgraded.body.features).not.toContain('item_catalog');
    expect(
      (await request<unknown>('GET', '/catalogs/concepts', { token: tenant.accessToken })).status,
    ).toBe(403);
    const historicalOrder = await request<OrderResponse>('GET', `/orders/${catalogOrder.body.id}`, {
      token: tenant.accessToken,
    });
    expect(historicalOrder.status).toBe(200);
    expect(historicalOrder.body.items[0]).toMatchObject({
      productServiceId: catalogService.body.id,
      description: 'Servicio histórico conservado',
      unitPrice: '500.00',
      unitCost: '100.00',
    });
    const editedHistoricalOrder = await request<OrderResponse>(
      'PATCH',
      `/orders/${catalogOrder.body.id}`,
      {
        token: tenant.accessToken,
        body: {
          items: [
            {
              itemId: catalogOrder.body.items[0]!.id,
              productServiceId: catalogService.body.id,
              quantity: 1,
              unitPrice: 550,
            },
          ],
        },
      },
    );
    expect(editedHistoricalOrder.status).toBe(200);
    expect(editedHistoricalOrder.body.items[0]).toMatchObject({
      description: 'Servicio histórico conservado',
      unitPrice: '550.00',
      unitCost: '100.00',
    });

    const restoredControl = await request<{ planCode: string }>(
      'PATCH',
      `/subscriptions/companies/${tenant.company.id}`,
      {
        token: platformToken,
        body: { planCode: 'control', status: 'active', reason: 'Validar restauración' },
      },
    );
    expect(restoredControl.status).toBe(200);
    const restoredCatalog = await request<{ totalItems: number; items: ConceptResponse[] }>(
      'GET',
      '/catalogs/concepts?search=Servicio%20hist%C3%B3rico%20conservado',
      { token: tenant.accessToken },
    );
    expect(restoredCatalog.status).toBe(200);
    expect(restoredCatalog.body.items.map(({ id }) => id)).toContain(catalogService.body.id);

    const activeSession = await login(tenant.company.admin.loginName, PERMANENT_PASSWORD);
    expect(activeSession.status).toBe(200);
    const activeCookie = cookiePair(activeSession.setCookie!);

    const suspended = await request<unknown>(
      'PATCH',
      `/subscriptions/companies/${tenant.company.id}`,
      {
        token: platformToken,
        body: { planCode: 'essential', status: 'suspended', reason: 'Prueba de suspensión' },
      },
    );
    expect(suspended.status).toBe(200);
    expect(
      (
        await control.query<Array<{ is_active: boolean }>>(
          'SELECT is_active FROM public.companies WHERE id = $1',
          [tenant.company.id],
        )
      )[0]?.is_active,
    ).toBe(false);
    expect((await listClients(tenant.accessToken)).status).toBe(401);
    expect((await login(tenant.company.admin.loginName, PERMANENT_PASSWORD)).status).toBe(401);
    expect((await request<unknown>('POST', '/auth/refresh', { cookie: activeCookie })).status).toBe(
      401,
    );

    const reactivated = await request<unknown>(
      'PATCH',
      `/subscriptions/companies/${tenant.company.id}`,
      {
        token: platformToken,
        body: { planCode: 'essential', status: 'active', reason: 'Reactivación' },
      },
    );
    expect(reactivated.status).toBe(200);
    expect(
      (
        await control.query<Array<{ is_active: boolean }>>(
          'SELECT is_active FROM public.companies WHERE id = $1',
          [tenant.company.id],
        )
      )[0]?.is_active,
    ).toBe(true);
    expect((await request<unknown>('POST', '/auth/refresh', { cookie: activeCookie })).status).toBe(
      401,
    );
    const restoredSession = await login(tenant.company.admin.loginName, PERMANENT_PASSWORD);
    expect(restoredSession.status).toBe(200);
    const restored = await listClients(restoredSession.body.accessToken);
    expect(restored.status).toBe(200);
    expect(restored.body.items.map(({ id }) => id)).toContain(client.body.id);
    const permissionsAfterPlanChanges = await control.query<
      Array<{ user_id: string; permission_code: string }>
    >(
      `SELECT permission_profile.user_id::text, permission_profile.permission_code
       FROM public.user_permissions permission_profile
       JOIN public.users user_account ON user_account.id = permission_profile.user_id
       WHERE user_account.company_id = $1
       ORDER BY permission_profile.user_id, permission_profile.permission_code`,
      [tenant.company.id],
    );
    expect(permissionsAfterPlanChanges).toEqual(permissionsBeforePlanChanges);
  });

  it.each([
    ['history', 'Historial'],
    ['essential', 'Esencial'],
    ['control', 'Control'],
    ['invoicing', 'Facturación'],
  ] as const)('crea una compañía activa con el plan %s', async (planCode, planName) => {
    const company = await createCompany(
      `Onboarding ${planName}`,
      `onboarding.${planCode}@test.local`,
      planCode,
    );
    expect(company.status).toBe(201);

    const subscriptions = await control.query<Array<{ plan_code: string; status: string }>>(
      `SELECT plan_code, status
       FROM public.company_subscriptions
       WHERE company_id = $1`,
      [company.body.id],
    );
    expect(subscriptions[0]).toEqual({ plan_code: planCode, status: 'active' });

    const authenticated = await login(company.body.admin.loginName, TENANT_PASSWORD);
    expect(authenticated.status).toBe(200);
    expect(authenticated.body.user.subscription).toMatchObject({
      planCode,
      status: 'active',
      usable: true,
    });
  });

  it('opera Esencial de punta a punta sin catálogo, proveedor visible ni inventario', async () => {
    const tenant = await provisionAndLogin(
      'Essential Full Flow Integration',
      'essential.flow@test.local',
    );
    const customer = await request<ClientResponse>('POST', '/clients', {
      token: tenant.accessToken,
      body: { type: 'person', displayName: 'Cliente Esencial Integral' },
    });
    const brand = await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
      token: tenant.accessToken,
      body: { name: 'Marca Esencial Integral' },
    });
    const model = await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
      token: tenant.accessToken,
      body: { brandId: brand.body.id, name: 'Modelo Esencial Integral' },
    });
    const vehicle = await request<VehicleResponse>(
      'POST',
      `/clients/${customer.body.id}/vehicles`,
      {
        token: tenant.accessToken,
        body: {
          brandId: brand.body.id,
          modelId: model.body.id,
          year: 2025,
          color: 'Gris',
        },
      },
    );
    const order = await request<OrderResponse>('POST', '/orders', {
      token: tenant.accessToken,
      body: {
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        items: [
          {
            kind: 'service',
            description: 'Afinación mayor',
            quantity: 1,
            unitPrice: 2100,
          },
          {
            kind: 'product',
            description: 'Aceite y filtros incluidos',
            quantity: 1,
            unitCost: 500,
          },
          {
            kind: 'product',
            description: 'Aditivo cobrado por separado',
            quantity: 1,
            unitPrice: 300,
            unitCost: 100,
            affectsOrderTotal: true,
          },
        ],
      },
    });
    expect(order.status).toBe(201);
    expect(order.body).toMatchObject({
      total: '2400.00',
      totalCost: '600.00',
      grossProfit: '1800.00',
      hasUnknownCosts: false,
      isFinanciallyComplete: true,
    });
    expect(order.body.items.every(({ productServiceId }) => productServiceId === null)).toBe(true);

    const completed = await request<OrderResponse>('POST', `/orders/${order.body.id}/status`, {
      token: tenant.accessToken,
      body: { status: 'completed' },
    });
    expect(completed.body).toMatchObject({
      status: 'completed',
      inventoryAppliedAt: null,
      grossProfit: '1800.00',
    });
    const schema = quoteIdentifier(tenant.company.schemaName);
    const [period] = await control.query<Array<{ day: string; year: number; month: number }>>(
      `SELECT current_date::text AS day, extract(year FROM current_date)::int AS year,
         extract(month FROM current_date)::int AS month`,
    );
    const { day, year, month } = period!;
    await control.query(
      `UPDATE ${schema}.orders SET closed_at = ($2::date + time '12:00') AT TIME ZONE 'America/Mazatlan' WHERE id = $1`,
      [order.body.id, day],
    );
    const movements = await control.query<Array<{ total: string }>>(
      `SELECT count(*)::text AS total FROM ${schema}.inventory_movements WHERE order_id = $1`,
      [order.body.id],
    );
    expect(movements[0]?.total).toBe('0');

    const categories = await request<ExpenseCategoryResponse[]>('GET', '/expenses/categories', {
      token: tenant.accessToken,
    });
    const expense = await request<ExpenseResponse>('POST', '/expenses', {
      token: tenant.accessToken,
      body: {
        categoryId: categories.body.find(({ code }) => code === 'utilities')!.id,
        occurredOn: day,
        description: 'Electricidad del taller',
        amount: 300,
      },
    });
    expect(expense.status).toBe(201);
    expect(expense.body).toMatchObject({
      status: 'confirmed',
      supplier: { commercialName: 'Proveedor general', isDefault: true },
    });
    const paid = await request<OrderResponse>('PATCH', `/orders/${order.body.id}/payment-status`, {
      token: tenant.accessToken,
      body: { isPaid: true },
    });
    expect(paid.body.isPaid).toBe(true);

    const dashboard = await request<DashboardSummaryResponse>('GET', '/dashboard/summary', {
      token: tenant.accessToken,
    });
    expect(dashboard.status).toBe(200);
    expect(dashboard.body).toMatchObject({
      access: {
        planCode: 'essential',
        includesFinancials: true,
        includesLowStock: false,
      },
      revenue: {
        generated: '2400.00',
        collected: '2400.00',
        outstanding: '0.00',
      },
      financials: {
        directCost: '600.00',
        grossProfit: '1800.00',
        operatingExpenses: '300.00',
        operatingProfit: '1500.00',
        isComplete: true,
      },
      lowStock: null,
    });
    const activity = await request<DashboardActivityResponse>('GET', '/dashboard/activity', {
      token: tenant.accessToken,
    });
    expect(activity.status).toBe(200);
    expect(activity.body).toMatchObject({
      recentPurchases: null,
      recentInventoryMovements: null,
      lowStock: null,
    });
    expect(activity.body.recentExpenses?.map(({ id }) => id)).toContain(expense.body.id);

    const report = await request<ProfitabilityReportResponse>(
      'GET',
      `/profitability?occurredFrom=${day}&occurredTo=${day}`,
      { token: tenant.accessToken },
    );
    expect(report.status).toBe(200);
    expect(report.body.totals).toMatchObject({
      income: '2400.00',
      directCost: '600.00',
      grossProfit: '1800.00',
      operatingExpenses: '300.00',
      netProfit: '1500.00',
      isComplete: true,
    });
    const monthly = await request<MonthlyProfitabilityReportResponse>(
      'GET',
      `/profitability/monthly-report?year=${year}&month=${month}`,
      { token: tenant.accessToken },
    );
    expect(monthly.status).toBe(200);
    expect(monthly.body.summary).toMatchObject({
      completedOrderCount: 1,
      generatedIncome: '2400.00',
      directCost: '600.00',
      operatingExpenses: '300.00',
      netProfit: '1500.00',
      isComplete: true,
    });
    expect(
      (
        await requestBinary(
          `/profitability/monthly-report.xlsx?year=${year}&month=${month}`,
          tenant.accessToken,
        )
      ).status,
    ).toBe(200);

    for (const path of ['/catalogs/concepts', '/suppliers', '/purchases', '/inventory/products']) {
      expect((await request<unknown>('GET', path, { token: tenant.accessToken })).status).toBe(403);
    }
  });

  it('mantiene la activación manual aun cuando exista una vigencia histórica vencida', async () => {
    const tenant = await provisionAndLogin(
      'Legacy Period Compatibility',
      'legacy.period@test.local',
    );
    await control.query(
      `UPDATE public.company_subscriptions
       SET current_period_ends_at = now() - interval '1 day'
       WHERE company_id = $1`,
      [tenant.company.id],
    );

    await request<unknown>('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: { planCode: 'essential', status: 'active', reason: 'Activación manual' },
    });
    expect((await login(tenant.company.admin.loginName, PERMANENT_PASSWORD)).status).toBe(200);
  });

  it('permite al platform_admin crear usuarios con permisos dentro de una compañía', async () => {
    const tenant = await provisionAndLogin(
      'Platform User Management',
      'platform.users.admin@test.local',
    );
    const permissionCatalog = await request<Array<{ code: string }>>('GET', '/permissions', {
      token: platformToken,
    });
    const templates = await request<Array<{ code: string }>>('GET', '/permissions/templates', {
      token: platformToken,
    });
    expect(permissionCatalog.status).toBe(200);
    expect(permissionCatalog.body.map(({ code }) => code)).toContain('clients.create');
    expect(templates.status).toBe(200);
    expect(templates.body.map(({ code }) => code)).toContain('reception');

    const created = await request<{
      user: UserResponse;
      templateCode: string | null;
      isCustomized: boolean;
      automatic: boolean;
      permissionCodes: string[];
    }>('POST', `/companies/${tenant.company.id}/users`, {
      token: platformToken,
      body: {
        fullName: 'Recepción creada por plataforma',
        username: 'recepcion_plataforma',
        email: null,
        phone: '+526671115501',
        password: 'Alta26a',
        timezoneCode: 'America/Mazatlan',
        role: 'user',
        templateCode: 'reception',
        permissionCodes: ['dashboard.view', 'clients.view', 'clients.create'],
      },
    });
    expect(created.status).toBe(201);
    expect(created.body.user).toMatchObject({
      companyId: tenant.company.id,
      role: 'user',
      loginName: `recepcion_plataforma@${tenant.company.loginCode}`,
      mustChangePassword: true,
    });
    expect(created.body).toMatchObject({
      templateCode: 'reception',
      isCustomized: true,
      automatic: false,
      permissionCodes: ['clients.create', 'clients.view', 'dashboard.view'],
    });

    const listed = await request<PaginatedUsersResponse>(
      'GET',
      `/companies/${tenant.company.id}/users?page=1&limit=20&search=recepcion_plataforma`,
      { token: platformToken },
    );
    expect(listed.status).toBe(200);
    expect(listed.body.items).toHaveLength(1);
    expect(listed.body.items[0]?.id).toBe(created.body.user.id);

    const temporaryLogin = await login(created.body.user.loginName, 'Alta26a');
    expect(temporaryLogin.status).toBe(200);
    expect(temporaryLogin.body.user.mustChangePassword).toBe(true);
    expect(temporaryLogin.body.user.permissions).toEqual([
      'dashboard.view',
      'clients.view',
      'clients.create',
    ]);

    const detail = await request<{
      user: UserResponse;
      templateCode: string | null;
      isCustomized: boolean;
      automatic: boolean;
      permissionCodes: string[];
    }>('GET', `/companies/${tenant.company.id}/users/${created.body.user.id}`, {
      token: platformToken,
    });
    expect(detail.status).toBe(200);
    expect(detail.body).toMatchObject({
      user: { id: created.body.user.id, role: 'user', isActive: true },
      templateCode: 'reception',
      isCustomized: true,
      automatic: false,
    });

    const updated = await request<typeof detail.body>(
      'PATCH',
      `/companies/${tenant.company.id}/users/${created.body.user.id}`,
      {
        token: platformToken,
        body: {
          fullName: 'Administración actualizada por plataforma',
          role: 'admin',
          templateCode: null,
          permissionCodes: ['dashboard.view', 'users.view', 'users.manage', 'permissions.manage'],
        },
      },
    );
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({
      user: {
        fullName: 'Administración actualizada por plataforma',
        role: 'admin',
        isActive: true,
      },
      templateCode: null,
      isCustomized: true,
      automatic: false,
      permissionCodes: ['dashboard.view', 'permissions.manage', 'users.manage', 'users.view'],
    });
    expect(
      (
        await request<unknown>('GET', '/auth/me', {
          token: temporaryLogin.body.accessToken,
        })
      ).status,
    ).toBe(401);
    expect(
      (
        await request<unknown>('POST', '/auth/refresh', {
          cookie: cookiePair(temporaryLogin.setCookie!),
        })
      ).status,
    ).toBe(401);

    const updatedLogin = await login(created.body.user.loginName, 'Alta26a');
    expect(updatedLogin.status).toBe(200);
    expect(updatedLogin.body.user).toMatchObject({
      role: 'admin',
      permissions: ['dashboard.view', 'users.view', 'users.manage', 'permissions.manage'],
    });

    const deactivated = await request<typeof detail.body>(
      'DELETE',
      `/companies/${tenant.company.id}/users/${created.body.user.id}`,
      { token: platformToken },
    );
    expect(deactivated.status).toBe(200);
    expect(deactivated.body.user.isActive).toBe(false);
    expect(
      (await request<unknown>('GET', '/auth/me', { token: updatedLogin.body.accessToken })).status,
    ).toBe(401);
    expect((await login(created.body.user.loginName, 'Alta26a')).status).toBe(401);

    const reactivated = await request<typeof detail.body>(
      'PATCH',
      `/companies/${tenant.company.id}/users/${created.body.user.id}/activate`,
      { token: platformToken },
    );
    expect(reactivated.status).toBe(200);
    expect(reactivated.body).toMatchObject({
      user: { isActive: true, role: 'admin' },
      permissionCodes: ['dashboard.view', 'permissions.manage', 'users.manage', 'users.view'],
    });
    expect((await login(created.body.user.loginName, 'Alta26a')).status).toBe(200);

    const incompatibleEdit = await request<unknown>(
      'PATCH',
      `/companies/${tenant.company.id}/users/${created.body.user.id}`,
      {
        token: platformToken,
        body: {
          fullName: 'Este cambio debe revertirse',
          role: 'user',
          templateCode: null,
          permissionCodes: ['users.manage'],
        },
      },
    );
    expect(incompatibleEdit.status).toBe(400);
    const afterRollback = await request<typeof detail.body>(
      'GET',
      `/companies/${tenant.company.id}/users/${created.body.user.id}`,
      { token: platformToken },
    );
    expect(afterRollback.body.user).toMatchObject({
      fullName: 'Administración actualizada por plataforma',
      role: 'admin',
      isActive: true,
    });

    const tenantEditAttempt = await request<unknown>(
      'PATCH',
      `/companies/${tenant.company.id}/users/${created.body.user.id}`,
      {
        token: tenant.accessToken,
        body: { fullName: 'Intento sin permiso' },
      },
    );
    expect(tenantEditAttempt.status).toBe(403);

    const lastCompanyAdmin = await request<unknown>(
      'DELETE',
      `/companies/${tenant.company.id}/users/${tenant.user.id}`,
      { token: platformToken },
    );
    expect(lastCompanyAdmin.status).toBe(409);

    const audit = await control.query<
      Array<{
        company_id: string;
        target_user_id: string;
        actor_user_id: string;
        event_type: string;
        target_role: string;
        previous_role: string | null;
        previous_is_active: boolean | null;
        current_is_active: boolean | null;
        template_code: string | null;
        previous_permission_codes: string[];
        permission_codes: string[];
        changes: Record<string, unknown>;
      }>
    >(
      `SELECT company_id, target_user_id, actor_user_id, event_type,
              previous_role, target_role, previous_is_active, current_is_active,
              previous_template_code, template_code,
              previous_permission_codes, permission_codes, changes
       FROM public.platform_company_user_events
       WHERE target_user_id = $1
       ORDER BY created_at, id`,
      [created.body.user.id],
    );
    expect(audit).toHaveLength(4);
    expect(audit[0]).toMatchObject({
      company_id: tenant.company.id,
      target_user_id: created.body.user.id,
      event_type: 'user_created',
      target_role: 'user',
      template_code: 'reception',
      permission_codes: ['clients.create', 'clients.view', 'dashboard.view'],
    });
    expect(audit[0]?.actor_user_id).toBeTruthy();
    expect(audit[1]).toMatchObject({
      event_type: 'user_updated',
      previous_role: 'user',
      target_role: 'admin',
      previous_is_active: true,
      current_is_active: true,
      previous_permission_codes: ['clients.create', 'clients.view', 'dashboard.view'],
      permission_codes: ['dashboard.view', 'permissions.manage', 'users.manage', 'users.view'],
    });
    expect(audit[1]?.changes).toHaveProperty('permissionCodes');
    expect(audit[2]).toMatchObject({
      event_type: 'user_deactivated',
      previous_is_active: true,
      current_is_active: false,
    });
    expect(audit[3]).toMatchObject({
      event_type: 'user_reactivated',
      previous_is_active: false,
      current_is_active: true,
    });

    const swagger = SwaggerModule.createDocument(app, new DocumentBuilder().build());
    const userLifecyclePath = Object.entries(swagger.paths).find(([path]) =>
      path.endsWith('/companies/{companyId}/users/{userId}'),
    )?.[1];
    const activatePath = Object.entries(swagger.paths).find(([path]) =>
      path.endsWith('/companies/{companyId}/users/{userId}/activate'),
    )?.[1];
    expect(userLifecyclePath?.get).toBeDefined();
    expect(userLifecyclePath?.patch).toBeDefined();
    expect(userLifecyclePath?.delete).toBeDefined();
    expect(activatePath?.patch).toBeDefined();
    const updateSchema = JSON.stringify(swagger.components?.schemas?.UpdatePlatformCompanyUserDto);
    expect(updateSchema).toContain('templateCode');
    expect(updateSchema).toContain('permissionCodes');
    expect(updateSchema).toContain('isActive');
  });

  it('protege el alta de usuarios de plataforma y revierte permisos incompatibles', async () => {
    const tenant = await provisionAndLogin(
      'Platform User Security',
      'platform.users.security@test.local',
    );
    const tenantAttempt = await request<unknown>('POST', `/companies/${tenant.company.id}/users`, {
      token: tenant.accessToken,
      body: {
        fullName: 'Intento tenant',
        username: 'intento_tenant',
        phone: '+526671115502',
        password: 'Alta26a',
        role: 'user',
      },
    });
    expect(tenantAttempt.status).toBe(403);

    const incompatible = await request<unknown>('POST', `/companies/${tenant.company.id}/users`, {
      token: platformToken,
      body: {
        fullName: 'Permisos incompatibles',
        username: 'permisos_incompatibles',
        phone: '+526671115503',
        password: 'Alta26a',
        role: 'user',
        permissionCodes: ['users.manage'],
      },
    });
    expect(incompatible.status).toBe(400);
    const rolledBack = await control.query<Array<{ total: string }>>(
      `SELECT COUNT(*)::text AS total
       FROM public.users
       WHERE company_id = $1 AND username = 'permisos_incompatibles'`,
      [tenant.company.id],
    );
    expect(rolledBack[0]?.total).toBe('0');

    const allowedUsers: UserResponse[] = [];
    for (const index of [1, 2]) {
      const allowed = await request<{ user: UserResponse }>(
        'POST',
        `/companies/${tenant.company.id}/users`,
        {
          token: platformToken,
          body: {
            fullName: `Usuario dentro del límite ${index}`,
            username: `usuario_limite_${index}`,
            phone: `+52667111551${index}`,
            password: 'Alta26a',
            role: 'user',
            templateCode: 'mechanic',
          },
        },
      );
      expect(allowed.status).toBe(201);
      allowedUsers.push(allowed.body.user);
    }
    const overLimit = await request<unknown>('POST', `/companies/${tenant.company.id}/users`, {
      token: platformToken,
      body: {
        fullName: 'Usuario fuera del límite',
        username: 'usuario_fuera_limite',
        phone: '+526671115519',
        password: 'Alta26a',
        role: 'user',
      },
    });
    expect(overLimit.status).toBe(409);

    const deactivated = await request<{ user: UserResponse }>(
      'DELETE',
      `/companies/${tenant.company.id}/users/${allowedUsers[0]!.id}`,
      { token: platformToken },
    );
    expect(deactivated.status).toBe(200);
    expect(deactivated.body.user.isActive).toBe(false);

    const replacement = await request<{ user: UserResponse }>(
      'POST',
      `/companies/${tenant.company.id}/users`,
      {
        token: platformToken,
        body: {
          fullName: 'Usuario que ocupa el lugar disponible',
          username: 'usuario_reemplazo_limite',
          phone: '+526671115518',
          password: 'Alta26a',
          role: 'user',
          templateCode: 'mechanic',
        },
      },
    );
    expect(replacement.status).toBe(201);

    const blockedReactivation = await request<unknown>(
      'PATCH',
      `/companies/${tenant.company.id}/users/${allowedUsers[0]!.id}/activate`,
      { token: platformToken },
    );
    expect(blockedReactivation.status).toBe(409);

    expect(
      (
        await request<unknown>(
          'DELETE',
          `/companies/${tenant.company.id}/users/${replacement.body.user.id}`,
          { token: platformToken },
        )
      ).status,
    ).toBe(200);
    const reactivated = await request<{ user: UserResponse }>(
      'PATCH',
      `/companies/${tenant.company.id}/users/${allowedUsers[0]!.id}/activate`,
      { token: platformToken },
    );
    expect(reactivated.status).toBe(200);
    expect(reactivated.body.user.isActive).toBe(true);

    const activeUsers = await control.query<Array<{ total: string }>>(
      `SELECT COUNT(*)::text AS total
       FROM public.users
       WHERE company_id = $1 AND is_active = TRUE`,
      [tenant.company.id],
    );
    expect(activeUsers[0]?.total).toBe('3');
  });

  it('aísla el alta y el listado de usuarios administrados por plataforma entre compañías', async () => {
    const alpha = await createCompany(
      'Platform Users Isolation Alpha',
      'platform.users.alpha@test.local',
    );
    const beta = await createCompany(
      'Platform Users Isolation Beta',
      'platform.users.beta@test.local',
    );
    expect(alpha.status).toBe(201);
    expect(beta.status).toBe(201);

    const commonUsername = 'recepcion_compartida';
    const alphaUser = await request<{ user: UserResponse }>(
      'POST',
      `/companies/${alpha.body.id}/users`,
      {
        token: platformToken,
        body: {
          fullName: 'Recepción exclusiva Alpha',
          username: commonUsername,
          phone: '+526671115521',
          password: 'Alpha26a',
          timezoneCode: 'America/Mazatlan',
          role: 'user',
          templateCode: 'reception',
        },
      },
    );
    const betaUser = await request<{ user: UserResponse }>(
      'POST',
      `/companies/${beta.body.id}/users`,
      {
        token: platformToken,
        body: {
          fullName: 'Recepción exclusiva Beta',
          username: commonUsername,
          phone: '+526671115522',
          password: 'Beta26b',
          timezoneCode: 'America/Mazatlan',
          role: 'user',
          templateCode: 'reception',
        },
      },
    );
    expect(alphaUser.status).toBe(201);
    expect(betaUser.status).toBe(201);
    expect(alphaUser.body.user.companyId).toBe(alpha.body.id);
    expect(betaUser.body.user.companyId).toBe(beta.body.id);
    expect(alphaUser.body.user.loginName).toBe(`${commonUsername}@${alpha.body.loginCode}`);
    expect(betaUser.body.user.loginName).toBe(`${commonUsername}@${beta.body.loginCode}`);

    const alphaList = await request<PaginatedUsersResponse>(
      'GET',
      `/companies/${alpha.body.id}/users?search=${commonUsername}`,
      { token: platformToken },
    );
    const betaList = await request<PaginatedUsersResponse>(
      'GET',
      `/companies/${beta.body.id}/users?search=${commonUsername}`,
      { token: platformToken },
    );
    expect(alphaList.status).toBe(200);
    expect(betaList.status).toBe(200);
    expect(alphaList.body.items.map(({ id }) => id)).toEqual([alphaUser.body.user.id]);
    expect(betaList.body.items.map(({ id }) => id)).toEqual([betaUser.body.user.id]);

    expect(
      (
        await request<unknown>(
          'GET',
          `/companies/${beta.body.id}/users/${alphaUser.body.user.id}`,
          { token: platformToken },
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await request<unknown>(
          'PATCH',
          `/companies/${beta.body.id}/users/${alphaUser.body.user.id}`,
          {
            token: platformToken,
            body: { fullName: 'No debe cruzar compañías' },
          },
        )
      ).status,
    ).toBe(404);

    const alphaLogin = await login(alphaUser.body.user.loginName, 'Alpha26a');
    const betaLogin = await login(betaUser.body.user.loginName, 'Beta26b');
    expect(alphaLogin.body.user.companyId).toBe(alpha.body.id);
    expect(betaLogin.body.user.companyId).toBe(beta.body.id);
    expect(
      (
        await request<unknown>('GET', '/companies/11111111-1111-4111-8111-111111111111/users', {
          token: platformToken,
        })
      ).status,
    ).toBe(404);
  });

  it('conserva el historial operativo al cambiar permisos, rol y estatus del usuario', async () => {
    const tenant = await provisionAndLogin(
      'Platform User Operational History',
      'platform.history.admin@test.local',
    );
    const created = await request<{
      user: UserResponse;
      permissionCodes: string[];
    }>('POST', `/companies/${tenant.company.id}/users`, {
      token: platformToken,
      body: {
        fullName: 'Operador con historial',
        username: 'operador_historial',
        phone: '+526671115524',
        password: 'History7',
        timezoneCode: 'America/Mazatlan',
        role: 'user',
        templateCode: null,
        permissionCodes: [
          'clients.view',
          'clients.create',
          'vehicles.view',
          'vehicles.create',
          'orders.view',
          'orders.create',
          'orders.edit',
        ],
      },
    });
    expect(created.status).toBe(201);

    const brand = await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
      token: tenant.accessToken,
      body: { name: 'Historial Operativo Marca' },
    });
    const model = await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
      token: tenant.accessToken,
      body: { brandId: brand.body.id, name: 'Historial Operativo Modelo' },
    });
    expect(brand.status).toBe(201);
    expect(model.status).toBe(201);

    const temporary = await login(created.body.user.loginName, 'History7');
    expect(temporary.status).toBe(200);
    expect(
      (
        await request<unknown>('PATCH', '/users/me/password', {
          token: temporary.body.accessToken,
          body: { currentPassword: 'History7', newPassword: 'History8' },
        })
      ).status,
    ).toBe(204);
    const operator = await login(created.body.user.loginName, 'History8');
    expect(operator.status).toBe(200);
    const operatorCookie = cookiePair(operator.setCookie!);

    const customer = await request<ClientResponse>('POST', '/clients', {
      token: operator.body.accessToken,
      body: { type: 'person', displayName: 'Cliente con autor histórico' },
    });
    expect(customer.status).toBe(201);
    expect(customer.body.createdByUserId).toBe(created.body.user.id);

    const vehicle = await request<VehicleResponse>(
      'POST',
      `/clients/${customer.body.id}/vehicles`,
      {
        token: operator.body.accessToken,
        body: {
          brandId: brand.body.id,
          modelId: model.body.id,
          year: 2024,
          color: 'Gris',
          licensePlate: 'HIS-2026',
        },
      },
    );
    expect(vehicle.status).toBe(201);

    const order = await request<OrderResponse>('POST', '/orders', {
      token: operator.body.accessToken,
      body: {
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        items: [
          {
            kind: 'service',
            description: 'Servicio que debe conservar su autor',
            quantity: 1,
            unitPrice: 850,
            unitCost: 125,
          },
        ],
      },
    });
    expect(order.status).toBe(201);
    expect(order.body).toMatchObject({
      totalCost: null,
      grossProfit: null,
      items: [
        expect.objectContaining({
          productServiceId: null,
          unitCost: '125.00',
          costAmount: '125.00',
          costLayers: [],
        }),
      ],
    });

    const paidByOrderEditor = await request<OrderResponse>(
      'PATCH',
      `/orders/${order.body.id}/payment-status`,
      {
        token: operator.body.accessToken,
        body: { isPaid: true },
      },
    );
    expect(paidByOrderEditor.status).toBe(200);
    expect(paidByOrderEditor.body.isPaid).toBe(true);
    const restoredToPendingByOrderEditor = await request<OrderResponse>(
      'PATCH',
      `/orders/${order.body.id}/payment-status`,
      {
        token: operator.body.accessToken,
        body: { isPaid: false },
      },
    );
    expect(restoredToPendingByOrderEditor.status).toBe(200);
    expect(restoredToPendingByOrderEditor.body.isPaid).toBe(false);

    const promoted = await request<{
      user: UserResponse;
      templateCode: string | null;
      isCustomized: boolean;
      permissionCodes: string[];
    }>('PATCH', `/companies/${tenant.company.id}/users/${created.body.user.id}`, {
      token: platformToken,
      body: {
        role: 'admin',
        templateCode: null,
        permissionCodes: [
          'dashboard.view',
          'clients.view',
          'vehicles.view',
          'orders.view',
          'users.view',
          'users.manage',
          'permissions.manage',
        ],
      },
    });
    expect(promoted.status).toBe(200);
    expect(promoted.body).toMatchObject({
      user: { role: 'admin', isActive: true },
      templateCode: null,
      isCustomized: true,
    });
    expect(promoted.body.permissionCodes).toEqual([
      'clients.view',
      'dashboard.view',
      'orders.view',
      'permissions.manage',
      'users.manage',
      'users.view',
      'vehicles.view',
    ]);
    expect(
      (await request<unknown>('GET', '/auth/me', { token: operator.body.accessToken })).status,
    ).toBe(401);
    expect(
      (await request<unknown>('POST', '/auth/refresh', { cookie: operatorCookie })).status,
    ).toBe(401);

    const deactivated = await request<{ user: UserResponse }>(
      'DELETE',
      `/companies/${tenant.company.id}/users/${created.body.user.id}`,
      { token: platformToken },
    );
    expect(deactivated.status).toBe(200);
    expect(deactivated.body.user.isActive).toBe(false);
    expect((await login(created.body.user.loginName, 'History8')).status).toBe(401);

    const schema = quoteIdentifier(tenant.company.schemaName);
    const operationalRows = await control.query<
      Array<{
        customer_id: string;
        vehicle_id: string;
        order_id: string;
        customer_created_by: string;
        vehicle_created_by: string;
        order_created_by: string;
        status_changed_by: string;
      }>
    >(
      `SELECT customer.id AS customer_id, vehicle.id AS vehicle_id, service_order.id AS order_id,
              customer.created_by_user_id AS customer_created_by,
              vehicle.created_by_user_id AS vehicle_created_by,
              service_order.created_by_user_id AS order_created_by,
              history.changed_by_user_id AS status_changed_by
       FROM ${schema}.customers customer
       JOIN ${schema}.vehicles vehicle ON vehicle.customer_id = customer.id
       JOIN ${schema}.orders service_order ON service_order.vehicle_id = vehicle.id
       JOIN ${schema}.order_status_history history ON history.order_id = service_order.id
       WHERE customer.id = $1 AND vehicle.id = $2 AND service_order.id = $3
         AND history.previous_status IS NULL`,
      [customer.body.id, vehicle.body.id, order.body.id],
    );
    expect(operationalRows).toEqual([
      {
        customer_id: customer.body.id,
        vehicle_id: vehicle.body.id,
        order_id: order.body.id,
        customer_created_by: created.body.user.id,
        vehicle_created_by: created.body.user.id,
        order_created_by: created.body.user.id,
        status_changed_by: created.body.user.id,
      },
    ]);

    const preservedOrder = await request<OrderResponse>('GET', `/orders/${order.body.id}`, {
      token: tenant.accessToken,
    });
    expect(preservedOrder.status).toBe(200);
    expect(preservedOrder.body).toMatchObject({
      id: order.body.id,
      customer: { id: customer.body.id },
      vehicle: { id: vehicle.body.id },
      status: 'in_progress',
    });

    const reactivated = await request<{ user: UserResponse; permissionCodes: string[] }>(
      'PATCH',
      `/companies/${tenant.company.id}/users/${created.body.user.id}/activate`,
      { token: platformToken },
    );
    expect(reactivated.status).toBe(200);
    expect(reactivated.body.user).toMatchObject({ role: 'admin', isActive: true });
    expect(reactivated.body.permissionCodes).toEqual(promoted.body.permissionCodes);

    const restored = await login(created.body.user.loginName, 'History8');
    expect(restored.status).toBe(200);
    expect(restored.body.user.role).toBe('admin');
    expect(
      (
        await request<OrderResponse>('GET', `/orders/${order.body.id}`, {
          token: restored.body.accessToken,
        })
      ).status,
    ).toBe(200);
  });

  it('permite iniciar sesión y cambiar una contraseña anterior de seis caracteres', async () => {
    const company = await createCompany('Clave anterior', 'anterior@test.local');
    expect(company.status).toBe(201);
    const admin = company.body.admin;
    const legacyPassword = 'clave1';
    await control.query('UPDATE public.users SET password_hash = $1 WHERE id = $2', [
      await argon2.hash(legacyPassword),
      admin.id,
    ]);
    const session = await login(admin.loginName, legacyPassword);
    expect(session.status).toBe(200);
    const changed = await request<unknown>('PATCH', '/users/me/password', {
      token: session.body.accessToken,
      body: { currentPassword: legacyPassword, newPassword: 'TALLER12345678' },
    });
    expect(changed.status).toBe(204);
    expect((await login(admin.loginName, 'TALLER12345678')).status).toBe(200);
  });

  it('obliga a cambiar la contraseña temporal creada por plataforma y revoca esa sesión', async () => {
    const company = await createCompany(
      'Platform Temporary Password',
      'platform.temporary.admin@test.local',
    );
    expect(company.status).toBe(201);
    const created = await request<{ user: UserResponse }>(
      'POST',
      `/companies/${company.body.id}/users`,
      {
        token: platformToken,
        body: {
          fullName: 'Usuario con contraseña temporal',
          username: 'temporal_plataforma',
          phone: '+526671115523',
          password: 'Temporal7',
          timezoneCode: 'America/Mazatlan',
          role: 'user',
          permissionCodes: ['clients.view'],
        },
      },
    );
    expect(created.status).toBe(201);
    expect(created.body.user.mustChangePassword).toBe(true);

    const temporary = await login(created.body.user.loginName, 'Temporal7');
    expect(temporary.status).toBe(200);
    expect(temporary.body.user.mustChangePassword).toBe(true);
    expect(
      (
        await request<unknown>('GET', '/clients?page=1&limit=20', {
          token: temporary.body.accessToken,
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await request<LoginResponse['user']>('GET', '/auth/me', {
          token: temporary.body.accessToken,
        })
      ).status,
    ).toBe(200);

    const incorrectCurrentPassword = await request<unknown>('PATCH', '/users/me/password', {
      token: temporary.body.accessToken,
      body: { currentPassword: 'Error28a', newPassword: 'Final28a' },
    });
    expect(incorrectCurrentPassword.status).toBe(401);
    const changed = await request<unknown>('PATCH', '/users/me/password', {
      token: temporary.body.accessToken,
      body: { currentPassword: 'Temporal7', newPassword: 'Final28a' },
    });
    expect(changed.status).toBe(204);
    expect(
      (
        await request<unknown>('GET', '/auth/me', {
          token: temporary.body.accessToken,
        })
      ).status,
    ).toBe(401);
    expect(
      (
        await request<unknown>('POST', '/auth/refresh', {
          cookie: cookiePair(temporary.setCookie!),
        })
      ).status,
    ).toBe(401);
    expect((await login(created.body.user.loginName, 'Temporal7')).status).toBe(401);

    const permanent = await login(created.body.user.loginName, 'Final28a');
    expect(permanent.status).toBe(200);
    expect(permanent.body.user.mustChangePassword).toBe(false);
    expect(permanent.body.user.permissions).toEqual(['clients.view']);
    expect(
      (
        await request<PaginatedClients>('GET', '/clients?page=1&limit=20', {
          token: permanent.body.accessToken,
        })
      ).status,
    ).toBe(200);
  });

  it('permite a plataforma restablecer cualquier usuario tenant con aislamiento y auditoría', async () => {
    const tenant = await provisionAndLogin(
      'Platform Password Reset',
      'platform.password.reset@test.local',
    );
    const controlPlan = await request<unknown>(
      'PATCH',
      `/subscriptions/companies/${tenant.company.id}`,
      {
        token: platformToken,
        body: {
          planCode: 'control',
          status: 'active',
          reason: 'Validación integral de restablecimiento de contraseñas',
        },
      },
    );
    expect(controlPlan.status).toBe(200);
    const otherCompany = await createCompany(
      'Platform Password Reset Isolated',
      'platform.password.isolated@test.local',
    );
    expect(otherCompany.status).toBe(201);

    const manager = await request<{ user: UserResponse; permissionCodes: string[] }>(
      'POST',
      `/companies/${tenant.company.id}/users`,
      {
        token: platformToken,
        body: {
          fullName: 'Administrador restablecido por plataforma',
          username: 'admin_platform_reset',
          phone: '+526671115530',
          password: 'Admin41a',
          role: 'admin',
          permissionCodes: ['dashboard.view', 'users.view', 'users.manage', 'permissions.manage'],
        },
      },
    );
    const operator = await request<{ user: UserResponse; permissionCodes: string[] }>(
      'POST',
      `/companies/${tenant.company.id}/users`,
      {
        token: platformToken,
        body: {
          fullName: 'Usuario restablecido por plataforma',
          username: 'user_platform_reset',
          phone: '+526671115531',
          password: 'User41a',
          role: 'user',
          permissionCodes: ['clients.view', 'dashboard.view'],
        },
      },
    );
    const inactiveOperator = await request<{
      user: UserResponse;
      permissionCodes: string[];
    }>('POST', `/companies/${tenant.company.id}/users`, {
      token: platformToken,
      body: {
        fullName: 'Usuario inactivo restablecido por plataforma',
        username: 'inactive_platform_reset',
        phone: '+526671115532',
        password: 'Inactive1',
        role: 'user',
        permissionCodes: ['dashboard.view', 'orders.view'],
      },
    });
    expect(manager.status).toBe(201);
    expect(operator.status).toBe(201);
    expect(inactiveOperator.status).toBe(201);
    const deactivated = await request<{ user: UserResponse }>(
      'DELETE',
      `/companies/${tenant.company.id}/users/${inactiveOperator.body.user.id}`,
      { token: platformToken },
    );
    expect(deactivated.status).toBe(200);
    expect(deactivated.body.user.isActive).toBe(false);

    const managerTemporary = await login(manager.body.user.loginName, 'Admin41a');
    const operatorTemporary = await login(operator.body.user.loginName, 'User41a');
    await request<unknown>('PATCH', '/users/me/password', {
      token: managerTemporary.body.accessToken,
      body: { currentPassword: 'Admin41a', newPassword: 'Admin42b' },
    });
    await request<unknown>('PATCH', '/users/me/password', {
      token: operatorTemporary.body.accessToken,
      body: { currentPassword: 'User41a', newPassword: 'User42b' },
    });
    const primarySession = await login(tenant.company.admin.loginName, PERMANENT_PASSWORD);
    const managerSession = await login(manager.body.user.loginName, 'Admin42b');
    const operatorSession = await login(operator.body.user.loginName, 'User42b');
    expect(primarySession.status).toBe(200);
    expect(managerSession.status).toBe(200);
    expect(operatorSession.status).toBe(200);

    const targetIds = [
      tenant.company.admin.id,
      manager.body.user.id,
      operator.body.user.id,
      inactiveOperator.body.user.id,
    ];
    const before = await control.query<
      Array<{ id: string; role: string; is_active: boolean; permission_codes: string[] }>
    >(
      `SELECT user_account.id::text, user_account.role, user_account.is_active,
              COALESCE(array_agg(permission.permission_code ORDER BY permission.permission_code)
                FILTER (WHERE permission.permission_code IS NOT NULL), ARRAY[]::varchar[])
                AS permission_codes
       FROM public.users user_account
       LEFT JOIN public.user_permissions permission ON permission.user_id = user_account.id
       WHERE user_account.id = ANY($1::uuid[])
       GROUP BY user_account.id
       ORDER BY user_account.id`,
      [targetIds],
    );
    const crossCompany = await request<unknown>(
      'PATCH',
      `/companies/${otherCompany.body.id}/users/${operator.body.user.id}/password`,
      { token: platformToken, body: { password: 'Blocked2' } },
    );
    expect(crossCompany.status).toBe(404);
    expect(
      (
        await request<unknown>(
          'PATCH',
          `/companies/${tenant.company.id}/users/${operator.body.user.id}/password`,
          { token: tenant.accessToken, body: { password: 'Blocked3' } },
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await request<unknown>(
          'PATCH',
          `/companies/${tenant.company.id}/users/${operator.body.user.id}/password`,
          { token: platformToken, body: { password: 'abcde' } },
        )
      ).status,
    ).toBe(400);

    await control.query(
      `UPDATE public.users
       SET failed_login_attempts = 5, locked_until = NOW() + interval '15 minutes'
       WHERE id = ANY($1::uuid[])`,
      [targetIds],
    );

    for (const [targetId, password] of [
      [tenant.company.admin.id, 'Primary4'],
      [manager.body.user.id, 'Admin43c'],
      [operator.body.user.id, 'User43c'],
      [inactiveOperator.body.user.id, 'Inactive2'],
    ] as const) {
      const reset = await request<unknown>(
        'PATCH',
        `/companies/${tenant.company.id}/users/${targetId}/password`,
        { token: platformToken, body: { password } },
      );
      expect(reset.status).toBe(204);
    }

    for (const session of [primarySession, managerSession, operatorSession]) {
      expect(
        (await request<unknown>('GET', '/auth/me', { token: session.body.accessToken })).status,
      ).toBe(401);
      expect(
        (
          await request<unknown>('POST', '/auth/refresh', {
            cookie: cookiePair(session.setCookie!),
          })
        ).status,
      ).toBe(401);
    }

    const after = await control.query<
      Array<{
        id: string;
        role: string;
        is_active: boolean;
        permission_codes: string[];
        failed_login_attempts: number;
        locked_until: Date | null;
        must_change_password: boolean;
        active_sessions: number;
      }>
    >(
      `SELECT user_account.id::text, user_account.role, user_account.is_active,
              user_account.failed_login_attempts, user_account.locked_until,
              user_account.must_change_password,
              COALESCE(array_agg(DISTINCT permission.permission_code ORDER BY permission.permission_code)
                FILTER (WHERE permission.permission_code IS NOT NULL), ARRAY[]::varchar[])
                AS permission_codes,
              count(DISTINCT session.id) FILTER (WHERE session.revoked_at IS NULL)::int
                AS active_sessions
       FROM public.users user_account
       LEFT JOIN public.user_permissions permission ON permission.user_id = user_account.id
       LEFT JOIN public.auth_sessions session ON session.user_id = user_account.id
       WHERE user_account.id = ANY($1::uuid[])
       GROUP BY user_account.id
       ORDER BY user_account.id`,
      [targetIds],
    );
    expect(
      after.map(
        ({ failed_login_attempts, locked_until, must_change_password, active_sessions }) => ({
          failed_login_attempts,
          locked_until,
          must_change_password,
          active_sessions,
        }),
      ),
    ).toEqual(
      targetIds.map(() => ({
        failed_login_attempts: 0,
        locked_until: null,
        must_change_password: true,
        active_sessions: 0,
      })),
    );
    expect(
      after.map(({ id, role, is_active, permission_codes }) => ({
        id,
        role,
        is_active,
        permission_codes,
      })),
    ).toEqual(before);

    for (const [loginName, password, role] of [
      [tenant.company.admin.loginName, 'Primary4', 'company_admin'],
      [manager.body.user.loginName, 'Admin43c', 'admin'],
      [operator.body.user.loginName, 'User43c', 'user'],
    ] as const) {
      const loginAfterReset = await login(loginName, password);
      expect(loginAfterReset.status).toBe(200);
      expect(loginAfterReset.body.user).toMatchObject({ role, mustChangePassword: true });
      expect(
        (
          await request<unknown>('GET', '/dashboard/summary', {
            token: loginAfterReset.body.accessToken,
          })
        ).status,
      ).toBe(403);
    }

    expect((await login(inactiveOperator.body.user.loginName, 'Inactive2')).status).toBe(401);
    const reactivated = await request<{ user: UserResponse }>(
      'PATCH',
      `/companies/${tenant.company.id}/users/${inactiveOperator.body.user.id}/activate`,
      { token: platformToken },
    );
    expect(reactivated.status).toBe(200);
    expect(reactivated.body.user.isActive).toBe(true);
    const inactiveAfterReactivation = await login(
      inactiveOperator.body.user.loginName,
      'Inactive2',
    );
    expect(inactiveAfterReactivation.status).toBe(200);
    expect(inactiveAfterReactivation.body.user).toMatchObject({
      role: 'user',
      mustChangePassword: true,
    });
    expect(
      (
        await request<unknown>('GET', '/dashboard/summary', {
          token: inactiveAfterReactivation.body.accessToken,
        })
      ).status,
    ).toBe(403);

    const audit = await control.query<
      Array<{ target_user_id: string; reset_by_role: string; target_role: string; source: string }>
    >(
      `SELECT target_user_id::text, reset_by_role, target_role, source
       FROM public.password_reset_events
       WHERE company_id = $1 AND target_user_id = ANY($2::uuid[])
       ORDER BY target_user_id`,
      [tenant.company.id, targetIds],
    );
    expect(audit).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          target_user_id: tenant.company.admin.id,
          target_role: 'company_admin',
          reset_by_role: 'platform_admin',
          source: 'platform_admin',
        }),
        expect.objectContaining({
          target_user_id: manager.body.user.id,
          target_role: 'admin',
          reset_by_role: 'platform_admin',
          source: 'platform_admin',
        }),
        expect.objectContaining({
          target_user_id: operator.body.user.id,
          target_role: 'user',
          reset_by_role: 'platform_admin',
          source: 'platform_admin',
        }),
        expect.objectContaining({
          target_user_id: inactiveOperator.body.user.id,
          target_role: 'user',
          reset_by_role: 'platform_admin',
          source: 'platform_admin',
        }),
      ]),
    );

    const swagger = SwaggerModule.createDocument(app, new DocumentBuilder().build());
    const passwordPath = Object.entries(swagger.paths).find(([path]) =>
      path.endsWith('/companies/{companyId}/users/{userId}/password'),
    )?.[1];
    expect(passwordPath?.patch?.responses).toHaveProperty('204');
    expect(passwordPath?.patch?.responses).toHaveProperty('400');
    expect(passwordPath?.patch?.responses).toHaveProperty('403');
    expect(passwordPath?.patch?.responses).toHaveProperty('404');
    expect(JSON.stringify(passwordPath?.patch?.requestBody)).toContain(
      '"$ref":"#/components/schemas/ResetPasswordDto"',
    );
    for (const [schema, field] of [
      ['CreateTenantAdminDto', 'password'],
      ['CreateUserDto', 'password'],
      ['CreatePlatformCompanyUserDto', 'password'],
      ['ChangePasswordDto', 'newPassword'],
      ['ResetPasswordDto', 'password'],
    ] as const) {
      const definition = swagger.components?.schemas?.[schema];
      expect(definition).toHaveProperty('required', expect.arrayContaining([field]));
      expect(definition).toMatchObject({
        properties: {
          [field]: {
            minLength: 7,
            maxLength: 14,
            pattern: '^(?=.*[A-Z])(?=.*[0-9]).+$',
            writeOnly: true,
          },
        },
      });
    }
  });

  it('aplica la jerarquía company_admin → admin → user al administrar cuentas', async () => {
    const tenant = await provisionAndLogin('Role Hierarchy Integration', 'roles.admin@test.local');
    await request<unknown>('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: { planCode: 'control', status: 'active', reason: 'Prueba de jerarquía' },
    });

    const manager = await request<UserResponse>('POST', '/users', {
      token: tenant.accessToken,
      body: {
        fullName: 'Administrador Operativo',
        username: 'operaciones',
        phone: '+526671110010',
        password: USER_PASSWORD,
        timezoneCode: 'America/Mazatlan',
        role: 'admin',
      },
    });
    expect(manager.status).toBe(201);
    expect(manager.body.role).toBe('admin');

    const temporaryLogin = await login(`operaciones@${tenant.company.loginCode}`, USER_PASSWORD);
    expect(temporaryLogin.status).toBe(200);
    expect(
      (
        await request<unknown>('PATCH', '/users/me/password', {
          token: temporaryLogin.body.accessToken,
          body: { currentPassword: USER_PASSWORD, newPassword: PERMANENT_PASSWORD },
        })
      ).status,
    ).toBe(204);
    const managerLogin = await login(`operaciones@${tenant.company.loginCode}`, PERMANENT_PASSWORD);
    expect(managerLogin.status).toBe(200);
    expect(
      (await request<unknown>('GET', '/users', { token: managerLogin.body.accessToken })).status,
    ).toBe(200);

    const operator = await request<UserResponse>('POST', '/users', {
      token: managerLogin.body.accessToken,
      body: {
        fullName: 'Usuario Operativo',
        username: 'operador_roles',
        phone: '+526671110011',
        password: USER_PASSWORD,
        timezoneCode: 'America/Mazatlan',
        role: 'user',
      },
    });
    expect(operator.status).toBe(201);
    expect(operator.body.role).toBe('user');

    const forbiddenCreation = await request<unknown>('POST', '/users', {
      token: managerLogin.body.accessToken,
      body: {
        fullName: 'Administrador Indebido',
        username: 'admin_indebido',
        phone: '+526671110012',
        password: USER_PASSWORD,
        timezoneCode: 'America/Mazatlan',
        role: 'admin',
      },
    });
    expect(forbiddenCreation.status).toBe(403);
    expect(
      (
        await request<unknown>('PATCH', `/users/${operator.body.id}`, {
          token: managerLogin.body.accessToken,
          body: { role: 'admin' },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await request<unknown>('PATCH', `/users/${tenant.user.id}`, {
          token: managerLogin.body.accessToken,
          body: { fullName: 'Cambio no autorizado' },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await request<unknown>('DELETE', `/users/${tenant.user.id}`, {
          token: managerLogin.body.accessToken,
        })
      ).status,
    ).toBe(403);

    const promoted = await request<UserResponse>('PATCH', `/users/${operator.body.id}`, {
      token: tenant.accessToken,
      body: { role: 'admin' },
    });
    expect(promoted.status).toBe(200);
    expect(promoted.body.role).toBe('admin');
    expect(
      (
        await request<unknown>('PATCH', `/users/${operator.body.id}`, {
          token: managerLogin.body.accessToken,
          body: { fullName: 'Tampoco permitido' },
        })
      ).status,
    ).toBe(403);
  });

  it('restablece contraseñas temporales con jerarquía, revocación y bitácora', async () => {
    const tenant = await provisionAndLogin(
      'Password Reset Integration',
      'password.reset@test.local',
    );
    await request<unknown>('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: { planCode: 'control', status: 'active', reason: 'Prueba de restablecimiento' },
    });

    const manager = await request<UserResponse>('POST', '/users', {
      token: tenant.accessToken,
      body: {
        fullName: 'Administrador para restablecimiento',
        username: 'admin_reset',
        phone: '+526671110020',
        password: USER_PASSWORD,
        timezoneCode: 'America/Mazatlan',
        role: 'admin',
      },
    });
    expect(manager.status).toBe(201);
    const managerTemporary = await login(`admin_reset@${tenant.company.loginCode}`, USER_PASSWORD);
    await request<unknown>('PATCH', '/users/me/password', {
      token: managerTemporary.body.accessToken,
      body: { currentPassword: USER_PASSWORD, newPassword: PERMANENT_PASSWORD },
    });
    const managerSession = await login(
      `admin_reset@${tenant.company.loginCode}`,
      PERMANENT_PASSWORD,
    );

    const operator = await request<UserResponse>('POST', '/users', {
      token: managerSession.body.accessToken,
      body: {
        fullName: 'Usuario para restablecimiento',
        username: 'user_reset',
        phone: '+526671110021',
        password: USER_PASSWORD,
        timezoneCode: 'America/Mazatlan',
        role: 'user',
      },
    });
    expect(operator.status).toBe(201);
    const operatorSession = await login(`user_reset@${tenant.company.loginCode}`, USER_PASSWORD);

    await control.query(
      `UPDATE public.users
       SET failed_login_attempts = 5, locked_until = NOW() + interval '15 minutes'
       WHERE id = $1`,
      [manager.body.id],
    );
    expect(
      (await login(`admin_reset@${tenant.company.loginCode}`, PERMANENT_PASSWORD)).status,
    ).toBe(401);

    const managerReset = await request<unknown>('PATCH', `/users/${manager.body.id}/password`, {
      token: tenant.accessToken,
      body: { password: 'Admin28c' },
    });
    expect(managerReset.status).toBe(204);
    expect(
      (await request<unknown>('GET', '/auth/me', { token: managerSession.body.accessToken }))
        .status,
    ).toBe(401);
    const managerSecurity = await control.query<
      Array<{ failed_login_attempts: number; locked_until: Date | null; active_sessions: number }>
    >(
      `SELECT user_account.failed_login_attempts, user_account.locked_until,
              count(session.id)::int AS active_sessions
       FROM public.users user_account
       LEFT JOIN public.auth_sessions session
         ON session.user_id = user_account.id AND session.revoked_at IS NULL
       WHERE user_account.id = $1
       GROUP BY user_account.id`,
      [manager.body.id],
    );
    expect(managerSecurity[0]).toMatchObject({
      failed_login_attempts: 0,
      locked_until: null,
      active_sessions: 0,
    });
    const resetManagerLogin = await login(`admin_reset@${tenant.company.loginCode}`, 'Admin28c');
    expect(resetManagerLogin.status).toBe(200);
    expect(resetManagerLogin.body.user.mustChangePassword).toBe(true);
    await request<unknown>('PATCH', '/users/me/password', {
      token: resetManagerLogin.body.accessToken,
      body: { currentPassword: 'Admin28c', newPassword: 'Admin30e' },
    });
    const activeManager = await login(`admin_reset@${tenant.company.loginCode}`, 'Admin30e');

    const operatorReset = await request<unknown>('PATCH', `/users/${operator.body.id}/password`, {
      token: activeManager.body.accessToken,
      body: { password: 'User29d' },
    });
    expect(operatorReset.status).toBe(204);
    expect(
      (await request<unknown>('GET', '/auth/me', { token: operatorSession.body.accessToken }))
        .status,
    ).toBe(401);
    expect(
      (
        await request<unknown>('PATCH', `/users/${tenant.user.id}/password`, {
          token: activeManager.body.accessToken,
          body: { password: 'Blocked1' },
        })
      ).status,
    ).toBe(403);

    const primaryAdministrators = await control.query<Array<{ total: number }>>(
      `SELECT count(*)::int AS total
       FROM public.users
       WHERE company_id = $1 AND role = 'company_admin' AND is_active = TRUE`,
      [tenant.company.id],
    );
    expect(primaryAdministrators[0]?.total).toBe(1);
    await control.query(
      `UPDATE public.users
       SET failed_login_attempts = 5, locked_until = NOW() + interval '15 minutes'
       WHERE id = $1`,
      [tenant.user.id],
    );
    expect((await login(tenant.company.admin.loginName, PERMANENT_PASSWORD)).status).toBe(401);

    const primaryReset = await request<unknown>(
      'PATCH',
      `/companies/${tenant.company.id}/admin/password`,
      { token: platformToken, body: { password: 'Primary3' } },
    );
    expect(primaryReset.status).toBe(204);
    expect((await request<unknown>('GET', '/auth/me', { token: tenant.accessToken })).status).toBe(
      401,
    );
    const primaryLogin = await login(tenant.company.admin.loginName, 'Primary3');
    expect(primaryLogin.status).toBe(200);
    expect(primaryLogin.body.user.mustChangePassword).toBe(true);
    const primarySecurity = await control.query<
      Array<{ failed_login_attempts: number; locked_until: Date | null; active_sessions: number }>
    >(
      `SELECT user_account.failed_login_attempts, user_account.locked_until,
              count(session.id)::int AS active_sessions
       FROM public.users user_account
       LEFT JOIN public.auth_sessions session
         ON session.user_id = user_account.id AND session.revoked_at IS NULL
       WHERE user_account.id = $1
       GROUP BY user_account.id`,
      [tenant.user.id],
    );
    expect(primarySecurity[0]).toMatchObject({
      failed_login_attempts: 0,
      locked_until: null,
      active_sessions: 1,
    });

    const companies = await request<CompanyResponse[]>('GET', '/companies', {
      token: platformToken,
    });
    expect(companies.status).toBe(200);
    const listedCompany = companies.body.find(({ id }) => id === tenant.company.id);
    expect(listedCompany?.admin.id).toBe(tenant.user.id);

    const audit = await control.query<
      Array<{
        target_user_id: string;
        reset_by_role: string;
        target_role: string;
        source: string;
      }>
    >(
      `SELECT target_user_id, reset_by_role, target_role, source
       FROM public.password_reset_events
       WHERE company_id = $1
       ORDER BY created_at, id`,
      [tenant.company.id],
    );
    expect(audit).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          target_user_id: manager.body.id,
          reset_by_role: 'company_admin',
          target_role: 'admin',
          source: 'tenant_admin',
        }),
        expect.objectContaining({
          target_user_id: operator.body.id,
          reset_by_role: 'admin',
          target_role: 'user',
          source: 'tenant_admin',
        }),
        expect.objectContaining({
          target_user_id: tenant.user.id,
          reset_by_role: 'platform_admin',
          target_role: 'company_admin',
          source: 'platform_admin',
        }),
      ]),
    );
  });

  it('conserva permisos por usuario, plantillas y acceso automático del Administrador principal', async () => {
    const tenant = await provisionAndLogin(
      'Permission Model Integration',
      'permissions@test.local',
    );
    const catalog = await request<Array<{ code: string; module: string; action: string }>>(
      'GET',
      '/permissions',
      { token: tenant.accessToken },
    );
    expect(catalog.status).toBe(200);
    expect(catalog.body).toHaveLength(47);
    expect(catalog.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'orders.create', module: 'orders', action: 'create' }),
        expect.objectContaining({ code: 'profitability.view' }),
        expect.objectContaining({ code: 'permissions.manage' }),
        expect.objectContaining({ code: 'invoices.view', module: 'invoices', action: 'view' }),
        expect.objectContaining({ code: 'invoices.configure' }),
        expect.objectContaining({
          code: 'clients.edit_fiscal',
          module: 'clients',
          action: 'edit_fiscal',
        }),
      ]),
    );

    const templates = await request<PermissionTemplateResponse[]>('GET', '/permissions/templates', {
      token: tenant.accessToken,
    });
    expect(templates.status).toBe(200);
    expect(templates.body.map(({ code }) => code)).toEqual([
      'reception',
      'mechanic',
      'warehouse',
      'administration',
      'accounting',
    ]);

    const principal = await request<UserPermissionProfileResponse>(
      'GET',
      `/permissions/users/${tenant.user.id}`,
      { token: tenant.accessToken },
    );
    expect(principal.status).toBe(200);
    expect(principal.body).toMatchObject({
      role: 'company_admin',
      automatic: true,
      templateCode: null,
      isCustomized: false,
    });
    expect(principal.body.permissionCodes).toHaveLength(catalog.body.length);

    const manager = await request<UserResponse>('POST', '/users', {
      token: tenant.accessToken,
      body: {
        fullName: 'Administrador con permisos',
        username: 'admin_permisos',
        phone: '+526671110020',
        password: USER_PASSWORD,
        timezoneCode: 'America/Mazatlan',
        role: 'admin',
      },
    });
    const operator = await request<UserResponse>('POST', '/users', {
      token: tenant.accessToken,
      body: {
        fullName: 'Usuario con permisos',
        username: 'user_permisos',
        phone: '+526671110021',
        password: USER_PASSWORD,
        timezoneCode: 'America/Mazatlan',
        role: 'user',
      },
    });
    expect(manager.status).toBe(201);
    expect(operator.status).toBe(201);

    const managerProfile = await request<UserPermissionProfileResponse>(
      'GET',
      `/permissions/users/${manager.body.id}`,
      { token: tenant.accessToken },
    );
    expect(managerProfile.body).toMatchObject({
      role: 'admin',
      templateCode: 'administration',
      isCustomized: true,
      automatic: false,
    });
    expect(managerProfile.body.permissionCodes).toEqual(
      expect.arrayContaining(['users.view', 'users.manage', 'permissions.manage']),
    );

    const reception = templates.body.find(({ code }) => code === 'reception')!;
    const assigned = await request<UserPermissionProfileResponse>(
      'PUT',
      `/permissions/users/${operator.body.id}`,
      {
        token: tenant.accessToken,
        body: { templateCode: 'reception', permissionCodes: reception.permissionCodes },
      },
    );
    expect(assigned.status).toBe(200);
    expect(assigned.body).toMatchObject({
      templateCode: 'reception',
      isCustomized: false,
      automatic: false,
    });
    expect(assigned.body.permissionCodes).toEqual(reception.permissionCodes);

    await request<unknown>('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: { planCode: 'control', status: 'active', reason: 'Cambio temporal de plan' },
    });
    await request<unknown>('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: { planCode: 'essential', status: 'active', reason: 'Regreso al plan original' },
    });
    const preserved = await request<UserPermissionProfileResponse>(
      'GET',
      `/permissions/users/${operator.body.id}`,
      { token: tenant.accessToken },
    );
    expect(preserved.status).toBe(200);
    expect(preserved.body.permissionCodes).toEqual(reception.permissionCodes);
  });

  it('limita la plantilla Contabilidad al perfil fiscal y facturación del plan contratado', async () => {
    const tenant = await provisionAndLogin(
      'Accounting Template Integration',
      'accounting.admin@test.local',
      'invoicing',
    );
    const foreign = await provisionAndLogin(
      'Accounting Foreign Integration',
      'accounting.foreign@test.local',
      'invoicing',
    );
    const templates = await request<PermissionTemplateResponse[]>('GET', '/permissions/templates', {
      token: tenant.accessToken,
    });
    const accounting = templates.body.find(({ code }) => code === 'accounting')!;
    const exactPermissions = [
      'orders.view',
      'clients.view',
      'clients.edit_fiscal',
      'invoices.view',
      'invoices.create',
      'invoices.edit',
      'invoices.simulate_issue',
      'invoices.cancel_simulation',
    ];
    expect([...accounting.permissionCodes].sort()).toEqual([...exactPermissions].sort());

    const client = await request<ClientResponse>('POST', '/clients', {
      token: tenant.accessToken,
      body: { type: 'person', displayName: 'Cliente para Contabilidad' },
    });
    const foreignClient = await request<ClientResponse>('POST', '/clients', {
      token: foreign.accessToken,
      body: { type: 'person', displayName: 'Cliente de otra compañía' },
    });
    const accountant = await request<UserResponse>('POST', '/users', {
      token: tenant.accessToken,
      body: {
        fullName: 'Contador Integration',
        username: 'contador_integration',
        phone: '+526671110061',
        password: USER_PASSWORD,
        timezoneCode: 'America/Mazatlan',
        role: 'user',
      },
    });
    expect(accountant.status).toBe(201);
    const assigned = await request<UserPermissionProfileResponse>(
      'PUT',
      `/permissions/users/${accountant.body.id}`,
      {
        token: tenant.accessToken,
        body: { templateCode: 'accounting', permissionCodes: accounting.permissionCodes },
      },
    );
    expect(assigned.body).toMatchObject({
      role: 'user',
      templateCode: 'accounting',
      isCustomized: false,
      permissionCodes: accounting.permissionCodes,
    });

    const temporary = await login(accountant.body.loginName, USER_PASSWORD);
    expect(
      (
        await request<unknown>('PATCH', '/users/me/password', {
          token: temporary.body.accessToken,
          body: { currentPassword: USER_PASSWORD, newPassword: PERMANENT_PASSWORD },
        })
      ).status,
    ).toBe(204);
    const active = await login(accountant.body.loginName, PERMANENT_PASSWORD);
    expect(active.body.user.role).toBe('user');
    expect([...active.body.user.permissions].sort()).toEqual([...exactPermissions].sort());

    expect(
      (await request<unknown>('GET', '/orders', { token: active.body.accessToken })).status,
    ).toBe(200);
    expect(
      (await request<unknown>('GET', '/clients', { token: active.body.accessToken })).status,
    ).toBe(200);
    expect(
      (await request<unknown>('GET', '/invoices', { token: active.body.accessToken })).status,
    ).toBe(200);
    expect(
      (await request<unknown>('GET', '/invoices/summary', { token: active.body.accessToken }))
        .status,
    ).toBe(200);
    expect(
      (
        await request<unknown>('GET', '/profitability/billing-reconciliation', {
          token: active.body.accessToken,
        })
      ).status,
    ).toBe(403);
    expect(
      (await request<unknown>('GET', '/invoices/settings', { token: active.body.accessToken }))
        .status,
    ).toBe(403);

    const fiscalUpdate = await request<ClientResponse>(
      'PATCH',
      `/clients/${client.body.id}/fiscal-profile`,
      {
        token: active.body.accessToken,
        body: {
          taxId: 'GODE561231GR8',
          fiscalName: 'CLIENTE PARA CONTABILIDAD',
          fiscalPostalCode: '80000',
          fiscalRegimeCode: '612',
          preferredCfdiUseCode: 'G03',
        },
      },
    );
    expect(fiscalUpdate.status).toBe(200);
    expect(fiscalUpdate.body).toMatchObject({
      displayName: 'Cliente para Contabilidad',
      taxId: 'GODE561231GR8',
      fiscalName: 'CLIENTE PARA CONTABILIDAD',
      fiscalReadiness: { isReadyToInvoice: true },
    });
    expect(
      (
        await request<unknown>('PATCH', `/clients/${client.body.id}/fiscal-profile`, {
          token: active.body.accessToken,
          body: { phone: '+526671234567' },
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await request<unknown>('PATCH', `/clients/${client.body.id}`, {
          token: active.body.accessToken,
          body: { fiscalName: 'INTENTO POR ENDPOINT GENERAL' },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await request<unknown>('GET', `/clients/${foreignClient.body.id}`, {
          token: active.body.accessToken,
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await request<unknown>('PATCH', `/clients/${foreignClient.body.id}/fiscal-profile`, {
          token: active.body.accessToken,
          body: { fiscalName: 'NO DEBE MODIFICARSE' },
        })
      ).status,
    ).toBe(404);

    for (const [method, path, body] of [
      ['POST', '/clients', { type: 'person', displayName: 'No permitido' }],
      ['POST', '/orders', {}],
      ['POST', '/orders/00000000-0000-4000-8000-000000000001/status', { status: 'completed' }],
      ['PATCH', '/orders/00000000-0000-4000-8000-000000000001/payment-status', { isPaid: true }],
      ['GET', '/expenses', undefined],
      ['GET', '/profitability', undefined],
      ['GET', '/inventory/products', undefined],
      ['GET', '/purchases', undefined],
      ['GET', '/suppliers', undefined],
    ] as const) {
      const denied = await request<unknown>(method, path, {
        token: active.body.accessToken,
        ...(body === undefined ? {} : { body }),
      });
      expect(denied.status).toBe(403);
    }

    const audit = await control.query<Array<{ changes: Record<string, unknown> }>>(
      `SELECT changes FROM public.platform_company_user_events
       WHERE company_id=$1 AND target_user_id=$2 AND event_type='user_updated'
       ORDER BY created_at DESC, id DESC LIMIT 1`,
      [tenant.company.id, accountant.body.id],
    );
    expect(audit[0]?.changes).toHaveProperty('templateCode');
    expect(audit[0]?.changes).toHaveProperty('permissionCodes');

    const controlTenant = await provisionAndLogin(
      'Accounting Control Plan Integration',
      'accounting.control@test.local',
      'control',
    );
    const platformAccountant = await request<{ user: UserResponse; permissionCodes: string[] }>(
      'POST',
      `/companies/${controlTenant.company.id}/users`,
      {
        token: platformToken,
        body: {
          fullName: 'Contador asignado por plataforma',
          username: 'contador_plataforma',
          phone: '+526671110062',
          password: USER_PASSWORD,
          timezoneCode: 'America/Mazatlan',
          role: 'user',
          templateCode: 'accounting',
          permissionCodes: accounting.permissionCodes,
        },
      },
    );
    expect(platformAccountant.status).toBe(201);
    expect([...platformAccountant.body.permissionCodes].sort()).toEqual(
      [...accounting.permissionCodes].sort(),
    );
    const controlTemporary = await login(platformAccountant.body.user.loginName, USER_PASSWORD);
    expect(
      (
        await request<unknown>('PATCH', '/users/me/password', {
          token: controlTemporary.body.accessToken,
          body: { currentPassword: USER_PASSWORD, newPassword: PERMANENT_PASSWORD },
        })
      ).status,
    ).toBe(204);
    const controlActive = await login(platformAccountant.body.user.loginName, PERMANENT_PASSWORD);
    expect(
      (await request<unknown>('GET', '/invoices', { token: controlActive.body.accessToken }))
        .status,
    ).toBe(403);
    expect(
      (
        await request<unknown>('PATCH', `/clients/${client.body.id}/fiscal-profile`, {
          token: controlActive.body.accessToken,
          body: { fiscalName: 'NO DISPONIBLE EN CONTROL' },
        })
      ).status,
    ).toBe(403);

    const swagger = SwaggerModule.createDocument(app, new DocumentBuilder().build());
    expect(swagger.paths['/api/clients/{id}/fiscal-profile']).toBeDefined();
    const fiscalDto = JSON.stringify(swagger.components?.schemas?.UpdateClientFiscalDto);
    expect(fiscalDto).toContain('preferredCfdiUseCode');
    expect(fiscalDto).not.toContain('phone');
    expect(fiscalDto).not.toContain('isActive');
  });

  it('ofrece el mismo comportamiento operativo a admin y user con permisos idénticos', async () => {
    const tenant = await provisionAndLogin(
      'Role Permission Parity Integration',
      'role.parity@test.local',
    );
    const sharedPermissions = [
      'dashboard.view',
      'clients.view',
      'clients.create',
      'clients.edit',
      'vehicles.view',
      'vehicles.create',
      'vehicles.edit',
      'orders.view',
      'orders.create',
      'orders.edit',
      'orders.change_status',
      'orders.add_notes',
      'vehicle_catalog.view',
      'vehicle_catalog.manage',
    ];

    const prepareOperator = async (role: 'admin' | 'user', suffix: string) => {
      const created = await request<UserResponse>('POST', '/users', {
        token: tenant.accessToken,
        body: {
          fullName: `Paridad ${role}`,
          username: `paridad_${suffix}`,
          phone: role === 'admin' ? '+526671110041' : '+526671110042',
          password: USER_PASSWORD,
          timezoneCode: 'America/Mazatlan',
          role,
        },
      });
      expect(created.status).toBe(201);

      const assigned = await request<UserPermissionProfileResponse>(
        'PUT',
        `/permissions/users/${created.body.id}`,
        {
          token: tenant.accessToken,
          body: { templateCode: null, permissionCodes: sharedPermissions },
        },
      );
      expect(assigned.status).toBe(200);
      expect(assigned.body).toMatchObject({ role, isCustomized: true });
      expect([...assigned.body.permissionCodes].sort()).toEqual([...sharedPermissions].sort());

      const temporary = await login(created.body.loginName, USER_PASSWORD);
      expect(temporary.status).toBe(200);
      expect(
        (
          await request<unknown>('PATCH', '/users/me/password', {
            token: temporary.body.accessToken,
            body: { currentPassword: USER_PASSWORD, newPassword: PERMANENT_PASSWORD },
          })
        ).status,
      ).toBe(204);
      const authenticated = await login(created.body.loginName, PERMANENT_PASSWORD);
      expect(authenticated.status).toBe(200);
      expect(authenticated.body.user.role).toBe(role);
      expect([...authenticated.body.user.permissions].sort()).toEqual(
        [...sharedPermissions].sort(),
      );
      return authenticated.body.accessToken;
    };

    const sessions = [
      { role: 'admin' as const, suffix: 'admin', token: '' },
      { role: 'user' as const, suffix: 'user', token: '' },
    ];
    for (const session of sessions) {
      session.token = await prepareOperator(session.role, session.suffix);
    }

    for (const session of sessions) {
      const client = await request<ClientResponse>('POST', '/clients', {
        token: session.token,
        body: {
          type: 'person',
          displayName: `Cliente paridad ${session.suffix}`,
        },
      });
      expect(client.status).toBe(201);

      const brand = await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
        token: session.token,
        body: { name: `Marca paridad ${session.suffix}` },
      });
      expect(brand.status).toBe(201);
      const model = await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
        token: session.token,
        body: { brandId: brand.body.id, name: `Modelo paridad ${session.suffix}` },
      });
      expect(model.status).toBe(201);

      const vehicle = await request<VehicleResponse>(
        'POST',
        `/clients/${client.body.id}/vehicles`,
        {
          token: session.token,
          body: {
            brandId: brand.body.id,
            modelId: model.body.id,
            year: 2026,
            color: 'Azul',
          },
        },
      );
      expect(vehicle.status).toBe(201);

      const order = await request<OrderResponse>('POST', '/orders', {
        token: session.token,
        body: {
          customerId: client.body.id,
          vehicleId: vehicle.body.id,
          items: [
            {
              kind: 'service',
              description: `Servicio paridad ${session.suffix}`,
              quantity: 1,
              unitCost: 100,
              unitPrice: 500,
            },
          ],
        },
      });
      expect(order.status).toBe(201);
      expect(order.body.items[0]).toMatchObject({ unitCost: '100.00', unitPrice: '500.00' });

      const edited = await request<OrderResponse>('PATCH', `/orders/${order.body.id}`, {
        token: session.token,
        body: {
          externalFolio: `PARIDAD-${session.suffix.toUpperCase()}`,
          items: [
            {
              kind: 'service',
              description: `Servicio editado ${session.suffix}`,
              quantity: 1,
              unitCost: 125,
              unitPrice: 600,
            },
          ],
        },
      });
      expect(edited.status).toBe(200);
      expect(edited.body.items[0]).toMatchObject({ unitCost: '125.00', unitPrice: '600.00' });

      expect(
        (
          await request<OrderResponse>('PATCH', `/orders/${order.body.id}/payment-status`, {
            token: session.token,
            body: { isPaid: true },
          })
        ).status,
      ).toBe(200);
      expect(
        (
          await request<unknown>('POST', `/orders/${order.body.id}/notes`, {
            token: session.token,
            body: { body: 'Seguimiento con los mismos permisos operativos.' },
          })
        ).status,
      ).toBe(201);
      expect(
        (
          await request<unknown>('GET', '/dashboard/summary', {
            token: session.token,
          })
        ).status,
      ).toBe(200);

      // Acceder directamente a la URL no evita el permiso específico de desactivación.
      expect(
        (
          await request<unknown>('PATCH', `/clients/${client.body.id}`, {
            token: session.token,
            body: { isActive: false },
          })
        ).status,
      ).toBe(403);
      // Cambiar estatus está permitido, pero cancelar requiere el permiso sensible adicional.
      expect(
        (
          await request<unknown>('POST', `/orders/${order.body.id}/status`, {
            token: session.token,
            body: { status: 'cancelled' },
          })
        ).status,
      ).toBe(403);
    }
  });

  it('combina plan, rol y permiso sin permitir escalamiento ni acceso entre compañías', async () => {
    const tenant = await provisionAndLogin('Permission Security Integration', 'secure@test.local');
    await request<unknown>('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: { planCode: 'control', status: 'active', reason: 'Prueba de permisos' },
    });
    const operator = await request<UserResponse>('POST', '/users', {
      token: tenant.accessToken,
      body: {
        fullName: 'Operador Restringido',
        username: 'restringido',
        phone: '+526671110030',
        password: USER_PASSWORD,
        timezoneCode: 'America/Mazatlan',
        role: 'user',
      },
    });
    expect(operator.status).toBe(201);
    const restrictedCodes = [
      'dashboard.view',
      'clients.view',
      'orders.view',
      'orders.change_status',
      'catalog.view',
      'inventory.view',
    ];
    expect(
      (
        await request<UserPermissionProfileResponse>(
          'PUT',
          `/permissions/users/${operator.body.id}`,
          {
            token: tenant.accessToken,
            body: { templateCode: null, permissionCodes: restrictedCodes },
          },
        )
      ).status,
    ).toBe(200);

    const temporaryLogin = await login(`restringido@${tenant.company.loginCode}`, USER_PASSWORD);
    await request<unknown>('PATCH', '/users/me/password', {
      token: temporaryLogin.body.accessToken,
      body: { currentPassword: USER_PASSWORD, newPassword: PERMANENT_PASSWORD },
    });
    const operatorLogin = await login(
      `restringido@${tenant.company.loginCode}`,
      PERMANENT_PASSWORD,
    );
    expect(operatorLogin.status).toBe(200);
    expect(operatorLogin.body.user).toMatchObject({ role: 'user' });
    expect(operatorLogin.body.user.permissions).toEqual(restrictedCodes);

    expect((await listClients(operatorLogin.body.accessToken)).status).toBe(200);
    expect(
      (
        await request<unknown>('POST', '/clients', {
          token: operatorLogin.body.accessToken,
          body: { type: 'person', displayName: 'Cliente no permitido' },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await request<unknown>('GET', '/profitability', {
          token: operatorLogin.body.accessToken,
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await request<unknown>('GET', '/profitability/analytics?months=6', {
          token: operatorLogin.body.accessToken,
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await request<unknown>('GET', '/profitability/monthly-report?year=2026&month=10', {
          token: operatorLogin.body.accessToken,
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await request<unknown>('GET', '/profitability/monthly-report.xlsx?year=2026&month=10', {
          token: operatorLogin.body.accessToken,
        })
      ).status,
    ).toBe(403);

    const fakeId = '11111111-1111-4111-8111-111111111111';
    expect(
      (
        await request<unknown>('POST', `/orders/${fakeId}/status`, {
          token: operatorLogin.body.accessToken,
          body: { status: 'cancelled' },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await request<unknown>('PATCH', `/orders/${fakeId}/payment-status`, {
          token: operatorLogin.body.accessToken,
          body: { isPaid: true },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await request<unknown>('POST', '/inventory/movements', {
          token: operatorLogin.body.accessToken,
          body: {
            productId: fakeId,
            type: 'adjustment',
            quantity: 1,
            unitCost: 10,
            reason: 'Ajuste no autorizado',
          },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await request<unknown>('POST', `/purchases/${fakeId}/status`, {
          token: operatorLogin.body.accessToken,
          body: { status: 'confirmed' },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await request<unknown>('POST', `/expenses/${fakeId}/status`, {
          token: operatorLogin.body.accessToken,
          body: { status: 'cancelled' },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await request<unknown>('PATCH', `/expenses/${fakeId}`, {
          token: operatorLogin.body.accessToken,
          body: { amount: 100 },
        })
      ).status,
    ).toBe(403);

    const units = await request<MeasurementUnitResponse[]>('GET', '/catalogs/units', {
      token: tenant.accessToken,
    });
    const concept = await request<ConceptResponse>('POST', '/catalogs/concepts', {
      token: tenant.accessToken,
      body: {
        kind: 'product',
        sku: 'SEC-001',
        name: 'Producto con costo protegido',
        unitId: units.body[0]!.id,
        cost: 125.5,
        price: 180,
        tracksInventory: false,
        minimumStock: 0,
      },
    });
    expect(concept.status).toBe(201);
    const redacted = await request<ConceptResponse>(
      'GET',
      `/catalogs/concepts/${concept.body.id}`,
      {
        token: operatorLogin.body.accessToken,
      },
    );
    expect(redacted.status).toBe(200);
    expect(redacted.body).toMatchObject({ cost: null, lastCost: null, averageCost: null });

    const inventoryConcept = await request<ConceptResponse>('POST', '/catalogs/concepts', {
      token: tenant.accessToken,
      body: {
        kind: 'product',
        sku: 'SEC-INV-001',
        name: 'Producto con historial protegido',
        unitId: units.body.find(({ name }) => name === 'Pieza')!.id,
        cost: 90,
        price: 150,
        tracksInventory: true,
        minimumStock: 2,
      },
    });
    await request<InventoryMovementResponse>('POST', '/inventory/movements', {
      token: tenant.accessToken,
      body: {
        productId: inventoryConcept.body.id,
        type: 'entry',
        quantity: 4,
        unitCost: 90,
        reason: 'Entrada con costo protegido',
      },
    });
    const redactedInventory = await request<InventoryProductResponse>(
      'GET',
      `/inventory/products/${inventoryConcept.body.id}`,
      { token: operatorLogin.body.accessToken },
    );
    expect(redactedInventory.status).toBe(200);
    expect(redactedInventory.body).toMatchObject({
      stock: '4.000',
      lastCost: null,
      averageCost: null,
    });
    const redactedMovements = await request<{
      totalItems: number;
      items: InventoryMovementResponse[];
    }>('GET', `/inventory/movements?productId=${inventoryConcept.body.id}`, {
      token: operatorLogin.body.accessToken,
    });
    expect(redactedMovements.status).toBe(200);
    expect(redactedMovements.body.items[0]).toMatchObject({
      productId: inventoryConcept.body.id,
      quantity: '4.000',
      unitCost: null,
      reason: 'Entrada con costo protegido',
    });
    expect(
      (
        await request<unknown>('GET', `/inventory/products/${inventoryConcept.body.id}/lots`, {
          token: operatorLogin.body.accessToken,
        })
      ).status,
    ).toBe(403);

    const dashboard = await request<{ financials: unknown }>('GET', '/dashboard/summary', {
      token: operatorLogin.body.accessToken,
    });
    expect(dashboard.status).toBe(200);
    expect(dashboard.body.financials).toBeNull();

    await request<unknown>('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: { planCode: 'essential', status: 'active', reason: 'Validar intersección con plan' },
    });
    expect(
      (
        await request<unknown>('GET', '/inventory/products', {
          token: operatorLogin.body.accessToken,
        })
      ).status,
    ).toBe(403);

    const manager = await request<UserResponse>('POST', '/users', {
      token: tenant.accessToken,
      body: {
        fullName: 'Administrador sin privilegio global',
        username: 'admin_limitado',
        phone: '+526671110031',
        password: USER_PASSWORD,
        timezoneCode: 'America/Mazatlan',
        role: 'admin',
      },
    });
    expect(manager.status).toBe(201);
    const managerTemporaryLogin = await login(
      `admin_limitado@${tenant.company.loginCode}`,
      USER_PASSWORD,
    );
    await request<unknown>('PATCH', '/users/me/password', {
      token: managerTemporaryLogin.body.accessToken,
      body: { currentPassword: USER_PASSWORD, newPassword: PERMANENT_PASSWORD },
    });
    const managerLogin = await login(
      `admin_limitado@${tenant.company.loginCode}`,
      PERMANENT_PASSWORD,
    );
    expect(
      (
        await request<unknown>('PUT', `/permissions/users/${operator.body.id}`, {
          token: managerLogin.body.accessToken,
          body: { templateCode: null, permissionCodes: ['vehicle_catalog.manage'] },
        })
      ).status,
    ).toBe(403);

    const foreign = await provisionAndLogin('Foreign Permission Integration', 'foreign@test.local');
    expect(
      (
        await request<unknown>('GET', `/permissions/users/${foreign.user.id}`, {
          token: tenant.accessToken,
        })
      ).status,
    ).toBe(404);
  });

  it('invalida sesiones y logins de usuarios o compañías desactivadas', async () => {
    const tenant = await provisionAndLogin('Disabled Integration', 'disabled.admin@test.local');
    const createdUser = await request<UserResponse>('POST', '/users', {
      token: tenant.accessToken,
      body: {
        fullName: 'Usuario Desactivable',
        username: 'desactivable',
        email: 'disabled.user@test.local',
        phone: '+526671112255',
        password: USER_PASSWORD,
        timezoneCode: 'America/Mazatlan',
        role: 'user',
      },
    });
    expect(createdUser.status).toBe(201);
    const userLogin = await login(`desactivable@${tenant.company.loginCode}`, USER_PASSWORD);
    expect(userLogin.status).toBe(200);

    const disabledUser = await request<UserResponse>('PATCH', `/users/${createdUser.body.id}`, {
      token: tenant.accessToken,
      body: { isActive: false },
    });
    expect(disabledUser.status).toBe(200);
    expect(disabledUser.body).toMatchObject({ isActive: false });
    expect((await login(`desactivable@${tenant.company.loginCode}`, USER_PASSWORD)).status).toBe(
      401,
    );
    expect(
      (await request<unknown>('GET', '/auth/me', { token: userLogin.body.accessToken })).status,
    ).toBe(401);
    expect(
      (
        await request<unknown>('POST', '/auth/refresh', {
          cookie: cookiePair(userLogin.setCookie!),
        })
      ).status,
    ).toBe(401);

    await control.query('UPDATE public.companies SET is_active = false WHERE id = $1', [
      tenant.user.companyId,
    ]);
    expect((await login(tenant.user.loginName, PERMANENT_PASSWORD)).status).toBe(401);
    expect((await listClients(tenant.accessToken)).status).toBe(401);
  });

  it('completa compañía → usuario → login → clientes con identidad de auditoría', async () => {
    const tenant = await provisionAndLogin('Full Flow Integration', 'flow.admin@test.local');
    const withoutPhone = await request<unknown>('POST', '/users', {
      token: tenant.accessToken,
      body: {
        fullName: 'Usuario Sin Celular',
        username: 'sin_celular',
        password: USER_PASSWORD,
        timezoneCode: 'America/Mazatlan',
        role: 'user',
      },
    });
    expect(withoutPhone.status).toBe(400);
    const invalidPassword = await request<unknown>('POST', '/users', {
      token: tenant.accessToken,
      body: {
        fullName: 'Usuario Inválido',
        username: 'invalido',
        password: 'abcdef',
        timezoneCode: 'America/Mazatlan',
        role: 'user',
      },
    });
    expect(invalidPassword.status).toBe(400);
    const createdUser = await request<UserResponse>('POST', '/users', {
      token: tenant.accessToken,
      body: {
        fullName: 'Operador Flujo',
        username: 'operador',
        phone: '+526671112233',
        password: USER_PASSWORD,
        timezoneCode: 'America/Mazatlan',
        role: 'user',
      },
    });
    expect(createdUser.status).toBe(201);
    expect(createdUser.body.email).toBeNull();
    expect(createdUser.body.phone).toBe('+526671112233');

    const userLogin = await login(`operador@${tenant.company.loginCode}`, USER_PASSWORD);
    expect(userLogin.status).toBe(200);
    expect(userLogin.body.user.mustChangePassword).toBe(true);
    expect(userLogin.body.user.loginName).toBe(`operador@${tenant.company.loginCode}`);
    expect(userLogin.body.user.companyId).toBe(tenant.user.companyId);
    expect(userLogin.body.user.companyName).toBe(tenant.company.name);
    expect((await listClients(userLogin.body.accessToken)).status).toBe(403);
    const passwordChanged = await request<unknown>('PATCH', '/users/me/password', {
      token: userLogin.body.accessToken,
      body: { currentPassword: USER_PASSWORD, newPassword: PERMANENT_PASSWORD },
    });
    expect(passwordChanged.status).toBe(204);
    const permanentLogin = await login(`operador@${tenant.company.loginCode}`, PERMANENT_PASSWORD);
    expect(permanentLogin.status).toBe(200);
    expect(permanentLogin.body.user.mustChangePassword).toBe(false);
    const restoredUser = await request<LoginResponse['user']>('GET', '/auth/me', {
      token: permanentLogin.body.accessToken,
    });
    expect(restoredUser.body.companyName).toBe(tenant.company.name);

    const createdClient = await request<ClientResponse>('POST', '/clients', {
      token: permanentLogin.body.accessToken,
      body: {
        type: 'person',
        displayName: 'Cliente del flujo completo',
        email: 'cliente.flujo@test.local',
        phone: '6671234567',
      },
    });
    expect(createdClient.status).toBe(201);
    expect(createdClient.body.createdByUserId).toBe(createdUser.body.id);
    expect(createdClient.body.updatedByUserId).toBe(createdUser.body.id);

    const listed = await listClients(permanentLogin.body.accessToken);
    expect(listed.status).toBe(200);
    expect(listed.body.totalItems).toBe(1);
    expect(listed.body.items[0]?.id).toBe(createdClient.body.id);

    const fetched = await request<ClientResponse>('GET', `/clients/${createdClient.body.id}`, {
      token: permanentLogin.body.accessToken,
    });
    expect(fetched.status).toBe(200);
    expect(fetched.body.displayName).toBe('Cliente del flujo completo');

    const updated = await request<ClientResponse>('PATCH', `/clients/${createdClient.body.id}`, {
      token: permanentLogin.body.accessToken,
      body: { notes: 'Actualizado desde la integración' },
    });
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({
      id: createdClient.body.id,
      displayName: 'Cliente del flujo completo',
      updatedByUserId: createdUser.body.id,
    });
  });

  it('administra unidades, productos y servicios aislados por compañía y plan', async () => {
    const tenant = await provisionAndLogin(
      'Concept Catalog Integration',
      'concepts.admin@test.local',
    );
    expect(
      (
        await request<MeasurementUnitResponse[]>('GET', '/catalogs/units', {
          token: tenant.accessToken,
        })
      ).status,
    ).toBe(403);

    const upgraded = await request<unknown>(
      'PATCH',
      `/subscriptions/companies/${tenant.company.id}`,
      {
        token: platformToken,
        body: { planCode: 'control', status: 'active', reason: 'Catálogo de integración' },
      },
    );
    expect(upgraded.status).toBe(200);

    const units = await request<MeasurementUnitResponse[]>('GET', '/catalogs/units', {
      token: tenant.accessToken,
    });
    expect(units.status).toBe(200);
    expect(units.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'Pieza', satCode: 'H87', allowsDecimals: false }),
        expect.objectContaining({ name: 'Servicio', satCode: 'E48' }),
      ]),
    );
    expect(units.body.map(({ name }) => name)).not.toContain('Hora');

    const customUnit = await request<MeasurementUnitResponse>('POST', '/catalogs/units', {
      token: tenant.accessToken,
      body: { name: 'Paquete', symbol: 'paq', satCode: 'XPK', allowsDecimals: false },
    });
    expect(customUnit.status).toBe(201);
    expect(customUnit.body).toMatchObject({
      name: 'Paquete',
      symbol: 'paq',
      satCode: 'XPK',
      isActive: true,
    });
    expect(
      (
        await request<unknown>('POST', '/catalogs/units', {
          token: tenant.accessToken,
          body: { name: 'Otro paquete', symbol: 'PAQ', allowsDecimals: true },
        })
      ).status,
    ).toBe(409);

    const invalidService = await request<unknown>('POST', '/catalogs/concepts', {
      token: tenant.accessToken,
      body: {
        kind: 'service',
        sku: 'SERV-INV',
        name: 'Servicio con inventario inválido',
        unitId: customUnit.body.id,
        cost: 100,
        price: 200,
        tracksInventory: true,
      },
    });
    expect(invalidService.status).toBe(400);

    const product = await request<ConceptResponse>('POST', '/catalogs/concepts', {
      token: tenant.accessToken,
      body: {
        kind: 'product',
        sku: 'ace-5w30',
        name: 'Aceite sintético 5W-30',
        description: 'Presentación de un litro',
        unitId: customUnit.body.id,
        cost: 120.5,
        price: 189.9,
        tracksInventory: true,
        satProductServiceCode: '15121501',
      },
    });
    expect(product.status).toBe(201);
    expect(product.body).toMatchObject({
      kind: 'product',
      sku: 'ACE-5W30',
      cost: '120.50',
      price: '189.90',
      tracksInventory: true,
      satProductServiceCode: '15121501',
      unit: { id: customUnit.body.id, symbol: 'paq' },
    });
    expect(
      (
        await request<unknown>('POST', '/catalogs/concepts', {
          token: tenant.accessToken,
          body: {
            kind: 'product',
            sku: 'Ace-5W30',
            name: 'Producto duplicado',
            unitId: customUnit.body.id,
            cost: 1,
            price: 2,
            tracksInventory: false,
          },
        })
      ).status,
    ).toBe(409);

    const listed = await request<{ totalItems: number; items: ConceptResponse[] }>(
      'GET',
      '/catalogs/concepts?search=5W-30&kind=product',
      { token: tenant.accessToken },
    );
    expect(listed.status).toBe(200);
    expect(listed.body.totalItems).toBe(1);
    expect(listed.body.items[0]?.id).toBe(product.body.id);

    const deactivated = await request<ConceptResponse>(
      'PATCH',
      `/catalogs/concepts/${product.body.id}`,
      { token: tenant.accessToken, body: { isActive: false } },
    );
    expect(deactivated.status).toBe(200);
    expect(deactivated.body.isActive).toBe(false);
    const inactive = await request<{ totalItems: number; items: ConceptResponse[] }>(
      'GET',
      '/catalogs/concepts?isActive=false',
      { token: tenant.accessToken },
    );
    expect(inactive.body.items.map(({ id }) => id)).toContain(product.body.id);
  });

  it('administra proveedores aislados y conserva un Proveedor general predeterminado', async () => {
    const tenant = await provisionAndLogin('Supplier Integration', 'supplier.admin@test.local');
    await request<unknown>('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: { planCode: 'control', status: 'active', reason: 'Proveedores de integración' },
    });

    const initial = await request<{ totalItems: number; items: SupplierResponse[] }>(
      'GET',
      '/suppliers',
      { token: tenant.accessToken },
    );
    expect(initial.status).toBe(200);
    expect(initial.body.totalItems).toBe(1);
    expect(initial.body.items[0]).toMatchObject({
      commercialName: 'Proveedor general',
      isActive: true,
      isDefault: true,
    });

    const created = await request<SupplierResponse>('POST', '/suppliers', {
      token: tenant.accessToken,
      body: {
        commercialName: 'Refaccionaria del Pacífico',
        legalName: 'Refacciones del Pacífico, S.A. de C.V.',
        taxId: 'RPA010101AB1',
        phone: '+526671223344',
        email: 'VENTAS@PROVEEDOR.MX',
        notes: 'Entrega los martes',
      },
    });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      commercialName: 'Refaccionaria del Pacífico',
      taxId: 'RPA010101AB1',
      email: 'ventas@proveedor.mx',
      isActive: true,
      isDefault: false,
    });

    const duplicateName = await request<unknown>('POST', '/suppliers', {
      token: tenant.accessToken,
      body: { commercialName: 'refaccionaria del pacífico' },
    });
    expect(duplicateName.status).toBe(409);
    const duplicateTaxId = await request<unknown>('POST', '/suppliers', {
      token: tenant.accessToken,
      body: { commercialName: 'Otro proveedor', taxId: 'rpa010101ab1' },
    });
    expect(duplicateTaxId.status).toBe(409);

    const updated = await request<SupplierResponse>('PATCH', `/suppliers/${created.body.id}`, {
      token: tenant.accessToken,
      body: { phone: '+526679998877', notes: 'Entrega lunes y jueves' },
    });
    expect(updated.body).toMatchObject({
      phone: '+526679998877',
      notes: 'Entrega lunes y jueves',
    });
    const deactivated = await request<SupplierResponse>('PATCH', `/suppliers/${created.body.id}`, {
      token: tenant.accessToken,
      body: { isActive: false },
    });
    expect(deactivated.body.isActive).toBe(false);

    const protectedDefault = await request<unknown>(
      'PATCH',
      `/suppliers/${initial.body.items[0]!.id}`,
      { token: tenant.accessToken, body: { isActive: false } },
    );
    expect(protectedDefault.status).toBe(400);

    const otherTenant = await provisionAndLogin(
      'Supplier Isolation',
      'supplier.isolation@test.local',
    );
    await request<unknown>('PATCH', `/subscriptions/companies/${otherTenant.company.id}`, {
      token: platformToken,
      body: { planCode: 'control', status: 'active', reason: 'Aislamiento de proveedores' },
    });
    const isolated = await request<{ totalItems: number; items: SupplierResponse[] }>(
      'GET',
      '/suppliers',
      { token: otherTenant.accessToken },
    );
    expect(isolated.body.totalItems).toBe(1);
    expect(isolated.body.items[0]).toMatchObject({
      commercialName: 'Proveedor general',
      isDefault: true,
    });
  });

  it('administra gastos, categorías, recurrencia, proveedor general e historial', async () => {
    const tenant = await provisionAndLogin('Expense Integration', 'expense.admin@test.local');
    expect(
      (
        await request<unknown>('GET', '/expenses/categories', {
          token: tenant.accessToken,
        })
      ).status,
    ).toBe(200);

    const categories = await request<ExpenseCategoryResponse[]>('GET', '/expenses/categories', {
      token: tenant.accessToken,
    });
    expect(categories.status).toBe(200);
    expect(categories.body).toHaveLength(6);
    expect(categories.body.map(({ code }) => code).sort()).toEqual([
      'other',
      'payroll',
      'rent',
      'tools',
      'transportation',
      'utilities',
    ]);
    expect(categories.body.every(({ isActive, isSystem }) => isActive && isSystem)).toBe(true);
    const rent = categories.body.find(({ code }) => code === 'rent')!;
    const tools = categories.body.find(({ code }) => code === 'tools')!;

    const invalidAmount = await request<unknown>('POST', '/expenses', {
      token: tenant.accessToken,
      body: {
        categoryId: rent.id,
        occurredOn: '2026-10-01',
        description: 'Importe inválido',
        amount: 100.555,
      },
    });
    expect(invalidAmount.status).toBe(400);

    const created = await request<ExpenseResponse>('POST', '/expenses', {
      token: tenant.accessToken,
      body: {
        categoryId: rent.id,
        occurredOn: '2026-10-01',
        description: 'Renta del taller',
        reference: 'REN-OCT-2026',
        amount: 12500.5,
        notes: 'Pago mensual',
        recurrenceType: 'recurring',
      },
    });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      category: { code: 'rent', name: 'Renta' },
      supplier: { commercialName: 'Proveedor general', isDefault: true },
      status: 'confirmed',
      recurrenceType: 'recurring',
      occurredOn: '2026-10-01',
      description: 'Renta del taller',
      reference: 'REN-OCT-2026',
      amount: '12500.50',
      notes: 'Pago mensual',
      receiptFileKey: null,
      statusHistory: [
        { previousStatus: null, newStatus: 'confirmed', changedByUserId: tenant.user.id },
      ],
      changeHistory: [],
    });
    expect(created.body.confirmedAt).not.toBeNull();

    const edited = await request<ExpenseResponse>('PATCH', `/expenses/${created.body.id}`, {
      token: tenant.accessToken,
      body: { amount: 12750, reference: null, notes: 'Renta actualizada' },
    });
    expect(edited.body).toMatchObject({
      amount: '12750.00',
      reference: null,
      notes: 'Renta actualizada',
    });
    expect(edited.body.changeHistory).toEqual([
      expect.objectContaining({
        changedFields: ['reference', 'amount', 'notes'],
        previousValues: {
          reference: 'REN-OCT-2026',
          amount: '12500.50',
          notes: 'Pago mensual',
        },
        newValues: { reference: null, amount: '12750.00', notes: 'Renta actualizada' },
        changedByUserId: tenant.user.id,
      }),
    ]);
    expect(
      (
        await request<unknown>('POST', `/expenses/${created.body.id}/status`, {
          token: tenant.accessToken,
          body: { status: 'confirmed' },
        })
      ).status,
    ).toBe(400);

    const cancelled = await request<ExpenseResponse>(
      'POST',
      `/expenses/${created.body.id}/status`,
      { token: tenant.accessToken, body: { status: 'cancelled' } },
    );
    expect(cancelled.body.status).toBe('cancelled');
    expect(cancelled.body.cancelledAt).not.toBeNull();
    expect(cancelled.body.statusHistory.map(({ newStatus }) => newStatus)).toEqual([
      'confirmed',
      'cancelled',
    ]);
    expect(
      (
        await request<unknown>('PATCH', `/expenses/${created.body.id}`, {
          token: tenant.accessToken,
          body: { amount: 1 },
        })
      ).status,
    ).toBe(400);

    const unfiltered = await request<{ totalItems: number; items: ExpenseResponse[] }>(
      'GET',
      '/expenses',
      { token: tenant.accessToken },
    );
    expect(unfiltered.body.totalItems).toBe(1);
    for (const query of [
      'search=renta',
      'status=cancelled',
      'recurrenceType=recurring',
      `categoryId=${rent.id}`,
    ]) {
      const filtered = await request<{ totalItems: number }>('GET', `/expenses?${query}`, {
        token: tenant.accessToken,
      });
      expect({ query, totalItems: filtered.body.totalItems }).toEqual({ query, totalItems: 1 });
    }
    const listed = await request<{ totalItems: number; items: ExpenseResponse[] }>(
      'GET',
      `/expenses?search=renta&status=cancelled&recurrenceType=recurring&categoryId=${rent.id}`,
      { token: tenant.accessToken },
    );
    expect(listed.status).toBe(200);
    expect(listed.body.totalItems).toBe(1);
    expect(listed.body.items[0]?.id).toBe(created.body.id);

    const singleExpense = await request<ExpenseResponse>('POST', '/expenses', {
      token: tenant.accessToken,
      body: {
        categoryId: categories.body.find(({ code }) => code === 'other')!.id,
        occurredOn: '2026-10-02',
        description: 'Gasto único',
        amount: 250,
      },
    });
    expect(singleExpense.body.recurrenceType).toBe('one_time');
    const singleExpenseCancelled = await request<ExpenseResponse>(
      'POST',
      `/expenses/${singleExpense.body.id}/status`,
      { token: tenant.accessToken, body: { status: 'cancelled' } },
    );
    expect(singleExpenseCancelled.body.statusHistory.map(({ newStatus }) => newStatus)).toEqual([
      'confirmed',
      'cancelled',
    ]);

    const utilities = categories.body.find(({ code }) => code === 'utilities')!;
    const previousMonthExpense = await request<ExpenseResponse>('POST', '/expenses', {
      token: tenant.accessToken,
      body: {
        categoryId: utilities.id,
        occurredOn: '2026-09-20',
        description: 'Electricidad septiembre',
        amount: 1000,
      },
    });
    const currentMonthExpense = await request<ExpenseResponse>('POST', '/expenses', {
      token: tenant.accessToken,
      body: {
        categoryId: utilities.id,
        occurredOn: '2026-10-02',
        description: 'Electricidad octubre',
        amount: 1500,
      },
    });
    const movedExpense = await request<ExpenseResponse>(
      'PATCH',
      `/expenses/${currentMonthExpense.body.id}`,
      {
        token: tenant.accessToken,
        body: {
          categoryId: tools.id,
          occurredOn: '2026-10-03',
          description: 'Herramientas octubre',
          amount: 1600,
        },
      },
    );
    expect(movedExpense.status).toBe(200);
    expect(movedExpense.body).toMatchObject({
      category: { id: tools.id, code: 'tools' },
      occurredOn: '2026-10-03',
      description: 'Herramientas octubre',
      amount: '1600.00',
    });
    expect(movedExpense.body.changeHistory.at(-1)).toMatchObject({
      changedFields: ['categoryId', 'occurredOn', 'description', 'amount'],
      previousValues: {
        categoryId: utilities.id,
        occurredOn: '2026-10-02',
        description: 'Electricidad octubre',
        amount: '1500.00',
      },
      newValues: {
        categoryId: tools.id,
        occurredOn: '2026-10-03',
        description: 'Herramientas octubre',
        amount: '1600.00',
      },
    });

    const monthly = await request<ExpenseMonthlySummaryResponse>(
      'GET',
      '/expenses/summary?month=2026-10',
      { token: tenant.accessToken },
    );
    expect(monthly.status).toBe(200);
    expect(monthly.body).toMatchObject({
      month: '2026-10',
      previousMonth: '2026-09',
      confirmedCount: 1,
      confirmedAmount: '1600.00',
      previousConfirmedCount: 1,
      previousConfirmedAmount: '1000.00',
      changeAmount: '600.00',
      changePercent: '60.00',
      direction: 'increase',
      draftCount: 0,
      draftAmount: '0.00',
    });
    expect(monthly.body.byCategory).toHaveLength(1);
    expect(monthly.body.byCategory[0]).toMatchObject({
      category: { code: 'tools' },
      count: 1,
      amount: '1600.00',
    });
    expect(monthly.body.recentExpenses.map(({ id }) => id)).toEqual(
      expect.arrayContaining([previousMonthExpense.body.id, currentMonthExpense.body.id]),
    );

    const octoberFiltered = await request<{ totalItems: number; items: ExpenseResponse[] }>(
      'GET',
      `/expenses?occurredFrom=2026-10-03&occurredTo=2026-10-03&categoryId=${tools.id}&status=confirmed`,
      { token: tenant.accessToken },
    );
    expect(octoberFiltered.body.totalItems).toBe(1);
    expect(octoberFiltered.body.items[0]?.id).toBe(currentMonthExpense.body.id);
    expect(
      (
        await request<unknown>('GET', '/expenses?occurredFrom=2026-10-31&occurredTo=2026-10-01', {
          token: tenant.accessToken,
        })
      ).status,
    ).toBe(400);

    const versions = await control.query<Array<{ version: number }>>(
      'SELECT version FROM public.tenant_schema_versions WHERE company_id = $1 AND version = $2',
      [tenant.company.id, TENANT_BASE_VERSION],
    );
    expect(versions).toEqual([{ version: TENANT_BASE_VERSION }]);

    const isolated = await provisionAndLogin(
      'Expense Isolated Integration',
      'expense.isolated@test.local',
    );
    expect(
      (
        await request<unknown>('GET', `/expenses/${currentMonthExpense.body.id}`, {
          token: isolated.accessToken,
        })
      ).status,
    ).toBe(404);
    const isolatedExpenses = await request<{ totalItems: number; items: ExpenseResponse[] }>(
      'GET',
      '/expenses',
      { token: isolated.accessToken },
    );
    expect(isolatedExpenses.body.items.map(({ id }) => id)).not.toContain(
      currentMonthExpense.body.id,
    );
  });

  it('calcula utilidad con ingresos terminados, FIFO y gastos confirmados', async () => {
    const tenant = await provisionAndLogin(
      'Profitability Integration',
      'profitability.admin@test.local',
    );
    expect(
      (
        await request<unknown>(
          'GET',
          '/profitability?occurredFrom=2026-10-01&occurredTo=2026-10-31',
          {
            token: tenant.accessToken,
          },
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await request<unknown>('GET', '/profitability/analytics?months=6', {
          token: tenant.accessToken,
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await request<unknown>('GET', '/profitability/monthly-report?year=2026&month=10', {
          token: tenant.accessToken,
        })
      ).status,
    ).toBe(200);
    await request<unknown>('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: { planCode: 'control', status: 'active', reason: 'Utilidad de integración' },
    });

    const units = await request<MeasurementUnitResponse[]>('GET', '/catalogs/units', {
      token: tenant.accessToken,
    });
    const piece = units.body.find(({ name }) => name === 'Pieza')!;
    const serviceUnit = units.body.find(({ name }) => name === 'Servicio')!;
    const product = await request<ConceptResponse>('POST', '/catalogs/concepts', {
      token: tenant.accessToken,
      body: {
        kind: 'product',
        sku: 'UTL-FIFO-001',
        name: 'Producto FIFO utilidad',
        unitId: piece.id,
        cost: 0,
        price: 200,
        tracksInventory: true,
      },
    });
    const catalogService = await request<ConceptResponse>('POST', '/catalogs/concepts', {
      token: tenant.accessToken,
      body: {
        kind: 'service',
        name: 'Servicio de utilidad',
        unitId: serviceUnit.id,
        cost: 50,
        price: 300,
        tracksInventory: false,
      },
    });
    await request<InventoryMovementResponse>('POST', '/inventory/movements', {
      token: tenant.accessToken,
      body: {
        productId: product.body.id,
        type: 'entry',
        quantity: 2,
        unitCost: 80,
        reason: 'Lote para utilidad',
      },
    });
    const customer = await request<ClientResponse>('POST', '/clients', {
      token: tenant.accessToken,
      body: { type: 'person', displayName: 'Cliente Rentable' },
    });
    const brand = await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
      token: tenant.accessToken,
      body: { name: 'Marca Utilidad Integration' },
    });
    const model = await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
      token: tenant.accessToken,
      body: { brandId: brand.body.id, name: 'Modelo Utilidad Integration' },
    });
    const vehicle = await request<VehicleResponse>(
      'POST',
      `/clients/${customer.body.id}/vehicles`,
      {
        token: tenant.accessToken,
        body: { brandId: brand.body.id, modelId: model.body.id, year: 2025, color: 'Gris' },
      },
    );
    const order = await request<OrderResponse>('POST', '/orders', {
      token: tenant.accessToken,
      body: {
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        externalFolio: 'CBS-2026-100',
        items: [
          {
            productServiceId: product.body.id,
            description: product.body.name,
            quantity: 1,
            affectsOrderTotal: true,
          },
          {
            productServiceId: catalogService.body.id,
            description: catalogService.body.name,
            quantity: 1,
          },
          { description: 'Servicio libre', quantity: 1, unitPrice: 200, unitCost: 20 },
          {
            kind: 'product',
            description: 'Insumo incluido',
            quantity: 2,
            unitCost: 0,
            affectsOrderTotal: false,
          },
        ],
      },
    });
    expect(order.status).toBe(201);
    expect(order.body.items.map(({ kind, unitCost }) => ({ kind, unitCost }))).toEqual([
      { kind: 'product', unitCost: '80.00' },
      { kind: 'service', unitCost: '50.00' },
      { kind: 'service', unitCost: '20.00' },
      { kind: 'product', unitCost: '0.00' },
    ]);
    const unknownCostService = await request<OrderResponse>('POST', '/orders', {
      token: tenant.accessToken,
      body: {
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        items: [
          { kind: 'service', description: 'Mano de obra propia', quantity: 1, unitPrice: 250 },
        ],
      },
    });
    expect(unknownCostService.status).toBe(201);
    expect(unknownCostService.body.items[0]).toMatchObject({
      kind: 'service',
      unitCost: null,
      costAmount: null,
    });
    const completedUnknownCostService = await request<OrderResponse>(
      'POST',
      `/orders/${unknownCostService.body.id}/status`,
      { token: tenant.accessToken, body: { status: 'completed' } },
    );
    expect(completedUnknownCostService.body).toMatchObject({
      total: '250.00',
      totalCost: '0.00',
      grossProfit: '250.00',
      hasUnknownCosts: false,
      isFinanciallyComplete: true,
    });
    const emptyCostServiceDashboard = await request<DashboardSummaryResponse>(
      'GET',
      '/dashboard/summary',
      { token: tenant.accessToken },
    );
    expect(emptyCostServiceDashboard.body.financials).toEqual({
      directCost: '0.00',
      grossProfit: '250.00',
      operatingExpenses: '0.00',
      operatingProfit: '250.00',
      incompleteOrderCount: 0,
      missingPriceOrderCount: 0,
      missingCostOrderCount: 0,
      isComplete: true,
    });
    const serviceCostReport = await request<ProfitabilityReportResponse>('GET', '/profitability', {
      token: tenant.accessToken,
    });
    expect(serviceCostReport.body.totals).toMatchObject({
      completedOrderCount: 1,
      incompleteOrderCount: 0,
      missingPriceOrderCount: 0,
      missingCostOrderCount: 0,
      income: '250.00',
      directCost: '0.00',
      grossProfit: '250.00',
      isComplete: true,
    });
    await request<OrderResponse>('POST', `/orders/${unknownCostService.body.id}/status`, {
      token: tenant.accessToken,
      body: { status: 'cancelled' },
    });
    const confirmedZeroCostService = await request<OrderResponse>('POST', '/orders', {
      token: tenant.accessToken,
      body: {
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        items: [
          {
            kind: 'service',
            description: 'Servicio sin costo para el taller',
            quantity: 1,
            unitPrice: 75,
            unitCost: 0,
          },
        ],
      },
    });
    expect(confirmedZeroCostService.body).toMatchObject({
      total: '75.00',
      totalCost: '0.00',
      grossProfit: '75.00',
      hasUnknownCosts: false,
      isFinanciallyComplete: true,
    });
    const completedZeroCostService = await request<OrderResponse>(
      'POST',
      `/orders/${confirmedZeroCostService.body.id}/status`,
      { token: tenant.accessToken, body: { status: 'completed' } },
    );
    expect(completedZeroCostService.body).toMatchObject({
      status: 'completed',
      total: '75.00',
      totalCost: '0.00',
      grossProfit: '75.00',
      hasUnknownCosts: false,
      isFinanciallyComplete: true,
    });
    const zeroCostServiceDashboard = await request<DashboardSummaryResponse>(
      'GET',
      '/dashboard/summary',
      { token: tenant.accessToken },
    );
    expect(zeroCostServiceDashboard.body.financials).toMatchObject({
      directCost: '0.00',
      grossProfit: '75.00',
      operatingProfit: '75.00',
      incompleteOrderCount: 0,
      missingCostOrderCount: 0,
      isComplete: true,
    });
    await request<OrderResponse>('POST', `/orders/${confirmedZeroCostService.body.id}/status`, {
      token: tenant.accessToken,
      body: { status: 'cancelled' },
    });
    const catalogPriceOverride = await request<OrderResponse>('POST', '/orders', {
      token: tenant.accessToken,
      body: {
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        items: [{ productServiceId: catalogService.body.id, quantity: 1, unitPrice: 345 }],
      },
    });
    expect(catalogPriceOverride.status).toBe(201);
    expect(catalogPriceOverride.body.items[0]).toMatchObject({
      unitPrice: '345.00',
      amount: '345.00',
    });
    const editedCatalogPrice = await request<OrderResponse>(
      'PATCH',
      `/orders/${catalogPriceOverride.body.id}`,
      {
        token: tenant.accessToken,
        body: {
          items: [
            {
              itemId: catalogPriceOverride.body.items[0]!.id,
              productServiceId: catalogService.body.id,
              quantity: 1,
              unitPrice: 360,
            },
          ],
        },
      },
    );
    expect(editedCatalogPrice.status).toBe(200);
    expect(editedCatalogPrice.body.items[0]).toMatchObject({
      unitPrice: '360.00',
      amount: '360.00',
    });
    await request<OrderResponse>('POST', `/orders/${catalogPriceOverride.body.id}/status`, {
      token: tenant.accessToken,
      body: { status: 'cancelled' },
    });
    const productWithoutCost = await request<OrderResponse>('POST', '/orders', {
      token: tenant.accessToken,
      body: {
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        items: [
          {
            kind: 'product',
            description: 'Producto libre',
            quantity: 1,
            unitPrice: 100,
            affectsOrderTotal: true,
          },
        ],
      },
    });
    expect(productWithoutCost.status).toBe(201);
    expect(productWithoutCost.body.items[0]).toMatchObject({
      kind: 'product',
      unitPrice: '100.00',
      unitCost: null,
    });
    const completedWithoutCost = await request<OrderResponse>(
      'POST',
      `/orders/${productWithoutCost.body.id}/status`,
      { token: tenant.accessToken, body: { status: 'completed' } },
    );
    expect(completedWithoutCost.status).toBe(200);
    expect(completedWithoutCost.body).toMatchObject({
      status: 'completed',
      total: '100.00',
      totalCost: '0.00',
      grossProfit: null,
      hasUnknownCosts: true,
      isFinanciallyComplete: false,
    });
    const incompleteProductReport = await request<ProfitabilityReportResponse>(
      'GET',
      '/profitability',
      { token: tenant.accessToken },
    );
    expect(incompleteProductReport.body.orders).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: productWithoutCost.body.id,
          hasMissingPrice: false,
          hasUnknownProductCost: true,
          isComplete: false,
        }),
      ]),
    );
    const incompleteProductDashboard = await request<DashboardSummaryResponse>(
      'GET',
      '/dashboard/summary',
      { token: tenant.accessToken },
    );
    expect(incompleteProductDashboard.body.financials).toMatchObject({
      directCost: '0.00',
      grossProfit: '0.00',
      operatingExpenses: '0.00',
      operatingProfit: '0.00',
      incompleteOrderCount: 1,
      missingPriceOrderCount: 0,
      missingCostOrderCount: 1,
      isComplete: false,
    });
    await control.query(
      `UPDATE ${quoteIdentifier(tenant.company.schemaName)}.orders
       SET closed_at = '2026-10-03 12:00:00+00' WHERE id = $1`,
      [productWithoutCost.body.id],
    );
    const incompleteMonthlyReport = await request<MonthlyProfitabilityReportResponse>(
      'GET',
      '/profitability/monthly-report?year=2026&month=10',
      { token: tenant.accessToken },
    );
    expect(incompleteMonthlyReport.body.summary).toMatchObject({
      completedOrderCount: 1,
      incompleteCostOrderCount: 1,
      generatedIncome: '100.00',
      isComplete: false,
    });
    expect(incompleteMonthlyReport.body.orders).toEqual([
      expect.objectContaining({
        id: productWithoutCost.body.id,
        grossProfit: null,
        hasUnknownProductCost: true,
        isCostComplete: false,
      }),
    ]);
    const incompleteWorkbookResponse = await requestBinary(
      '/profitability/monthly-report.xlsx?year=2026&month=10',
      tenant.accessToken,
    );
    const incompleteWorkbook = new Workbook();
    await incompleteWorkbook.xlsx.load(Uint8Array.from(incompleteWorkbookResponse.body).buffer);
    const incompleteSummary = incompleteWorkbook.getWorksheet('Resumen Octubre 2026')!;
    const incompleteOrders = incompleteWorkbook.getWorksheet('Órdenes Octubre 2026')!;
    expect(incompleteSummary.getCell('I5').value).toBe('Información de costos incompleta');
    expect(incompleteOrders.getCell('O6').value).toBeNull();
    expect(incompleteOrders.getCell('P6').value).toBe('No');
    const paidWithoutCost = await request<OrderResponse>(
      'PATCH',
      `/orders/${productWithoutCost.body.id}/payment-status`,
      { token: tenant.accessToken, body: { isPaid: true } },
    );
    expect(paidWithoutCost.body).toMatchObject({
      isPaid: true,
      total: '100.00',
      grossProfit: null,
    });
    await request<OrderResponse>('PATCH', `/orders/${productWithoutCost.body.id}/payment-status`, {
      token: tenant.accessToken,
      body: { isPaid: false },
    });
    await request<OrderResponse>('POST', `/orders/${productWithoutCost.body.id}/status`, {
      token: tenant.accessToken,
      body: { status: 'in_progress' },
    });
    await request<OrderResponse>('POST', `/orders/${productWithoutCost.body.id}/status`, {
      token: tenant.accessToken,
      body: { status: 'completed' },
    });
    await request<OrderResponse>('POST', `/orders/${productWithoutCost.body.id}/status`, {
      token: tenant.accessToken,
      body: { status: 'cancelled' },
    });
    const completed = await request<OrderResponse>('POST', `/orders/${order.body.id}/status`, {
      token: tenant.accessToken,
      body: { status: 'completed' },
    });
    expect(completed.body).toMatchObject({
      total: '700.00',
      totalCost: '150.00',
      grossProfit: '550.00',
      isPaid: false,
    });
    await control.query(
      `UPDATE ${quoteIdentifier(tenant.company.schemaName)}.orders
       SET created_at = '2026-10-01 12:00:00+00', opened_at = '2026-10-01 12:00:00+00',
           closed_at = '2026-10-02 12:00:00+00' WHERE id = $1`,
      [order.body.id],
    );

    const categories = await request<ExpenseCategoryResponse[]>('GET', '/expenses/categories', {
      token: tenant.accessToken,
    });
    const expense = await request<ExpenseResponse>('POST', '/expenses', {
      token: tenant.accessToken,
      body: {
        categoryId: categories.body.find(({ code }) => code === 'utilities')!.id,
        occurredOn: '2026-10-02',
        description: 'Gasto operativo de prueba',
        amount: 120,
      },
    });
    expect(expense.body.status).toBe('confirmed');

    const paid = await request<OrderResponse>('PATCH', `/orders/${order.body.id}/payment-status`, {
      token: tenant.accessToken,
      body: { isPaid: true },
    });
    expect(paid.status).toBe(200);
    expect(paid.body).toMatchObject({ isPaid: true });
    expect(paid.body.paidAt).not.toBeNull();
    await control.query(
      `UPDATE ${quoteIdentifier(tenant.company.schemaName)}.orders SET paid_at = closed_at WHERE id = $1`,
      [order.body.id],
    );
    expect(
      (
        await request<unknown>('POST', `/orders/${order.body.id}/status`, {
          token: tenant.accessToken,
          body: { status: 'cancelled' },
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await request<unknown>('PATCH', `/orders/${order.body.id}`, {
          token: tenant.accessToken,
          body: { notes: 'No debe editar una orden pagada' },
        })
      ).status,
    ).toBe(400);
    const paidOrders = await request<{ items: OrderResponse[] }>('GET', '/orders?isPaid=true', {
      token: tenant.accessToken,
    });
    expect(paidOrders.body.items.map(({ id }) => id)).toContain(order.body.id);

    const inProgressReceivable = await request<OrderResponse>('POST', '/orders', {
      token: tenant.accessToken,
      body: {
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        items: [{ description: 'Trabajo todavía en proceso', quantity: 1, unitPrice: 125 }],
      },
    });
    expect(inProgressReceivable.body).toMatchObject({
      status: 'in_progress',
      isPaid: false,
      total: '125.00',
    });

    await control.query(
      `UPDATE ${quoteIdentifier(tenant.company.schemaName)}.orders SET opened_at = '2026-10-02 12:00:00+00', created_at = '2026-10-02 12:00:00+00' WHERE id = $1`,
      [inProgressReceivable.body.id],
    );

    const report = await request<ProfitabilityReportResponse>(
      'GET',
      '/profitability?occurredFrom=2026-10-01&occurredTo=2026-10-31',
      { token: tenant.accessToken },
    );
    expect(report.status).toBe(200);
    expect(report.body.totals).toEqual({
      completedOrderCount: 1,
      incompleteOrderCount: 0,
      missingPriceOrderCount: 0,
      missingCostOrderCount: 0,
      paidCompletedOrderCount: 1,
      unpaidCompletedOrderCount: 0,
      receivableOrderCount: 1,
      income: '700.00',
      collectedIncome: '700.00',
      outstandingIncome: '0.00',
      receivableAmount: '125.00',
      directCost: '150.00',
      fifoProductCost: '80.00',
      grossProfit: '550.00',
      collectedGrossProfit: '550.00',
      operatingExpenses: '120.00',
      netProfit: '430.00',
      collectedNetResult: '430.00',
      grossMarginPercent: '78.57',
      netMarginPercent: '61.43',
      isComplete: true,
    });
    expect(report.body.byDay).toEqual([
      expect.objectContaining({
        period: '2026-10-02',
        income: '700.00',
        collectedIncome: '700.00',
        outstandingIncome: '0.00',
        operatingExpenses: '120.00',
        netProfit: '430.00',
        collectedNetResult: '430.00',
      }),
    ]);
    expect(report.body.byMonth[0]).toMatchObject({
      period: '2026-10',
      netProfit: '430.00',
      collectedNetResult: '430.00',
    });
    expect(report.body.byCustomer[0]).toMatchObject({
      customerId: customer.body.id,
      customerName: 'Cliente Rentable',
      completedOrderCount: 1,
      collectedIncome: '700.00',
      outstandingIncome: '0.00',
      grossProfit: '550.00',
    });
    expect(report.body.byServiceType).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: 'product', income: '200.00', directCost: '80.00' }),
        expect.objectContaining({ type: 'service', income: '500.00', directCost: '70.00' }),
      ]),
    );
    expect(report.body.orders[0]).toMatchObject({
      id: order.body.id,
      isPaid: true,
      fifoProductCost: '80.00',
      grossProfit: '550.00',
      hasMissingPrice: false,
      hasUnknownProductCost: false,
      isComplete: true,
    });
    expect(report.body.orders.map(({ id }) => id)).not.toContain(productWithoutCost.body.id);

    const monthlyReport = await request<MonthlyProfitabilityReportResponse>(
      'GET',
      '/profitability/monthly-report?year=2026&month=10',
      { token: tenant.accessToken },
    );
    expect(monthlyReport.status).toBe(200);
    expect(monthlyReport.body).toMatchObject({
      period: '2026-10',
      label: 'Octubre 2026',
      startsOn: '2026-10-01',
      endsOn: '2026-10-31',
      timezoneCode: 'America/Mazatlan',
      summary: {
        completedOrderCount: 1,
        paidOrderCount: 1,
        pendingOrderCount: 0,
        incompleteCostOrderCount: 0,
        generatedIncome: '700.00',
        collectedIncome: '700.00',
        outstandingIncome: '0.00',
        directCost: '150.00',
        grossProfit: '550.00',
        operatingExpenses: '120.00',
        netProfit: '430.00',
        isComplete: true,
      },
    });
    expect(monthlyReport.body.orders).toEqual([
      expect.objectContaining({
        id: order.body.id,
        externalFolio: 'CBS-2026-100',
        completedOn: '2026-10-02',
        customerId: customer.body.id,
        customerName: 'Cliente Rentable',
        vehicleId: vehicle.body.id,
        vehicleBrand: 'Marca Utilidad Integration',
        vehicleModel: 'Modelo Utilidad Integration',
        vehicleYear: 2025,
        vehicleColor: 'Gris',
        isPaid: true,
        income: '700.00',
        directCost: '150.00',
        grossProfit: '550.00',
        hasUnknownProductCost: false,
        isCostComplete: true,
        concepts: [
          {
            description: product.body.name,
            type: 'product',
            quantity: '1.000',
            affectsOrderTotal: true,
          },
          {
            description: catalogService.body.name,
            type: 'service',
            quantity: '1.000',
            affectsOrderTotal: true,
          },
          {
            description: 'Servicio libre',
            type: 'service',
            quantity: '1.000',
            affectsOrderTotal: true,
          },
          {
            description: 'Insumo incluido',
            type: 'product',
            quantity: '2.000',
            affectsOrderTotal: false,
          },
        ],
      }),
    ]);
    const monthlyWorkbook = await requestBinary(
      '/profitability/monthly-report.xlsx?year=2026&month=10',
      tenant.accessToken,
    );
    expect(monthlyWorkbook.status).toBe(200);
    expect(monthlyWorkbook.contentType).toBe(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    expect(monthlyWorkbook.contentDisposition).toBe(
      'attachment; filename="reporte-ordenes-utilidad-octubre-2026.xlsx"',
    );
    const parsedWorkbook = new Workbook();
    await parsedWorkbook.xlsx.load(Uint8Array.from(monthlyWorkbook.body).buffer);
    expect(parsedWorkbook.worksheets.map(({ name }) => name)).toEqual([
      'Resumen Octubre 2026',
      'Órdenes Octubre 2026',
    ]);
    const octoberSummary = parsedWorkbook.getWorksheet('Resumen Octubre 2026')!;
    const octoberOrders = parsedWorkbook.getWorksheet('Órdenes Octubre 2026')!;
    expect(octoberSummary.getCell('A2').value).toBe('Resumen mensual de órdenes y utilidad');
    expect(octoberSummary.getCell('D7').value).toBe(120);
    expect(octoberSummary.getCell('F7').value).toBe(430);
    expect(octoberOrders.getCell('A2').value).toBe('Detalle mensual de órdenes');
    expect(octoberOrders.getCell('A6').value).toBe(order.body.folio);
    expect(octoberOrders.getCell('B6').value).toBe('CBS-2026-100');
    expect(octoberOrders.getCell('C6').value).toBeInstanceOf(Date);
    expect(octoberOrders.getCell('D6').value).toBe('Cliente Rentable');
    expect(octoberOrders.getCell('E6').value).toBe(
      'Marca Utilidad Integration Modelo Utilidad Integration',
    );
    expect(octoberOrders.getCell('F6').value).toBe(2025);
    expect(octoberOrders.getCell('G6').value).toBe('Gris');
    expect(octoberOrders.getCell('J6').value).toContain('2 × Insumo incluido — Producto · Insumo');
    expect(octoberOrders.getCell('J6').value).toContain('Servicio libre — Servicio · Cobrable');
    expect(octoberOrders.getCell('J6').alignment).toMatchObject({ wrapText: true });
    expect(octoberOrders.getCell('K6').value).toBe('Pagada');
    expect(octoberOrders.getCell('M6').value).toBe(700);
    expect(octoberOrders.getCell('M6').numFmt).toContain('$');
    expect(octoberOrders.getCell('N6').value).toBe(150);
    expect(octoberOrders.getCell('O6').value).toBe(550);
    expect(octoberOrders.autoFilter).toBeUndefined();
    expect(octoberOrders.views[0]).toMatchObject({ state: 'frozen', ySplit: 5 });

    await control.query(
      `UPDATE ${quoteIdentifier(tenant.company.schemaName)}.orders
       SET closed_at = '2026-10-12 01:30:00+00' WHERE id = $1`,
      [order.body.id],
    );
    const localClosingDay = await request<ProfitabilityReportResponse>(
      'GET',
      '/profitability?occurredFrom=2026-10-01&occurredTo=2026-10-11',
      { token: tenant.accessToken },
    );
    expect(localClosingDay.body.orders.map(({ id }) => id)).toContain(order.body.id);
    expect(localClosingDay.body.byDay).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ period: '2026-10-11', completedOrderCount: 1 }),
      ]),
    );
    const dayBeforeClosing = await request<ProfitabilityReportResponse>(
      'GET',
      '/profitability?occurredFrom=2026-10-01&occurredTo=2026-10-10',
      { token: tenant.accessToken },
    );
    expect(dayBeforeClosing.body.orders.map(({ id }) => id)).not.toContain(order.body.id);

    expect(
      (
        await request<unknown>('GET', '/profitability/monthly-report?year=2026&month=13', {
          token: tenant.accessToken,
        })
      ).status,
    ).toBe(400);

    await control.query(
      `UPDATE ${quoteIdentifier(tenant.company.schemaName)}.orders
       SET closed_at = '2026-11-01 06:30:00+00' WHERE id = $1`,
      [order.body.id],
    );
    const localMonthBoundary = await request<MonthlyProfitabilityReportResponse>(
      'GET',
      '/profitability/monthly-report?year=2026&month=10',
      { token: tenant.accessToken },
    );
    expect(localMonthBoundary.body.orders[0]).toMatchObject({
      id: order.body.id,
      completedOn: '2026-10-31',
    });
    expect(
      (
        await request<MonthlyProfitabilityReportResponse>(
          'GET',
          '/profitability/monthly-report?year=2026&month=11',
          { token: tenant.accessToken },
        )
      ).body.orders,
    ).toEqual([]);
    const localMonthAnalytics = await request<ProfitabilityAnalyticsResponse>(
      'GET',
      '/profitability/analytics?months=6&endingMonth=2026-10',
      { token: tenant.accessToken },
    );
    expect(localMonthAnalytics.body.summary).toMatchObject({
      completedOrderCount: 1,
      generatedIncome: '700.00',
    });
    await control.query(
      `UPDATE ${quoteIdentifier(tenant.company.schemaName)}.orders
       SET closed_at = '2026-10-02 12:00:00+00' WHERE id = $1`,
      [order.body.id],
    );

    const updatedExpense = await request<ExpenseResponse>('PATCH', `/expenses/${expense.body.id}`, {
      token: tenant.accessToken,
      body: { amount: 150 },
    });
    expect(updatedExpense.status).toBe(200);
    expect(updatedExpense.body.changeHistory.at(-1)).toMatchObject({
      changedFields: ['amount'],
      previousValues: { amount: '120.00' },
      newValues: { amount: '150.00' },
    });
    const recalculatedReport = await request<ProfitabilityReportResponse>(
      'GET',
      '/profitability?occurredFrom=2026-10-01&occurredTo=2026-10-31',
      { token: tenant.accessToken },
    );
    expect(recalculatedReport.body.totals).toMatchObject({
      operatingExpenses: '150.00',
      netProfit: '400.00',
      collectedNetResult: '400.00',
    });
    await request<ExpenseResponse>('PATCH', `/expenses/${expense.body.id}`, {
      token: tenant.accessToken,
      body: { amount: 120 },
    });

    const analytics = await request<ProfitabilityAnalyticsResponse>(
      'GET',
      '/profitability/analytics?months=6&endingMonth=2026-10',
      { token: tenant.accessToken },
    );
    expect(analytics.status).toBe(200);
    expect(analytics.body).toMatchObject({
      months: 6,
      occurredFrom: '2026-05-01',
      occurredTo: '2026-10-31',
      summary: {
        period: '2026-10',
        generatedIncome: '700.00',
        generatedDirectCost: '150.00',
        generatedGrossProfit: '550.00',
        operatingExpenses: '120.00',
        generatedNetProfit: '430.00',
        collectedIncome: '700.00',
        collectedDirectCost: '150.00',
        collectedGrossProfit: '550.00',
        collectedNetResult: '430.00',
        isComplete: true,
      },
      collection: {
        paidOrderCount: 1,
        paidAmount: '700.00',
        pendingOrderCount: 0,
        pendingAmount: '0.00',
      },
    });
    expect(analytics.body.series).toHaveLength(6);
    expect(analytics.body.series.map(({ period }) => period)).toEqual([
      '2026-05',
      '2026-06',
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
    ]);
    expect(analytics.body.series[0]).toMatchObject({
      period: '2026-05',
      completedOrderCount: 0,
      collectedOrderCount: 0,
      generatedIncome: '0.00',
      generatedDirectCost: '0.00',
      generatedNetProfit: '0.00',
      generatedNetMarginPercent: null,
      operatingExpenses: '0.00',
    });
    expect(analytics.body.expensesByCategory).toEqual([
      expect.objectContaining({
        categoryCode: 'utilities',
        expenseCount: 1,
        amount: '120.00',
        percentage: '100.00',
      }),
    ]);

    expect(
      (
        await request<unknown>('GET', '/profitability/analytics?months=9', {
          token: tenant.accessToken,
        })
      ).status,
    ).toBe(400);

    const isolated = await provisionAndLogin(
      'Profitability Isolated Integration',
      'profitability.isolated@test.local',
    );
    await request<unknown>('PATCH', `/subscriptions/companies/${isolated.company.id}`, {
      token: platformToken,
      body: { planCode: 'control', status: 'active', reason: 'Aislamiento de analítica' },
    });
    const isolatedAnalytics = await request<ProfitabilityAnalyticsResponse>(
      'GET',
      '/profitability/analytics?months=6&endingMonth=2026-10',
      { token: isolated.accessToken },
    );
    expect(isolatedAnalytics.status).toBe(200);
    expect(isolatedAnalytics.body.summary).toMatchObject({
      generatedIncome: '0.00',
      generatedDirectCost: '0.00',
      generatedNetProfit: '0.00',
      collectedIncome: '0.00',
    });
    expect(isolatedAnalytics.body.expensesByCategory).toEqual([]);
    const isolatedReport = await request<ProfitabilityReportResponse>(
      'GET',
      '/profitability?occurredFrom=2026-10-01&occurredTo=2026-10-31',
      { token: isolated.accessToken },
    );
    expect(isolatedReport.status).toBe(200);
    expect(isolatedReport.body.totals).toMatchObject({
      completedOrderCount: 0,
      incompleteOrderCount: 0,
      income: '0.00',
      directCost: '0.00',
      grossProfit: '0.00',
      operatingExpenses: '0.00',
      netProfit: '0.00',
      isComplete: true,
    });
    expect(isolatedReport.body.orders).toEqual([]);
    const isolatedMonthlyReport = await request<MonthlyProfitabilityReportResponse>(
      'GET',
      '/profitability/monthly-report?year=2026&month=10',
      { token: isolated.accessToken },
    );
    expect(isolatedMonthlyReport.status).toBe(200);
    expect(isolatedMonthlyReport.body.summary).toMatchObject({
      completedOrderCount: 0,
      generatedIncome: '0.00',
      directCost: '0.00',
      operatingExpenses: '0.00',
      netProfit: '0.00',
      isComplete: true,
    });
    expect(isolatedMonthlyReport.body.orders).toEqual([]);
    const isolatedWorkbookResponse = await requestBinary(
      '/profitability/monthly-report.xlsx?year=2026&month=10',
      isolated.accessToken,
    );
    const isolatedWorkbook = new Workbook();
    await isolatedWorkbook.xlsx.load(Uint8Array.from(isolatedWorkbookResponse.body).buffer);
    const isolatedSummary = isolatedWorkbook.getWorksheet('Resumen Octubre 2026')!;
    const isolatedOrders = isolatedWorkbook.getWorksheet('Órdenes Octubre 2026')!;
    expect(isolatedSummary.getCell('B6').value).toBe(0);
    expect(isolatedSummary.getCell('F7').value).toBe(0);
    expect(isolatedOrders.autoFilter).toBeUndefined();
    expect(isolatedOrders.getCell('A6').value).toBe('No hay órdenes terminadas en este periodo.');
    expect(isolatedOrders.getCell('A7').value).toBeNull();

    const pending = await request<OrderResponse>(
      'PATCH',
      `/orders/${order.body.id}/payment-status`,
      { token: tenant.accessToken, body: { isPaid: false } },
    );
    expect(pending.body.isPaid).toBe(false);
    expect(pending.body.paidAt).toBeNull();
    const pendingReport = await request<ProfitabilityReportResponse>(
      'GET',
      '/profitability?occurredFrom=2026-10-01&occurredTo=2026-10-31',
      { token: tenant.accessToken },
    );
    expect(pendingReport.body.totals).toMatchObject({
      paidCompletedOrderCount: 0,
      unpaidCompletedOrderCount: 1,
      receivableOrderCount: 2,
      collectedIncome: '0.00',
      outstandingIncome: '700.00',
      receivableAmount: '825.00',
      collectedGrossProfit: '0.00',
      collectedNetResult: '-120.00',
    });
    const pendingWorkbookResponse = await requestBinary(
      '/profitability/monthly-report.xlsx?year=2026&month=10',
      tenant.accessToken,
    );
    const pendingWorkbook = new Workbook();
    await pendingWorkbook.xlsx.load(Uint8Array.from(pendingWorkbookResponse.body).buffer);
    const pendingSheet = pendingWorkbook.getWorksheet('Órdenes Octubre 2026')!;
    const pendingOrderRow = Array.from({ length: pendingSheet.rowCount - 5 }, (_, index) =>
      pendingSheet.getRow(index + 6),
    ).find((row) => row.getCell(1).value === order.body.folio);
    expect(pendingOrderRow).toBeDefined();
    expect(pendingOrderRow!.getCell(11).value).toBe('Pendiente');
    expect(pendingOrderRow!.getCell(12).value).toBeNull();
    expect(
      (
        await request<unknown>(
          'GET',
          '/profitability?occurredFrom=2026-10-31&occurredTo=2026-10-01',
          { token: tenant.accessToken },
        )
      ).status,
    ).toBe(400);

    await request<unknown>('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: { planCode: 'invoicing', status: 'active', reason: 'Validar plan Facturación' },
    });
    const invoicingAnalytics = await request<ProfitabilityAnalyticsResponse>(
      'GET',
      '/profitability/analytics?months=12&endingMonth=2026-10',
      { token: tenant.accessToken },
    );
    expect(invoicingAnalytics.status).toBe(200);
    expect(invoicingAnalytics.body.months).toBe(12);
    expect(invoicingAnalytics.body.series).toHaveLength(12);
    await request<unknown>('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: {
        planCode: 'essential',
        status: 'active',
        reason: 'Validar utilidad conservada en el plan Esencial',
      },
    });
    expect(
      (
        await request<unknown>('GET', '/profitability', {
          token: tenant.accessToken,
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await request<unknown>('GET', '/profitability/monthly-report?year=2026&month=10', {
          token: tenant.accessToken,
        })
      ).status,
    ).toBe(200);
  });

  it('resume la operación e incluye finanzas desde Esencial e inventario desde Control', async () => {
    const tenant = await provisionAndLogin('Dashboard Integration', 'dashboard.admin@test.local');
    const customer = await request<ClientResponse>('POST', '/clients', {
      token: tenant.accessToken,
      body: { type: 'person', displayName: 'Cliente del tablero' },
    });
    const brand = await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
      token: tenant.accessToken,
      body: { name: 'Marca Dashboard Integration' },
    });
    const model = await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
      token: tenant.accessToken,
      body: { brandId: brand.body.id, name: 'Modelo Dashboard Integration' },
    });
    const vehicle = await request<VehicleResponse>(
      'POST',
      `/clients/${customer.body.id}/vehicles`,
      {
        token: tenant.accessToken,
        body: { brandId: brand.body.id, modelId: model.body.id, year: 2026, color: 'Azul' },
      },
    );
    const createOrder = (description: string, unitPrice: number, unitCost: number) =>
      request<OrderResponse>('POST', '/orders', {
        token: tenant.accessToken,
        body: {
          customerId: customer.body.id,
          vehicleId: vehicle.body.id,
          items: [{ description, quantity: 1, unitPrice, unitCost }],
        },
      });

    const paidOrder = await createOrder('Servicio cobrado', 300, 100);
    await request<OrderResponse>('POST', `/orders/${paidOrder.body.id}/status`, {
      token: tenant.accessToken,
      body: { status: 'completed' },
    });
    await request<OrderResponse>('PATCH', `/orders/${paidOrder.body.id}/payment-status`, {
      token: tenant.accessToken,
      body: { isPaid: true },
    });
    const unpaidOrder = await createOrder('Servicio pendiente', 200, 50);
    await request<OrderResponse>('POST', `/orders/${unpaidOrder.body.id}/status`, {
      token: tenant.accessToken,
      body: { status: 'completed' },
    });
    const inProgressOrder = await createOrder('Servicio en proceso', 100, 20);

    const essential = await request<DashboardSummaryResponse>('GET', '/dashboard/summary', {
      token: tenant.accessToken,
    });
    expect(essential.status).toBe(200);
    expect(essential.body.period.month).toMatch(/^\d{4}-\d{2}$/);
    expect(essential.body.access).toEqual({
      planCode: 'essential',
      planName: 'Esencial',
      includesFinancials: true,
      includesLowStock: false,
      includesBillingReconciliation: false,
    });
    expect(essential.body.orders).toEqual({
      inProgressCount: 1,
      unpaidCount: 2,
      completedUnpaidCount: 1,
      completedPaidCount: 1,
    });
    expect(essential.body.revenue).toEqual({
      generated: '500.00',
      collected: '300.00',
      outstanding: '200.00',
      receivable: '300.00',
    });
    expect(essential.body.financials).toEqual({
      directCost: '150.00',
      grossProfit: '350.00',
      operatingExpenses: '0.00',
      operatingProfit: '350.00',
      incompleteOrderCount: 0,
      missingPriceOrderCount: 0,
      missingCostOrderCount: 0,
      isComplete: true,
    });
    expect(essential.body.lowStock).toBeNull();
    expect(essential.body.billingReconciliation).toBeNull();
    const essentialActivity = await request<DashboardActivityResponse>(
      'GET',
      '/dashboard/activity',
      {
        token: tenant.accessToken,
      },
    );
    expect(essentialActivity.status).toBe(200);
    expect(essentialActivity.body.recentOrders).toHaveLength(3);
    expect(essentialActivity.body.oldestInProgress).toEqual([
      expect.objectContaining({ id: inProgressOrder.body.id, daysOpen: 0 }),
    ]);
    expect(essentialActivity.body.pendingCollection).toHaveLength(2);
    expect(essentialActivity.body.pendingCollection).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: unpaidOrder.body.id,
          status: 'completed',
          total: '200.00',
        }),
        expect.objectContaining({
          id: inProgressOrder.body.id,
          status: 'in_progress',
          total: '100.00',
          completedAt: null,
        }),
      ]),
    );
    expect(essentialActivity.body.recentPurchases).toBeNull();
    expect(essentialActivity.body.recentExpenses).toEqual([]);
    expect(essentialActivity.body.recentInventoryMovements).toBeNull();
    expect(essentialActivity.body.lowStock).toBeNull();

    await request<unknown>('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: { planCode: 'control', status: 'active', reason: 'Tablero de integración' },
    });
    const units = await request<MeasurementUnitResponse[]>('GET', '/catalogs/units', {
      token: tenant.accessToken,
    });
    const lowStockProduct = await request<ConceptResponse>('POST', '/catalogs/concepts', {
      token: tenant.accessToken,
      body: {
        kind: 'product',
        sku: 'TAB-LOW-001',
        name: 'Producto bajo para tablero',
        unitId: units.body.find(({ name }) => name === 'Pieza')!.id,
        cost: 80,
        price: 120,
        tracksInventory: true,
        minimumStock: 5,
      },
    });
    const categories = await request<ExpenseCategoryResponse[]>('GET', '/expenses/categories', {
      token: tenant.accessToken,
    });
    const expense = await request<ExpenseResponse>('POST', '/expenses', {
      token: tenant.accessToken,
      body: {
        categoryId: categories.body.find(({ code }) => code === 'utilities')!.id,
        occurredOn: essential.body.period.startsOn,
        description: 'Gasto para resumen del tablero',
        amount: 120,
      },
    });
    expect(expense.body.status).toBe('confirmed');

    const controlSummary = await request<DashboardSummaryResponse>('GET', '/dashboard/summary', {
      token: tenant.accessToken,
    });
    expect(controlSummary.status).toBe(200);
    expect(controlSummary.body.access).toMatchObject({
      planCode: 'control',
      includesFinancials: true,
      includesLowStock: true,
    });
    expect(controlSummary.body.financials).toEqual({
      directCost: '150.00',
      grossProfit: '350.00',
      operatingExpenses: '120.00',
      operatingProfit: '230.00',
      incompleteOrderCount: 0,
      missingPriceOrderCount: 0,
      missingCostOrderCount: 0,
      isComplete: true,
    });
    expect(controlSummary.body.lowStock).toMatchObject({
      totalProducts: 1,
      products: [
        {
          id: lowStockProduct.body.id,
          sku: 'TAB-LOW-001',
          name: 'Producto bajo para tablero',
          unitSymbol: 'pza',
          stock: '0.000',
          minimumStock: '5.000',
        },
      ],
    });
    const movement = await request<InventoryMovementResponse>('POST', '/inventory/movements', {
      token: tenant.accessToken,
      body: {
        productId: lowStockProduct.body.id,
        type: 'entry',
        quantity: 2,
        unitCost: 80,
        reason: 'Entrada para actividad del tablero',
      },
    });
    const purchase = await request<PurchaseResponse>('POST', '/purchases', {
      token: tenant.accessToken,
      body: {
        reference: 'TAB-ACT-001',
        items: [{ productId: lowStockProduct.body.id, quantity: 1, unitCost: 85 }],
      },
    });
    const controlActivity = await request<DashboardActivityResponse>('GET', '/dashboard/activity', {
      token: tenant.accessToken,
    });
    expect(controlActivity.status).toBe(200);
    expect(controlActivity.body.recentPurchases?.[0]).toMatchObject({
      id: purchase.body.id,
      status: 'draft',
      total: '85.00',
    });
    expect(controlActivity.body.recentExpenses?.[0]).toMatchObject({
      id: expense.body.id,
      description: 'Gasto para resumen del tablero',
      status: 'confirmed',
      amount: '120.00',
    });
    expect(controlActivity.body.recentInventoryMovements?.[0]).toMatchObject({
      id: movement.body.id,
      productId: lowStockProduct.body.id,
      type: 'entry',
      quantity: '2.000',
      resultingStock: '2.000',
    });
    expect(controlActivity.body.lowStock).toMatchObject({
      totalProducts: 1,
      products: [
        expect.objectContaining({
          id: lowStockProduct.body.id,
          stock: '2.000',
          minimumStock: '5.000',
        }),
      ],
    });

    const previousMonthOrder = await createOrder('Servicio del mes anterior', 1000, 200);
    await request<OrderResponse>('POST', `/orders/${previousMonthOrder.body.id}/status`, {
      token: tenant.accessToken,
      body: { status: 'completed' },
    });
    await control.query(
      `UPDATE ${quoteIdentifier(tenant.company.schemaName)}.orders
       SET closed_at = date_trunc('month', current_date) - interval '1 day'
       WHERE id = $1`,
      [previousMonthOrder.body.id],
    );
    const periodSummary = await request<DashboardSummaryResponse>('GET', '/dashboard/summary', {
      token: tenant.accessToken,
    });
    expect(periodSummary.body.orders).toEqual({
      inProgressCount: 1,
      unpaidCount: 3,
      completedUnpaidCount: 2,
      completedPaidCount: 1,
    });
    expect(periodSummary.body.revenue).toEqual({
      generated: '500.00',
      collected: '300.00',
      outstanding: '200.00',
      receivable: '1300.00',
    });
    expect(periodSummary.body.financials).toMatchObject({
      directCost: '150.00',
      grossProfit: '350.00',
      operatingExpenses: '120.00',
      operatingProfit: '230.00',
    });

    await request<unknown>('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: { planCode: 'invoicing', status: 'active', reason: 'Tablero de facturación' },
    });
    const invoicingSummary = await request<DashboardSummaryResponse>('GET', '/dashboard/summary', {
      token: tenant.accessToken,
    });
    expect(invoicingSummary.body.access).toMatchObject({
      planCode: 'invoicing',
      planName: 'Facturación',
      includesFinancials: true,
      includesLowStock: true,
      includesBillingReconciliation: true,
    });
    expect(invoicingSummary.body.billingReconciliation).toMatchObject({
      pendingToInvoiceCount: 3,
      pendingToInvoiceOperationalAmount: '1500.00',
      activeDraftCount: 0,
      issuedThisPeriodCount: 0,
      issuedThisPeriodSimulatedTotal: '0.00',
      ppdPendingCollectionCount: 0,
    });
    const invoiceIndicators = await request<{
      pendingToInvoiceCount: number;
      pendingToInvoiceOperationalAmount: string;
      issuedSimulationCount: number;
    }>('GET', '/invoices/summary', { token: tenant.accessToken });
    expect(invoiceIndicators.status).toBe(200);
    expect(invoiceIndicators.body).toMatchObject({
      pendingToInvoiceCount: 3,
      pendingToInvoiceOperationalAmount: '1500.00',
      issuedSimulationCount: 0,
    });
    const profitabilityReconciliation = await request<{
      completedOrderCount: number;
      generatedOperationalAmount: string;
      pendingToInvoiceOperationalAmount: string;
    }>('GET', '/profitability/billing-reconciliation', { token: tenant.accessToken });
    expect(profitabilityReconciliation.status).toBe(200);
    expect(profitabilityReconciliation.body).toMatchObject({
      completedOrderCount: 2,
      generatedOperationalAmount: '500.00',
      pendingToInvoiceOperationalAmount: '500.00',
    });
    const invoicingActivity = await request<DashboardActivityResponse>(
      'GET',
      '/dashboard/activity',
      { token: tenant.accessToken },
    );
    expect(invoicingActivity.body.recentPurchases).not.toBeNull();
    expect(invoicingActivity.body.recentExpenses).not.toBeNull();
    expect(invoicingActivity.body.recentInventoryMovements).not.toBeNull();

    await request<unknown>('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: { planCode: 'control', status: 'active', reason: 'Validar consulta histórica' },
    });
    const historicalDashboard = await request<DashboardSummaryResponse>(
      'GET',
      '/dashboard/summary',
      { token: tenant.accessToken },
    );
    expect(historicalDashboard.status).toBe(200);
    expect(historicalDashboard.body.access).toMatchObject({
      planCode: 'control',
      includesBillingReconciliation: true,
    });
    expect(
      (await request<unknown>('GET', '/invoices/summary', { token: tenant.accessToken })).status,
    ).toBe(200);
    expect(
      (
        await request<unknown>('POST', '/invoices', {
          token: tenant.accessToken,
          body: { orderId: paidOrder.body.id },
        })
      ).status,
    ).toBe(403);

    const isolated = await provisionAndLogin(
      'Dashboard Isolated Integration',
      'dashboard.isolated@test.local',
    );
    await request<unknown>('PATCH', `/subscriptions/companies/${isolated.company.id}`, {
      token: platformToken,
      body: { planCode: 'control', status: 'active', reason: 'Aislamiento del tablero' },
    });
    const isolatedSummary = await request<DashboardSummaryResponse>('GET', '/dashboard/summary', {
      token: isolated.accessToken,
    });
    expect(isolatedSummary.body.orders).toEqual({
      inProgressCount: 0,
      unpaidCount: 0,
      completedUnpaidCount: 0,
      completedPaidCount: 0,
    });
    expect(isolatedSummary.body.revenue).toEqual({
      generated: '0.00',
      collected: '0.00',
      outstanding: '0.00',
      receivable: '0.00',
    });
    expect(isolatedSummary.body.financials).toMatchObject({
      directCost: '0.00',
      grossProfit: '0.00',
      operatingExpenses: '0.00',
      operatingProfit: '0.00',
    });
    expect(isolatedSummary.body.lowStock).toEqual({ totalProducts: 0, products: [] });
    const isolatedActivity = await request<DashboardActivityResponse>(
      'GET',
      '/dashboard/activity',
      { token: isolated.accessToken },
    );
    expect(isolatedActivity.body.recentOrders).toEqual([]);
    expect(isolatedActivity.body.oldestInProgress).toEqual([]);
    expect(isolatedActivity.body.pendingCollection).toEqual([]);
    expect(isolatedActivity.body.recentPurchases).toEqual([]);
    expect(isolatedActivity.body.recentExpenses).toEqual([]);
    expect(isolatedActivity.body.recentInventoryMovements).toEqual([]);
  });

  it('administra compras con folio, totales, proveedor general y entradas de inventario', async () => {
    const tenant = await provisionAndLogin('Purchase Integration', 'purchase.admin@test.local');
    await request<unknown>('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: { planCode: 'control', status: 'active', reason: 'Compras de integración' },
    });
    const units = await request<MeasurementUnitResponse[]>('GET', '/catalogs/units', {
      token: tenant.accessToken,
    });
    const piece = units.body.find(({ name }) => name === 'Pieza')!;
    const product = await request<ConceptResponse>('POST', '/catalogs/concepts', {
      token: tenant.accessToken,
      body: {
        kind: 'product',
        sku: 'COM-001',
        name: 'Filtro para compra',
        unitId: piece.id,
        cost: 0,
        price: 180,
        tracksInventory: true,
      },
    });
    await request<InventoryMovementResponse>('POST', '/inventory/movements', {
      token: tenant.accessToken,
      body: {
        productId: product.body.id,
        type: 'entry',
        quantity: 2,
        unitCost: 80,
        reason: 'Existencia anterior a la compra',
      },
    });

    const created = await request<PurchaseResponse>('POST', '/purchases', {
      token: tenant.accessToken,
      body: {
        reference: 'FAC-1001',
        notes: 'Entrega completa',
        items: [{ productId: product.body.id, quantity: 3, unitCost: 105.5 }],
      },
    });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      folio: '1',
      status: 'draft',
      supplier: { commercialName: 'Proveedor general', isDefault: true },
      reference: 'FAC-1001',
      notes: 'Entrega completa',
      total: '316.50',
      itemCount: 1,
      statusHistory: [
        {
          previousStatus: null,
          newStatus: 'draft',
          changedByUserId: tenant.user.id,
        },
      ],
      items: [
        {
          productId: product.body.id,
          productName: 'Filtro para compra',
          quantity: '3.000',
          unitCost: '105.50',
          amount: '316.50',
        },
      ],
    });
    expect(
      (
        await request<InventoryProductResponse>('GET', `/inventory/products/${product.body.id}`, {
          token: tenant.accessToken,
        })
      ).body,
    ).toMatchObject({ stock: '2.000', lastCost: '80.00', averageCost: '80.00' });

    const edited = await request<PurchaseResponse>('PATCH', `/purchases/${created.body.id}`, {
      token: tenant.accessToken,
      body: {
        notes: null,
        items: [{ productId: product.body.id, quantity: 4, unitCost: 95 }],
      },
    });
    expect(edited.body).toMatchObject({ total: '380.00', notes: null });

    const confirmed = await request<PurchaseResponse>(
      'POST',
      `/purchases/${created.body.id}/status`,
      { token: tenant.accessToken, body: { status: 'confirmed' } },
    );
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.status).toBe('confirmed');
    expect(confirmed.body.confirmedAt).not.toBeNull();
    expect(confirmed.body.statusHistory.map(({ newStatus }) => newStatus)).toEqual([
      'draft',
      'confirmed',
    ]);
    expect(typeof confirmed.body.items[0]?.inventoryMovementId).toBe('string');
    expect(typeof confirmed.body.items[0]?.inventoryLotId).toBe('string');
    const stock = await request<InventoryProductResponse>(
      'GET',
      `/inventory/products/${product.body.id}`,
      { token: tenant.accessToken },
    );
    expect(stock.body).toMatchObject({
      stock: '6.000',
      lastCost: '95.00',
      averageCost: '90.00',
    });
    const lots = await request<InventoryLotResponse[]>(
      'GET',
      `/inventory/products/${product.body.id}/lots`,
      { token: tenant.accessToken },
    );
    expect(lots.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          receivedQuantity: '4.000',
          remainingQuantity: '4.000',
          unitCost: '95.00',
          sourceType: 'purchase',
          sourceReference: 'Compra #1',
        }),
      ]),
    );
    const duplicateConfirmation = await request<unknown>(
      'POST',
      `/purchases/${created.body.id}/status`,
      { token: tenant.accessToken, body: { status: 'confirmed' } },
    );
    expect(duplicateConfirmation.status).toBe(400);
    expect(
      (
        await request<InventoryProductResponse>('GET', `/inventory/products/${product.body.id}`, {
          token: tenant.accessToken,
        })
      ).body.stock,
    ).toBe('6.000');
    expect(
      (
        await request<unknown>('PATCH', `/purchases/${created.body.id}`, {
          token: tenant.accessToken,
          body: { reference: 'NO-EDITABLE' },
        })
      ).status,
    ).toBe(400);

    const cancelled = await request<PurchaseResponse>(
      'POST',
      `/purchases/${created.body.id}/status`,
      { token: tenant.accessToken, body: { status: 'cancelled' } },
    );
    expect(cancelled.body.status).toBe('cancelled');
    expect(cancelled.body.cancelledAt).not.toBeNull();
    expect(cancelled.body.statusHistory.map(({ newStatus }) => newStatus)).toEqual([
      'draft',
      'confirmed',
      'cancelled',
    ]);
    const emptyStock = await request<InventoryProductResponse>(
      'GET',
      `/inventory/products/${product.body.id}`,
      { token: tenant.accessToken },
    );
    expect(emptyStock.body).toMatchObject({
      stock: '2.000',
      lastCost: '80.00',
      averageCost: '80.00',
    });
    const duplicateCancellation = await request<unknown>(
      'POST',
      `/purchases/${created.body.id}/status`,
      { token: tenant.accessToken, body: { status: 'cancelled' } },
    );
    expect(duplicateCancellation.status).toBe(400);

    const second = await request<PurchaseResponse>('POST', '/purchases', {
      token: tenant.accessToken,
      body: { items: [{ productId: product.body.id, quantity: 1, unitCost: 100 }] },
    });
    expect(second.body.folio).toBe('2');
    const draftCancelled = await request<PurchaseResponse>(
      'POST',
      `/purchases/${second.body.id}/status`,
      { token: tenant.accessToken, body: { status: 'cancelled' } },
    );
    expect(draftCancelled.body.status).toBe('cancelled');
    expect(draftCancelled.body.statusHistory.map(({ newStatus }) => newStatus)).toEqual([
      'draft',
      'cancelled',
    ]);
    expect(
      (
        await request<unknown>('POST', `/purchases/${second.body.id}/status`, {
          token: tenant.accessToken,
          body: { status: 'cancelled' },
        })
      ).status,
    ).toBe(400);

    const consumedPurchase = await request<PurchaseResponse>('POST', '/purchases', {
      token: tenant.accessToken,
      body: { items: [{ productId: product.body.id, quantity: 3, unitCost: 110 }] },
    });
    await request<PurchaseResponse>('POST', `/purchases/${consumedPurchase.body.id}/status`, {
      token: tenant.accessToken,
      body: { status: 'confirmed' },
    });
    const fifoExit = await request<InventoryMovementResponse>('POST', '/inventory/movements', {
      token: tenant.accessToken,
      body: {
        productId: product.body.id,
        type: 'exit',
        quantity: 3,
        reason: 'Consumo que alcanza el lote de compra',
      },
    });
    expect(fifoExit.body).toMatchObject({
      quantity: '-3.000',
      previousStock: '5.000',
      resultingStock: '2.000',
      unitCost: '90.00',
    });
    const fifoLots = await request<InventoryLotResponse[]>(
      'GET',
      `/inventory/products/${product.body.id}/lots`,
      { token: tenant.accessToken },
    );
    expect(fifoLots.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          unitCost: '80.00',
          remainingQuantity: '0.000',
        }),
        expect.objectContaining({
          unitCost: '110.00',
          receivedQuantity: '3.000',
          remainingQuantity: '2.000',
          sourceType: 'purchase',
        }),
      ]),
    );
    const consumedCancellation = await request<unknown>(
      'POST',
      `/purchases/${consumedPurchase.body.id}/status`,
      { token: tenant.accessToken, body: { status: 'cancelled' } },
    );
    expect(consumedCancellation.status).toBe(422);
    const consumedStillConfirmed = await request<PurchaseResponse>(
      'GET',
      `/purchases/${consumedPurchase.body.id}`,
      { token: tenant.accessToken },
    );
    expect(consumedStillConfirmed.body.status).toBe('confirmed');
    expect(consumedStillConfirmed.body.statusHistory.map(({ newStatus }) => newStatus)).toEqual([
      'draft',
      'confirmed',
    ]);
    expect(
      (
        await request<InventoryProductResponse>('GET', `/inventory/products/${product.body.id}`, {
          token: tenant.accessToken,
        })
      ).body,
    ).toMatchObject({ stock: '2.000', lastCost: '110.00', averageCost: '110.00' });

    const higherCostPurchase = await request<PurchaseResponse>('POST', '/purchases', {
      token: tenant.accessToken,
      body: { items: [{ productId: product.body.id, quantity: 1, unitCost: 125 }] },
    });
    await request<PurchaseResponse>('POST', `/purchases/${higherCostPurchase.body.id}/status`, {
      token: tenant.accessToken,
      body: { status: 'confirmed' },
    });
    const indicators = await request<{
      confirmedLast30Days: number;
      confirmedAmountLast30Days: string;
      draftCount: number;
      recentPurchases: PurchaseResponse[];
      importantVariations: Array<{
        productId: string;
        currentCost: string;
        previousCost: string;
        changePercent: string;
        direction: string;
      }>;
    }>('GET', '/purchases/indicators', { token: tenant.accessToken });
    expect(indicators.status).toBe(200);
    expect(indicators.body.confirmedLast30Days).toBe(2);
    expect(indicators.body.draftCount).toBe(0);
    expect(indicators.body.recentPurchases[0]?.id).toBe(higherCostPurchase.body.id);
    expect(indicators.body.importantVariations).toContainEqual(
      expect.objectContaining({
        productId: product.body.id,
        currentCost: '125.00',
        previousCost: '110.00',
        changePercent: '13.64',
        direction: 'increase',
      }),
    );

    const listed = await request<{ totalItems: number; items: PurchaseResponse[] }>(
      'GET',
      '/purchases?search=FAC-1001&status=cancelled',
      { token: tenant.accessToken },
    );
    expect(listed.status).toBe(200);
    expect(listed.body.totalItems).toBe(1);
    expect(listed.body.items[0]?.id).toBe(created.body.id);
  });

  it('administra existencias, entradas, salidas, ajustes e historial de inventario', async () => {
    const tenant = await provisionAndLogin('Inventory Integration', 'inventory.admin@test.local');
    await request<unknown>('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: { planCode: 'control', status: 'active', reason: 'Inventario de integración' },
    });
    const units = await request<MeasurementUnitResponse[]>('GET', '/catalogs/units', {
      token: tenant.accessToken,
    });
    const piece = units.body.find(({ name }) => name === 'Pieza')!;
    const liter = units.body.find(({ name }) => name === 'Litro')!;
    const serviceUnit = units.body.find(({ name }) => name === 'Servicio')!;

    const product = await request<ConceptResponse>('POST', '/catalogs/concepts', {
      token: tenant.accessToken,
      body: {
        kind: 'product',
        sku: 'INV-001',
        name: 'Filtro de aceite',
        unitId: piece.id,
        cost: 80,
        price: 140,
        tracksInventory: true,
        minimumStock: 6,
      },
    });
    expect(product.status).toBe(201);
    expect(product.body).toMatchObject({
      stock: '0.000',
      minimumStock: '6.000',
      isLowStock: true,
    });
    const service = await request<ConceptResponse>('POST', '/catalogs/concepts', {
      token: tenant.accessToken,
      body: {
        kind: 'service',
        sku: 'SERV-001',
        name: 'Diagnóstico',
        unitId: serviceUnit.id,
        cost: 0,
        price: 350,
        tracksInventory: false,
      },
    });

    const serviceMovement = await request<unknown>('POST', '/inventory/movements', {
      token: tenant.accessToken,
      body: {
        productId: service.body.id,
        type: 'entry',
        quantity: 1,
        reason: 'No debe permitirse',
      },
    });
    expect(serviceMovement.status).toBe(400);

    const entryWithoutCost = await request<unknown>('POST', '/inventory/movements', {
      token: tenant.accessToken,
      body: {
        productId: product.body.id,
        type: 'entry',
        quantity: 1,
        reason: 'Entrada sin costo',
      },
    });
    expect(entryWithoutCost.status).toBe(400);

    const entry = await request<InventoryMovementResponse>('POST', '/inventory/movements', {
      token: tenant.accessToken,
      body: {
        productId: product.body.id,
        type: 'entry',
        quantity: 10,
        unitCost: 82.5,
        reason: 'Compra inicial',
      },
    });
    expect(entry.status).toBe(201);
    expect(entry.body).toMatchObject({
      type: 'entry',
      quantity: '10.000',
      previousStock: '0.000',
      resultingStock: '10.000',
      unitCost: '82.50',
      reason: 'Compra inicial',
      createdByUserId: tenant.user.id,
    });

    const exit = await request<InventoryMovementResponse>('POST', '/inventory/movements', {
      token: tenant.accessToken,
      body: {
        productId: product.body.id,
        type: 'exit',
        quantity: 3,
        reason: 'Uso en orden de prueba',
      },
    });
    expect(exit.body).toMatchObject({
      type: 'exit',
      quantity: '-3.000',
      previousStock: '10.000',
      resultingStock: '7.000',
    });
    expect(
      (
        await request<unknown>('POST', '/inventory/movements', {
          token: tenant.accessToken,
          body: {
            productId: product.body.id,
            type: 'exit',
            quantity: 8,
            reason: 'Salida superior a existencia',
          },
        })
      ).status,
    ).toBe(422);
    expect(
      (
        await request<unknown>('POST', '/inventory/movements', {
          token: tenant.accessToken,
          body: {
            productId: product.body.id,
            type: 'entry',
            quantity: 0.5,
            reason: 'La pieza no acepta decimales',
          },
        })
      ).status,
    ).toBe(400);

    const adjustment = await request<InventoryMovementResponse>('POST', '/inventory/movements', {
      token: tenant.accessToken,
      body: {
        productId: product.body.id,
        type: 'adjustment',
        quantity: -2,
        reason: 'Diferencia detectada en conteo',
      },
    });
    expect(adjustment.body).toMatchObject({
      type: 'adjustment',
      quantity: '-2.000',
      previousStock: '7.000',
      resultingStock: '5.000',
    });

    const stock = await request<InventoryProductResponse>(
      'GET',
      `/inventory/products/${product.body.id}`,
      { token: tenant.accessToken },
    );
    expect(stock.body).toMatchObject({
      stock: '5.000',
      minimumStock: '6.000',
      lastCost: '82.50',
      averageCost: '82.50',
      isLowStock: true,
    });
    const lowStock = await request<{ totalItems: number; items: InventoryProductResponse[] }>(
      'GET',
      '/inventory/products?lowStock=true',
      { token: tenant.accessToken },
    );
    expect(lowStock.body.items.map(({ id }) => id)).toContain(product.body.id);

    const history = await request<{
      totalItems: number;
      items: InventoryMovementResponse[];
    }>('GET', `/inventory/movements?productId=${product.body.id}`, {
      token: tenant.accessToken,
    });
    expect(history.status).toBe(200);
    expect(history.body.totalItems).toBe(3);
    expect(history.body.items.map(({ type }) => type)).toEqual(['adjustment', 'exit', 'entry']);

    const secondEntry = await request<InventoryMovementResponse>('POST', '/inventory/movements', {
      token: tenant.accessToken,
      body: {
        productId: product.body.id,
        type: 'entry',
        quantity: 5,
        unitCost: 95,
        reason: 'Segunda compra',
      },
    });
    expect(secondEntry.status).toBe(201);
    const valuedStock = await request<InventoryProductResponse>(
      'GET',
      `/inventory/products/${product.body.id}`,
      { token: tenant.accessToken },
    );
    expect(valuedStock.body).toMatchObject({
      stock: '10.000',
      lastCost: '95.00',
      averageCost: '88.75',
    });
    const lots = await request<InventoryLotResponse[]>(
      'GET',
      `/inventory/products/${product.body.id}/lots`,
      { token: tenant.accessToken },
    );
    expect(lots.status).toBe(200);
    expect(lots.body).toHaveLength(2);
    expect(lots.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          receivedQuantity: '10.000',
          remainingQuantity: '5.000',
          unitCost: '82.50',
          sourceType: 'manual_entry',
          sourceReference: 'Compra inicial',
        }),
        expect.objectContaining({
          receivedQuantity: '5.000',
          remainingQuantity: '5.000',
          unitCost: '95.00',
          sourceType: 'manual_entry',
          sourceReference: 'Segunda compra',
        }),
      ]),
    );

    const positiveAdjustmentWithoutCost = await request<unknown>('POST', '/inventory/movements', {
      token: tenant.accessToken,
      body: {
        productId: product.body.id,
        type: 'adjustment',
        quantity: 2,
        reason: 'Sobrante sin costo',
      },
    });
    expect(positiveAdjustmentWithoutCost.status).toBe(400);

    const positiveAdjustment = await request<InventoryMovementResponse>(
      'POST',
      '/inventory/movements',
      {
        token: tenant.accessToken,
        body: {
          productId: product.body.id,
          type: 'adjustment',
          quantity: 2,
          unitCost: 90,
          reason: 'Sobrante confirmado',
        },
      },
    );
    expect(positiveAdjustment.body).toMatchObject({
      type: 'adjustment',
      quantity: '2.000',
      previousStock: '10.000',
      resultingStock: '12.000',
      unitCost: '90.00',
    });

    const negativeAdjustmentWithCost = await request<unknown>('POST', '/inventory/movements', {
      token: tenant.accessToken,
      body: {
        productId: product.body.id,
        type: 'adjustment',
        quantity: -1,
        unitCost: 90,
        reason: 'Faltante con costo improcedente',
      },
    });
    expect(negativeAdjustmentWithCost.status).toBe(400);

    const negativeAdjustment = await request<InventoryMovementResponse>(
      'POST',
      '/inventory/movements',
      {
        token: tenant.accessToken,
        body: {
          productId: product.body.id,
          type: 'adjustment',
          quantity: -6,
          reason: 'Conteo físico final',
        },
      },
    );
    expect(negativeAdjustment.body).toMatchObject({
      quantity: '-6.000',
      previousStock: '12.000',
      resultingStock: '6.000',
      unitCost: '84.58',
    });
    const adjustedLots = await request<InventoryLotResponse[]>(
      'GET',
      `/inventory/products/${product.body.id}/lots`,
      { token: tenant.accessToken },
    );
    expect(adjustedLots.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          receivedQuantity: '10.000',
          remainingQuantity: '0.000',
          unitCost: '82.50',
        }),
        expect.objectContaining({
          receivedQuantity: '5.000',
          remainingQuantity: '4.000',
          unitCost: '95.00',
        }),
        expect.objectContaining({
          receivedQuantity: '2.000',
          remainingQuantity: '2.000',
          unitCost: '90.00',
          sourceType: 'adjustment',
        }),
      ]),
    );

    const liquid = await request<ConceptResponse>('POST', '/catalogs/concepts', {
      token: tenant.accessToken,
      body: {
        kind: 'product',
        sku: 'INV-LIQ-001',
        name: 'Aceite a granel',
        unitId: liter.id,
        cost: 100,
        price: 160,
        tracksInventory: true,
      },
    });
    const decimalEntry = await request<InventoryMovementResponse>('POST', '/inventory/movements', {
      token: tenant.accessToken,
      body: {
        productId: liquid.body.id,
        type: 'entry',
        quantity: 2.5,
        unitCost: 100,
        reason: 'Compra a granel',
      },
    });
    expect(decimalEntry.status).toBe(201);
    expect(decimalEntry.body.resultingStock).toBe('2.500');
    const decimalAdjustment = await request<InventoryMovementResponse>(
      'POST',
      '/inventory/movements',
      {
        token: tenant.accessToken,
        body: {
          productId: liquid.body.id,
          type: 'adjustment',
          quantity: -0.75,
          reason: 'Diferencia de medición',
        },
      },
    );
    expect(decimalAdjustment.status).toBe(201);
    expect(decimalAdjustment.body.resultingStock).toBe('1.750');
  });

  it('administra un catálogo global de marcas y modelos sin duplicados', async () => {
    const alpha = await provisionAndLogin('Catalog Alpha', 'catalog.alpha@test.local');
    const brand = await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
      token: alpha.accessToken,
      body: { name: 'Toyota' },
    });
    expect(brand.status).toBe(201);
    expect(brand.body).toMatchObject({ name: 'Toyota', isActive: true });
    expect(brand.body.createdByUserId).toBe(alpha.user.id);

    const duplicateBrand = await request<unknown>('POST', '/catalogs/vehicle-brands', {
      token: alpha.accessToken,
      body: { name: '  toyota  ' },
    });
    expect(duplicateBrand.status).toBe(409);

    const model = await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
      token: alpha.accessToken,
      body: { brandId: brand.body.id, name: 'Corolla' },
    });
    expect(model.status).toBe(201);
    expect(model.body).toMatchObject({
      name: 'Corolla',
      brandId: brand.body.id,
      brandName: 'Toyota',
    });
    expect(
      (
        await request<unknown>('POST', '/catalogs/vehicle-models', {
          token: alpha.accessToken,
          body: { brandId: brand.body.id, name: 'corolla' },
        })
      ).status,
    ).toBe(409);

    const beta = await provisionAndLogin('Catalog Beta', 'catalog.beta@test.local');
    const sharedBrands = await request<PaginatedCatalog<VehicleBrandResponse>>(
      'GET',
      '/catalogs/vehicle-brands?search=toy&isActive=true',
      { token: beta.accessToken },
    );
    expect(sharedBrands.status).toBe(200);
    expect(sharedBrands.body.items.map(({ id }) => id)).toContain(brand.body.id);
    const sharedModels = await request<PaginatedCatalog<VehicleModelResponse>>(
      'GET',
      `/catalogs/vehicle-models?brandId=${brand.body.id}&isActive=true`,
      { token: beta.accessToken },
    );
    expect(sharedModels.status).toBe(200);
    expect(sharedModels.body.items.map(({ id }) => id)).toContain(model.body.id);

    const ordinary = await request<UserResponse>('POST', '/users', {
      token: beta.accessToken,
      body: {
        fullName: 'Consulta Catálogos',
        username: 'catalogos',
        phone: '+526671110099',
        password: USER_PASSWORD,
        timezoneCode: 'America/Mazatlan',
        role: 'user',
      },
    });
    expect(ordinary.status).toBe(201);
    const ordinaryLogin = await login(`catalogos@${beta.company.loginCode}`, USER_PASSWORD);
    expect(ordinaryLogin.status).toBe(200);
    const passwordChanged = await request<unknown>('PATCH', '/users/me/password', {
      token: ordinaryLogin.body.accessToken,
      body: { currentPassword: USER_PASSWORD, newPassword: PERMANENT_PASSWORD },
    });
    expect(passwordChanged.status).toBe(204);
    const ordinarySession = await login(`catalogos@${beta.company.loginCode}`, PERMANENT_PASSWORD);
    expect(
      (
        await request<unknown>('GET', '/catalogs/vehicle-brands', {
          token: ordinarySession.body.accessToken,
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await request<unknown>('POST', '/catalogs/vehicle-brands', {
          token: ordinarySession.body.accessToken,
          body: { name: 'Sin permiso' },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await request<unknown>('POST', '/catalogs/vehicle-models', {
          token: ordinarySession.body.accessToken,
          body: { brandId: brand.body.id, name: 'Modelo sin permiso' },
        })
      ).status,
    ).toBe(403);

    const grantedCatalogManagement = await request<UserPermissionProfileResponse>(
      'PUT',
      `/permissions/users/${ordinary.body.id}`,
      {
        token: beta.accessToken,
        body: {
          templateCode: null,
          permissionCodes: ['vehicle_catalog.view', 'vehicle_catalog.manage'],
        },
      },
    );
    expect(grantedCatalogManagement.status).toBe(200);
    expect(grantedCatalogManagement.body.permissionCodes).toEqual([
      'vehicle_catalog.view',
      'vehicle_catalog.manage',
    ]);
    expect(
      (
        await request<unknown>('GET', '/auth/me', {
          token: ordinarySession.body.accessToken,
        })
      ).status,
    ).toBe(401);
    const ordinarySessionWithManagement = await login(
      `catalogos@${beta.company.loginCode}`,
      PERMANENT_PASSWORD,
    );
    expect(ordinarySessionWithManagement.status).toBe(200);

    const delegatedBrand = await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
      token: ordinarySessionWithManagement.body.accessToken,
      body: { name: 'Marca creada con permiso configurable' },
    });
    expect(delegatedBrand.status).toBe(201);
    expect(delegatedBrand.body.createdByUserId).toBe(ordinary.body.id);

    const delegatedModel = await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
      token: ordinarySessionWithManagement.body.accessToken,
      body: {
        brandId: delegatedBrand.body.id,
        name: 'Modelo creado con permiso configurable',
      },
    });
    expect(delegatedModel.status).toBe(201);
    expect(delegatedModel.body).toMatchObject({
      brandId: delegatedBrand.body.id,
      createdByUserId: ordinary.body.id,
    });

    const disabledModel = await request<VehicleModelResponse>(
      'DELETE',
      `/catalogs/vehicle-models/${model.body.id}`,
      { token: alpha.accessToken },
    );
    expect(disabledModel.status).toBe(200);
    expect(disabledModel.body.isActive).toBe(false);
    const activeModels = await request<PaginatedCatalog<VehicleModelResponse>>(
      'GET',
      `/catalogs/vehicle-models?brandId=${brand.body.id}&isActive=true`,
      { token: alpha.accessToken },
    );
    expect(activeModels.body.totalItems).toBe(0);
  });

  it('registra vehículos con series de 10 o 17 caracteres y campos obligatorios', async () => {
    const tenant = await provisionAndLogin('Vehicles Integration', 'vehicles.admin@test.local');
    const client = await request<ClientResponse>('POST', '/clients', {
      token: tenant.accessToken,
      body: { type: 'company', displayName: 'Flotilla con vehículo' },
    });
    expect(client.status).toBe(201);

    const brand = await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
      token: tenant.accessToken,
      body: { name: 'Mazda Integration' },
    });
    const model = await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
      token: tenant.accessToken,
      body: { brandId: brand.body.id, name: 'Mazda 3 Integration' },
    });

    const incomplete = await request<unknown>('POST', `/clients/${client.body.id}/vehicles`, {
      token: tenant.accessToken,
      body: { brandId: brand.body.id, modelId: model.body.id, year: 2025 },
    });
    expect(incomplete.status).toBe(400);

    const fullVin = await request<unknown>('POST', `/clients/${client.body.id}/vehicles`, {
      token: tenant.accessToken,
      body: {
        brandId: brand.body.id,
        modelId: model.body.id,
        year: 2025,
        color: 'Rojo',
        numeroSerie: '1HGBH41JXMN109186',
      },
    });
    expect(fullVin.status).toBe(201);

    const vehicle = await request<VehicleResponse>('POST', `/clients/${client.body.id}/vehicles`, {
      token: tenant.accessToken,
      body: {
        brandId: brand.body.id,
        modelId: model.body.id,
        year: 2025,
        color: 'Rojo',
        numeroSerie: 'jxmn109186',
      },
    });
    expect(vehicle.status).toBe(201);
    expect(vehicle.body).toMatchObject({
      customerId: client.body.id,
      brandName: 'Mazda Integration',
      modelName: 'Mazda 3 Integration',
      year: 2025,
      color: 'Rojo',
      numeroSerie: 'JXMN109186',
      licensePlate: null,
    });
    expect(vehicle.body).not.toHaveProperty('odometer');

    const secondClient = await request<ClientResponse>('POST', '/clients', {
      token: tenant.accessToken,
      body: { type: 'person', displayName: 'Segundo cliente con el mismo vehículo' },
    });
    const secondVehicle = await request<VehicleResponse>(
      'POST',
      `/clients/${secondClient.body.id}/vehicles`,
      {
        token: tenant.accessToken,
        body: {
          brandId: brand.body.id,
          modelId: model.body.id,
          year: 2025,
          color: 'Rojo',
          numeroSerie: 'JXMN109186',
          licensePlate: 'ABC-123-D',
        },
      },
    );
    expect(secondVehicle.status).toBe(201);

    const schema = quoteIdentifier(tenant.company.schemaName);
    await control.query(
      `INSERT INTO ${schema}.orders(
         customer_id, vehicle_id, status, created_by_user_id, updated_by_user_id
       ) VALUES ($1, $2, 'completed', $3, $3), ($4, $5, 'in_progress', $3, $3)`,
      [
        client.body.id,
        vehicle.body.id,
        tenant.user.id,
        secondClient.body.id,
        secondVehicle.body.id,
      ],
    );

    const history = await request<VehicleHistoryResponse>(
      'GET',
      `/vehicles/history?numeroSerie=JXMN109186&brandId=${brand.body.id}`,
      { token: tenant.accessToken },
    );
    expect(history.status).toBe(200);
    expect(history.body).toMatchObject({
      numeroSerie: 'JXMN109186',
      totalClients: 2,
      totalVehicles: 2,
      totalOrders: 2,
    });
    expect(history.body.matches.map(({ customerId }) => customerId)).toEqual(
      expect.arrayContaining([client.body.id, secondClient.body.id]),
    );
  });

  it('administra órdenes básicas con folio, conceptos libres, notas e historial', async () => {
    const tenant = await provisionAndLogin('Orders Integration', 'orders.admin@test.local');
    const customer = await request<ClientResponse>('POST', '/clients', {
      token: tenant.accessToken,
      body: { type: 'company', displayName: 'Flotilla Órdenes Integration' },
    });
    expect(customer.body.fiscalReadiness).toMatchObject({
      isFiscalProfileComplete: false,
      isReadyToInvoice: false,
    });
    const otherCustomer = await request<ClientResponse>('POST', '/clients', {
      token: tenant.accessToken,
      body: { type: 'person', displayName: 'Cliente ajeno a la unidad' },
    });
    const brand = await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
      token: tenant.accessToken,
      body: { name: 'Órdenes Marca Integration' },
    });
    const model = await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
      token: tenant.accessToken,
      body: { brandId: brand.body.id, name: 'Órdenes Modelo Integration' },
    });
    const vehicle = await request<VehicleResponse>(
      'POST',
      `/clients/${customer.body.id}/vehicles`,
      {
        token: tenant.accessToken,
        body: {
          brandId: brand.body.id,
          modelId: model.body.id,
          year: 2023,
          color: 'Azul',
          licensePlate: 'ORD-123-A',
        },
      },
    );

    const foreignRelation = await request<unknown>('POST', '/orders', {
      token: tenant.accessToken,
      body: {
        customerId: otherCustomer.body.id,
        vehicleId: vehicle.body.id,
        items: [{ description: 'No debe guardarse', quantity: 1 }],
      },
    });
    expect(foreignRelation.status).toBe(422);

    const missingPrice = await request<unknown>('POST', '/orders', {
      token: tenant.accessToken,
      body: {
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        items: [{ kind: 'service', description: 'Sin precio', quantity: 1 }],
      },
    });
    expect(missingPrice.status).toBe(422);

    const externalFolioTooLong = await request<unknown>('POST', '/orders', {
      token: tenant.accessToken,
      body: {
        externalFolio: 'F'.repeat(51),
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        items: [{ description: 'Validación de folio', quantity: 1, unitPrice: 0 }],
      },
    });
    expect(externalFolioTooLong.status).toBe(400);

    const created = await request<OrderResponse>('POST', '/orders', {
      token: tenant.accessToken,
      body: {
        externalFolio: '  EXCEL   2026-084  ',
        mileageKm: 82400,
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        items: [
          { description: 'Diagnóstico general', quantity: 1, unitPrice: 0 },
          { description: 'Aceite sintético', quantity: 5, unitPrice: 180.5 },
        ],
      },
    });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      folio: '1',
      externalFolio: 'EXCEL 2026-084',
      mileageKm: 82400,
      status: 'in_progress',
      isPaid: false,
      hasUnpricedItems: false,
      hasUnknownCosts: false,
      isFinanciallyComplete: true,
      subtotal: '902.50',
      total: '902.50',
      totalCost: '0.00',
      grossProfit: '902.50',
      customer: { id: customer.body.id, type: 'company' },
      vehicle: { id: vehicle.body.id },
    });
    expect(created.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          position: 1,
          kind: 'service',
          description: 'Diagnóstico general',
          unitPrice: '0.00',
          unitCost: null,
          costAmount: null,
          amount: '0.00',
        }),
        expect.objectContaining({
          position: 2,
          description: 'Aceite sintético',
          unitPrice: '180.50',
          amount: '902.50',
        }),
      ]),
    );
    expect(created.body.statusHistory).toEqual([
      expect.objectContaining({ previousStatus: null, newStatus: 'in_progress' }),
    ]);
    const updated = await request<OrderResponse>('PATCH', `/orders/${created.body.id}`, {
      token: tenant.accessToken,
      body: {
        externalFolio: '  EXCEL 2026-085  ',
        items: [
          { description: 'Mano de obra', quantity: 1, unitPrice: 1200 },
          { description: 'Aceite sintético', quantity: 5, unitPrice: 180 },
        ],
      },
    });
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({
      hasUnpricedItems: false,
      externalFolio: 'EXCEL 2026-085',
      mileageKm: 82400,
      hasUnknownCosts: false,
      isFinanciallyComplete: true,
      subtotal: '2100.00',
      total: '2100.00',
      totalCost: '0.00',
      grossProfit: '2100.00',
    });

    const note = await request<{ body: string; createdByUserId: string }>(
      'POST',
      `/orders/${created.body.id}/notes`,
      { token: tenant.accessToken, body: { body: 'Cliente autoriza los trabajos.' } },
    );
    expect(note.status).toBe(201);
    expect(note.body).toMatchObject({
      body: 'Cliente autoriza los trabajos.',
      createdByUserId: tenant.user.id,
    });

    for (const status of [
      'completed',
      'in_progress',
      'cancelled',
      'in_progress',
      'completed',
    ] as const) {
      const changed = await request<OrderResponse>('POST', `/orders/${created.body.id}/status`, {
        token: tenant.accessToken,
        body: { status },
      });
      expect(changed.status).toBe(200);
      expect(changed.body.status).toBe(status);
    }

    const completed = await request<OrderResponse>('GET', `/orders/${created.body.id}`, {
      token: tenant.accessToken,
    });
    expect(completed.status).toBe(200);
    expect(completed.body.notes).toEqual([
      expect.objectContaining({ body: 'Cliente autoriza los trabajos.' }),
    ]);
    expect(completed.body.statusHistory.map(({ newStatus }) => newStatus)).toEqual([
      'in_progress',
      'completed',
      'in_progress',
      'cancelled',
      'in_progress',
      'completed',
    ]);
    expect(
      (
        await request<unknown>('PATCH', `/orders/${created.body.id}`, {
          token: tenant.accessToken,
          body: { items: [{ description: 'Cambio tardío', quantity: 1 }] },
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await request<unknown>('POST', `/orders/${created.body.id}/status`, {
          token: tenant.accessToken,
          body: { status: 'open' },
        })
      ).status,
    ).toBe(400);

    const second = await request<OrderResponse>('POST', '/orders', {
      token: tenant.accessToken,
      body: {
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        items: [{ description: 'Segunda visita', quantity: 1, unitPrice: 0 }],
      },
    });
    expect(second.status).toBe(201);
    expect(second.body).toMatchObject({ folio: '2', externalFolio: null, mileageKm: null });
    const setMileage = (mileageKm: unknown) =>
      request('PATCH', '/orders/' + second.body.id, {
        token: tenant.accessToken,
        body: { mileageKm },
      });
    for (const reading of [-1, 1.5, 2147483648])
      expect((await setMileage(reading)).status).toBe(400);
    for (const reading of [0, 82500, null]) {
      const result = await setMileage(reading);
      expect(result.status).toBe(200);
      expect(result.body).toMatchObject({
        mileageKm: reading,
        folio: '2',
        status: 'in_progress',
        isPaid: false,
      });
    }

    const listedBySystemFolio = await request<{
      totalItems: number;
      items: OrderResponse[];
    }>('GET', '/orders?search=2&status=in_progress', { token: tenant.accessToken });
    expect(listedBySystemFolio.status).toBe(400);

    const duplicatedExternalFolio = await request<OrderResponse>(
      'PATCH',
      `/orders/${second.body.id}`,
      {
        token: tenant.accessToken,
        body: { externalFolio: 'EXCEL 2026-085' },
      },
    );
    expect(duplicatedExternalFolio.status).toBe(200);
    expect(duplicatedExternalFolio.body.externalFolio).toBe('EXCEL 2026-085');

    const repeatedInTenant = await request<{ totalItems: number; items: OrderResponse[] }>(
      'GET',
      '/orders?search=EXCEL%202026-085',
      { token: tenant.accessToken },
    );
    expect(repeatedInTenant.status).toBe(200);
    expect(repeatedInTenant.body.totalItems).toBe(2);
    expect(repeatedInTenant.body.items.map(({ id }) => id)).toEqual(
      expect.arrayContaining([created.body.id, second.body.id]),
    );

    const isolated = await provisionAndLogin(
      'Order Folio Isolated Integration',
      'order.folio.isolated@test.local',
    );
    const isolatedCustomer = await request<ClientResponse>('POST', '/clients', {
      token: isolated.accessToken,
      body: { type: 'person', displayName: 'Cliente de compañía aislada' },
    });
    const isolatedVehicle = await request<VehicleResponse>(
      'POST',
      `/clients/${isolatedCustomer.body.id}/vehicles`,
      {
        token: isolated.accessToken,
        body: {
          brandId: brand.body.id,
          modelId: model.body.id,
          year: 2024,
          color: 'Gris',
        },
      },
    );
    const isolatedOrder = await request<OrderResponse>('POST', '/orders', {
      token: isolated.accessToken,
      body: {
        externalFolio: 'EXCEL 2026-085',
        customerId: isolatedCustomer.body.id,
        vehicleId: isolatedVehicle.body.id,
        items: [{ description: 'Servicio aislado', quantity: 1, unitPrice: 500 }],
      },
    });
    expect(isolatedOrder.status).toBe(201);
    expect(isolatedOrder.body.externalFolio).toBe('EXCEL 2026-085');

    const isolatedSearch = await request<{ totalItems: number; items: OrderResponse[] }>(
      'GET',
      '/orders?search=EXCEL%202026-085',
      { token: isolated.accessToken },
    );
    expect(isolatedSearch.status).toBe(200);
    expect(isolatedSearch.body).toMatchObject({
      totalItems: 1,
      items: [expect.objectContaining({ id: isolatedOrder.body.id })],
    });
    const originalTenantSearch = await request<{
      totalItems: number;
      items: OrderResponse[];
    }>('GET', '/orders?search=EXCEL%202026-085', { token: tenant.accessToken });
    expect(originalTenantSearch.body.totalItems).toBe(2);
    expect(originalTenantSearch.body.items.map(({ id }) => id)).not.toContain(
      isolatedOrder.body.id,
    );

    const removedExternalFolio = await request<OrderResponse>(
      'PATCH',
      `/orders/${second.body.id}`,
      {
        token: tenant.accessToken,
        body: { externalFolio: '   ' },
      },
    );
    expect(removedExternalFolio.status).toBe(200);
    expect(removedExternalFolio.body.externalFolio).toBeNull();

    const afterRemoval = await request<{ totalItems: number; items: OrderResponse[] }>(
      'GET',
      '/orders?search=EXCEL%202026-085',
      { token: tenant.accessToken },
    );
    expect(afterRemoval.body.totalItems).toBe(1);
    expect(afterRemoval.body.items[0]?.id).toBe(created.body.id);

    const missingBillablePrice = await request<unknown>('POST', '/orders', {
      token: tenant.accessToken,
      body: {
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        items: [
          {
            kind: 'product',
            description: 'Producto cobrable sin precio',
            quantity: 1,
            affectsOrderTotal: true,
          },
        ],
      },
    });
    expect(missingBillablePrice.status).toBe(422);

    const billingModes = await request<OrderResponse>('POST', '/orders', {
      token: tenant.accessToken,
      body: {
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        items: [
          {
            kind: 'service',
            description: 'Afinación mayor',
            quantity: 1,
            unitPrice: 2100,
            unitCost: 0,
          },
          {
            kind: 'service',
            description: 'Diagnóstico electrónico',
            quantity: 1,
            unitPrice: 400,
            unitCost: 50,
          },
          { kind: 'product', description: 'Aceite incluido', quantity: 5, unitCost: 100 },
          {
            kind: 'product',
            description: 'Aditivo vendido',
            quantity: 1,
            unitPrice: 300,
            unitCost: 200,
            affectsOrderTotal: true,
          },
        ],
      },
    });
    expect(billingModes.status).toBe(201);
    expect(billingModes.body).toMatchObject({
      subtotal: '2800.00',
      total: '2800.00',
      totalCost: '750.00',
      grossProfit: '2050.00',
      hasUnpricedItems: false,
      hasUnknownCosts: false,
      isFinanciallyComplete: true,
    });
    expect(billingModes.body.items).toEqual([
      expect.objectContaining({
        kind: 'service',
        affectsOrderTotal: true,
        unitPrice: '2100.00',
        unitCost: '0.00',
        costAmount: '0.00',
        amount: '2100.00',
      }),
      expect.objectContaining({
        kind: 'service',
        affectsOrderTotal: true,
        unitPrice: '400.00',
        unitCost: '50.00',
        costAmount: '50.00',
        amount: '400.00',
      }),
      expect.objectContaining({
        kind: 'product',
        affectsOrderTotal: false,
        unitPrice: null,
        amount: '0.00',
      }),
      expect.objectContaining({
        kind: 'product',
        affectsOrderTotal: true,
        unitPrice: '300.00',
        amount: '300.00',
      }),
    ]);

    const listed = await request<{ totalItems: number; items: OrderResponse[] }>(
      'GET',
      '/orders?search=ORD-123-A&status=completed',
      { token: tenant.accessToken },
    );
    expect(listed.status).toBe(200);
    expect(listed.body.totalItems).toBe(1);
    expect(listed.body.items[0]?.id).toBe(created.body.id);

    const listedByExternalFolio = await request<{
      totalItems: number;
      items: OrderResponse[];
    }>('GET', '/orders?search=EXCEL%202026-085', { token: tenant.accessToken });
    expect(listedByExternalFolio.status).toBe(200);
    expect(listedByExternalFolio.body.totalItems).toBe(1);
    expect(listedByExternalFolio.body.items[0]).toMatchObject({
      id: created.body.id,
      folio: '1',
      externalFolio: 'EXCEL 2026-085',
    });

    const schema = quoteIdentifier(tenant.company.schemaName);
    const stored = await control.query<
      Array<{ tax: string; linked_catalog_items: string; history_count: string }>
    >(
      `SELECT service_order.tax,
              COUNT(item.product_service_id)::text AS linked_catalog_items,
              (SELECT COUNT(*)::text FROM ${schema}.order_status_history history
               WHERE history.order_id = service_order.id) AS history_count
       FROM ${schema}.orders service_order
       JOIN ${schema}.order_items item ON item.order_id = service_order.id
       WHERE service_order.id = $1 GROUP BY service_order.id`,
      [created.body.id],
    );
    expect(stored[0]).toEqual({ tax: '0.00', linked_catalog_items: '0', history_count: '6' });

    const legacyOrders = await control.query<Array<{ id: string }>>(
      `INSERT INTO ${schema}.orders(
         customer_id, vehicle_id, status, created_by_user_id, updated_by_user_id
       ) VALUES ($1, $2, 'in_progress', $3, $3) RETURNING id`,
      [customer.body.id, vehicle.body.id, tenant.user.id],
    );
    const legacyItems = await control.query<Array<{ id: string }>>(
      `INSERT INTO ${schema}.order_items(
         order_id, kind, description, quantity, unit_price, total,
         unit_name, unit_symbol, unit_cost, cost_total, tracks_inventory, position
       ) VALUES ($1, 'service', 'Concepto histórico sin precio', 1, NULL, NULL,
                 'Servicio', 'serv', NULL, NULL, false, 1) RETURNING id`,
      [legacyOrders[0]!.id],
    );
    const legacyUpdated = await request<OrderResponse>('PATCH', `/orders/${legacyOrders[0]!.id}`, {
      token: tenant.accessToken,
      body: {
        items: [
          {
            itemId: legacyItems[0]!.id,
            kind: 'service',
            description: 'Concepto histórico conservado',
            quantity: 1,
          },
        ],
      },
    });
    expect(legacyUpdated.status).toBe(200);
    expect(legacyUpdated.body.externalFolio).toBeNull();
    expect(legacyUpdated.body.items[0]).toMatchObject({
      description: 'Concepto histórico conservado',
      unitPrice: null,
      unitCost: null,
    });

    const manualCosts = await request<OrderResponse>('POST', '/orders', {
      token: tenant.accessToken,
      body: {
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        items: [
          {
            kind: 'service',
            description: 'Servicio externo',
            quantity: 1,
            unitPrice: 300,
            unitCost: 25,
          },
          {
            kind: 'product',
            description: 'Producto libre sin inventario',
            quantity: 1,
            unitPrice: 150,
            unitCost: 75,
            affectsOrderTotal: true,
          },
        ],
      },
    });
    expect(manualCosts.status).toBe(201);
    expect(manualCosts.body).toMatchObject({
      total: '450.00',
      totalCost: '100.00',
      grossProfit: '350.00',
      hasUnknownCosts: false,
      isFinanciallyComplete: true,
    });
    const completedManualCosts = await request<OrderResponse>(
      'POST',
      `/orders/${manualCosts.body.id}/status`,
      { token: tenant.accessToken, body: { status: 'completed' } },
    );
    expect(completedManualCosts.body).toMatchObject({
      totalCost: '100.00',
      grossProfit: '350.00',
      inventoryAppliedAt: null,
    });
    const manualMovements = await control.query<Array<{ count: string }>>(
      `SELECT count(*)::text FROM ${schema}.inventory_movements WHERE order_id = $1`,
      [manualCosts.body.id],
    );
    expect(manualMovements[0]?.count).toBe('0');
  });

  it('integra catálogo, instantáneas, utilidad y devoluciones de inventario con órdenes', async () => {
    const tenant = await provisionAndLogin(
      'Order Catalog Integration',
      'order.catalog.admin@test.local',
    );
    await request<unknown>('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: { planCode: 'control', status: 'active', reason: 'Órdenes con inventario' },
    });
    const units = await request<MeasurementUnitResponse[]>('GET', '/catalogs/units', {
      token: tenant.accessToken,
    });
    const piece = units.body.find(({ name }) => name === 'Pieza')!;
    const product = await request<ConceptResponse>('POST', '/catalogs/concepts', {
      token: tenant.accessToken,
      body: {
        kind: 'product',
        sku: 'ORD-INV-001',
        name: 'Filtro histórico',
        unitId: piece.id,
        cost: 80,
        price: 140,
        tracksInventory: true,
      },
    });
    await request<InventoryMovementResponse>('POST', '/inventory/movements', {
      token: tenant.accessToken,
      body: {
        productId: product.body.id,
        type: 'entry',
        quantity: 1,
        unitCost: 80,
        reason: 'Primer lote para órdenes',
      },
    });
    await request<InventoryMovementResponse>('POST', '/inventory/movements', {
      token: tenant.accessToken,
      body: {
        productId: product.body.id,
        type: 'entry',
        quantity: 9,
        unitCost: 100,
        reason: 'Segundo lote para órdenes',
      },
    });

    const customer = await request<ClientResponse>('POST', '/clients', {
      token: tenant.accessToken,
      body: { type: 'person', displayName: 'Cliente catálogo en orden' },
    });
    const brand = await request<VehicleBrandResponse>('POST', '/catalogs/vehicle-brands', {
      token: tenant.accessToken,
      body: { name: 'Marca Order Catalog Integration' },
    });
    const model = await request<VehicleModelResponse>('POST', '/catalogs/vehicle-models', {
      token: tenant.accessToken,
      body: { brandId: brand.body.id, name: 'Modelo Order Catalog Integration' },
    });
    const vehicle = await request<VehicleResponse>(
      'POST',
      `/clients/${customer.body.id}/vehicles`,
      {
        token: tenant.accessToken,
        body: {
          brandId: brand.body.id,
          modelId: model.body.id,
          year: 2025,
          color: 'Negro',
        },
      },
    );

    const created = await request<OrderResponse>('POST', '/orders', {
      token: tenant.accessToken,
      body: {
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        items: [
          { productServiceId: product.body.id, quantity: 2, affectsOrderTotal: true },
          {
            description: 'Instalación libre',
            quantity: 1,
            unitPrice: 300,
            unitCost: 100,
          },
        ],
      },
    });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      total: '580.00',
      totalCost: '300.00',
      grossProfit: '280.00',
      inventoryAppliedAt: null,
    });
    expect(created.body.items[0]).toMatchObject({
      productServiceId: product.body.id,
      description: 'Filtro histórico',
      unitName: 'Pieza',
      unitSymbol: 'pza',
      unitPrice: '140.00',
      unitCost: '100.00',
      tracksInventory: true,
    });

    await request<ConceptResponse>('PATCH', `/catalogs/concepts/${product.body.id}`, {
      token: tenant.accessToken,
      body: { cost: 95, price: 175 },
    });
    const unchanged = await request<OrderResponse>('GET', `/orders/${created.body.id}`, {
      token: tenant.accessToken,
    });
    expect(unchanged.body.items[0]).toMatchObject({
      unitPrice: '140.00',
      unitCost: '100.00',
    });

    const switchInventoryPlan = async (planCode: SubscriptionPlanCode) => {
      const result = await request('PATCH', '/subscriptions/companies/' + tenant.company.id, {
        token: platformToken,
        body: { planCode, status: 'active' },
      });
      expect(result.status).toBe(200);
    };
    const orderPath = '/orders/' + created.body.id;
    const changeStatus = (status: string) =>
      request('POST', orderPath + '/status', { token: tenant.accessToken, body: { status } });
    const orderSnapshot = () => {
      const s = quoteIdentifier(tenant.company.schemaName);
      return control.query<unknown[]>(
        `SELECT to_jsonb(o) AS original,
          (SELECT jsonb_agg(i ORDER BY i.id) FROM ${s}.order_items i WHERE i.order_id=o.id) AS items,
          (SELECT jsonb_agg(m ORDER BY m.id) FROM ${s}.inventory_movements m) AS movements,
          (SELECT jsonb_agg(l ORDER BY l.id) FROM ${s}.inventory_lots l) AS lots,
          (SELECT stock FROM ${s}.products_services WHERE id=$2) AS stock
         FROM ${s}.orders o WHERE o.id=$1`,
        [created.body.id, product.body.id],
      );
    };
    const beforeClosing = await orderSnapshot();
    await switchInventoryPlan('essential');
    expect((await changeStatus('completed')).status).toBe(403);
    expect(await orderSnapshot()).toEqual(beforeClosing);
    await switchInventoryPlan('control');
    const completed = await request<OrderResponse>('POST', `/orders/${created.body.id}/status`, {
      token: tenant.accessToken,
      body: { status: 'completed' },
    });
    expect(completed.status).toBe(200);
    expect(completed.body.inventoryAppliedAt).toBeTruthy();
    expect(completed.body).toMatchObject({
      totalCost: '280.00',
      grossProfit: '300.00',
    });
    expect(completed.body.items[0]).toMatchObject({
      unitCost: '90.00',
      costAmount: '180.00',
    });
    expect(completed.body.items[0]?.costLayers).toEqual([
      expect.objectContaining({ quantity: '1.000', unitCost: '80.00', costAmount: '80.00' }),
      expect.objectContaining({ quantity: '1.000', unitCost: '100.00', costAmount: '100.00' }),
    ]);
    const afterClosing = await orderSnapshot();
    await switchInventoryPlan('essential');
    const limited = await request<OrderResponse>('GET', orderPath, { token: tenant.accessToken });
    expect(limited.body.inventoryAppliedAt).toBeNull();
    expect(limited.body.items[0]).toMatchObject({ tracksInventory: false, costLayers: [] });
    expect((await changeStatus('in_progress')).status).toBe(403);
    await switchInventoryPlan('history');
    expect((await changeStatus('cancelled')).status).toBe(403);
    const visit = await request('GET', '/service-history/' + created.body.id, {
      token: tenant.accessToken,
    });
    expect(visit.body).toMatchObject({ mode: 'monetary', paymentStatus: null });
    expect(JSON.stringify(visit.body)).not.toMatch(
      /inventory|costLayers|unitCost|unitPrice|grossProfit|lotId|tracksInventory|productServiceId/i,
    );
    expect(await orderSnapshot()).toEqual(afterClosing);
    await switchInventoryPlan('control');
    const restoredInventory = await request<OrderResponse>('GET', orderPath, {
      token: tenant.accessToken,
    });
    expect(restoredInventory.body.items).toEqual(completed.body.items);
    expect(restoredInventory.body.inventoryAppliedAt).toEqual(completed.body.inventoryAppliedAt);
    expect(
      (
        await request<InventoryProductResponse>('GET', `/inventory/products/${product.body.id}`, {
          token: tenant.accessToken,
        })
      ).body.stock,
    ).toBe('8.000');

    const reopened = await request<OrderResponse>('POST', `/orders/${created.body.id}/status`, {
      token: tenant.accessToken,
      body: { status: 'in_progress' },
    });
    expect(reopened.body.inventoryAppliedAt).toBeNull();
    expect(
      (
        await request<InventoryProductResponse>('GET', `/inventory/products/${product.body.id}`, {
          token: tenant.accessToken,
        })
      ).body.stock,
    ).toBe('10.000');

    const edited = await request<OrderResponse>('PATCH', `/orders/${created.body.id}`, {
      token: tenant.accessToken,
      body: {
        items: [
          {
            itemId: reopened.body.items[0]!.id,
            productServiceId: product.body.id,
            description: 'Este texto no debe sustituir la instantánea',
            quantity: 3,
          },
          {
            itemId: reopened.body.items[1]!.id,
            description: 'Instalación libre',
            quantity: 1,
            unitPrice: 300,
            unitCost: 100,
          },
        ],
      },
    });
    expect(edited.body).toMatchObject({
      total: '720.00',
      totalCost: '370.00',
      grossProfit: '350.00',
    });
    expect(edited.body.items[0]).toMatchObject({
      description: 'Filtro histórico',
      unitPrice: '140.00',
      unitCost: '90.00',
    });

    const completedAgain = await request<OrderResponse>(
      'POST',
      `/orders/${created.body.id}/status`,
      {
        token: tenant.accessToken,
        body: { status: 'completed' },
      },
    );
    expect(completedAgain.body).toMatchObject({
      totalCost: '380.00',
      grossProfit: '340.00',
    });
    expect(completedAgain.body.items[0]).toMatchObject({
      unitCost: '93.33',
      costAmount: '280.00',
    });
    expect(
      (
        await request<InventoryProductResponse>('GET', `/inventory/products/${product.body.id}`, {
          token: tenant.accessToken,
        })
      ).body.stock,
    ).toBe('7.000');
    const cancelled = await request<OrderResponse>('POST', `/orders/${created.body.id}/status`, {
      token: tenant.accessToken,
      body: { status: 'cancelled' },
    });
    expect(cancelled.body.inventoryAppliedAt).toBeNull();
    expect(
      (
        await request<InventoryProductResponse>('GET', `/inventory/products/${product.body.id}`, {
          token: tenant.accessToken,
        })
      ).body.stock,
    ).toBe('10.000');

    const duplicateCancellation = await request<unknown>(
      'POST',
      `/orders/${created.body.id}/status`,
      { token: tenant.accessToken, body: { status: 'cancelled' } },
    );
    expect(duplicateCancellation.status).toBe(400);
    const restoredLots = await request<InventoryLotResponse[]>(
      'GET',
      `/inventory/products/${product.body.id}/lots`,
      { token: tenant.accessToken },
    );
    expect(
      restoredLots.body.map(({ receivedQuantity, remainingQuantity, unitCost }) => ({
        receivedQuantity,
        remainingQuantity,
        unitCost,
      })),
    ).toEqual(
      expect.arrayContaining([
        { receivedQuantity: '1.000', remainingQuantity: '1.000', unitCost: '80.00' },
        { receivedQuantity: '9.000', remainingQuantity: '9.000', unitCost: '100.00' },
      ]),
    );

    const schema = quoteIdentifier(tenant.company.schemaName);
    const movements = await control.query<
      Array<{
        id: string;
        movement_type: string;
        quantity: string;
        order_id: string;
        reverses_movement_id: string | null;
      }>
    >(
      `SELECT id, movement_type, quantity::text, order_id, reverses_movement_id
       FROM ${schema}.inventory_movements
       WHERE order_id = $1 ORDER BY created_at, id`,
      [created.body.id],
    );
    expect(movements).toHaveLength(4);
    expect(movements.map(({ movement_type, quantity }) => ({ movement_type, quantity }))).toEqual([
      { movement_type: 'exit', quantity: '-2.000' },
      { movement_type: 'entry', quantity: '2.000' },
      { movement_type: 'exit', quantity: '-3.000' },
      { movement_type: 'entry', quantity: '3.000' },
    ]);
    const exits = movements.filter(({ movement_type }) => movement_type === 'exit');
    const returns = movements.filter(({ movement_type }) => movement_type === 'entry');
    expect(returns.map(({ reverses_movement_id }) => reverses_movement_id)).toEqual(
      expect.arrayContaining(exits.map(({ id }) => id)),
    );
    const fifoAllocations = await control.query<
      Array<{ movement_id: string; lot_count: string; actual_cost: string }>
    >(
      `SELECT allocation.movement_id, count(*)::text AS lot_count,
              round(sum(allocation.quantity * allocation.unit_cost), 2)::text AS actual_cost
       FROM ${schema}.inventory_lot_allocations allocation
       JOIN ${schema}.inventory_movements movement ON movement.id = allocation.movement_id
       WHERE movement.order_id = $1 AND movement.movement_type = 'exit'
       GROUP BY allocation.movement_id ORDER BY min(movement.created_at)`,
      [created.body.id],
    );
    expect(
      fifoAllocations.map(({ lot_count, actual_cost }) => ({ lot_count, actual_cost })),
    ).toEqual([
      { lot_count: '2', actual_cost: '180.00' },
      { lot_count: '2', actual_cost: '280.00' },
    ]);

    const inputOrder = await request<OrderResponse>('POST', '/orders', {
      token: tenant.accessToken,
      body: {
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        items: [
          { productServiceId: product.body.id, quantity: 2 },
          {
            kind: 'service',
            description: 'Afinación con insumos incluidos',
            quantity: 1,
            unitPrice: 300,
            unitCost: 0,
          },
        ],
      },
    });
    expect(inputOrder.status).toBe(201);
    expect(inputOrder.body).toMatchObject({
      total: '300.00',
      totalCost: '190.00',
      grossProfit: '110.00',
    });
    expect(inputOrder.body.items[0]).toMatchObject({
      kind: 'product',
      affectsOrderTotal: false,
      unitPrice: null,
      amount: '0.00',
      unitCost: '95.00',
      costAmount: '190.00',
      tracksInventory: true,
    });

    const completedInput = await request<OrderResponse>(
      'POST',
      `/orders/${inputOrder.body.id}/status`,
      { token: tenant.accessToken, body: { status: 'completed' } },
    );
    expect(completedInput.status).toBe(200);
    expect(completedInput.body).toMatchObject({
      total: '300.00',
      totalCost: '180.00',
      grossProfit: '120.00',
    });
    expect(completedInput.body.items[0]).toMatchObject({
      affectsOrderTotal: false,
      unitPrice: null,
      unitCost: '90.00',
      costAmount: '180.00',
    });
    expect(completedInput.body.items[0]?.costLayers).toEqual([
      expect.objectContaining({ quantity: '1.000', unitCost: '80.00', costAmount: '80.00' }),
      expect.objectContaining({ quantity: '1.000', unitCost: '100.00', costAmount: '100.00' }),
    ]);
    expect(
      (
        await request<InventoryProductResponse>('GET', `/inventory/products/${product.body.id}`, {
          token: tenant.accessToken,
        })
      ).body.stock,
    ).toBe('8.000');

    const reopenedInput = await request<OrderResponse>(
      'POST',
      `/orders/${inputOrder.body.id}/status`,
      { token: tenant.accessToken, body: { status: 'in_progress' } },
    );
    expect(reopenedInput.status).toBe(200);
    expect(reopenedInput.body.inventoryAppliedAt).toBeNull();
    expect(
      (
        await request<InventoryProductResponse>('GET', `/inventory/products/${product.body.id}`, {
          token: tenant.accessToken,
        })
      ).body.stock,
    ).toBe('10.000');
    expect(
      (
        await request<unknown>('POST', `/orders/${inputOrder.body.id}/status`, {
          token: tenant.accessToken,
          body: { status: 'in_progress' },
        })
      ).status,
    ).toBe(400);

    const completedInputAgain = await request<OrderResponse>(
      'POST',
      `/orders/${inputOrder.body.id}/status`,
      { token: tenant.accessToken, body: { status: 'completed' } },
    );
    expect(completedInputAgain.status).toBe(200);
    expect(completedInputAgain.body).toMatchObject({
      totalCost: '180.00',
      grossProfit: '120.00',
    });
    const cancelledInput = await request<OrderResponse>(
      'POST',
      `/orders/${inputOrder.body.id}/status`,
      { token: tenant.accessToken, body: { status: 'cancelled' } },
    );
    expect(cancelledInput.status).toBe(200);
    expect(cancelledInput.body.inventoryAppliedAt).toBeNull();
    expect(
      (
        await request<InventoryProductResponse>('GET', `/inventory/products/${product.body.id}`, {
          token: tenant.accessToken,
        })
      ).body.stock,
    ).toBe('10.000');
    expect(
      (
        await request<unknown>('POST', `/orders/${inputOrder.body.id}/status`, {
          token: tenant.accessToken,
          body: { status: 'cancelled' },
        })
      ).status,
    ).toBe(400);

    const inputMovements = await control.query<
      Array<{
        id: string;
        movement_type: string;
        quantity: string;
        reverses_movement_id: string | null;
      }>
    >(
      `SELECT id, movement_type, quantity::text, reverses_movement_id
       FROM ${schema}.inventory_movements
       WHERE order_id = $1 ORDER BY created_at, id`,
      [inputOrder.body.id],
    );
    expect(
      inputMovements.map(({ movement_type, quantity }) => ({ movement_type, quantity })),
    ).toEqual([
      { movement_type: 'exit', quantity: '-2.000' },
      { movement_type: 'entry', quantity: '2.000' },
      { movement_type: 'exit', quantity: '-2.000' },
      { movement_type: 'entry', quantity: '2.000' },
    ]);
    const inputExits = inputMovements.filter(({ movement_type }) => movement_type === 'exit');
    const inputReturns = inputMovements.filter(({ movement_type }) => movement_type === 'entry');
    expect(inputReturns.map(({ reverses_movement_id }) => reverses_movement_id)).toEqual(
      inputExits.map(({ id }) => id),
    );

    const orderWithoutStock = await request<OrderResponse>('POST', '/orders', {
      token: tenant.accessToken,
      body: {
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        items: [{ productServiceId: product.body.id, quantity: 11 }],
      },
    });
    const rejectedCompletion = await request<unknown>(
      'POST',
      `/orders/${orderWithoutStock.body.id}/status`,
      { token: tenant.accessToken, body: { status: 'completed' } },
    );
    expect(rejectedCompletion.status).toBe(422);
    const unchangedOrder = await request<OrderResponse>(
      'GET',
      `/orders/${orderWithoutStock.body.id}`,
      { token: tenant.accessToken },
    );
    expect(unchangedOrder.body.status).toBe('in_progress');
    expect(
      (
        await request<InventoryProductResponse>('GET', `/inventory/products/${product.body.id}`, {
          token: tenant.accessToken,
        })
      ).body.stock,
    ).toBe('10.000');
  });

  it('consulta y edita la información del taller en Historial con aislamiento y cambios parciales', async () => {
    const tenant = await provisionAndLogin('Perfil Historial', 'perfil_historial@test.local', 'history');
    const other = await provisionAndLogin('Perfil Esencial', 'perfil_esencial@test.local', 'essential');
    const path = '/company/information';
    const token = tenant.accessToken;
    const initial = {
      displayName: null,
      workshopDisplayName: tenant.company.name,
      contactAddress: null,
      contactPhone: null,
      contactEmail: null,
      logoSize: 'medium',
    };
    const response = await request('GET', path, { token });
    expect(response.status).toBe(200);
    expect(response.body).toEqual(initial);

    const submitted = {
      displayName: ' Servicio del Pacífico ',
      contactAddress: ' Calle Ejemplo 30\nMazatlán, Sinaloa ',
      contactPhone: ' +52 (669) 555-0100 ',
      contactEmail: ' taller@example.com ',
      logoSize: 'large',
    };
    const updated = {
      displayName: 'Servicio del Pacífico',
      workshopDisplayName: 'Servicio del Pacífico',
      contactAddress: 'Calle Ejemplo 30\nMazatlán, Sinaloa',
      contactPhone: '+52 (669) 555-0100',
      contactEmail: 'taller@example.com',
      logoSize: 'large',
    };
    const saved = await request('PATCH', path, { token, body: submitted });
    expect(saved.status).toBe(200);
    expect(saved.body).toEqual(updated);
    expect((await request('PATCH', path, { token, body: {} })).body).toEqual(updated);

    const targeted = `${path}?companyId=${tenant.company.id}`;
    expect((await request('GET', targeted, { token: other.accessToken })).body).toEqual({
      ...initial,
      workshopDisplayName: other.company.name,
    });
    expect((await request('PATCH', targeted, {
      token: other.accessToken,
      body: { contactPhone: '669 555 0101' },
    })).body).toMatchObject({ workshopDisplayName: other.company.name, contactPhone: '669 555 0101' });

    for (const body of [
      { displayName: 'a'.repeat(151) },
      { displayName: 123 },
      { contactAddress: 'a'.repeat(301) },
      { contactAddress: 'Calle\u0000 Ejemplo' },
      { contactPhone: '---' },
      { contactPhone: '123456' },
      { contactPhone: '1234567890123456' },
      { contactPhone: '9'.padEnd(40, '-').concat('5550100') },
      { contactEmail: 'no-es-un-correo' },
      { contactEmail: `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(60)}.com` },
      { companyId: other.company.id },
      { name: 'Otro nombre de registro' },
      { loginCode: 'otro_codigo' },
      { logoPublicId: 'otro-logo' },
      { logoSize: 'extra' },
      { logoSize: null },
    ]) {
      expect((await request('PATCH', path, { token, body })).status).toBe(400);
    }
    expect((await request('GET', path, { token })).body).toEqual(updated);

    const cleared = await request('PATCH', path, {
      token,
      body: { displayName: '  ', contactAddress: null, contactEmail: '' },
    });
    expect(cleared.status).toBe(200);
    expect(cleared.body).toEqual({ ...initial, contactPhone: updated.contactPhone, logoSize: 'large' });
    expect((await request('GET', path, { token })).body).toEqual(cleared.body);
  });

  it('restringe la información del taller a administradores con suscripción activa', async () => {
    const tenant = await provisionAndLogin('Acceso Perfil', 'acceso_perfil@test.local', 'essential');
    const viewer = await createViewer(tenant.company.id, ['clients.edit'], 'visor_perfil');
    const admin = await request<{ user: UserResponse }>('POST', `/companies/${tenant.company.id}/users`, {
      token: platformToken,
      body: {
        fullName: 'Administrador del taller',
        username: 'admin_perfil',
        phone: '+526671119902',
        password: USER_PASSWORD,
        role: 'admin',
        permissionCodes: ['clients.view'],
      },
    });
    expect(admin.status).toBe(201);
    const temporary = await login(admin.body.user.loginName, USER_PASSWORD);
    expect((await request('PATCH', '/users/me/password', {
      token: temporary.body.accessToken,
      body: { currentPassword: USER_PASSWORD, newPassword: PERMANENT_PASSWORD },
    })).status).toBe(204);
    const { body: { accessToken: token } } = await login(admin.body.user.loginName, PERMANENT_PASSWORD);
    const path = '/company/information';
    const body = { displayName: 'Perfil autorizado' };

    for (const unauthorized of [viewer, platformToken]) {
      expect((await request('GET', path, { token: unauthorized })).status).toBe(403);
      expect((await request('PATCH', path, { token: unauthorized, body })).status).toBe(403);
    }
    expect((await request('GET', path)).status).toBe(401);
    expect((await request('PATCH', path, { body })).status).toBe(401);
    expect((await request('GET', path, { token })).status).toBe(200);
    expect((await request('PATCH', path, { token, body })).status).toBe(200);

    const suspended = await request('PATCH', `/subscriptions/companies/${tenant.company.id}`, {
      token: platformToken,
      body: { planCode: 'essential', status: 'suspended' },
    });
    expect(suspended.status).toBe(200);
    expect((await request('GET', path, { token })).status).toBe(401);
    expect((await request('PATCH', path, { token, body })).status).toBe(401);
  });

  it('administra logotipos en Historial con aislamiento, reemplazo atómico y reintentos', async () => {
    const first = await provisionAndLogin('Logo Historial', 'logo1@test.local', 'history');
    const other = await provisionAndLogin('Logo Esencial', 'logo2@test.local', 'essential');
    const viewer = await createViewer(first.company.id, ['vehicles.view'], 'visor_logo');
    const path = '/company/logo';
    const token = first.accessToken;
    const webp = Buffer.from(
      'UklGRjwAAABXRUJQVlA4IDAAAADQAQCdASoIAAQAAUAmJaACdLoB+AADsAD+8ut//NgVzXPv9//S4P0uD9Lg/9KQAAA=',
      'base64',
    );
    const upload = (accessToken: string, bytes = webp) => {
      const form = new FormData();
      form.append('logo', new Blob([new Uint8Array(bytes)], { type: 'image/webp' }), 'taller.webp');
      return fetch(baseUrl + path, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${accessToken}` },
        body: form,
      });
    };

    expect((await request('GET', path)).status).toBe(401);
    for (const unauthorized of [viewer, platformToken]) {
      expect((await request('GET', path, { token: unauthorized })).status).toBe(403);
      expect((await upload(unauthorized)).status).toBe(403);
      expect((await request('DELETE', path, { token: unauthorized })).status).toBe(403);
    }
    expect((await request('GET', path, { token })).status).toBe(404);
    expect((await upload(token)).status).toBe(204);
    const original = await requestBinary(path, token);
    expect(original.contentType).toBe('image/png');
    expect(original.body.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(
      (await request('GET', path + '?companyId=' + first.company.id, { token: other.accessToken }))
        .status,
    ).toBe(404);
    expect((await request('DELETE', path, { token: other.accessToken })).status).toBe(204);

    expect((await upload(token, Buffer.alloc(2 * 1024 * 1024 + 1))).status).toBe(413);
    expect((await upload(token, Buffer.from('contenido inválido'))).status).toBe(415);
    expect(logoStorage.upload).toHaveBeenCalledTimes(1);
    const oldId = logoStorage.upload.mock.calls[0]![0];
    expect(oldId).toContain('/' + first.company.id + '/');
    // Cloudinary can accept the image and still time out before replying.
    logoStorage.upload.mockImplementationOnce((id, png) => {
      logoFiles.set(id, png);
      return Promise.reject(new BadGatewayException());
    });
    expect((await upload(token)).status).toBe(502);
    expect((await requestBinary(path, token)).body).toEqual(original.body);
    expect(logoStorage.read).toHaveBeenLastCalledWith(oldId);
    expect(logoStorage.remove).not.toHaveBeenCalled();

    logoStorage.remove.mockRejectedValueOnce(new Error('Cloudinary offline'));
    expect((await upload(token)).status).toBe(204);
    const newId = logoStorage.upload.mock.calls[2]![0];
    expect(newId).not.toBe(oldId);
    expect(logoFiles.has(oldId)).toBe(true);
    await control.query('UPDATE public.company_logo_cleanup SET available_at = now()');
    await app.get(LogoCleanupService).retryPending();
    expect(logoFiles.has(oldId)).toBe(false);
    expect(logoFiles.has(newId)).toBe(true);

    const concurrent = await Promise.all([upload(token), upload(token)]);
    expect(concurrent.map((result) => result.status)).toEqual([204, 204]);
    expect(logoFiles.size).toBe(1);
    expect((await requestBinary(path, token)).status).toBe(200);
    expect((await request('DELETE', path, { token })).status).toBe(204);
    expect((await request('DELETE', path, { token })).status).toBe(204);
    expect((await request('GET', path, { token })).status).toBe(404);
    expect(logoFiles.size).toBe(0);
  });

  it('previsualiza el encabezado PDF del taller con un borrador y un logo temporal sin guardar cambios', async () => {
    const tenant = await provisionAndLogin('Taller Vista Previa', 'vista_pdf@test.local', 'history');
    const other = await provisionAndLogin('Otro Taller Vista', 'otra_vista_pdf@test.local', 'essential');
    const viewer = await createViewer(tenant.company.id, ['orders.view'], 'visor_vista_pdf');
    const token = tenant.accessToken;
    const path = '/company/information/preview';
    const existing = {
      displayName: 'Perfil Guardado Vista',
      contactAddress: 'Calle Guardada 10',
      contactPhone: '+52 669 555 0102',
      contactEmail: 'guardado@example.com',
    };
    const saved = await request('PATCH', '/company/information', { token, body: existing });
    expect(saved.status).toBe(200);
    const webp = Buffer.from(
      'UklGRjwAAABXRUJQVlA4IDAAAADQAQCdASoIAAQAAUAmJaACdLoB+AADsAD+8ut//NgVzXPv9//S4P0uD9Lg/9KQAAA=',
      'base64',
    );
    const appendLogo = (form: FormData, image: Buffer) => {
      form.append('logo', new Blob([new Uint8Array(image)], { type: 'image/webp' }), 'logo.webp');
    };
    const preview = (accessToken?: string, fields: Record<string, string> = {}, image?: Buffer, query = '') => {
      const form = new FormData();
      for (const [key, value] of Object.entries(fields)) form.set(key, value);
      if (image) appendLogo(form, image);
      return fetch(baseUrl + path + query, {
        method: 'POST',
        ...(accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : {}),
        body: form,
      });
    };

    expect((await preview()).status).toBe(401);
    for (const unauthorized of [viewer, platformToken]) expect((await preview(unauthorized)).status).toBe(403);
    expect((await preview(token, { companyId: other.company.id })).status).toBe(400);
    expect((await preview(token, { contactEmail: 'incorrecto' })).status).toBe(400);
    expect((await preview(token, { logoSize: 'extra' })).status).toBe(400);
    expect((await preview(token, { displayName: 'a'.repeat(151) })).status).toBe(400);
    expect((await preview(token, {}, Buffer.from('archivo inválido'))).status).toBe(415);
    expect((await preview(token, {}, Buffer.alloc(2 * 1024 * 1024 + 1))).status).toBe(413);

    const noLogo = await preview(token);
    expect(noLogo.status).toBe(200);
    expect(noLogo.headers.get('content-type')).toBe('application/pdf');
    expect(noLogo.headers.get('content-disposition')).toBe('inline; filename="vista-previa-taller.pdf"');
    expect(noLogo.headers.get('cache-control')).toBe('private, no-store');
    const textOnly = Buffer.from(await noLogo.arrayBuffer());
    expect(textOnly.toString('latin1')).not.toContain('/Subtype /Image');
    expect(pdfText(textOnly)).toContain('Perfil Guardado Vista');
    expect(pdfText(textOnly)).toContain('Documento de muestra');

    const fromOther = await preview(other.accessToken, {}, undefined, `?companyId=${tenant.company.id}`);
    expect(fromOther.status).toBe(200);
    const otherText = pdfText(Buffer.from(await fromOther.arrayBuffer()));
    expect(otherText).toContain(other.company.name);
    expect(otherText).not.toContain(existing.displayName);
    expect(otherText).not.toContain(existing.contactEmail);

    const originalLogo = new FormData();
    appendLogo(originalLogo, webp);
    expect((await fetch(baseUrl + '/company/logo', {
      method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: originalLogo,
    })).status).toBe(204);
    const storedLogo = await requestBinary('/company/logo', token);
    expect(storedLogo.status).toBe(200);
    const withStored = await preview(token);
    expect(withStored.status).toBe(200);
    expect(Buffer.from(await withStored.arrayBuffer()).toString('latin1')).toContain('/Subtype /Image');

    const uploads = logoStorage.upload.mock.calls.length;
    const reads = logoStorage.read.mock.calls.length;
    const removals = logoStorage.remove.mock.calls.length;
    const replacementPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAABgAAAAMCAIAAAD3UuoiAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAHElEQVQokWNQqi6hCmIYNUhpNIyURtNRNc5AAAA+rzMwDIof8QAAAABJRU5ErkJggg==',
      'base64',
    );
    const draft = {
      displayName: '  Perfil Borrador Vista  ',
      contactAddress: '',
      contactPhone: existing.contactPhone,
      contactEmail: 'borrador@example.com',
      logoSize: 'large',
    };
    const temporary = await preview(token, draft, replacementPng);
    expect(temporary.status).toBe(200);
    const bytes = Buffer.from(await temporary.arrayBuffer());
    expect(bytes.toString('latin1')).toContain('/Subtype /Image');
    expect(bytes.toString('latin1')).toContain('/Width 24');
    const text = pdfText(bytes);
    for (const value of [draft.displayName.trim(), existing.contactPhone, draft.contactEmail]) {
      expect(text).toContain(value);
    }
    for (const value of [existing.displayName, existing.contactAddress, existing.contactEmail]) {
      expect(text).not.toContain(value);
    }
    expect(logoStorage.upload).toHaveBeenCalledTimes(uploads);
    expect(logoStorage.read).toHaveBeenCalledTimes(reads);
    expect(logoStorage.remove).toHaveBeenCalledTimes(removals);
    expect((await request('GET', '/company/information', { token })).body).toEqual(saved.body);
    expect((await requestBinary('/company/logo', token)).body).toEqual(storedLogo.body);

    logoStorage.read.mockRejectedValueOnce(new Error('Cloudinary offline'));
    const fallback = await preview(token, { displayName: '   ' });
    expect(fallback.status).toBe(200);
    const fallbackBytes = Buffer.from(await fallback.arrayBuffer());
    expect(fallbackBytes.toString('latin1')).not.toContain('/Subtype /Image');
    expect(pdfText(fallbackBytes)).toContain(tenant.company.name);
    expect(pdfText(fallbackBytes)).not.toContain(existing.displayName);
    expect((await request('DELETE', '/company/logo', { token })).status).toBe(204);
  });

  it('consulta datos PDF seguros de ambas modalidades con PostgreSQL y aislamiento por tenant', async () => {
    const tenant = await provisionAndLogin('PDF datos', 'pdfdatos@test.local', 'essential');
    const foreign = await provisionAndLogin('PDF ajeno', 'pdfajeno@test.local', 'history');
    const token = tenant.accessToken;
    const brand = await request<{ id: string }>('POST', '/catalogs/vehicle-brands', {
      token: platformToken,
      body: { name: 'Marca PDF' },
    });
    const model = await request<{ id: string }>('POST', '/catalogs/vehicle-models', {
      token: platformToken,
      body: { brandId: brand.body.id, name: 'Modelo PDF' },
    });
    const customer = await request<{ id: string }>('POST', '/clients', {
      token,
      body: { type: 'person', displayName: 'Cliente original PDF' },
    });
    const vehicle = await request<{ id: string }>('POST', `/clients/${customer.body.id}/vehicles`, {
      token,
      body: { brandId: brand.body.id, modelId: model.body.id, year: 2020, color: 'Azul' },
    });
    expect(vehicle.status).toBe(201);
    const created = await request<{ id: string }>('POST', '/orders', {
      token,
      body: {
        customerId: customer.body.id,
        vehicleId: vehicle.body.id,
        externalFolio: 'EXT-PDF',
        mileageKm: 0,
        items: [
          {
            kind: 'service',
            description: 'Trabajo público',
            quantity: 2,
            unitPrice: 150,
            unitCost: 99,
          },
          { kind: 'product', description: 'Pieza aportada', quantity: 1, affectsOrderTotal: false },
        ],
      },
    });
    expect(created.status).toBe(201);
    await request('POST', `/orders/${created.body.id}/notes`, {
      token,
      body: { body: 'Nota privada que nunca debe imprimirse' },
    });
    const policy = new OrderPdfPolicyService(
      app.get(PermissionsService),
      app.get(SubscriptionsService),
      app.get(TenantSessionService),
    );
    const logos = app.get(CompanyLogoService);
    const service = new OrderPdfDataService(policy, logos);
    const actor = (await request<AuthenticatedUser>('GET', '/auth/me', { token })).body;
    const data = await service.getOne(actor, created.body.id, 'monetary');
    const pdfPath = `/orders/${created.body.id}/pdf`;
    const printable = await requestBinary(pdfPath, token);
    expect(printable.status).toBe(200);
    expect(printable.contentType).toBe('application/pdf');
    expect(printable.contentDisposition).toMatch(/^inline; filename="orden-servicio-\d+\.pdf"$/);
    expect(printable.cacheControl).toBe('private, no-store');
    expect(printable.body.subarray(0, 5).toString()).toBe('%PDF-');
    expect(pdfText(printable.body)).toContain('Total: $300.00');
    expect(pdfText(printable.body)).toContain('Folio externo: EXT-PDF');
    expect(pdfText(printable.body)).not.toMatch(/privada|Costo|Utilidad|\$99\.00/);
    expect((await request('GET', pdfPath)).status).toBe(401);
    expect((await requestBinary(pdfPath, platformToken)).status).toBe(403);
    expect((await requestBinary(pdfPath, foreign.accessToken)).status).toBe(404);
    expect((await requestBinary('/orders/invalid/pdf', token)).status).toBe(400);
    expect((await requestBinary(`/history-orders/${created.body.id}/pdf`, token)).status).toBe(404);
    const readOnlyToken = await createViewer(tenant.company.id, ['orders.view'], 'lector_pdf');
    const deniedToken = await createViewer(tenant.company.id, ['vehicles.view'], 'sin_orden_pdf');
    expect(pdfText(printable.body)).toMatch(/^PDF datos\nOrden de servicio/);
    const orderContacts = {
      displayName: 'Taller Visible de Órdenes',
      contactAddress: 'Avenida Ejemplo 30, Mazatlán',
      contactPhone: '+52 (669) 555-0110',
      contactEmail: 'ordenes@example.com',
    };
    expect((await request('PATCH', '/company/information', { token, body: orderContacts })).status).toBe(200);
    const brandedOrder = await requestBinary(pdfPath, readOnlyToken);
    expect(brandedOrder.status).toBe(200);
    const brandedText = pdfText(brandedOrder.body);
    for (const value of Object.values(orderContacts)) expect(brandedText).toContain(value);
    expect(brandedText).not.toContain('PDF datos');
    expect((await requestBinary(pdfPath, deniedToken)).status).toBe(403);
    expect(data.workshop).toEqual({
      name: 'PDF datos', contactAddress: null, contactPhone: null, contactEmail: null, logoSize: 'medium', logo: null,
    });
    expect(data.order).toMatchObject({
      mode: 'monetary',
      externalFolio: 'EXT-PDF',
      mileageKm: 0,
      customer: { id: customer.body.id, displayName: 'Cliente original PDF' },
      total: '300.00',
      workPerformed: 'Trabajo público\nPieza aportada',
    });
    expect(data.order.items[0]).toMatchObject({
      quantity: '2.000',
      unitPrice: '150.00',
      amount: '300.00',
    });
    expect(data.order.items[1]).toMatchObject({ affectsOrderTotal: false, amount: '0.00' });
    expect(JSON.stringify(data)).not.toMatch(
      /unitCost|costAmount|grossProfit|totalCost|notes|privada|photos/,
    );
    const forbidden = { ...actor, role: 'user' as AuthenticatedUser['role'], permissions: [] };
    await expect(service.getOne(forbidden, created.body.id, 'monetary')).rejects.toThrow(
      'Permiso requerido',
    );
    const viewer = {
      ...forbidden,
      permissions: ['orders.view'] as AuthenticatedUser['permissions'],
    };
    await expect(service.getOne(viewer, created.body.id, 'monetary')).resolves.toMatchObject({
      order: { total: '300.00' },
    });
    const other = (
      await request<AuthenticatedUser>('GET', '/auth/me', { token: foreign.accessToken })
    ).body;
    await expect(service.getOne(other, created.body.id, 'monetary')).rejects.toThrow(
      'Orden no encontrada',
    );
    await expect(service.getOne(actor, created.body.id, 'simple')).rejects.toThrow(
      'Orden no encontrada',
    );
    await expect(service.getOne(actor, 'invalid', 'monetary')).rejects.toThrow('Identificador');

    const schema = quoteIdentifier(tenant.company.schemaName);
    await control.query(
      `UPDATE ${schema}.order_items SET unit_price = NULL, total = NULL WHERE order_id = $1 AND affects_order_total`,
      [created.body.id],
    );
    await control.query(`UPDATE ${schema}.orders SET subtotal = NULL, total = NULL WHERE id = $1`, [
      created.body.id,
    ]);
    const unpriced = await service.getOne(actor, created.body.id, 'monetary');
    expect(unpriced.order.total).toBeNull();
    expect(unpriced.order.items[0]).toMatchObject({ unitPrice: null, amount: null });

    // The old request context must not retain monetary access after a downgrade.
    await control.query(
      "UPDATE public.company_subscriptions SET plan_code = 'history' WHERE company_id = $1",
      [actor.companyId],
    );
    const technical = await service.getOne(actor, created.body.id, 'monetary');
    expect(technical.order.items).toEqual([
      { kind: 'service', description: 'Trabajo público' },
      { kind: 'product', description: 'Pieza aportada' },
    ]);
    expect(technical.order).not.toHaveProperty('total');
    expect(technical.order).not.toHaveProperty('subtotal');
    const technicalPdf = await requestBinary(pdfPath, readOnlyToken);
    expect(technicalPdf.status).toBe(200);
    expect(pdfText(technicalPdf.body)).toContain('Trabajo público');
    expect(pdfText(technicalPdf.body)).not.toMatch(/Precio|Importe|Cantidad|Subtotal|Total|\$/);
    expect((await request('GET', `/orders/${created.body.id}`, { token })).status).toBe(403);
    const [simple] = await control.query<{ id: string }[]>(
      `INSERT INTO ${schema}.history_orders(customer_id, vehicle_id, work_performed, created_by_user_id, updated_by_user_id)
       VALUES ($1, $2, $3, $4, $4) RETURNING id`,
      [customer.body.id, vehicle.body.id, 'Trabajo simple\nSegunda línea', actor.id],
    );
    const simpleData = await service.getOne(actor, simple!.id, 'simple');
    expect(simpleData.order).toMatchObject({
      workPerformed: 'Trabajo simple\nSegunda línea',
      externalFolio: null,
      items: [],
      status: null,
    });
    expect(simpleData.order).not.toHaveProperty('total');
    const simplePath = `/history-orders/${simple!.id}/pdf`;
    const simplePdf = await requestBinary(simplePath, readOnlyToken);
    expect(simplePdf.status).toBe(200);
    expect(simplePdf.contentDisposition).toMatch(/^inline; filename="orden-simple-\d+\.pdf"$/);
    expect(pdfText(simplePdf.body)).toContain('Trabajo simple\nSegunda línea');
    expect(pdfText(simplePdf.body)).not.toMatch(/Folio externo|Estado:|Precio|Importe|Subtotal|Total|\$/);
    expect((await requestBinary(simplePath, deniedToken)).status).toBe(403);
    expect((await requestBinary(simplePath, foreign.accessToken)).status).toBe(404);
    await control.query(
      "UPDATE public.company_subscriptions SET plan_code = 'essential' WHERE company_id = $1",
      [actor.companyId],
    );
    await expect(service.getOne(actor, simple!.id, 'simple')).resolves.toMatchObject({
      order: { mode: 'simple', items: [] },
    });
    expect((await requestBinary(simplePath, token)).status).toBe(200);
    const readLogo = jest.spyOn(logos, 'read').mockResolvedValueOnce(Buffer.from('logo'));
    expect((await service.getOne(actor, simple!.id, 'simple')).workshop.logo).toEqual(
      Buffer.from('logo'),
    );
    readLogo.mockRejectedValueOnce(new Error('Cloudinary offline'));
    expect((await service.getOne(actor, simple!.id, 'simple')).workshop.logo).toBeNull();
    readLogo.mockRejectedValueOnce(new Error('Cloudinary offline'));
    expect((await requestBinary(simplePath, token)).status).toBe(200);
    readLogo.mockRestore();
    await control.query(
      "UPDATE public.company_subscriptions SET status = 'suspended' WHERE company_id = $1",
      [actor.companyId],
    );
    await expect(service.getOne(actor, simple!.id, 'simple')).rejects.toThrow();
    expect((await requestBinary(simplePath, token)).status).toBe(401);
    expect((await requestBinary(pdfPath, token)).status).toBe(401);
  });

  it('consulta todo el historial PDF del vehículo y resume sus clientes originales sin mezclar tenants ni planes', async () => {
    const tenant = await provisionAndLogin('Historial PDF', 'historialpdf@test.local', 'control');
    const foreign = await provisionAndLogin(
      'Historial PDF ajeno',
      'historialpdfajeno@test.local',
      'history',
    );
    const foreignCustomer = await request<{ id: string }>('POST', '/clients', {
      token: foreign.accessToken,
      body: { type: 'person', displayName: 'Cliente de otro taller' },
    });
    expect(foreignCustomer.status).toBe(201);
    const token = tenant.accessToken;
    const historyContacts = {
      displayName: 'Taller Visible de Historial',
      contactAddress: 'Calle Taller 20\nMazatlán, Sinaloa',
      contactPhone: '+52 669 555 0111',
      contactEmail: 'historial@example.com',
    };
    expect((await request('PATCH', '/company/information', { token, body: historyContacts })).status).toBe(200);
    const actor = (await request<AuthenticatedUser>('GET', '/auth/me', { token })).body;
    const history = app.get(VehicleHistoryPdfDataService);
    const schema = quoteIdentifier(tenant.company.schemaName);
    const brand = await request<{ id: string }>('POST', '/catalogs/vehicle-brands', {
      token: platformToken,
      body: { name: 'Marca Historial PDF' },
    });
    const model = await request<{ id: string }>('POST', '/catalogs/vehicle-models', {
      token: platformToken,
      body: { brandId: brand.body.id, name: 'Modelo Historial PDF' },
    });
    const customers: string[] = [];
    for (const displayName of [
      'Cliente A',
      'Cliente B',
      'Propietario actual',
      'Cliente sin visitas',
    ]) {
      const customer = await request<{ id: string }>('POST', '/clients', {
        token,
        body: { type: 'person', displayName, phone: '6691234567' },
      });
      expect(customer.status).toBe(201);
      customers.push(customer.body.id);
    }
    const [customerA, customerB, owner, unrelated] = customers;
    const createVehicle = () =>
      request<{ id: string }>('POST', `/clients/${customerA}/vehicles`, {
        token,
        body: { brandId: brand.body.id, modelId: model.body.id, year: 2020, color: 'Azul' },
      });
    const vehicle = await createVehicle();
    const emptyVehicle = await createVehicle();
    expect(vehicle.status).toBe(201);
    expect(emptyVehicle.status).toBe(201);
    const vehicleId = vehicle.body.id;
    const path = `/vehicles/${vehicleId}/service-history/customers`;
    const emptyPath = `/vehicles/${emptyVehicle.body.id}/service-history/customers`;
    expect((await request<VehicleHistoryCustomersDto>('GET', path, { token })).body).toEqual({
      vehicleId,
      totalOrders: 0,
      customerCount: 0,
      ordersWithoutCustomer: 0,
      customers: [],
    });
    expect((await history.getHistory(actor, vehicleId)).orders).toEqual([]);

    const monetary = await request<{ id: string }>('POST', '/orders', {
      token,
      body: {
        customerId: customerA,
        vehicleId,
        externalFolio: 'EXT-HIST',
        mileageKm: 0,
        items: [
          {
            kind: 'service',
            description: 'Servicio público',
            quantity: 2,
            unitPrice: 150,
            unitCost: 99,
          },
          { kind: 'product', description: 'Pieza aportada', quantity: 1, affectsOrderTotal: false },
        ],
      },
    });
    expect(monetary.status).toBe(201);
    expect(await history.getCustomerSummary(actor, vehicleId)).toEqual({
      vehicleId,
      totalOrders: 1,
      customerCount: 1,
      ordersWithoutCustomer: 0,
      customers: [{ id: customerA, displayName: 'Cliente A', orderCount: 1 }],
    });
    await request('POST', `/orders/${monetary.body.id}/notes`, {
      token,
      body: { body: 'NOTA PRIVADA EXCLUIDA' },
    });
    await control.query(
      `UPDATE ${schema}.orders SET opened_at = '2026-12-01T00:00:00Z' WHERE id = $1`,
      [monetary.body.id],
    );
    const [unpriced] = await control.query<Array<{ id: string }>>(
      `INSERT INTO ${schema}.orders(customer_id, vehicle_id, opened_at, status, total, created_by_user_id, updated_by_user_id)
         VALUES ($1, $2, '2026-12-01T00:00:00Z', 'completed', NULL, $3, $3) RETURNING id`,
      [customerB, vehicleId, actor.id],
    );
    // More than a UI page, plus both modalities and a historical inactive customer.
    await control.query(
      `INSERT INTO ${schema}.history_orders(customer_id, vehicle_id, work_performed, opened_at, created_by_user_id, updated_by_user_id)
         SELECT $1, $2, 'Trabajo simple ' || n, '2026-01-01'::timestamptz + n * interval '1 day', $3, $3
         FROM generate_series(1, 61) n`,
      [customerA, vehicleId, actor.id],
    );
    await control.query(
      `INSERT INTO ${schema}.history_orders(customer_id, vehicle_id, work_performed, status, opened_at, created_by_user_id, updated_by_user_id)
         VALUES ($1, $2, 'Trabajo antiguo cliente B', 'cancelled', '2025-01-01', $3, $3)`,
      [customerB, vehicleId, actor.id],
    );
    await control.query(`UPDATE ${schema}.vehicles SET customer_id = $2 WHERE id = $1`, [
      vehicleId,
      owner,
    ]);
    await control.query(`UPDATE ${schema}.customers SET is_active = false WHERE id = $1`, [
      customerB,
    ]);
    const expectedSummary = {
      vehicleId,
      totalOrders: 64,
      customerCount: 2,
      ordersWithoutCustomer: 0,
      customers: [
        { id: customerA, displayName: 'Cliente A', orderCount: 62 },
        { id: customerB, displayName: 'Cliente B', orderCount: 2 },
      ],
    };
    const summary = await request<VehicleHistoryCustomersDto>('GET', path, { token });
    expect(summary.status).toBe(200);
    expect(summary.body).toEqual(expectedSummary);
    expect(
      (await request<VehicleHistoryCustomersDto>('GET', emptyPath, { token })).body.totalOrders,
    ).toBe(0);

    const pdfPath = `/vehicles/${vehicleId}/orders/pdf`;
    const fullPdf = await requestBinary(pdfPath, token);
    expect(fullPdf.status).toBe(200);
    expect(fullPdf.contentType).toBe('application/pdf');
    expect(fullPdf.cacheControl).toBe('private, no-store');
    expect(pdfText(fullPdf.body)).toContain('Cantidad de órdenes: 64');
    expect(pdfText(fullPdf.body)).not.toMatch(/Cliente A|6691234567|Importe MXN|Acumulado|NOTA PRIVADA/);
    const historyPages = fullPdf.body.toString('latin1').match(/\/Type \/Page\b/g)!.length;
    expect(historyPages).toBeGreaterThan(1);
    const fullText = pdfText(fullPdf.body);
    expect(fullText.match(/Taller Visible de Historial/g)).toHaveLength(historyPages);
    expect(fullText).toContain('Calle Taller 20 Mazatlán, Sinaloa');
    expect(fullText).toContain(historyContacts.contactPhone);
    expect(fullText).toContain(historyContacts.contactEmail);
    const customerPdf = await requestBinary(`${pdfPath}?clientId=${customerA}`, token);
    expect(customerPdf.status).toBe(200);
    expect(pdfText(customerPdf.body)).toContain('Cliente A');
    expect(pdfText(customerPdf.body)).toContain(historyContacts.contactEmail);
    expect(pdfText(customerPdf.body)).toContain('$300.00');
    expect(pdfText(customerPdf.body)).toContain('Acumulado de importes conocidos');
    expect((await requestBinary(`${pdfPath}?clientId=${owner}`, token)).status).toBe(404);
    expect((await requestBinary(`${pdfPath}?clientId=invalid`, token)).status).toBe(400);
    expect((await requestBinary(`${pdfPath}?from=2026-01-01`, token)).status).toBe(400);
    expect((await requestBinary(pdfPath, foreign.accessToken)).status).toBe(404);
    expect((await requestBinary(pdfPath, platformToken)).status).toBe(403);
    expect((await request('GET', pdfPath)).status).toBe(401);
    const complete = await history.getHistory(actor, vehicleId);
    expect(complete.totalOrders).toBe(64);
    expect(complete.orders.slice(0, 2).map((o) => o.id)).toEqual([unpriced!.id, monetary.body.id]);
    expect(complete.orders.at(-1)).toMatchObject({
      status: 'cancelled',
      workPerformed: 'Trabajo antiguo cliente B',
    });
    expect(complete.orders.find((o) => o.id === monetary.body.id)).toMatchObject({
      externalFolio: 'EXT-HIST',
      mileageKm: 0,
      workPerformed: 'Servicio público\nPieza aportada',
    });
    expect(complete).not.toHaveProperty('customer');
    for (const order of complete.orders) {
      expect(Object.keys(order).sort()).toEqual(
        [
          'externalFolio',
          'folio',
          'id',
          'mileageKm',
          'mode',
          'openedAt',
          'status',
          'workPerformed',
        ].sort(),
      );
    }
    expect(JSON.stringify(complete)).not.toMatch(
      /6691234567|NOTA PRIVADA EXCLUIDA|unitCost|totalCost|grossProfit|createdByUserId/,
    );
    const filtered = await history.getHistory(actor, vehicleId, customerA);
    expect(filtered.customer).toMatchObject({
      id: customerA,
      displayName: 'Cliente A',
      phone: '6691234567',
    });
    expect(filtered.totalOrders).toBe(62);
    expect(filtered.orders[0]).toMatchObject({ id: monetary.body.id, total: '300.00' });
    expect(filtered.orders.filter((o) => o.mode === 'simple').every((o) => !('total' in o))).toBe(
      true,
    );
    const filteredB = await history.getHistory(actor, vehicleId, customerB);
    expect(filteredB.totalOrders).toBe(2);
    expect(filteredB.orders[0]).toMatchObject({ id: unpriced!.id, total: null });
    for (const clientId of [owner, unrelated, foreignCustomer.body.id]) {
      await expect(history.getHistory(actor, vehicleId, clientId)).rejects.toThrow(
        'Cliente sin órdenes',
      );
    }
    await expect(history.getHistory(actor, emptyVehicle.body.id, customerA)).rejects.toThrow(
      'Cliente sin órdenes',
    );
    await expect(history.getHistory(actor, 'bad-id')).rejects.toThrow('Identificador');
    await expect(history.getHistory(actor, vehicleId, 'bad-id')).rejects.toThrow('Identificador');
    await expect(history.getCustomerSummary(actor, 'bad-id')).rejects.toThrow('Identificador');

    const reader = await createViewer(
      tenant.company.id,
      ['vehicles.view', 'orders.view'],
      'lector_historial_pdf',
    );
    expect((await request('GET', path, { token: reader })).status).toBe(200);
    for (const [username, permissions] of [
      ['sin_orden_hist_pdf', ['vehicles.view']],
      ['sin_vehiculo_hist_pdf', ['orders.view']],
    ] as const) {
      const denied = await createViewer(tenant.company.id, [...permissions], username);
      expect((await request('GET', path)).status).toBe(401);
    }
    expect((await request('GET', path)).status).toBe(401);
    expect((await request('GET', path, { token: platformToken })).status).toBe(403);
    expect((await request('GET', path, { token: foreign.accessToken })).status).toBe(404);
    expect(
      (await request('GET', '/vehicles/invalid/service-history/customers', { token })).status,
    ).toBe(400);
    for (const query of ['page=1&limit=1', 'from=2026-01-01', 'clientId=' + customerA]) {
      expect((await request('GET', `${path}?${query}`, { token })).status).toBe(400);
    }
    const foreignActor = (
      await request<AuthenticatedUser>('GET', '/auth/me', { token: foreign.accessToken })
    ).body;
    await expect(history.getHistory(foreignActor, vehicleId)).rejects.toThrow(
      'Vehículo no encontrado',
    );
    const deniedActor = {
      ...actor,
      role: 'user' as AuthenticatedUser['role'],
      permissions: ['orders.view'] as AuthenticatedUser['permissions'],
    };
    await expect(history.getHistory(deniedActor, vehicleId)).rejects.toThrow('Permiso requerido');

    // Simulate legacy missing associations only in this disposable test schema.
    // Production tables still require customer_id; this feature adds no migration.
    await control.query(
      `ALTER TABLE ${schema}.history_orders ALTER COLUMN customer_id DROP NOT NULL`,
    );
    await control.query(`ALTER TABLE ${schema}.orders ALTER COLUMN customer_id DROP NOT NULL`);
    await control.query(
      `INSERT INTO ${schema}.history_orders(customer_id, vehicle_id, work_performed, created_by_user_id, updated_by_user_id)
         VALUES (NULL, $1, 'Sin cliente simple', $2, $2)`,
      [vehicleId, actor.id],
    );
    await control.query(
      `INSERT INTO ${schema}.orders(customer_id, vehicle_id, created_by_user_id, updated_by_user_id)
         VALUES (NULL, $1, $2, $2)`,
      [vehicleId, actor.id],
    );
    expect((await request<VehicleHistoryCustomersDto>('GET', path, { token })).body).toEqual({
      ...expectedSummary,
      totalOrders: 66,
      ordersWithoutCustomer: 2,
    });
    expect((await history.getHistory(actor, vehicleId)).totalOrders).toBe(66);
    expect((await history.getHistory(actor, vehicleId, customerA)).totalOrders).toBe(62);
    await control.query(
      `INSERT INTO ${schema}.history_orders(customer_id, vehicle_id, work_performed, created_by_user_id, updated_by_user_id)
         VALUES (NULL, $1, 'Única visita sin cliente', $2, $2)`,
      [emptyVehicle.body.id, actor.id],
    );
    expect(await history.getCustomerSummary(actor, emptyVehicle.body.id)).toEqual({
      vehicleId: emptyVehicle.body.id,
      totalOrders: 1,
      customerCount: 0,
      ordersWithoutCustomer: 1,
      customers: [],
    });
    expect((await history.getHistory(actor, emptyVehicle.body.id)).orders).toHaveLength(1);

    for (const plan of ['history', 'control', 'invoicing', 'essential']) {
      await control.query(
        `UPDATE public.company_subscriptions
         SET plan_code = $2, history_track_operational_status = false WHERE company_id = $1`,
        [actor.companyId, plan],
      );
      expect(
        (await request<VehicleHistoryCustomersDto>('GET', path, { token: reader })).body
          .totalOrders,
      ).toBe(66);
      const customerHistory = await history.getHistory(actor, vehicleId, customerA);
      expect(customerHistory.orders[0]).toMatchObject({ id: monetary.body.id });
      const planPdf = await requestBinary(`${pdfPath}?clientId=${customerA}`, reader);
      expect(planPdf.status).toBe(200);
      if (plan === 'history') {
        expect(pdfText(planPdf.body)).not.toMatch(/Importe MXN|\$300|acumulado|Estado|Sin seguimiento/i);
        expect(customerHistory.orders[0]).not.toHaveProperty('total');
        const untrackedPdf = await requestBinary(pdfPath, reader);
        expect(untrackedPdf.status).toBe(200);
        expect(pdfText(untrackedPdf.body)).not.toMatch(/Estado|Cancelada|Terminada|Sin seguimiento/);

        await control.query(
          `UPDATE public.company_subscriptions
           SET history_track_operational_status = true WHERE company_id = $1`,
          [actor.companyId],
        );
        const trackedPdf = await requestBinary(pdfPath, reader);
        expect(trackedPdf.status).toBe(200);
        expect(pdfText(trackedPdf.body)).toContain('Estado');
        expect(pdfText(trackedPdf.body)).toContain('Cancelada');
      } else {
        expect(pdfText(planPdf.body)).toContain('Estado');
        expect(customerHistory.orders[0]!.total).toBe('300.00');
      }
      expect(
        (await history.getHistory(actor, vehicleId)).orders.every((o) => !('total' in o)),
      ).toBe(true);
    }
    const readLogo = jest
      .spyOn(app.get(CompanyLogoService), 'read')
      .mockRejectedValueOnce(new Error('offline'));
    const offlinePdf = await requestBinary(pdfPath, token);
    expect(offlinePdf.status).toBe(200);
    expect(pdfText(offlinePdf.body)).toContain(historyContacts.displayName);
    expect(pdfText(offlinePdf.body)).toContain(historyContacts.contactEmail);
    readLogo.mockRestore();
    await control.query(
      "UPDATE public.company_subscriptions SET status = 'suspended' WHERE company_id = $1",
      [actor.companyId],
    );
    expect((await request('GET', path, { token })).status).toBe(401);
    await expect(history.getCustomerSummary(actor, vehicleId)).rejects.toThrow();
  });

  it('cambia la contraseña del platform_admin, revoca sesiones y permite un nuevo login', async () => {
    const newPassword = 'PlatformChanged#2026';
    const authenticated = await login(PLATFORM_EMAIL, PLATFORM_PASSWORD);
    expect(authenticated.status).toBe(200);
    const cookie = cookiePair(authenticated.setCookie!);
    const payload = JSON.parse(
      Buffer.from(authenticated.body.accessToken.split('.')[1]!, 'base64url').toString('utf8'),
    ) as { jti: string };

    await changePlatformAdminPassword(control, PLATFORM_EMAIL, newPassword, 'local');

    const sessions = await control.query<
      Array<{ revoked_at: Date | null; token_revoked_at: Date | null }>
    >(
      `SELECT session.revoked_at, refresh.revoked_at AS token_revoked_at
       FROM public.auth_sessions session
       JOIN public.auth_refresh_tokens refresh ON refresh.session_id = session.id
       WHERE session.id = $1`,
      [payload.jti],
    );
    expect(sessions.length).toBeGreaterThan(0);
    expect(sessions.every(({ revoked_at }) => revoked_at !== null)).toBe(true);
    expect(sessions.every(({ token_revoked_at }) => token_revoked_at !== null)).toBe(true);
    expect(
      (await request<unknown>('GET', '/auth/me', { token: authenticated.body.accessToken })).status,
    ).toBe(401);
    expect((await request<unknown>('POST', '/auth/refresh', { cookie })).status).toBe(401);
    expect((await login(PLATFORM_EMAIL, PLATFORM_PASSWORD)).status).toBe(401);

    const renewed = await login(PLATFORM_EMAIL, newPassword);
    expect(renewed.status).toBe(200);
    expect(renewed.body.user.role).toBe('platform_admin');

    const events = await control.query<
      Array<{ event_type: string; source: string; environment: string }>
    >(
      `SELECT event_type, source, environment
       FROM public.platform_admin_security_events event
       JOIN public.users user_account ON user_account.id = event.target_user_id
       WHERE user_account.email = $1
       ORDER BY event.created_at DESC
       LIMIT 1`,
      [PLATFORM_EMAIL],
    );
    expect(events[0]).toEqual({
      event_type: 'password_changed',
      source: 'local_admin_command',
      environment: 'local',
    });
  });

  async function createCompany(
    name: string,
    adminEmail: string,
    planCode?: SubscriptionPlanCode,
    tracking: Record<string, unknown> = {},
  ): Promise<HttpResult<CompanyResponse>> {
    return request<CompanyResponse>('POST', '/companies', {
      token: platformToken,
      body: {
        name,
        loginCode: name.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
        companyTypeCode: 'mul',
        personTypeCode: 'individual',
        withholdsIsr: false,
        withholdsIva: false,
        ...(planCode ? { planCode } : {}),
        ...tracking,
        admin: {
          fullName: `Administrador ${name}`,
          username: adminEmail.split('@')[0]!.replaceAll('.', '_'),
          email: adminEmail,
          phone: '+526671234567',
          password: TENANT_PASSWORD,
          timezoneCode: 'America/Mazatlan',
        },
      },
    });
  }

  async function createViewer(
    companyId: string,
    permissionCodes: string[],
    username = 'visor',
  ): Promise<string> {
    const viewer = await request<{ user: UserResponse }>('POST', `/companies/${companyId}/users`, {
      token: platformToken,
      body: {
        fullName: 'Consulta historial',
        username,
        phone: '+526671234588',
        password: USER_PASSWORD,
        role: 'user',
        permissionCodes,
      },
    });
    expect(viewer.status).toBe(201);
    const temporary = await login(viewer.body.user.loginName, USER_PASSWORD);
    expect(
      (
        await request('PATCH', '/users/me/password', {
          token: temporary.body.accessToken,
          body: { currentPassword: USER_PASSWORD, newPassword: PERMANENT_PASSWORD },
        })
      ).status,
    ).toBe(204);
    return (await login(viewer.body.user.loginName, PERMANENT_PASSWORD)).body.accessToken;
  }

  async function provisionAndLogin(
    name: string,
    email: string,
    planCode?: SubscriptionPlanCode,
  ): Promise<ProvisionedTenant> {
    const company = await createCompany(name, email, planCode);
    expect(company.status).toBe(201);
    const authenticated = await login(company.body.admin.loginName, TENANT_PASSWORD);
    expect(authenticated.status).toBe(200);
    expect(authenticated.body.user.mustChangePassword).toBe(true);
    expect(authenticated.body.user.companyId).toBe(company.body.id);
    const changed = await request<unknown>('PATCH', '/users/me/password', {
      token: authenticated.body.accessToken,
      body: { currentPassword: TENANT_PASSWORD, newPassword: PERMANENT_PASSWORD },
    });
    expect(changed.status).toBe(204);
    expect(
      (await request<unknown>('GET', '/auth/me', { token: authenticated.body.accessToken })).status,
    ).toBe(401);
    expect(
      (
        await request<unknown>('POST', '/auth/refresh', {
          cookie: cookiePair(authenticated.setCookie!),
        })
      ).status,
    ).toBe(401);
    const permanent = await login(company.body.admin.loginName, PERMANENT_PASSWORD);
    expect(permanent.status).toBe(200);
    expect(permanent.body.user.mustChangePassword).toBe(false);
    return { ...permanent.body, company: company.body };
  }

  async function tenantSchemaNames(): Promise<string[]> {
    const rows = await control.query<Array<{ nspname: string }>>(
      "SELECT nspname FROM pg_namespace WHERE nspname LIKE '\\_%' ESCAPE '\\' ORDER BY nspname",
    );
    return rows.map(({ nspname }) => nspname);
  }

  function login(identifier: string, password: string): Promise<HttpResult<LoginResponse>> {
    return request<LoginResponse>('POST', '/auth/login', { body: { identifier, password } });
  }

  function listClients(token: string): Promise<HttpResult<PaginatedClients>> {
    return request<PaginatedClients>('GET', '/clients?page=1&limit=20&isActive=true', { token });
  }

  async function request<T>(
    method: string,
    path: string,
    options: {
      token?: string;
      cookie?: string;
      origin?: string | null;
      body?: unknown;
      headers?: Record<string, string>;
    } = {},
  ): Promise<HttpResult<T>> {
    const origin = options.origin === undefined ? 'http://127.0.0.1:4200' : options.origin;
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...options.headers,
        Accept: 'application/json',
        ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
        ...(options.cookie ? { Cookie: options.cookie } : {}),
        ...(origin ? { Origin: origin } : {}),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    const text = await response.text();
    return {
      status: response.status,
      body: (text ? JSON.parse(text) : undefined) as T,
      setCookie: response.headers.get('set-cookie'),
    };
  }

  async function requestBinary(path: string, token: string): Promise<BinaryHttpResult> {
    const response = await fetch(`${baseUrl}${path}`, {
      headers: {
        Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        Authorization: `Bearer ${token}`,
        Origin: 'http://127.0.0.1:4200',
      },
    });
    return {
      status: response.status,
      body: Buffer.from(await response.arrayBuffer()),
      contentType: response.headers.get('content-type'),
      contentDisposition: response.headers.get('content-disposition'),
      cacheControl: response.headers.get('cache-control'),
    };
  }

  function cookiePair(setCookie: string): string {
    return setCookie.split(';', 1)[0]!;
  }
});

async function resetPublicSchema(dataSource: DataSource): Promise<void> {
  const tenantSchemas = await dataSource.query<Array<{ nspname: string }>>(
    `SELECT nspname FROM pg_namespace
     WHERE nspname <> 'public'
       AND nspname <> 'information_schema'
       AND left(nspname, 3) <> 'pg_'`,
  );
  for (const { nspname } of tenantSchemas) {
    await dataSource.query(`DROP SCHEMA ${quoteIdentifier(nspname)} CASCADE`);
  }
  await dataSource.query('DROP SCHEMA IF EXISTS public CASCADE');
  await dataSource.query('CREATE SCHEMA public AUTHORIZATION CURRENT_USER');
}
