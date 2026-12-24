/**
 * Admin leads management actions - barrel re-exports
 *
 * All actions are split into focused files:
 * - admin-leads-list.ts     — getLeadsAction, getLeadByIdAction, getLeadsStatsAction
 * - admin-leads-create.ts   — createLeadAction
 * - admin-leads-update.ts   — updateLeadAction, updateLeadStatusAction
 * - admin-leads-delete.ts   — deleteLeadAction
 * - admin-leads-contact.ts  — addContactLogAction, getContactLogAction
 * - admin-leads-callback.ts — setLeadCallbackAction, closeLeadCallbackAction
 * - admin-leads-whatsapp.ts — sendWhatsAppFlowAction, sendWhatsAppTextAction
 *
 * Each file has its own "use server" directive.
 */

export { getLeadsAction, getLeadByIdAction, getLeadsStatsAction } from "./admin-leads-list";
export { createLeadAction } from "./admin-leads-create";
export { updateLeadAction, updateLeadStatusAction } from "./admin-leads-update";
export { deleteLeadAction } from "./admin-leads-delete";
export { addContactLogAction, getContactLogAction } from "./admin-leads-contact";
export { setLeadCallbackAction, closeLeadCallbackAction } from "./admin-leads-callback";
export { sendWhatsAppFlowAction, sendWhatsAppTextAction } from "./admin-leads-whatsapp";
