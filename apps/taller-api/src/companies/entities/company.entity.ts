import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { WorkshopLogoSize } from '../workshop-logo-size';

export const WORKSHOP_INFORMATION_LIMITS = {
  displayName: 150,
  contactAddress: 300,
  contactPhone: 40,
  contactEmail: 254,
} as const;

@Entity({ schema: 'public', name: 'companies' })
export class Company {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 150, unique: true })
  name!: string;

  @Column({
    name: 'display_name',
    type: 'varchar',
    length: WORKSHOP_INFORMATION_LIMITS.displayName,
    nullable: true,
  })
  displayName!: string | null;

  @Column({
    name: 'contact_address',
    type: 'varchar',
    length: WORKSHOP_INFORMATION_LIMITS.contactAddress,
    nullable: true,
  })
  contactAddress!: string | null;

  @Column({
    name: 'contact_phone',
    type: 'varchar',
    length: WORKSHOP_INFORMATION_LIMITS.contactPhone,
    nullable: true,
  })
  contactPhone!: string | null;

  @Column({
    name: 'contact_email',
    type: 'varchar',
    length: WORKSHOP_INFORMATION_LIMITS.contactEmail,
    nullable: true,
  })
  contactEmail!: string | null;

  @Column({ name: 'logo_public_id', type: 'text', nullable: true, unique: true })
  logoPublicId!: string | null;

  @Column({ name: 'logo_size', type: 'varchar', length: 6, default: 'medium' })
  logoSize!: WorkshopLogoSize;

  @Index({ unique: true })
  @Column({ name: 'schema_name', type: 'varchar', length: 63, unique: true })
  schemaName!: string;

  @Column({ name: 'login_code', type: 'varchar', length: 40, unique: true })
  loginCode!: string;

  @Column({ name: 'company_type_code', type: 'varchar', length: 30 })
  companyTypeCode!: string;

  @Column({ name: 'person_type_code', type: 'varchar', length: 20 })
  personTypeCode!: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ name: 'withholds_isr', type: 'boolean', default: false })
  withholdsIsr!: boolean;

  @Column({ name: 'withholds_iva', type: 'boolean', default: false })
  withholdsIva!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  get workshopDisplayName(): string {
    return this.displayName?.trim() || this.name;
  }
}
