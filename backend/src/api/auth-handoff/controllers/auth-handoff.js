"use strict";

const jwt = require("jsonwebtoken");

const DEMO_USERS = [
  {
    userId: "user_123",
    name: "Nova User",
  },
  {
    userId: "user_456",
    name: "Wolf User",
  },
];

function getSecret() {
  const secret = process.env.HANDOFF_TOKEN_SECRET;
  console.log("HANDOFF TOKEN SECRET:", process.env.HANDOFF_TOKEN_SECRET);

  if (!secret) {
    throw new Error("Missing HANDOFF_TOKEN_SECRET in .env");
  }

  return secret;
}

module.exports = {
  async createDemoToken(ctx) {
    try {
      const userId = ctx.query.userId || "user_123";

      const demoUser = DEMO_USERS.find((user) => user.userId === userId);

      if (!demoUser) {
        ctx.status = 400;
        ctx.body = {
          error: "Invalid demo userId",
        };
        return;
      }

      const token = jwt.sign(
        {
          userId: demoUser.userId,
          name: demoUser.name,
          type: "ravesona_store_handoff",
        },
        getSecret(),
        {
          expiresIn: "15m",
          issuer: "game.ravesona.com",
          audience: "store.ravesona.com",
        }
      );

      ctx.body = {
        token,
        userId: demoUser.userId,
        name: demoUser.name,
        handoffUrl: `${process.env.FRONTEND_URL}/?token=${token}`,
      };
    } catch (error) {
      console.error("Demo token error:", error);

      ctx.status = 500;
      ctx.body = {
        error: "Could not create demo token",
        details: error.message,
      };
    }
  },

  async verifyToken(ctx) {
    try {
      const authHeader = ctx.request.headers.authorization || "";

      if (!authHeader.startsWith("Bearer ")) {
        ctx.status = 401;
        ctx.body = {
          error: "Missing Bearer token",
        };
        return;
      }

      const token = authHeader.replace("Bearer ", "");

      const payload = jwt.verify(token, getSecret(), {
        issuer: "game.ravesona.com",
        audience: "store.ravesona.com",
      });

      ctx.body = {
        valid: true,
        userId: payload.userId,
        name: payload.name,
      };
    } catch (error) {
      console.error("Token verification error:", error.message);

      ctx.status = 401;
      ctx.body = {
        valid: false,
        error: "Invalid or expired token",
      };
    }
  },
};