// ---- Brand ---------------------------------------------------------------
export const BRAND = "ZahaEd";
export const TAGLINE = "Helping academies teach, track, and grow.";

// Put your logo file in /public and change this path (png, svg, jpg or webp all work).
export const LOGO_SRC = "/logo.svg";

// ---- Platform owner (you) login for the prototype ------------------------
export const PLATFORM_LOGIN = { email: "platform@zahaed.com", password: "platform123" };

// ---- Demo accounts shown on the login page (prototype only) --------------
export const DEMO_ACCOUNTS = [
  { label: "Academy owner", hint: "Standard plan, sample data", email: "academy@demo.com", password: "demo123" },
  { label: "Teacher", hint: "Ali Sir - 1 batch", email: "ali@demo.com", password: "teacher123" },
  { label: "Free-plan academy", hint: "Empty academy on Free plan", email: "iqra@demo.com", password: "demo123" },
  { label: "Platform owner", hint: "You - approve payments", email: PLATFORM_LOGIN.email, password: PLATFORM_LOGIN.password },
];

// ---- Contact + payment accounts (set these in Vercel env vars) -----------
// NEXT_PUBLIC_SUPPORT_WHATSAPP, NEXT_PUBLIC_ACCOUNT_TITLE,
// NEXT_PUBLIC_JAZZCASH_NUMBER, NEXT_PUBLIC_EASYPAISA_NUMBER
export const SUPPORT_WHATSAPP = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP ?? "03XX XXXXXXX";
export const PAYMENT_ACCOUNTS = {
  jazzcash: {
    label: "JazzCash",
    title: process.env.NEXT_PUBLIC_ACCOUNT_TITLE ?? "ZahaEd",
    number: process.env.NEXT_PUBLIC_JAZZCASH_NUMBER ?? "03XX XXXXXXX",
  },
  easypaisa: {
    label: "Easypaisa",
    title: process.env.NEXT_PUBLIC_ACCOUNT_TITLE ?? "ZahaEd",
    number: process.env.NEXT_PUBLIC_EASYPAISA_NUMBER ?? "03XX XXXXXXX",
  },
} as const;

// Optional one-time onboarding fee (suggested - change freely)
export const SETUP_FEE = 5000;
