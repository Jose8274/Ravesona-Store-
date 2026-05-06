"use strict";

module.exports = {
  routes: [
    {
      method: "GET",
      path: "/auth-handoff/demo-token",
      handler: "auth-handoff.createDemoToken",
      config: {
        auth: false,
      },
    },
    {
      method: "GET",
      path: "/auth-handoff/verify",
      handler: "auth-handoff.verifyToken",
      config: {
        auth: false,
      },
    },
  ],
};