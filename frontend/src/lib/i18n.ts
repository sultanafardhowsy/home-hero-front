"use client";

import { useLanguage } from "@/components/language-provider";
import { formatMoney } from "@/lib/money";

/*
 * Bangla for text that comes from the server (service catalog, notifications,
 * error messages) plus date and number formatting. English is the source text,
 * so anything not listed here simply shows as it came from the server.
 */

// ---------- service catalog (default services seeded by the backend) ----------
const SERVICES_BN: Record<string, { name: string; description: string }> = {
  Plumbing: { name: "প্লাম্বিং", description: "লিক, ড্রেন বন্ধ, পাইপ ও কলের মেরামত, ওয়াটার হিটার লাগানো।" },
  Electrical: { name: "ইলেকট্রিক্যাল", description: "ওয়্যারিং, সকেট, লাইট, ফিউজ বক্স ও নিরাপত্তা পরীক্ষা।" },
  Cleaning: { name: "পরিষ্কার-পরিচ্ছন্নতা", description: "নিয়মিত, গভীর এবং বাসা বদলের সময় বাড়ি পরিষ্কার।" },
  Painting: { name: "রং করা", description: "ভেতর ও বাইরের দেয়াল রং, টাচ-আপ ও দেয়াল প্রস্তুতি।" },
  Gardening: { name: "বাগান পরিচর্যা", description: "ঘাস কাটা, ঝোপ ছাঁটা, গাছ লাগানো ও বাগান পরিষ্কার।" },
  "Furniture Assembly": { name: "আসবাব সংযোজন", description: "ফ্ল্যাট-প্যাক আসবাব, তাক, টিভি মাউন্ট ও ফিটিংস।" },
  Roofing: { name: "ছাদের কাজ", description: "ছাদ পরিদর্শন, লিক মেরামত, নালা ও টাইলস।" },
  "AC & Heating": { name: "এসি ও হিটিং", description: "এসি সার্ভিসিং, হিটিং মেরামত, ভেন্টিলেশন ও ফিল্টার।" },
  Carpentry: { name: "কাঠের কাজ", description: "দরজা, কেবিনেট, কাস্টম কাঠের কাজ ও মেরামত।" },
  "Pest Control": { name: "পোকামাকড় দমন", description: "পোকা ও ইঁদুর দমন এবং প্রতিরোধমূলক পরিদর্শন।" },
};

// Provider skills / service categories.
const CATEGORIES_BN: Record<string, string> = {
  Plumbing: "প্লাম্বিং",
  Electrical: "ইলেকট্রিক্যাল",
  Cleaning: "পরিষ্কার-পরিচ্ছন্নতা",
  Painting: "রং করা",
  Gardening: "বাগান পরিচর্যা",
  Assembly: "সংযোজন",
  Roofing: "ছাদের কাজ",
  HVAC: "এসি ও হিটিং",
  Carpentry: "কাঠের কাজ",
  "Pest Control": "পোকামাকড় দমন",
};

// ---------- server messages ----------
const MESSAGES_BN: Record<string, string> = {
  "A valid email is required": "একটি সঠিক ইমেইল দিন",
  "Admins cannot be suspended here": "অ্যাডমিনকে এখান থেকে স্থগিত করা যায় না",
  "Booking not found": "বুকিং পাওয়া যায়নি",
  "Booking was updated by someone else, please refresh": "বুকিংটি অন্য কেউ হালনাগাদ করেছে, পেজটি রিফ্রেশ করুন",
  "Bookings are marked Paid automatically after Stripe confirms the payment": "Stripe পেমেন্ট নিশ্চিত করলে বুকিং স্বয়ংক্রিয়ভাবে পরিশোধিত হয়",
  "Business name cannot be empty": "ব্যবসার নাম খালি রাখা যাবে না",
  "Could not verify payment": "পেমেন্ট যাচাই করা যায়নি",
  "Database unavailable, please try again shortly": "ডাটাবেস এখন পাওয়া যাচ্ছে না, একটু পরে আবার চেষ্টা করুন",
  "Forbidden: insufficient permissions": "এই কাজের অনুমতি আপনার নেই",
  "Invalid email or password": "ইমেইল বা পাসওয়ার্ড ভুল",
  "Name is required": "নাম দিতে হবে",
  "No billing account yet. Subscribe to Pro first.": "এখনো বিলিং অ্যাকাউন্ট নেই। আগে প্রো-তে সাবস্ক্রাইব করুন।",
  "Not authorized, no token": "অনুগ্রহ করে লগইন করুন",
  "Not authorized, token failed": "আপনার সেশন শেষ হয়েছে, আবার লগইন করুন",
  "Password must be at least 6 characters": "পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে",
  "Payment provider error, please try again": "পেমেন্টে সমস্যা হয়েছে, আবার চেষ্টা করুন",
  "Please choose today or a future date": "আজকের বা পরের কোনো তারিখ বেছে নিন",
  "Provider not found": "প্রোভাইডার পাওয়া যায়নি",
  "Provider profile not found": "প্রোভাইডার প্রোফাইল পাওয়া যায়নি",
  "Rating must be a whole number from 1 to 5": "রেটিং ১ থেকে ৫-এর মধ্যে হতে হবে",
  "Role must be customer or provider": "গ্রাহক বা প্রোভাইডার বেছে নিন",
  "Service not found": "সেবা পাওয়া যায়নি",
  "Session not found": "পেমেন্ট সেশন পাওয়া যায়নি",
  "Set up payouts first": "আগে পেআউট সেট আপ করুন",
  "This payout is not pending": "এই পেআউট বাকি নেই",
  "This provider does not offer that service": "এই প্রোভাইডার এই সেবা দেন না",
  "This provider is not taking new jobs right now": "এই প্রোভাইডার এখন নতুন কাজ নিচ্ছেন না",
  "Too many requests. Please wait a minute and try again.": "অনেক বেশি অনুরোধ। এক মিনিট অপেক্ষা করে আবার চেষ্টা করুন।",
  "User already exists": "এই ইমেইলে আগেই অ্যাকাউন্ট আছে",
  "User not found": "ব্যবহারকারী পাওয়া যায়নি",
  "You already have an open request with this provider for this service": "এই সেবার জন্য এই প্রোভাইডারের কাছে আপনার একটি অনুরোধ আগে থেকেই আছে",
  "You already reviewed this booking": "আপনি এই বুকিংয়ের রিভিউ আগেই দিয়েছেন",
  "You are already on the Pro plan. Use Manage billing to change it.": "আপনি ইতিমধ্যে প্রো প্ল্যানে আছেন। পরিবর্তন করতে বিলিং পরিচালনা ব্যবহার করুন।",
  "You can review a job once it is completed": "কাজ সম্পন্ন হলে রিভিউ দিতে পারবেন",
  "You can pay once the provider accepts your request": "প্রোভাইডার অনুরোধ গ্রহণ করলে পেমেন্ট করতে পারবেন",
  "You cannot book yourself": "আপনি নিজেকে বুক করতে পারবেন না",
  "Your account has been suspended. Please contact support.": "আপনার অ্যাকাউন্ট স্থগিত করা হয়েছে। সহায়তা দলের সাথে যোগাযোগ করুন।",
  "date, time and address are required": "তারিখ, সময় ও ঠিকানা দিতে হবে",
  "pricing must be a positive number": "রেট একটি ধনাত্মক সংখ্যা হতে হবে",
  "Cannot reach the server. Please make sure the backend is running.": "সার্ভারে সংযোগ করা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।",
  "Booking cancelled, but the refund failed. Refund it from the Stripe dashboard.": "বুকিং বাতিল হয়েছে, কিন্তু রিফান্ড ব্যর্থ হয়েছে। Stripe ড্যাশবোর্ড থেকে রিফান্ড করুন।",
  "Request failed": "অনুরোধ ব্যর্থ হয়েছে",
  "You are not part of this booking": "আপনি এই বুকিংয়ের অংশ নন",
  "Choose a category": "একটি বিভাগ বেছে নিন",
  "Category not found": "বিভাগ পাওয়া যায়নি",
  "Title is required": "সেবার নাম দিতে হবে",
  "Price must be a positive number": "মূল্য একটি ধনাত্মক সংখ্যা হতে হবে",
  "Price unit must be hour or job": "মূল্যের একক ঘণ্টা বা কাজ হতে হবে",
  "Status must be active or paused": "অবস্থা সক্রিয় বা বিরতি হতে হবে",
  "This service has open bookings. Pause it instead, or finish those bookings first.": "এই সেবার চলমান বুকিং আছে। মুছে না ফেলে বিরতি দিন, অথবা আগে সেই বুকিংগুলো শেষ করুন।",
  "This service was blocked by an admin. Contact support.": "এই সেবাটি অ্যাডমিন বন্ধ করেছেন। সহায়তা দলের সাথে যোগাযোগ করুন।",
  "A service can have at most 5 photos": "একটি সেবায় সর্বোচ্চ ৫টি ছবি রাখা যায়",
  "Photos must be 2 MB or smaller.": "ছবির আকার ২ MB-এর বেশি হতে পারবে না।",
  "Only JPG, PNG or WebP photos are allowed.": "শুধু JPG, PNG বা WebP ছবি দেওয়া যাবে।",
  "Photo uploads are not set up yet.": "ছবি আপলোড এখনো চালু হয়নি।",
  "Choose a photo to upload.": "আপলোড করার জন্য একটি ছবি বেছে নিন।",
  "Upload one photo at a time.": "একবারে একটি ছবি আপলোড করুন।",
  "Photo not found": "ছবি পাওয়া যায়নি",
  "You can have at most 50 services": "সর্বোচ্চ ৫০টি সেবা রাখা যায়",
  "Choose a service to book": "বুক করার জন্য একটি সেবা বেছে নিন",
  "Choose a paid plan": "একটি পেইড প্ল্যান বেছে নিন",
  "This plan is not available for purchase yet.": "এই প্ল্যান এখনো কেনা যাচ্ছে না।",
  "You already have a subscription. Use Manage billing to change your plan.": "আপনার আগে থেকেই একটি সাবস্ক্রিপশন আছে। প্ল্যান বদলাতে বিলিং পরিচালনা ব্যবহার করুন।",
  "A category with this key already exists": "এই কী দিয়ে একটি বিভাগ আগেই আছে",
  "That time is not available. Please choose another slot.": "এই সময়টি খালি নেই। অন্য একটি সময় বেছে নিন।",
  "Working hours are not valid": "কাজের সময় সঠিক নয়",
  "Choose a date": "একটি তারিখ বেছে নিন",
  "Upload a photo of your national ID first": "আগে আপনার জাতীয় পরিচয়পত্রের ছবি আপলোড করুন",
  "Your documents are being reviewed. Please wait for the result.": "আপনার কাগজপত্র পর্যালোচনা চলছে। ফলাফলের জন্য অপেক্ষা করুন।",
  "Document uploads are not set up yet.": "কাগজ আপলোড এখনো চালু হয়নি।",
  "Documents must be 5 MB or smaller.": "কাগজ ৫ MB বা তার ছোট হতে হবে।",
  "Only JPG, PNG, WebP or PDF files are allowed.": "শুধু JPG, PNG, WebP বা PDF ফাইল দেওয়া যাবে।",
  "Choose what kind of document this is": "কাগজের ধরন বেছে নিন",
  "Choose what went wrong": "কী সমস্যা হয়েছে বেছে নিন",
  "Please describe the problem (at least 10 characters)": "সমস্যাটি লিখুন (অন্তত ১০ অক্ষর)",
  "You can report a problem once the job is done or its start time has passed": "কাজ শেষ হলে বা শুরুর সময় পার হলে সমস্যা জানাতে পারবেন",
  "A problem was already reported for this booking": "এই বুকিংয়ের জন্য আগেই সমস্যা জানানো হয়েছে",
  "Please write your side of the story": "আপনার দিক থেকে ঘটনাটি লিখুন",
  "This dispute is already resolved": "এই অভিযোগের নিষ্পত্তি আগেই হয়েছে",
  "Tell the provider what to fix": "প্রোভাইডারকে কী ঠিক করতে হবে লিখুন",
  "Add a short note explaining the decision": "সিদ্ধান্তের ব্যাখ্যা দিয়ে একটি ছোট নোট লিখুন",
  "This provider is already approved": "এই প্রোভাইডার আগেই অনুমোদিত",
  "Approve this provider in the Approvals tab first": "আগে অনুমোদন ট্যাবে এই প্রোভাইডারকে অনুমোদন দিন",
  "Password must be at least 8 characters": "পাসওয়ার্ড অন্তত ৮ অক্ষরের হতে হবে",
  "Password is too long": "পাসওয়ার্ড অনেক লম্বা",
  "Your current password is not correct": "আপনার বর্তমান পাসওয়ার্ড সঠিক নয়",
  "Too many failed attempts. Please wait 15 minutes and try again.": "অনেকবার ভুল চেষ্টা হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।",
  "Too many requests. Please wait a little and try again.": "অনেক বেশি অনুরোধ। একটু পরে আবার চেষ্টা করুন।",
  "Something went wrong. Please try again.": "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।",
};

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
/** Converts 0–9 to Bangla digits. */
export const bnDigits = (s: string | number) => String(s).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

const STATUS_BN: Record<string, string> = {
  Pending: "অপেক্ষমাণ", Accepted: "গৃহীত", Paid: "পরিশোধিত", "On the Way": "পথে",
  "In Progress": "চলমান", "Awaiting Confirmation": "নিশ্চিতকরণের অপেক্ষায়", Disputed: "অভিযোগাধীন", Completed: "সম্পন্ন", Cancelled: "বাতিল",
};

/** Translates a message from the server, including a few with values inside. */
export const translateServerMessage = (msg: string, language: string): string => {
  if (language !== "bn" || !msg) return msg;
  if (MESSAGES_BN[msg]) return MESSAGES_BN[msg];
  let m = msg.match(/^Cannot change a (.+) booking to (.+)$/);
  if (m) return `${STATUS_BN[m[1]!] || m[1]} বুকিং ${STATUS_BN[m[2]!] || m[2]} করা যায় না`;
  m = msg.match(/^This booking is (.+) and cannot be paid$/);
  if (m) return `এই বুকিংটি ${STATUS_BN[m[1]!] || m[1]}, তাই পেমেন্ট করা যাবে না`;
  m = msg.match(/^Your plan allows (\d+) active service/);
  if (m) return `আপনার প্ল্যানে ${bnDigits(m[1]!)}টি সক্রিয় সেবা রাখা যায়। আপগ্রেড করুন অথবা আগে অন্য একটি সেবায় বিরতি দিন।`;
  m = msg.match(/^The free plan includes (\d+) service/);
  if (m) return `ফ্রি প্ল্যানে ${bnDigits(m[1]!)}টি সেবা দেওয়া যায়। আরও সেবা দিতে প্রো-তে আপগ্রেড করুন।`;
  if (/^Please enter a /.test(msg)) return "অনুগ্রহ করে কিছু লিখুন।";
  m = msg.match(/^Please keep it under (\d+) characters\.$/);
  if (m) return `অনুগ্রহ করে ${bnDigits(m[1]!)} অক্ষরের মধ্যে লিখুন।`;
  return msg;
};

// ---------- notifications ----------
interface NotificationText { type: string; title: string; body?: string }

const usd = (s: string) => formatMoney(Number(s.replace(/,/g, "")), "bn");

const planBody = (body: string) => {
  if (/unlimited/.test(body)) return "এখন আপনি সীমাহীন সেবা দিতে পারবেন।";
  const m = body.match(/up to (\d+) services\.(?: (\d+) paused)?/);
  if (!m) return body;
  return `এখন আপনি সর্বোচ্চ ${bnDigits(m[1]!)}টি সেবা দিতে পারবেন।${m[2] ? ` বিরতিতে থাকা ${bnDigits(m[2])}টি সেবা আবার চালু হয়েছে।` : ""}`;
};

/** Bangla title/body for the notifications the backend sends. */
export const translateNotification = <T extends NotificationText>(n: T, language: string): T => {
  if (language !== "bn") return n;
  const body = n.body || "";
  const out = (title: string, b?: string) => ({ ...n, title, body: b ?? n.body });
  let m: RegExpMatchArray | null;

  switch (n.title) {
    case "Your request was accepted": return out("আপনার অনুরোধ গৃহীত হয়েছে", "বুকিং নিশ্চিত করতে এখনই পেমেন্ট করুন।");
    case "Your provider is on the way": return out("আপনার প্রোভাইডার আসছেন", "তিনি শীঘ্রই পৌঁছাবেন।");
    case "Work has started": return out("কাজ শুরু হয়েছে", "আপনার প্রোভাইডার কাজ শুরু করেছেন।");
    case "Job completed": return out("কাজ সম্পন্ন হয়েছে", "কেমন হলো? একটি রিভিউ দিন।");
    case "Your provider finished the job": return out("আপনার প্রোভাইডার কাজ শেষ করেছেন", "কাজটি শেষ হয়েছে কিনা নিশ্চিত করুন। ৩ দিন পর এটি স্বয়ংক্রিয়ভাবে নিশ্চিত হবে।");
    case "You are approved!": return out("আপনি অনুমোদিত!", "গ্রাহকরা এখন আপনার সেবা খুঁজে বুক করতে পারবেন।");
    case "Your documents need changes": return out("আপনার কাগজপত্রে পরিবর্তন দরকার");
    case "New provider to review": return out("নতুন প্রোভাইডার পর্যালোচনা করুন");
    case "A customer reported a problem": return out("একজন গ্রাহক সমস্যা জানিয়েছেন", "অনুগ্রহ করে আপনার উত্তর দিন।");
    case "New dispute": return out("নতুন অভিযোগ");
    case "Provider responded to a dispute": return out("প্রোভাইডার অভিযোগের উত্তর দিয়েছেন");
    case "Your dispute was resolved": return out("আপনার অভিযোগের নিষ্পত্তি হয়েছে");
    case "A dispute was resolved": return out("একটি অভিযোগের নিষ্পত্তি হয়েছে");
    case "Job confirmed": {
      m = body.match(/^(.+) confirmed the job is done\.$/);
      return out("কাজ নিশ্চিত হয়েছে", m ? `${m[1]} নিশ্চিত করেছেন যে কাজটি শেষ হয়েছে।` : undefined);
    }
    case "Refund issued": {
      const part = body.match(/^\$([\d.,]+) of your \$([\d.,]+) payment/);
      if (part) return out("রিফান্ড দেওয়া হয়েছে", `আপনার ${usd(part[2]!)} পেমেন্টের মধ্যে ${usd(part[1]!)} ফেরত দেওয়া হয়েছে। অ্যাকাউন্টে দেখাতে ৫–১০ দিন লাগতে পারে।`);
      m = body.match(/\$([\d.,]+)/);
      return out("রিফান্ড দেওয়া হয়েছে", m ? `আপনার ${usd(m[1]!)} পেমেন্ট ফেরত দেওয়া হয়েছে। অ্যাকাউন্টে দেখাতে ৫–১০ দিন লাগতে পারে।` : undefined);
    }
    case "Booking paid":
      m = body.match(/\$([\d.,]+).*\$([\d.,]+)/);
      return out("বুকিং পরিশোধিত", m ? `গ্রাহক ${usd(m[1]!)} পরিশোধ করেছেন। এই কাজে আপনার আয় ${usd(m[2]!)}।` : undefined);
    case "Welcome to Pro!": return out("প্রো-তে স্বাগতম!", planBody(body));
    case "Welcome to Business!": return out("বিজনেস প্ল্যানে স্বাগতম!", planBody(body));
    case "Your paid plan has ended": {
      m = body.match(/^(\d+) service/);
      return out("আপনার পেইড প্ল্যান শেষ হয়েছে", m ? `আবার আপগ্রেড না করা পর্যন্ত ${bnDigits(m[1]!)}টি সেবা বিরতিতে থাকবে।` : "আপনি এখন ফ্রি প্ল্যানে আছেন।");
    }
    case "Your Pro plan has ended": return out("আপনার প্রো প্ল্যান শেষ হয়েছে", "আবার আপগ্রেড না করা পর্যন্ত অতিরিক্ত সেবাগুলো লুকানো থাকবে।");
    case "Payout sent":
      m = body.match(/\$([\d.,]+)/);
      return out("পেআউট পাঠানো হয়েছে", m ? `আপনাকে ${usd(m[1]!)} পরিশোধ করা হয়েছে।` : undefined);
    case "Payouts are set up": return out("পেআউট চালু হয়েছে", "এখন থেকে প্রতিটি বুকিংয়ের টাকা স্বয়ংক্রিয়ভাবে পাবেন।");
    case "Payouts need attention": return out("পেআউটে মনোযোগ দরকার", "আপনাকে টাকা পাঠানোর আগে Stripe-এর আরও তথ্য দরকার।");
    case "Account suspended": return out("অ্যাকাউন্ট স্থগিত", "বিস্তারিত জানতে সহায়তা দলের সাথে যোগাযোগ করুন।");
    case "Account restored": return out("অ্যাকাউন্ট আবার চালু", "আপনি আবার হোম হিরো ব্যবহার করতে পারবেন।");
    case "You are now verified": return out("আপনি এখন যাচাইকৃত", "গ্রাহকরা আপনার প্রোফাইলে যাচাইকৃত ব্যাজ দেখবেন।");
    case "Your request was declined":
    case "A booking was cancelled": {
      const title = n.title === "Your request was declined" ? "আপনার অনুরোধ প্রত্যাখ্যাত হয়েছে" : "একটি বুকিং বাতিল হয়েছে";
      m = body.match(/^(.+?) cancelled the booking(?:: (.*?))?\.?(?: A (full|(\d+)%) refund has been issued\.)?$/);
      if (!m) return out(title);
      const reason = m[2] ? `: ${m[2]}` : "";
      const refund = m[3] === "full" ? " সম্পূর্ণ টাকা ফেরত দেওয়া হয়েছে।" : m[4] ? ` ${bnDigits(m[4])}% টাকা ফেরত দেওয়া হয়েছে।` : "";
      return out(title, `${m[1]} বুকিংটি বাতিল করেছেন${reason}।${refund}`);
    }
  }

  m = n.title.match(/^New (.+) request$/);
  if (m) {
    const service = SERVICES_BN[m[1]!]?.name || m[1];
    const b = body.match(/^(.+) wants you on (.+) at (.+)\.$/);
    const date = b ? new Date(b[2]!) : null;
    return out(
      `নতুন ${service} অনুরোধ`,
      b && date && !isNaN(date.getTime())
        ? `${b[1]} আপনাকে ${date.toLocaleDateString("bn-BD", { weekday: "short", day: "numeric", month: "short" })} ${bnDigits(b[3]!)}-এ চান।`
        : undefined
    );
  }
  m = n.title.match(/^New (\d)★ review$/);
  if (m) {
    const r = body.match(/^(.+) rated your work (\d) out of 5\.$/);
    return out(`নতুন ${bnDigits(m[1]!)}★ রিভিউ`, r ? `${r[1]} আপনার কাজকে ৫-এর মধ্যে ${bnDigits(r[2]!)} রেটিং দিয়েছেন।` : undefined);
  }
  return n;
};

// ---------- hook ----------
export function useI18n() {
  const { language } = useLanguage();
  const bn = language === "bn";
  return {
    bn,
    /** Bangla name for a service from the catalog (falls back to the original). */
    serviceName: (name?: string) => (bn && name && SERVICES_BN[name]?.name) || name || "",
    serviceDescription: (name: string | undefined, description: string) =>
      (bn && name && SERVICES_BN[name]?.description) || description,
    /** Display name for a category object (uses the Bangla name stored with it). */
    categoryName: (c?: { key?: string; name: string; nameBn?: string } | null) =>
      !c ? "" : bn ? c.nameBn || (c.key && CATEGORIES_BN[c.key]) || SERVICES_BN[c.name]?.name || c.name : c.name,
    categoryDescription: (c?: { name: string; description?: string; descriptionBn?: string } | null) =>
      !c ? "" : bn ? c.descriptionBn || SERVICES_BN[c.name]?.description || c.description || "" : c.description || "",
    /** Bangla name for a provider skill / category key. */
    category: (c?: string) => (bn && c && CATEGORIES_BN[c]) || c || "",
    serverMessage: (msg: string) => translateServerMessage(msg, language),
    notification: <T extends NotificationText>(n: T) => translateNotification(n, language),
    /** Date in the current language, e.g. "৪ ডিসে, ২০২৬". */
    date: (d: string | number | Date, opts?: Intl.DateTimeFormatOptions) =>
      new Date(d).toLocaleDateString(bn ? "bn-BD" : undefined, opts),
    /** Numbers (counts, times, ratings) with Bangla digits in Bangla. */
    num: (v: string | number) => (bn ? bnDigits(v) : String(v)),
  };
}
