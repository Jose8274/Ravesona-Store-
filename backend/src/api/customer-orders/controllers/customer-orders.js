"use strict";

module.exports = {
  async findMyOrders(ctx) {
    try {
      const { userId } = ctx.query;

      if (!userId) {
        ctx.status = 400;
        ctx.body = {
          error: "Missing userId",
        };
        return;
      }

      const orders = await strapi.documents("api::order.order").findMany({
        filters: {
          userId: {
            $eq: userId,
          },
        },
        status: "published",
        sort: {
          createdAt: "desc",
        },
      });

      ctx.body = {
        data: orders,
      };
    } catch (error) {
      console.error("Error loading customer orders:", error);

      ctx.status = 500;
      ctx.body = {
        error: "Could not load customer orders",
        details: error.message,
      };
    }
  },
};