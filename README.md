# GearShed

An equipment rental marketplace. Owners list their gear, admins approve it, and customers search, book and pay for it online.

- Live site: https://gearshed-client.vercel.app
- API: https://gearshed-server.vercel.app
- Server repo: https://github.com/jannatejakia/gearshed-server

## Key features
- Email/password authentication with Better Auth and JWT
- Customer, Owner and Admin roles with separate dashboards
- Server-side search, filters, sorting and pagination
- Date based booking with Stripe Checkout
- Favorites, profile management, admin approvals
- Analytics charts, light and dark theme

## Packages
next, react, better-auth, mongodb, tailwindcss, daisyui, framer-motion, recharts, react-hot-toast, react-icons

## Run locally
1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in the values
3. `npm run dev`
