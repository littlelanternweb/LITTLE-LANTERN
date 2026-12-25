import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/db";
import { safeCompareHex } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      console.error("RAZORPAY_WEBHOOK_SECRET is not configured");
      return new NextResponse("Webhook secret not configured", { status: 500 });
    }

    const bodyText = await req.text();
    const signature = req.headers.get("x-razorpay-signature");

    if (!signature) {
      return new NextResponse("Missing signature", { status: 400 });
    }

    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(bodyText)
      .digest("hex");

    if (!safeCompareHex(expectedSignature, signature)) {
      return new NextResponse("Invalid signature", { status: 400 });
    }

    const event = JSON.parse(bodyText);

    if (event.event === "subscription.charged") {
      const subscriptionId = event.payload.subscription.entity.id;
      const paymentId = event.payload.payment.entity.id;
      const amount = event.payload.payment.entity.amount / 100;

      const specialist = await prisma.specialist.findUnique({
        where: { subscriptionId }
      });

      if (specialist) {
        await prisma.specialist.update({
          where: { id: specialist.id },
          data: {
            subscriptionStatus: "ACTIVE",
            isActive: true, // Activate the account when subscription is paid
            nextBillingDate: new Date(event.payload.subscription.entity.current_end * 1000)
          }
        });

        await prisma.subscriptionLog.create({
          data: {
            specialistId: specialist.id,
            razorpayPaymentId: paymentId,
            amount: amount,
            status: "SUCCESS"
          }
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook Error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
