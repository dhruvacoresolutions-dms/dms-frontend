/**
 * Permission catalog for the frontend gate system.
 *
 * Backend (`GET /api/v1/me/access`) is the source of truth and issues codes
 * shaped `RESOURCE_ACTION` (e.g. `USER_VIEW`, `PERMISSION_VIEW`). Codes are
 * treated as opaque strings here — this module only gives developers typed,
 * discoverable constants plus a normalizer so equivalent spellings
 * (`USER_VIEW`, `USER.VIEW`, `user-view`) compare equal.
 *
 * Frontend gates are UX-only (visibility / access guidance). Hiding or
 * disabling UI never replaces backend authorization.
 */

/** Developer-facing action verbs. Aliases resolve to the backend verb. */
export const ACTION_ALIASES = {
  VIEW: "VIEW",
  LIST: "LIST",
  CREATE: "CREATE",
  EDIT: "UPDATE",
  UPDATE: "UPDATE",
  DELETE: "DELETE",
  STATUS: "STATUS",
  ASSIGN: "ASSIGN",
  APPROVE: "APPROVE",
  REJECT: "REJECT",
  EXPORT: "EXPORT",
  IMPORT: "IMPORT",
  DOWNLOAD: "DOWNLOAD",
  SUBMIT: "SUBMIT",
  MANAGE: "MANAGE",
  ACCESS: "ACCESS",
} as const

export type PermissionAction = keyof typeof ACTION_ALIASES

/**
 * Normalize any permission spelling to the canonical backend form.
 * `USER.VIEW`, `user-view`, `USER:VIEW` → `USER_VIEW`.
 */
export function normalizePermissionCode(code: string): string {
  return code
    .trim()
    .toUpperCase()
    .replace(/[\s.:/\-]+/g, "_")
}

/** Resolve a developer-facing action to the backend verb (`EDIT` → `UPDATE`). */
export function resolveActionVerb(action: string): string {
  const key = action.trim().toUpperCase()
  return (ACTION_ALIASES as Record<string, string>)[key] ?? key
}

/** Build a canonical code from module + action: `("USER", "EDIT")` → `USER_UPDATE`. */
export function buildPermissionCode(module: string, action: string): string {
  return normalizePermissionCode(`${module}_${resolveActionVerb(action)}`)
}

export type ModuleActionRef = { module: string; action: string }

/** Accept a raw code string or a module/action ref; return the canonical code. */
export function resolveRequiredCode(input: string | ModuleActionRef): string {
  if (typeof input === "string") return normalizePermissionCode(input)
  return buildPermissionCode(input.module, input.action)
}

/**
 * Per-module permission tables. Values are the exact backend codes
 * (confirmed from `GET /api/v1/me/access`), written in code form.
 */
export const PERMISSIONS = {
  DASHBOARD: {
    VIEW: "DASHBOARD_VIEW",
  },
  USER: {
    VIEW: "USER_VIEW",
    CREATE: "USER_CREATE",
    UPDATE: "USER_UPDATE",
    DELETE: "USER_DELETE",
    STATUS: "USER_STATUS",
  },
  EMPLOYEE: {
    VIEW: "EMPLOYEE_VIEW",
    CREATE: "EMPLOYEE_CREATE",
    UPDATE: "EMPLOYEE_UPDATE",
    EXPORT: "EMPLOYEE_EXPORT",
    IMPORT: "EMPLOYEE_IMPORT",
    GEOGRAPHY_IMPORT: "EMPLOYEE_GEOGRAPHY_IMPORT",
    LOGIN_MANAGE: "EMPLOYEE_LOGIN_MANAGE",
  },
  ROLE: {
    VIEW: "ROLE_VIEW",
    CREATE: "ROLE_CREATE",
    UPDATE: "ROLE_UPDATE",
    DELETE: "ROLE_DELETE",
    ASSIGN: "ROLE_ASSIGN",
    PERMISSION_ASSIGN: "ROLE_PERMISSION_ASSIGN",
  },
  PERMISSION_SET: {
    VIEW: "PERMISSION_SET_VIEW",
    CREATE: "PERMISSION_SET_CREATE",
    UPDATE: "PERMISSION_SET_UPDATE",
    DELETE: "PERMISSION_SET_DELETE",
    ASSIGN: "PERMISSION_SET_ASSIGN",
  },
  PERMISSION: {
    VIEW: "PERMISSION_VIEW",
  },
  ACCESS_ASSIGNMENT: {
    VIEW: "ACCESS_ASSIGNMENT_VIEW",
    CREATE: "ACCESS_ASSIGNMENT_CREATE",
    DELETE: "ACCESS_ASSIGNMENT_DELETE",
  },
  COMPANY: {
    PROFILE_VIEW: "COMPANY_PROFILE_VIEW",
    PROFILE_UPDATE: "COMPANY_PROFILE_UPDATE",
    EXPORT: "COMPANY_EXPORT",
  },
  DEPARTMENT: {
    VIEW: "DEPARTMENT_VIEW",
    CREATE: "DEPARTMENT_CREATE",
    UPDATE: "DEPARTMENT_UPDATE",
    EXPORT: "DEPARTMENT_EXPORT",
    IMPORT: "DEPARTMENT_IMPORT",
  },
  DESIGNATION: {
    VIEW: "DESIGNATION_VIEW",
    CREATE: "DESIGNATION_CREATE",
    UPDATE: "DESIGNATION_UPDATE",
    EXPORT: "DESIGNATION_EXPORT",
    IMPORT: "DESIGNATION_IMPORT",
  },
  GEOGRAPHY: {
    VIEW: "GEOGRAPHY_VIEW",
    CREATE: "GEOGRAPHY_CREATE",
    UPDATE: "GEOGRAPHY_UPDATE",
    DELETE: "GEOGRAPHY_DELETE",
    ASSIGN: "GEOGRAPHY_ASSIGN",
    EXPORT: "GEOGRAPHY_EXPORT",
    IMPORT: "GEOGRAPHY_IMPORT",
  },
  PRODUCT: {
    VIEW: "PRODUCT_VIEW",
    CREATE: "PRODUCT_CREATE",
    UPDATE: "PRODUCT_UPDATE",
    EXPORT: "PRODUCT_EXPORT",
    IMPORT: "PRODUCT_IMPORT",
    SUPPORTING_MASTER_VIEW: "PRODUCT_SUPPORTING_MASTER_VIEW",
    SUPPORTING_MASTER_CREATE: "PRODUCT_SUPPORTING_MASTER_CREATE",
    SUPPORTING_MASTER_UPDATE: "PRODUCT_SUPPORTING_MASTER_UPDATE",
    SUPPORTING_MASTER_IMPORT: "PRODUCT_SUPPORTING_MASTER_IMPORT",
    SUPPORTING_MASTER_STATUS: "PRODUCT_SUPPORTING_MASTER_STATUS",
  },
  /**
   * Customer module (`CUSTOMER_MASTER`). The backend exposes exactly two
   * codes — read and manage — so every mutating action below resolves to
   * `CUSTOMER_MASTER_MANAGE` while export resolves to the read code.
   */
  CUSTOMER: {
    VIEW: "CUSTOMER_MASTER_VIEW",
    MANAGE: "CUSTOMER_MASTER_MANAGE",
    CREATE: "CUSTOMER_MASTER_MANAGE",
    UPDATE: "CUSTOMER_MASTER_MANAGE",
    STATUS: "CUSTOMER_MASTER_MANAGE",
    IMPORT: "CUSTOMER_MASTER_MANAGE",
    BOOTSTRAP: "CUSTOMER_MASTER_MANAGE",
    EXPORT: "CUSTOMER_MASTER_VIEW",
    /** Lifecycle approval + KYC/bank entry review. */
    APPROVE: "CUSTOMER_APPROVE",
  },
  SUPPLIER: {
    VIEW: "SUPPLIER_VIEW",
    CREATE: "SUPPLIER_CREATE",
    UPDATE: "SUPPLIER_UPDATE",
    STATUS: "SUPPLIER_STATUS",
    EXPORT: "SUPPLIER_EXPORT",
    IMPORT: "SUPPLIER_IMPORT",
  },
  GODOWN: {
    VIEW: "GODOWN_VIEW",
    CREATE: "GODOWN_CREATE",
    UPDATE: "GODOWN_UPDATE",
    STATUS: "GODOWN_STATUS",
  },
  STOCK_ADJUSTMENT: {
    VIEW: "STOCK_ADJUSTMENT_VIEW",
    CREATE: "STOCK_ADJUSTMENT_CREATE",
    APPROVE: "STOCK_ADJUSTMENT_APPROVE",
    IMPORT: "STOCK_ADJUSTMENT_IMPORT",
  },
  STOCK_TRANSFER: {
    VIEW: "STOCK_TRANSFER_VIEW",
    CREATE: "STOCK_TRANSFER_CREATE",
    APPROVE: "STOCK_TRANSFER_APPROVE",
  },
  STOCK_SUMMARY: {
    VIEW: "STOCK_SUMMARY_VIEW",
  },
  DISTRIBUTOR: {
    VIEW: "DISTRIBUTOR_VIEW",
    CREATE: "DISTRIBUTOR_CREATE",
    UPDATE: "DISTRIBUTOR_UPDATE",
    STATUS: "DISTRIBUTOR_STATUS",
    EXPORT: "DISTRIBUTOR_EXPORT",
    IMPORT: "DISTRIBUTOR_IMPORT",
    MASTER_VIEW: "DISTRIBUTOR_MASTER_VIEW",
    MASTER_CREATE: "DISTRIBUTOR_MASTER_CREATE",
    MASTER_UPDATE: "DISTRIBUTOR_MASTER_UPDATE",
    MASTER_STATUS: "DISTRIBUTOR_MASTER_STATUS",
    BANK_VIEW: "DISTRIBUTOR_BANK_VIEW",
    BANK_UPDATE: "DISTRIBUTOR_BANK_UPDATE",
    LOGIN_MANAGE: "DISTRIBUTOR_LOGIN_MANAGE",
    LOGIN_BULK_CREDENTIALS: "DISTRIBUTOR_LOGIN_BULK_CREDENTIALS",
  },
  COMPANY_CALENDAR: {
    VIEW: "COMPANY_CALENDAR_VIEW",
    MANAGE: "COMPANY_CALENDAR_MANAGE",
    IMPORT: "COMPANY_CALENDAR_IMPORT",
  },
  /**
   * Sales Force Automation visit planning (`VISIT_PLAN` module).
   * - VIEW    read own/team plans and unplanned customer lookups
   * - CREATE  create, edit and withdraw/resubmit own plans
   * - MANAGE  create on an employee's behalf and edit APPROVED plans
   * - APPROVE approve or reject a pending plan (direct manager/super admin)
   */
  VISIT_PLAN: {
    VIEW: "VISIT_PLAN_VIEW",
    CREATE: "VISIT_PLAN_CREATE",
    MANAGE: "VISIT_PLAN_MANAGE",
    APPROVE: "VISIT_PLAN_APPROVE",
  },
  /**
   * Sales Force Automation recurring coverage planning (`COVERAGE_PLAN`).
   * - VIEW    read own/team coverage templates and generated visit plans
   * - CREATE  submit a Monday–Saturday template for yourself, edit and
   *           resubmit your own rejected/withdrawn template
   * - MANAGE  create on an employee's behalf, edit approved templates and
   *           cancel a plan
   * - APPROVE approve or reject a pending template (direct manager/super admin)
   */
  COVERAGE_PLAN: {
    VIEW: "COVERAGE_PLAN_VIEW",
    CREATE: "COVERAGE_PLAN_CREATE",
    MANAGE: "COVERAGE_PLAN_MANAGE",
    APPROVE: "COVERAGE_PLAN_APPROVE",
  },
  /**
   * SFA in-app campaigns (`CAMPAIGN` module, migration V60).
   * - VIEW   SFA feed visibility (employees)
   * - MANAGE admin create / edit / publish / cancel — also the read
   *          permission for `GET /api/v1/campaigns`, which is ADMIN_WEB only
   */
  CAMPAIGN: {
    VIEW: "CAMPAIGN_VIEW",
    MANAGE: "CAMPAIGN_MANAGE",
  },
  /**
   * HRMS attendance administration (`SALES_EXECUTION` module, V61/V62).
   * Reads accept either ADMIN_VIEW (whole company) or TEAM_VIEW (direct
   * reports only) — the backend resolves which applies per request.
   */
  ATTENDANCE: {
    /** Read every employee's attendance (HR / admin). */
    ADMIN_VIEW: "ATTENDANCE_ADMIN_VIEW",
    /** Read direct reports' attendance only (managers). */
    TEAM_VIEW: "ATTENDANCE_TEAM_VIEW",
    /** Read shift definitions and assignments. */
    SHIFT_VIEW: "ATTENDANCE_SHIFT_VIEW",
    /** Create / update / deactivate shifts and manage assignments. */
    SHIFT_MANAGE: "ATTENDANCE_SHIFT_MANAGE",
    /** Read the correction queue and approve / reject requests. */
    CORRECTION_MANAGE: "ATTENDANCE_CORRECTION_MANAGE",
    /** Withdraw an approved or rejected correction (undoes its change). */
    CORRECTION_REVOKE: "ATTENDANCE_CORRECTION_REVOKE",
    /** Read and update company attendance settings. */
    SETTINGS_MANAGE: "ATTENDANCE_SETTINGS_MANAGE",
  },
  /**
   * Leave management (`SALES_EXECUTION` module, V64). Admin web uses
   * VIEW_ALL / APPROVE / MANAGE; VIEW_OWN and APPLY are the SFA self-service
   * codes and are listed here so the catalog stays complete.
   */
  LEAVE: {
    VIEW_OWN: "LEAVE_VIEW_OWN",
    APPLY: "LEAVE_APPLY",
    VIEW_ALL: "LEAVE_VIEW_ALL",
    APPROVE: "LEAVE_APPROVE",
    MANAGE: "LEAVE_MANAGE",
  },
  /**
   * Primary orders — distributor purchase orders on mapped suppliers
   * (`PRIMARY_ORDER` module, V65). Separate from secondary order booking.
   */
  PRIMARY_ORDER: {
    VIEW: "PRIMARY_ORDER_VIEW",
    CREATE: "PRIMARY_ORDER_CREATE",
    CHANGE_REQUEST: "PRIMARY_ORDER_CHANGE_REQUEST",
    MANAGE: "PRIMARY_ORDER_MANAGE",
  },
  SUPPLIER_MAPPING: {
    VIEW: "SUPPLIER_MAPPING_VIEW",
    MANAGE: "SUPPLIER_MAPPING_MANAGE",
  },
  /** Secondary (sales) order booking per distributor. */
  ORDER: {
    VIEW: "ORDER_VIEW",
    CREATE: "ORDER_CREATE",
    UPDATE: "ORDER_UPDATE",
    CANCEL: "ORDER_CANCEL",
  },
  ACCOUNTING_PERIOD: {
    CLOSE: "ACCOUNTING_PERIOD_CLOSE",
    REOPEN: "ACCOUNTING_PERIOD_REOPEN",
  },
  VISIT_RADIUS: {
    VIEW: "VISIT_RADIUS_VIEW",
    MANAGE: "VISIT_RADIUS_MANAGE",
  },
  CLAIM_POLICY: {
    VIEW: "CLAIM_POLICY_VIEW",
    MANAGE: "CLAIM_POLICY_MANAGE",
  },
  INTEGRATION: {
    VIEW: "INTEGRATION_VIEW",
    MANAGE: "INTEGRATION_MANAGE",
  },
  FILE: {
    IMPORT_DOWNLOAD: "IMPORT_FILE_DOWNLOAD",
  },
} as const

export type PermissionModule = keyof typeof PERMISSIONS
