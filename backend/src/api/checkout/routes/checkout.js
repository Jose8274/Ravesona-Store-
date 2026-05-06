"use strict";

module.exports = {
  routes: [
    {
      method: "POST",
      path: "/checkout/create-session",
      handler: "checkout.createSession",
      config: {
        auth: false,
      },
    },
  ],
};