import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { jwt } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { MongoClient } from "mongodb";

const { MONGODB_URI, DB_NAME, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env;

if (!MONGODB_URI || !DB_NAME) {
  throw new Error("Set MONGODB_URI and DB_NAME to configure GearShed authentication.");
}

if (GOOGLE_CLIENT_ID && !GOOGLE_CLIENT_SECRET) {
  throw new Error("Set GOOGLE_CLIENT_SECRET when GOOGLE_CLIENT_ID is configured.");
}

const client =
  process.env.NODE_ENV === "development"
    ? (globalThis.__gearShedMongoClient ??= new MongoClient(MONGODB_URI))
    : new MongoClient(MONGODB_URI);

const db = client.db(DB_NAME);

function validateRole(role) {
  if (role !== "customer" && role !== "owner") {
    throw new APIError("BAD_REQUEST", {
      message: "Choose Customer or Equipment owner as your account type.",
    });
  }
}

function validatePhotoUrl(value) {
  if (value == null || value === "") return;
  const url = URL.parse(value);

  if (!url || !["https:", "http:"].includes(url.protocol) || url.username || url.password) {
    throw new APIError("BAD_REQUEST", { message: "Enter a valid HTTP or HTTPS photo URL." });
  }
}

export const auth = betterAuth({
  appName: "GearShed",
  baseURL: process.env.BETTER_AUTH_URL,
  database: mongodbAdapter(db),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
  },
  socialProviders: GOOGLE_CLIENT_ID
    ? { google: { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET } }
    : {},
  user: {
    additionalFields: {
      role: { type: "string", required: false, defaultValue: "customer", input: true },
      phone: { type: "string", required: false, input: true },
      address: { type: "string", required: false, input: true },
    },
  },
  hooks: {
    before: createAuthMiddleware(async ({ path, body }) => {
      if (path === "/sign-up/email" || path === "/change-password" || path === "/reset-password") {
        const password = path === "/sign-up/email" ? body?.password : body?.newPassword;
        if (typeof password !== "string" || password.length < 6 ||
            !/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
          throw new APIError("BAD_REQUEST", {
            message: "Use at least 6 characters with an uppercase and a lowercase letter.",
          });
        }
      }
    }),
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const role = user.role === undefined ? "customer" : user.role;
          validateRole(role);
          validatePhotoUrl(user.image);
          return { data: { ...user, role } };
        },
      },
      update: {
        before: async (user) => {
          if (user.role !== undefined) validateRole(user.role);
          validatePhotoUrl(user.image);
        },
      },
    },
  },
  plugins: [
    jwt({
      jwt: {
        definePayload: ({ user }) => ({ role: user.role ?? "customer" }),
      },
    }),
    nextCookies(),
  ],
});
