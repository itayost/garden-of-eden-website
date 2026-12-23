/**
 * Admin user management actions - barrel re-exports
 *
 * All actions are split into focused files:
 * - admin-users-create.ts  — createUserAction
 * - admin-users-update.ts  — updateUserAction
 * - admin-users-account.ts — updateUserAccountAction
 * - admin-users-delete.ts  — softDeleteUserAction
 * - admin-users-bulk.ts    — bulkCreateUsersAction, BulkImportResult
 *
 * Each file has its own "use server" directive.
 */

export { createUserAction } from "./admin-users-create";
export { updateUserAction } from "./admin-users-update";
export { updateUserAccountAction } from "./admin-users-account";
export { softDeleteUserAction } from "./admin-users-delete";
export { bulkCreateUsersAction, type BulkImportResult } from "./admin-users-bulk";
export { bulkAssignBranchAction } from "./admin-users-branches";
export type { BulkAssignBranchInput } from "./admin-users-branches";
