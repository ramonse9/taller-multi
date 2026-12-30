import { orderWorkOverrideStatement } from './order-work-override-schema';
import { orderObservationStatements } from './order-observation-schema';
import { orderSupplyRequestStatements } from './order-supply-request-schema';
import { historyTrackingStatements } from './history-tracking-schema';
import { Injectable } from '@nestjs/common';
import { QueryRunner } from 'typeorm';
import { normalizeAndValidateSchemaName, quoteIdentifier } from '../schema-name';
import { historyOrderStatements } from './history-order-schema';
import { orderMileageStatements } from './order-mileage-schema';
import { orderAssigneeStatements } from './order-assignee-schema';
import { orderReminderStatements } from './order-reminder-schema';

export interface TenantMigration {
  readonly version: number;
  readonly name: string;
  up(queryRunner: QueryRunner, schemaName: string): Promise<void>;
}

export const TENANT_BASE_VERSION = 39;
export const TENANT_BASE_NAME = 'tenant-base-v39';

/**
 * Dynamic tenant migrations deliberately use qualified identifiers everywhere.
 * Monetary numeric values are returned by pg as strings and remain strings at the API boundary.
 */
@Injectable()
export class TenantMigrator {
  async migrateBase(queryRunner: QueryRunner, rawSchemaName: string): Promise<void> {
    const schemaName = normalizeAndValidateSchemaName(rawSchemaName);
    const s = quoteIdentifier(schemaName);

    const catalogState = (await queryRunner.query(
      `SELECT to_regclass('public.sat_tax_objects') IS NOT NULL
          AND to_regclass('public.sat_payment_forms') IS NOT NULL
          AND to_regclass('public.sat_payment_methods') IS NOT NULL
          AND to_regclass('public.sat_export_codes') IS NOT NULL AS available`,
    )) as Array<{ available: boolean }>;
    const statements = this.baseStatements(s, catalogState[0]?.available === true);
    for (const statement of statements) await queryRunner.query(statement);
  }

  baseStatements(s: string, includeSimulatedInvoices = true): string[] {
    const statements = [
      `CREATE TABLE ${s}.customers (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        customer_type varchar(10) NOT NULL DEFAULT 'person'
          CHECK (customer_type IN ('person', 'company')),
        display_name varchar(180) NOT NULL,
        legal_name varchar(180), contact_name varchar(180),
        tax_id varchar(20),
        fiscal_name varchar(180), fiscal_postal_code varchar(5),
        fiscal_regime_code varchar(3) REFERENCES public.sat_fiscal_regimes(code),
        preferred_cfdi_use_code varchar(4) REFERENCES public.sat_cfdi_uses(code),
        email citext, phone varchar(30), notes text,
        is_active boolean NOT NULL DEFAULT true,
        created_by_user_id uuid NOT NULL REFERENCES public.users(id),
        updated_by_user_id uuid NOT NULL REFERENCES public.users(id),
        created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE (tax_id),
        CHECK (fiscal_postal_code IS NULL OR fiscal_postal_code ~ '^[0-9]{5}$'),
        CHECK (preferred_cfdi_use_code IS NULL OR preferred_cfdi_use_code ~ '^[A-Z0-9]{3,4}$'),
        CHECK (preferred_cfdi_use_code IS NULL OR fiscal_regime_code IS NOT NULL),
        CHECK (
          tax_id IS NULL OR
          tax_id IN ('XAXX010101000', 'XEXX010101000') OR
          (customer_type = 'person' AND
           tax_id ~ '^[A-ZÑ&]{4}[0-9]{2}(0[1-9]|1[0-2])(0[1-9]|[12][0-9]|3[01])[A-Z0-9]{2}[0-9A]$') OR
          (customer_type = 'company' AND
           tax_id ~ '^[A-ZÑ&]{3}[0-9]{2}(0[1-9]|1[0-2])(0[1-9]|[12][0-9]|3[01])[A-Z0-9]{2}[0-9A]$')
        ),
        CHECK (
          customer_type = 'company' OR
          (legal_name IS NULL AND contact_name IS NULL)
        )
      )`,
      `CREATE INDEX customers_display_name_idx ON ${s}.customers (lower(display_name))`,
      `CREATE TABLE ${s}.vehicles (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        customer_id uuid NOT NULL REFERENCES ${s}.customers(id) ON DELETE RESTRICT,
        brand_id uuid NOT NULL REFERENCES public.vehicle_brands(id),
        model_id uuid NOT NULL REFERENCES public.vehicle_models(id),
        serial_number varchar(17), license_plate varchar(20), model_year smallint NOT NULL,
        color varchar(50) NOT NULL,
        is_active boolean NOT NULL DEFAULT true,
        created_by_user_id uuid NOT NULL REFERENCES public.users(id),
        updated_by_user_id uuid NOT NULL REFERENCES public.users(id),
        created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE (customer_id, brand_id, serial_number),
        CONSTRAINT vehicles_serial_number_format CHECK (serial_number IS NULL OR serial_number ~ '^([A-HJ-NPR-Z0-9]{10}|[A-HJ-NPR-Z0-9]{17})$'),
        CHECK (model_year BETWEEN 1886 AND 2200),
        CHECK (char_length(trim(color)) BETWEEN 1 AND 50)
      )`,
      `CREATE INDEX vehicles_serial_number_idx ON ${s}.vehicles (serial_number)
       WHERE serial_number IS NOT NULL`,
      `CREATE TABLE ${s}.measurement_units (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name varchar(80) NOT NULL, symbol varchar(20) NOT NULL, sat_code varchar(3),
        allows_decimals boolean NOT NULL DEFAULT true, is_active boolean NOT NULL DEFAULT true,
        created_by_user_id uuid REFERENCES public.users(id),
        updated_by_user_id uuid REFERENCES public.users(id),
        created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
        CHECK (char_length(trim(name)) BETWEEN 1 AND 80),
        CHECK (char_length(trim(symbol)) BETWEEN 1 AND 20),
        CHECK (sat_code IS NULL OR sat_code ~ '^[A-Z0-9]{1,3}$')
      )`,
      `CREATE UNIQUE INDEX measurement_units_name_unique ON ${s}.measurement_units(lower(name))`,
      `CREATE UNIQUE INDEX measurement_units_symbol_unique ON ${s}.measurement_units(lower(symbol))`,
      `INSERT INTO ${s}.measurement_units(name, symbol, sat_code, allows_decimals) VALUES
        ('Pieza', 'pza', 'H87', false), ('Servicio', 'serv', 'E48', true),
        ('Litro', 'L', 'LTR', true)`,
      `CREATE TABLE ${s}.products_services (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        kind varchar(10) NOT NULL CHECK (kind IN ('product','service')),
        sku varchar(80), name varchar(180) NOT NULL, description text,
        unit_id uuid NOT NULL REFERENCES ${s}.measurement_units(id),
        sat_product_service_code varchar(8)
          CHECK (sat_product_service_code IS NULL OR sat_product_service_code ~ '^[0-9]{8}$'),
        unit_price numeric(14,2) NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
        cost numeric(14,2) NOT NULL DEFAULT 0 CHECK (cost >= 0),
        stock numeric(14,3) NOT NULL DEFAULT 0 CHECK (stock >= 0),
        minimum_stock numeric(14,3) NOT NULL DEFAULT 0 CHECK (minimum_stock >= 0),
        tracks_inventory boolean NOT NULL DEFAULT false CHECK (kind = 'product' OR tracks_inventory = false),
        is_active boolean NOT NULL DEFAULT true,
        created_by_user_id uuid NOT NULL REFERENCES public.users(id),
        updated_by_user_id uuid NOT NULL REFERENCES public.users(id),
        created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
        CHECK (char_length(trim(name)) BETWEEN 1 AND 180)
      )`,
      `CREATE UNIQUE INDEX products_services_sku_unique
       ON ${s}.products_services(lower(sku)) WHERE sku IS NOT NULL`,
      `CREATE INDEX products_services_name_idx ON ${s}.products_services(lower(name))`,
      `CREATE INDEX products_services_low_stock_idx
       ON ${s}.products_services(stock, minimum_stock)
       WHERE tracks_inventory = true AND is_active = true`,
      `CREATE TABLE ${s}.orders (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        folio bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
        external_folio varchar(50),
        customer_id uuid NOT NULL REFERENCES ${s}.customers(id),
        vehicle_id uuid NOT NULL REFERENCES ${s}.vehicles(id),
        status varchar(24) NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','completed','cancelled')),
        opened_at timestamptz NOT NULL DEFAULT now(), closed_at timestamptz,
        subtotal numeric(14,2), tax numeric(14,2) NOT NULL DEFAULT 0,
        total numeric(14,2) CHECK (total >= 0), is_paid boolean NOT NULL DEFAULT false,
        paid_at timestamptz,
        total_cost numeric(14,2) CHECK (total_cost IS NULL OR total_cost >= 0),
        gross_profit numeric(14,2), inventory_applied_at timestamptz,
        created_by_user_id uuid NOT NULL REFERENCES public.users(id),
        updated_by_user_id uuid NOT NULL REFERENCES public.users(id),
        created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
        CHECK ((is_paid = true AND paid_at IS NOT NULL) OR (is_paid = false AND paid_at IS NULL))
      )`,
      `CREATE INDEX orders_status_opened_idx ON ${s}.orders(status, opened_at DESC)`,
      `CREATE INDEX orders_external_folio_idx ON ${s}.orders(lower(external_folio))
       WHERE external_folio IS NOT NULL`,
      `CREATE INDEX orders_paid_at_idx ON ${s}.orders(paid_at DESC) WHERE paid_at IS NOT NULL`,
      `CREATE INDEX orders_customer_created_idx ON ${s}.orders(customer_id, created_at DESC)`,
      `CREATE INDEX orders_vehicle_created_idx ON ${s}.orders(vehicle_id, created_at DESC)`,
      `CREATE TABLE ${s}.order_items (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid NOT NULL REFERENCES ${s}.orders(id) ON DELETE CASCADE,
        product_service_id uuid REFERENCES ${s}.products_services(id),
        kind varchar(10) NOT NULL CHECK (kind IN ('product','service')),
        description varchar(300) NOT NULL, quantity numeric(12,3) NOT NULL CHECK (quantity > 0),
        unit_price numeric(14,2) CHECK (unit_price >= 0), total numeric(14,2) CHECK (total >= 0),
        affects_order_total boolean NOT NULL DEFAULT true,
        unit_name varchar(80) NOT NULL DEFAULT 'Unidad', unit_symbol varchar(20) NOT NULL DEFAULT 'u',
        unit_cost numeric(14,2) CHECK (unit_cost IS NULL OR unit_cost >= 0),
        cost_total numeric(14,2) CHECK (cost_total IS NULL OR cost_total >= 0),
        tracks_inventory boolean NOT NULL DEFAULT false,
        position integer NOT NULL CHECK (position > 0), created_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE(order_id, position)
      )`,
      `CREATE TABLE ${s}.order_notes (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid NOT NULL REFERENCES ${s}.orders(id) ON DELETE CASCADE,
        body text NOT NULL CHECK (length(trim(body)) > 0),
        created_by_user_id uuid NOT NULL REFERENCES public.users(id), created_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE ${s}.order_status_history (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        order_id uuid NOT NULL REFERENCES ${s}.orders(id) ON DELETE CASCADE,
        previous_status varchar(24),
        new_status varchar(24) NOT NULL CHECK (new_status IN ('in_progress','completed','cancelled')),
        changed_by_user_id uuid NOT NULL REFERENCES public.users(id),
        changed_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX order_status_history_order_date_idx ON ${s}.order_status_history(order_id, changed_at, id)`,
      `CREATE TABLE ${s}.suppliers (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name varchar(180) NOT NULL,
        legal_name varchar(180), tax_id varchar(20), email citext, phone varchar(30), notes text,
        is_active boolean NOT NULL DEFAULT true, is_system boolean NOT NULL DEFAULT false,
        created_by_user_id uuid REFERENCES public.users(id),
        updated_by_user_id uuid REFERENCES public.users(id),
        created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
        CHECK (NOT is_system OR is_active)
      )`,
      `CREATE UNIQUE INDEX suppliers_name_unique ON ${s}.suppliers(lower(name))`,
      `CREATE UNIQUE INDEX suppliers_tax_id_unique ON ${s}.suppliers(upper(tax_id)) WHERE tax_id IS NOT NULL`,
      `CREATE UNIQUE INDEX suppliers_single_system_idx ON ${s}.suppliers(is_system) WHERE is_system = true`,
      `INSERT INTO ${s}.suppliers(name, is_system) VALUES ('Proveedor general', true)`,
      `CREATE TABLE ${s}.purchases (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), folio bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
        supplier_id uuid NOT NULL REFERENCES ${s}.suppliers(id),
        status varchar(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','confirmed','cancelled')),
        purchased_at timestamptz NOT NULL DEFAULT now(), reference varchar(120), notes text,
        total numeric(14,2) NOT NULL DEFAULT 0 CHECK (total >= 0),
        confirmed_at timestamptz, cancelled_at timestamptz,
        created_by_user_id uuid NOT NULL REFERENCES public.users(id),
        updated_by_user_id uuid NOT NULL REFERENCES public.users(id),
        created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX purchases_status_date_idx ON ${s}.purchases(status, purchased_at DESC, id DESC)`,
      `CREATE INDEX purchases_supplier_date_idx ON ${s}.purchases(supplier_id, purchased_at DESC, id DESC)`,
      `CREATE TABLE ${s}.purchase_status_history (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        purchase_id uuid NOT NULL REFERENCES ${s}.purchases(id) ON DELETE CASCADE,
        previous_status varchar(20) CHECK (previous_status IS NULL OR previous_status IN ('draft','confirmed','cancelled')),
        new_status varchar(20) NOT NULL CHECK (new_status IN ('draft','confirmed','cancelled')),
        changed_by_user_id uuid NOT NULL REFERENCES public.users(id),
        changed_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX purchase_status_history_purchase_date_idx
       ON ${s}.purchase_status_history(purchase_id, changed_at, id)`,
      `CREATE TABLE ${s}.purchase_items (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), purchase_id uuid NOT NULL REFERENCES ${s}.purchases(id) ON DELETE CASCADE,
        product_id uuid NOT NULL REFERENCES ${s}.products_services(id),
        product_name varchar(180) NOT NULL, product_sku varchar(80),
        unit_name varchar(80) NOT NULL, unit_symbol varchar(20) NOT NULL,
        quantity numeric(12,3) NOT NULL CHECK (quantity > 0), unit_cost numeric(14,2) NOT NULL CHECK (unit_cost >= 0),
        total numeric(14,2) NOT NULL CHECK (total >= 0), position integer NOT NULL CHECK (position > 0),
        created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(purchase_id, position)
      )`,
      `CREATE TABLE ${s}.inventory_lots (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_id uuid NOT NULL REFERENCES ${s}.products_services(id),
        purchase_item_id uuid UNIQUE REFERENCES ${s}.purchase_items(id),
        received_quantity numeric(12,3) NOT NULL CHECK (received_quantity > 0),
        remaining_quantity numeric(12,3) NOT NULL CHECK (remaining_quantity >= 0),
        unit_cost numeric(14,2) NOT NULL CHECK (unit_cost >= 0), received_at timestamptz NOT NULL DEFAULT now(),
        source_type varchar(24) NOT NULL DEFAULT 'purchase'
          CHECK (source_type IN ('opening_balance','manual_entry','adjustment','purchase','order_return')),
        source_reference varchar(250), created_by_user_id uuid REFERENCES public.users(id),
        CHECK (remaining_quantity <= received_quantity)
      )`,
      `CREATE INDEX inventory_lots_fifo_idx ON ${s}.inventory_lots(product_id, received_at, id) WHERE remaining_quantity > 0`,
      `CREATE TABLE ${s}.inventory_movements (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_id uuid NOT NULL REFERENCES ${s}.products_services(id),
        lot_id uuid REFERENCES ${s}.inventory_lots(id),
        order_item_id uuid REFERENCES ${s}.order_items(id) ON DELETE SET NULL,
        order_id uuid REFERENCES ${s}.orders(id) ON DELETE SET NULL,
        purchase_item_id uuid REFERENCES ${s}.purchase_items(id) ON DELETE SET NULL,
        purchase_id uuid REFERENCES ${s}.purchases(id) ON DELETE SET NULL,
        movement_type varchar(20) NOT NULL CHECK (movement_type IN ('entry','exit','adjustment')),
        quantity numeric(12,3) NOT NULL,
        previous_stock numeric(14,3) NOT NULL CHECK (previous_stock >= 0),
        resulting_stock numeric(14,3) NOT NULL CHECK (resulting_stock >= 0),
        unit_cost numeric(14,2) CHECK (unit_cost IS NULL OR unit_cost >= 0), reason varchar(250) NOT NULL,
        created_by_user_id uuid NOT NULL REFERENCES public.users(id), created_at timestamptz NOT NULL DEFAULT now()
        ,CHECK (
          (movement_type = 'entry' AND quantity > 0) OR
          (movement_type = 'exit' AND quantity < 0) OR
          (movement_type = 'adjustment' AND quantity <> 0)
        )
      )`,
      `CREATE INDEX inventory_movements_product_date_idx ON ${s}.inventory_movements(product_id, created_at DESC)`,
      `CREATE INDEX inventory_movements_order_date_idx ON ${s}.inventory_movements(order_id, created_at, id)
       WHERE order_id IS NOT NULL`,
      `CREATE INDEX inventory_movements_purchase_date_idx ON ${s}.inventory_movements(purchase_id, created_at, id)
       WHERE purchase_id IS NOT NULL`,
      `CREATE UNIQUE INDEX inventory_movements_purchase_item_entry_unique
       ON ${s}.inventory_movements(purchase_item_id)
       WHERE purchase_item_id IS NOT NULL AND movement_type = 'entry'`,
      `ALTER TABLE ${s}.inventory_movements ADD COLUMN reverses_movement_id uuid
       REFERENCES ${s}.inventory_movements(id) ON DELETE SET NULL`,
      `CREATE UNIQUE INDEX inventory_movements_single_reversal_idx
       ON ${s}.inventory_movements(reverses_movement_id)
       WHERE reverses_movement_id IS NOT NULL`,
      `ALTER TABLE ${s}.inventory_lots ADD COLUMN entry_movement_id uuid UNIQUE
       REFERENCES ${s}.inventory_movements(id) ON DELETE SET NULL`,
      `CREATE TABLE ${s}.inventory_lot_allocations (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        movement_id uuid NOT NULL REFERENCES ${s}.inventory_movements(id) ON DELETE CASCADE,
        lot_id uuid NOT NULL REFERENCES ${s}.inventory_lots(id),
        quantity numeric(12,3) NOT NULL CHECK (quantity > 0),
        unit_cost numeric(14,2) NOT NULL CHECK (unit_cost >= 0),
        created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(movement_id, lot_id)
      )`,
      `CREATE INDEX inventory_lot_allocations_lot_idx
       ON ${s}.inventory_lot_allocations(lot_id, created_at, id)`,
      `CREATE TABLE ${s}.quotes (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), folio bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
        customer_id uuid NOT NULL REFERENCES ${s}.customers(id), vehicle_id uuid REFERENCES ${s}.vehicles(id),
        status varchar(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent','accepted','rejected','expired')),
        valid_until date, subtotal numeric(14,2) NOT NULL DEFAULT 0, tax numeric(14,2) NOT NULL DEFAULT 0,
        total numeric(14,2) NOT NULL DEFAULT 0 CHECK (total >= 0),
        created_by_user_id uuid NOT NULL REFERENCES public.users(id),
        created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE ${s}.quote_items (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), quote_id uuid NOT NULL REFERENCES ${s}.quotes(id) ON DELETE CASCADE,
        product_service_id uuid REFERENCES ${s}.products_services(id), description varchar(300) NOT NULL,
        quantity numeric(12,3) NOT NULL CHECK (quantity > 0), unit_price numeric(14,2) NOT NULL CHECK (unit_price >= 0),
        total numeric(14,2) NOT NULL CHECK (total >= 0)
      )`,
      `CREATE TABLE ${s}.expense_categories (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code varchar(30) NOT NULL UNIQUE,
        name varchar(120) NOT NULL, is_active boolean NOT NULL DEFAULT true,
        is_system boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE UNIQUE INDEX expense_categories_name_unique ON ${s}.expense_categories(lower(name))`,
      `INSERT INTO ${s}.expense_categories(code, name) VALUES
        ('rent', 'Renta'), ('payroll', 'Nómina'), ('utilities', 'Servicios'),
        ('tools', 'Herramientas'), ('transportation', 'Transporte'), ('other', 'Otros')`,
      `CREATE TABLE ${s}.expenses (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), category_id uuid NOT NULL REFERENCES ${s}.expense_categories(id),
        description varchar(250) NOT NULL, amount numeric(14,2) NOT NULL CHECK (amount > 0),
        occurred_on date NOT NULL, supplier_id uuid NOT NULL REFERENCES ${s}.suppliers(id),
        reference varchar(120), notes text,
        status varchar(20) NOT NULL DEFAULT 'confirmed' CHECK (status IN ('draft','confirmed','cancelled')),
        recurrence_type varchar(20) NOT NULL DEFAULT 'one_time'
          CHECK (recurrence_type IN ('one_time','recurring')),
        receipt_file_key varchar(500), confirmed_at timestamptz, cancelled_at timestamptz,
        created_by_user_id uuid NOT NULL REFERENCES public.users(id),
        updated_by_user_id uuid NOT NULL REFERENCES public.users(id),
        created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX expenses_status_date_idx ON ${s}.expenses(status, occurred_on DESC, id DESC)`,
      `CREATE INDEX expenses_category_date_idx ON ${s}.expenses(category_id, occurred_on DESC, id DESC)`,
      `CREATE INDEX expenses_supplier_date_idx ON ${s}.expenses(supplier_id, occurred_on DESC, id DESC)`,
      `CREATE TABLE ${s}.expense_status_history (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        expense_id uuid NOT NULL REFERENCES ${s}.expenses(id) ON DELETE CASCADE,
        previous_status varchar(20) CHECK (previous_status IS NULL OR previous_status IN ('draft','confirmed','cancelled')),
        new_status varchar(20) NOT NULL CHECK (new_status IN ('draft','confirmed','cancelled')),
        changed_by_user_id uuid NOT NULL REFERENCES public.users(id),
        changed_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX expense_status_history_expense_date_idx
       ON ${s}.expense_status_history(expense_id, changed_at, id)`,
      `CREATE TABLE ${s}.expense_change_history (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        expense_id uuid NOT NULL REFERENCES ${s}.expenses(id) ON DELETE CASCADE,
        changed_fields varchar(40)[] NOT NULL,
        previous_values jsonb NOT NULL, new_values jsonb NOT NULL,
        changed_by_user_id uuid NOT NULL REFERENCES public.users(id),
        changed_at timestamptz NOT NULL DEFAULT now(),
        CHECK (cardinality(changed_fields) > 0)
      )`,
      `CREATE INDEX expense_change_history_expense_date_idx
       ON ${s}.expense_change_history(expense_id, changed_at, id)`,
      `CREATE TABLE ${s}.invoice_settings (
        id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
        mode varchar(20) NOT NULL DEFAULT 'disabled'
          CHECK (mode IN ('disabled', 'simulation')),
        fiscal_name varchar(180), tax_id varchar(13),
        fiscal_regime_code varchar(3) REFERENCES public.sat_fiscal_regimes(code),
        fiscal_postal_code varchar(5),
        default_series varchar(25) NOT NULL DEFAULT 'A',
        next_internal_folio bigint NOT NULL DEFAULT 1 CHECK (next_internal_folio > 0),
        prices_include_tax boolean,
        currency_code varchar(3) NOT NULL DEFAULT 'MXN' CHECK (currency_code = 'MXN'),
        is_active boolean NOT NULL DEFAULT false,
        updated_by_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
        created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
        CHECK (tax_id IS NULL OR tax_id ~ '^[A-ZÑ&]{3,4}[0-9]{2}(0[1-9]|1[0-2])(0[1-9]|[12][0-9]|3[01])[A-Z0-9]{2}[0-9A]$'),
        CHECK (tax_id IS NULL OR tax_id NOT IN ('XAXX010101000', 'XEXX010101000')),
        CHECK (fiscal_postal_code IS NULL OR fiscal_postal_code ~ '^[0-9]{5}$'),
        CHECK (fiscal_regime_code IS NULL OR fiscal_regime_code ~ '^[0-9]{3}$'),
        CHECK (default_series ~ '^[A-Z0-9_-]{1,25}$')
      )`,
      `INSERT INTO ${s}.invoice_settings(id) VALUES (1)`,
      `CREATE TABLE ${s}.invoice_settings_events (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        event_type varchar(30) NOT NULL CHECK (event_type IN ('profile_updated','mode_changed')),
        changed_fields varchar(50)[] NOT NULL,
        previous_values jsonb NOT NULL, new_values jsonb NOT NULL,
        actor_user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
        created_at timestamptz NOT NULL DEFAULT now(),
        CHECK (cardinality(changed_fields) > 0)
      )`,
      `CREATE TABLE ${s}.simulated_invoices (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        order_id uuid NOT NULL REFERENCES ${s}.orders(id) ON DELETE RESTRICT,
        status varchar(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','issued','cancelled','discarded')),
        series varchar(25), folio bigint CHECK (folio IS NULL OR folio > 0),
        issuer_fiscal_name varchar(180) NOT NULL, issuer_tax_id varchar(13) NOT NULL,
        issuer_fiscal_regime_code varchar(3) NOT NULL REFERENCES public.sat_fiscal_regimes(code),
        issuer_postal_code varchar(5) NOT NULL,
        receiver_fiscal_name varchar(180) NOT NULL, receiver_tax_id varchar(13) NOT NULL,
        receiver_fiscal_regime_code varchar(3) NOT NULL REFERENCES public.sat_fiscal_regimes(code),
        receiver_postal_code varchar(5) NOT NULL,
        cfdi_use_code varchar(4) NOT NULL REFERENCES public.sat_cfdi_uses(code),
        payment_form_code varchar(2) NOT NULL REFERENCES public.sat_payment_forms(code),
        payment_method_code varchar(3) NOT NULL REFERENCES public.sat_payment_methods(code),
        export_code varchar(2) NOT NULL DEFAULT '01' REFERENCES public.sat_export_codes(code),
        currency_code varchar(3) NOT NULL DEFAULT 'MXN' CHECK (currency_code = 'MXN'),
        prices_include_tax boolean NOT NULL,
        subtotal numeric(14,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
        transferred_tax numeric(14,2) NOT NULL DEFAULT 0 CHECK (transferred_tax >= 0),
        total numeric(14,2) NOT NULL DEFAULT 0 CHECK (total >= 0),
        issued_at timestamptz, cancelled_at timestamptz, discarded_at timestamptz,
        created_by_user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
        updated_by_user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
        issued_by_user_id uuid REFERENCES public.users(id) ON DELETE RESTRICT,
        cancelled_by_user_id uuid REFERENCES public.users(id) ON DELETE RESTRICT,
        discarded_by_user_id uuid REFERENCES public.users(id) ON DELETE RESTRICT,
        created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
        CHECK ((status='draft' AND series IS NULL AND folio IS NULL AND issued_at IS NULL AND cancelled_at IS NULL AND discarded_at IS NULL) OR
               (status='discarded' AND series IS NULL AND folio IS NULL AND issued_at IS NULL AND cancelled_at IS NULL AND discarded_at IS NOT NULL) OR
               (status='issued' AND series IS NOT NULL AND folio IS NOT NULL AND issued_at IS NOT NULL AND cancelled_at IS NULL AND discarded_at IS NULL) OR
               (status='cancelled' AND series IS NOT NULL AND folio IS NOT NULL AND issued_at IS NOT NULL AND cancelled_at IS NOT NULL AND discarded_at IS NULL)),
        UNIQUE(series, folio)
      )`,
      `CREATE UNIQUE INDEX simulated_invoices_open_order_unique
       ON ${s}.simulated_invoices(order_id) WHERE status IN ('draft','issued')`,
      `CREATE INDEX simulated_invoices_status_date_idx
       ON ${s}.simulated_invoices(status, created_at DESC, id DESC)`,
      `CREATE TABLE ${s}.simulated_invoice_items (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        invoice_id uuid NOT NULL REFERENCES ${s}.simulated_invoices(id) ON DELETE CASCADE,
        order_item_id uuid REFERENCES ${s}.order_items(id) ON DELETE SET NULL,
        position integer NOT NULL CHECK (position > 0), description varchar(300) NOT NULL,
        product_service_code varchar(8), unit_code varchar(3), unit_name varchar(80) NOT NULL,
        quantity numeric(14,3) NOT NULL CHECK (quantity > 0),
        unit_price numeric(14,2) NOT NULL CHECK (unit_price >= 0),
        tax_object_code varchar(2) NOT NULL REFERENCES public.sat_tax_objects(code),
        tax_code varchar(3) REFERENCES public.sat_taxes(code),
        factor_type_code varchar(10) REFERENCES public.sat_factor_types(code),
        tax_rate numeric(10,6), base_amount numeric(14,2) NOT NULL CHECK (base_amount >= 0),
        tax_amount numeric(14,2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
        total numeric(14,2) NOT NULL CHECK (total >= 0),
        CHECK ((tax_object_code = '01' AND tax_code IS NULL AND factor_type_code IS NULL AND tax_rate IS NULL AND tax_amount = 0)
          OR (tax_object_code = '02' AND tax_code IS NOT NULL AND factor_type_code IS NOT NULL))
      )`,
      `CREATE INDEX simulated_invoice_items_invoice_idx
       ON ${s}.simulated_invoice_items(invoice_id, position, id)`,
      `CREATE TABLE ${s}.simulated_invoice_events (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        invoice_id uuid NOT NULL REFERENCES ${s}.simulated_invoices(id) ON DELETE CASCADE,
        event_type varchar(20) NOT NULL CHECK (event_type IN ('created','updated','issued','cancelled','discarded')),
        details jsonb NOT NULL DEFAULT '{}'::jsonb,
        actor_user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
        created_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX simulated_invoice_events_invoice_date_idx
       ON ${s}.simulated_invoice_events(invoice_id, created_at, id)`,
      `CREATE TABLE ${s}.employees (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), employee_number bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
        full_name varchar(180) NOT NULL, email citext, phone varchar(30), hired_on date,
        base_salary numeric(14,2) NOT NULL DEFAULT 0 CHECK (base_salary >= 0), is_active boolean NOT NULL DEFAULT true,
        created_by_user_id uuid NOT NULL REFERENCES public.users(id),
        created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE ${s}.payroll_periods (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), starts_on date NOT NULL, ends_on date NOT NULL,
        status varchar(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed','cancelled')),
        created_by_user_id uuid NOT NULL REFERENCES public.users(id), created_at timestamptz NOT NULL DEFAULT now(),
        CHECK (ends_on >= starts_on), UNIQUE(starts_on, ends_on)
      )`,
      `CREATE TABLE ${s}.payroll_movements (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), period_id uuid NOT NULL REFERENCES ${s}.payroll_periods(id) ON DELETE CASCADE,
        employee_id uuid NOT NULL REFERENCES ${s}.employees(id),
        movement_type varchar(20) NOT NULL CHECK (movement_type IN ('earning','deduction')),
        concept varchar(180) NOT NULL, amount numeric(14,2) NOT NULL CHECK (amount > 0),
        created_by_user_id uuid NOT NULL REFERENCES public.users(id), created_at timestamptz NOT NULL DEFAULT now()
      )`,
    ];
    statements.push(
      ...historyOrderStatements(s),
      ...orderMileageStatements(s),
      ...historyTrackingStatements(s),
      ...orderReminderStatements(s),
      ...orderAssigneeStatements(s),
      ...orderSupplyRequestStatements(s),
      ...orderObservationStatements(s),
      orderWorkOverrideStatement(s),
    );
    return includeSimulatedInvoices
      ? statements
      : statements.filter((statement) => !statement.includes('simulated_invoice'));
  }
}
