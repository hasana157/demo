# ZahaEd

Multi-academy management website: public landing page, academy registration, pricing, and an app for
academy owners and teachers (attendance, fees, daily tests and marks, reports, flagged students).
Next.js 14 + TypeScript + Tailwind CSS + lucide-react. All text is in English.

## Run locally
```
npm install
npm run dev     # http://localhost:3000
```

## Deploy on Vercel
1. Push this folder to GitHub, import it in Vercel (Framework: Next.js), press Deploy.
2. Optional environment variables (Project Settings -> Environment Variables):
   - `NEXT_PUBLIC_JAZZCASH_NUMBER`, `NEXT_PUBLIC_EASYPAISA_NUMBER`, `NEXT_PUBLIC_ACCOUNT_TITLE` - where academies send payments
   - `NEXT_PUBLIC_SUPPORT_WHATSAPP` - your WhatsApp number (shown on the billing page)

## Your logo
Replace `public/logo.svg` with your logo, or add `public/logo.png` and change `LOGO_SRC` in `lib/config.ts`.
Brand name, tagline, setup fee and the platform-admin login also live in `lib/config.ts`.
Plans, limits and prices live in `lib/plans.ts`.

## Demo logins (login page has one-click buttons)
| Role | Email | Password |
|---|---|---|
| Academy owner (Standard plan, sample data) | academy@demo.com | demo123 |
| Teacher (Ali Sir) | ali@demo.com | teacher123 |
| Free-plan academy with a pending payment | iqra@demo.com | demo123 |
| ZahaEd platform admin (you) | platform@zahaed.com | platform123 |

Change the platform admin login in `lib/config.ts` before sharing the link.

## IMPORTANT - what this version is
This is a working prototype. **All data is stored in each browser's localStorage.**
- A teacher's phone and the owner's laptop do NOT share data, and an academy registered on one device does not exist on another.
- Logins are demo-level, not secure. Do not put real student data in it.

Next step before real customers: move the data to Supabase (PostgreSQL + Auth). `supabase/schema.sql` is a
draft schema with `academy_id` on every table and Row Level Security. It is not connected or tested yet.
Data access is concentrated in `lib/store.tsx`, so that is the file to replace.

## Plans
| | Free | Standard | Premium |
|---|---|---|---|
| Price / month | Rs. 0 | Rs. 2,500 | Rs. 6,000 |
| Students / teachers | 40 / 2 | 150 / unlimited | 500 / unlimited |
| Attendance, fees, batches, WhatsApp/call/SMS buttons | yes | yes | yes |
| Daily tests, marks, remarks, reports (PDF), flagged students | - | yes | yes |
| Automatic messages and reports | - | - | coming soon |

Prices and limits are suggestions - edit `lib/plans.ts`. Paid plans expire after the purchased months and fall back to Free.

## Payments (JazzCash / Easypaisa)
Academies pick a plan, send the amount to your JazzCash/Easypaisa number, and enter the transaction ID.
You verify it in your wallet app and press **Approve** on the Platform page, which activates the plan.
Automatic gateway checkout needs a JazzCash/Easypaisa merchant account and server-side code; it is not included.

## Not included yet
Automatic WhatsApp/SMS sending (needs the WhatsApp Business API), parent portal, online fee collection from parents.
