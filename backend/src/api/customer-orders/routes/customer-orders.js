"use strict";

module.exports = {
  routes: [
    {
      method: "GET",
      path: "/customer-orders/my-orders",
      handler: "customer-orders.findMyOrders",
      config: {
        auth: false,
      },
    },
  ],
};