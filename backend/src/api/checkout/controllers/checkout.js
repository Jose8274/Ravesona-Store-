"use strict";

const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);

module.exports = {
  async createSession(ctx) {
    try {
      const { items, userId } = ctx.request.body;

      if (!userId) {
        ctx.status = 400;
        ctx.body = { error: "Missing userId" };
        return;
      }

      if (!items || !Array.isArray(items) || items.length === 0) {
        ctx.status = 400;
        ctx.body = { error: "Cart is empty" };
        return;
      }

      const stripeLineItems = [];
      let totalCents = 0;
      let personalizedCard = null;

      for (const item of items) {
        const productId = Number(item.id);
        const quantity = Number(item.quantity || 1);

        if (!productId || quantity <= 0) {
          ctx.status = 400;
          ctx.body = { error: "Invalid cart item" };
          return;
        }

        const product = await strapi.documents("api::product.product").findFirst({
          filters: {
            id: productId,
          },
          status: "published",
        });

        if (!product) {
          ctx.status = 404;
          ctx.body = { error: `Product not found: ${productId}` };
          return;
        }

        if (!product.active) {
          ctx.status = 400;
          ctx.body = { error: `${product.name} is not active` };
          return;
        }

        if (product.productType === "personalized_card") {
          if (!product.finalized) {
            ctx.status = 400;
            ctx.body = { error: `${product.name} is not finalized` };
            return;
          }

          if (product.userId !== userId) {
            ctx.status = 403;
            ctx.body = { error: "You do not own this personalized card" };
            return;
          }

          personalizedCard = product;
        }

        const unitAmount = Number(product.priceCents);

        if (!Number.isInteger(unitAmount) || unitAmount <= 0) {
          ctx.status = 400;
          ctx.body = {
            error: `${product.name} has an invalid priceCents value`,
          };
          return;
        }

        totalCents += unitAmount * quantity;

        stripeLineItems.push({
          price_data: {
            currency: "usd",
            unit_amount: unitAmount,
            product_data: {
              name: product.name,
              description:
                product.productType === "personalized_card"
                  ? `Ravesona card: ${product.cardName || product.name}`
                  : "Ravesona store item",
              images: [
                product.displayImageUrl ||
                  product.imageUrl ||
                  "https://placehold.co/400x500?text=Ravesona",
              ],
            },
          },
          quantity,
        });
      }

      const order = await strapi.documents("api::order.order").create({
        data: {
          userId,
          ravesonaId: personalizedCard?.ravesonaId || "",
          season: personalizedCard?.season || null,
          cardName: personalizedCard?.cardName || "",
          orderStatus: "pending",
          totalCents,
          snapshotDisplayImageUrl:
            personalizedCard?.displayImageUrl || personalizedCard?.imageUrl || "",
          snapshotPrintImageUrl: personalizedCard?.printImageUrl || "",
          purchaseTimestamp: new Date(),
        },
        status: "published",
      });

      console.log("ORDER CREATED:", order);

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: stripeLineItems,
        success_url: `${process.env.FRONTEND_URL}/orders?success=true&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${process.env.FRONTEND_URL}/?canceled=true`,
        metadata: {
          orderDocumentId: order.documentId,
          userId,
          ravesonaId: personalizedCard?.ravesonaId || "",
          season: personalizedCard?.season ? String(personalizedCard.season) : "",
          cardName: personalizedCard?.cardName || "",
        },
      });

      await strapi.documents("api::order.order").update({
        documentId: order.documentId,
        data: {
          stripeSessionId: session.id,
        },
        status: "published",
      });

      ctx.body = {
        url: session.url,
      };
    } catch (error) {
      console.error("Stripe checkout error:", error);

      ctx.status = 500;
      ctx.body = {
        error: "Checkout failed",
        details: error.message,
      };
    }
  },
};