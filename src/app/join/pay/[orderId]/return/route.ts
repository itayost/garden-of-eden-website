import type { NextRequest } from "next/server";
import { returnRedirect } from "@/lib/payments/page-settlement";
import { respondToPelecardReturn } from "@/features/enrollment/lib/pelecard-return";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ orderId: string }>;
}

/**
 * Where Pelecard sends the parent's top window when the payment page ends
 * (GoodURL and ErrorURL). Nothing changes until Pelecard confirms it.
 */
export async function GET(request: NextRequest, context: RouteContext) {
  const { orderId } = await context.params;
  return respondToPelecardReturn(request, orderId, request.nextUrl.searchParams, returnRedirect);
}

/** Pelecard posts here instead when FeedbackDataTransferMethod is POST. */
export async function POST(request: NextRequest, context: RouteContext) {
  const { orderId } = await context.params;
  return respondToPelecardReturn(request, orderId, await request.text(), returnRedirect);
}
