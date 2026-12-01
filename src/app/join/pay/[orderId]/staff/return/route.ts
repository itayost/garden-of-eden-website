import type { NextRequest } from "next/server";
import { staffReturnRedirect } from "@/lib/payments/page-settlement";
import { respondToPelecardReturn } from "@/features/enrollment/lib/pelecard-return";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ orderId: string }>;
}

/**
 * Where Pelecard sends the Admin's top window after a card typed on the
 * parent's behalf. It settles exactly like the parent's return (nothing
 * changes until Pelecard confirms) and goes back to the staff card page,
 * which checks the role and shows the result.
 */
export async function GET(request: NextRequest, context: RouteContext) {
  const { orderId } = await context.params;
  return respondToPelecardReturn(request, orderId, request.nextUrl.searchParams, staffReturnRedirect);
}

/** Pelecard posts here instead when FeedbackDataTransferMethod is POST. */
export async function POST(request: NextRequest, context: RouteContext) {
  const { orderId } = await context.params;
  return respondToPelecardReturn(request, orderId, await request.text(), staffReturnRedirect);
}
