"use strict";

const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);

module.exports = {
  async handleWebhook(ctx) {
    const signature = ctx.request.headers["stripe-signature"];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event;

    try {
      const rawBody =
        ctx.request.body?.[Symbol.for("unparsedBody")] ||
        ctx.request.rawBody ||
        JSON.stringify(ctx.request.body);

      event = stripe.webhooks.constructEvent(
        rawBody,
        signature,
        webhookSecret
      );
    } catch (error) {
      console.error("Webhook signature verification failed:", error.message);

      ctx.status = 400;
      ctx.body = {
        error: `Webhook Error: ${error.message}`,
      };
      return;
    }

    try {
        console.log("WEBHOOK EVENT RECEIVED:", event.type);
      if (event.type === "checkout.session.completed") {
        const session = event.data.object;
        console.log("CHECKOUT SESSION METADATA:", session.metadata);

        const orderDocumentId = session.metadata?.orderDocumentId;

        if (!orderDocumentId) {
          ctx.status = 400;
          ctx.body = {
            error: "Missing orderDocumentId in metadata",
          };
          return;
        }

        const order = await strapi.documents("api::order.order").findOne({
          documentId: orderDocumentId,
        });

        if (!order) {
          ctx.status = 404;
          ctx.body = {
            error: "Order not found",
          };
          return;
        }

        if (order.orderStatus === "paid") {
          ctx.body = {
            received: true,
            message: "Order already marked paid",
          };
          return;
        }

        await strapi.documents("api::order.order").update({
          documentId: orderDocumentId,
          data: {
            orderStatus: "paid",
            stripeSessionId: session.id,
            purchaseTimestamp: new Date(),
          },
          status: "published",
        });

        console.log(`ORDER PAID: ${orderDocumentId}`);
      }

      ctx.body = {
        received: true,
      };
    } catch (error) {
      console.error("Webhook handling error:", error);

      ctx.status = 500;
      ctx.body = {
        error: "Webhook handler failed",
        details: error.message,
      };
    }
  },
};