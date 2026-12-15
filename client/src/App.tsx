import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
Baby, BadgePercent, BedDouble, CalendarDays, CalendarCheck, Car, Check,
ChevronDown, ChevronLeft, ChevronRight, Clock, Coffee, CreditCard, Dumbbell,
Heart, Mail, MapPin, Moon, PawPrint, Phone, Send, ShieldCheck, Sparkles,
Star, Sun, Tv, Umbrella, Users, UtensilsCrossed, Waves, Wifi, Wind, CupSoda, X,
} from "lucide-react";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";

import heroImg from "./assets/hero.jpg";
import arrivalImg from "./assets/arrival.jpg";
import palaceImg from "./assets/palace.jpg";
import lobbyImg from "./assets/lobby.jpg";
import suiteImg from "./assets/suite.jpg";
import room2Img from "./assets/room2.jpg";
import room3Img from "./assets/room3.jpg";
import poolImg from "./assets/pool.jpg";
import gymImg from "./assets/gym.jpg";
import spaImg from "./assets/spa.jpg";
import beachImg from "./assets/beach.jpg";
import sunsetImg from "./assets/sunset.jpg";
import diningImg from "./assets/dining.jpg";

const FIELDS = actionFields<typeof Actions>();
type Lang = "en" | "bn";

// The artifact runs inside a sandboxed iframe where Web Storage can throw
// (opaque origin / blocked storage). Every access goes through these guards
// so a storage failure can never crash the first render.
const safeGet = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};
const safeSet = (key: string, value: string) => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage unavailable — the preference simply won't persist.
  }
};
type Booking = ApiResponse<typeof api, "getState">["bookings"][number];
type Avail = ApiResponse<typeof api, "checkAvailability">;

const fmtTaka = (n: number, lang: Lang) => {
  const s = `৳${n.toLocaleString("en-IN")}`;
  return lang === "bn" ? s.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)] ?? d) : s;
};
const bnDigits = (s: string, lang: Lang) =>
  lang === "bn" ? s.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)] ?? d) : s;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (base: Date, n: number) => {
  const d = new Date(base);
  d.setDate(d.getDate() + n);
  return d;
};

interface RoomDef {
  id: string;
  img: string;
  price: number;
  capacity: number;
  size: number;
  name: { en: string; bn: string };
  desc: { en: string; bn: string };
  perks: { en: string[]; bn: string[] };
}
const ROOMS: RoomDef[] = [
  {
    id: "etna-suite", img: suiteImg, price: 48500, capacity: 3, size: 68,
    name: { en: "Coral Sea Suite", bn: "প্রবাল সাগর স্যুট" },
    desc: {
      en: "A serene top-floor suite with a wraparound balcony over the Bay of Bengal, a marble bathroom and a private lounge.",
      bn: "সবচেয়ে উপরের তলায় প্রশান্ত স্যুট — চারপাশের বারান্দা থেকে বঙ্গোপসাগরের বিস্তীর্ণ দৃশ্য, মার্বেল বাথরুম ও নিজস্ব লাউঞ্জ।",
    },
    perks: { en: ["Sea-view balcony", "Breakfast included", "Private lounge"], bn: ["সাগরমুখী বারান্দা", "নাশতা অন্তর্ভুক্ত", "নিজস্ব লাউঞ্জ"] },
  },
  {
    id: "sea-view-deluxe", img: room2Img, price: 32750, capacity: 2, size: 46,
    name: { en: "Sea View Deluxe", bn: "সি ভিউ ডিলাক্স" },
    desc: {
      en: "Wake to the sound of the waves, with a private balcony made for slow island mornings.",
      bn: "ঢেউয়ের শব্দে ঘুম ভাঙবে; নিজস্ব বারান্দাটি ধীর, প্রশান্ত দ্বীপ-সকালের জন্য তৈরি।",
    },
    perks: { en: ["Sea-view balcony", "Breakfast included", "Rain shower"], bn: ["সাগর-ভিউ বারান্দা", "নাশতা অন্তর্ভুক্ত", "রেইন শাওয়ার"] },
  },
  {
    id: "garden-classic", img: room3Img, price: 21900, capacity: 2, size: 34,
    name: { en: "Garden Classic", bn: "গার্ডেন ক্লাসিক" },
    desc: {
      en: "A calm room above the coconut garden, with handcrafted coral-stone details and a deep soaking tub.",
      bn: "নারকেল বাগানের ওপরে শান্ত একটি রুম — হাতে তৈরি প্রবাল-পাথরের কারুকাজ ও গভীর বাথটাব।",
    },
    perks: { en: ["Garden terrace", "Soaking tub", "Coconut-grove view"], bn: ["বাগান টেরেস", "বাথটাব", "নারকেল বাগানের দৃশ্য"] },
  },
  {
    id: "palace-family", img: palaceImg, price: 56400, capacity: 5, size: 92,
    name: { en: "Dwip Family Residence", bn: "দ্বীপ ফ্যামিলি রেসিডেন্স" },
    desc: {
      en: "Two bedrooms, a dining lounge and our grandest sea-facing terrace — space for the whole family to unwind together.",
      bn: "দুটি বেডরুম, ডাইনিং লাউঞ্জ ও সাগরমুখী সবচেয়ে বড় টেরেস — পুরো পরিবারের একসঙ্গে স্বস্তিতে থাকার প্রশস্ত আয়োজন।",
    },
    perks: { en: ["2 bedrooms", "Dining salon", "Grand terrace"], bn: ["২টি বেডরুম", "ডাইনিং স্যালন", "বিশাল টেরেস"] },
  },
];

interface Scene {
  id: string;
  img: string;
  chapter: string;
  title: { en: string; bn: string };
  copy: { en: string; bn: string };
  cta?: { en: string; bn: string; target: string };
}
const SCENES: Scene[] = [
  {
    id: "start", img: heroImg, chapter: "START",
    title: { en: "Where the coral island meets the sea", bn: "যেখানে প্রবাল দ্বীপ মিশেছে সাগরে" },
    copy: {
      en: "On the coral shores of Saint Martin, Probal Dwip Resort welcomes you to clear blue water, soft sand and unhurried island days. Scroll to begin.",
      bn: "সেন্টমার্টিনের প্রবাল-ঘেরা তীরে স্বচ্ছ নীল জল, নরম বালি আর ধীর দ্বীপ-জীবনের প্রশান্তিতে স্বাগতম প্রবাল দ্বীপ রিসোর্টে। শুরু করতে স্ক্রল করুন।",
    },
    cta: { en: "Begin the journey", bn: "যাত্রা শুরু করুন", target: "journey" },
  },
  {
    id: "arrival", img: arrivalImg, chapter: "ARRIVAL",
    title: { en: "Arrive by sea, unwind at once", bn: "সাগরপথে পৌঁছেই প্রশান্তি" },
    copy: {
      en: "Step off the boat at Saint Martin jetty and our team will welcome you, help with your luggage and bring you to the resort.",
      bn: "সেন্টমার্টিন জেটিতে নৌকা থেকে নামলেই আমাদের টিম আপনাকে স্বাগত জানাবে, মালপত্রে সহায়তা করবে এবং রিসোর্টে পৌঁছে দেবে।",
    },
  },
  {
    id: "palace", img: palaceImg, chapter: "RESORT",
    title: { en: "A resort shaped by the island", bn: "দ্বীপের ছোঁয়ায় গড়া রিসোর্ট" },
    copy: {
      en: "Coconut palms, coral-stone paths and open terraces — every corner is arranged to keep the sea in view.",
      bn: "নারকেল গাছ, প্রবাল-পাথরের পথ আর খোলা টেরেস — প্রতিটি কোণ সাজানো হয়েছে সাগরকে চোখের সামনে রেখে।",
    },
  },
  {
    id: "lobby", img: lobbyImg, chapter: "LOBBY",
    title: { en: "Step inside the story", bn: "গল্পের ভেতরে পা রাখুন" },
    copy: {
      en: "A cool, light-filled lobby, a refreshing welcome drink and check-in in minutes — your island holiday starts here.",
      bn: "শীতল, আলো-ভরা লবি, সতেজ স্বাগত পানীয় আর কয়েক মিনিটেই চেক-ইন — আপনার দ্বীপ-ছুটি শুরু এখান থেকেই।",
    },
    cta: { en: "Book your stay", bn: "আপনার স্টে বুক করুন", target: "booking" },
  },
  {
    id: "suites", img: suiteImg, chapter: "SUITES",
    title: { en: "Rooms that face the horizon", bn: "দিগন্তের দিকে মুখ করা রুম" },
    copy: {
      en: "Four room types, one promise: at least one quiet sunrise over the Bay of Bengal, coffee in hand.",
      bn: "চার ধরনের রুম, একটাই প্রতিশ্রুতি: অন্তত একদিন কফি হাতে বঙ্গোপসাগরের ওপর নীরব সূর্যোদয় দেখবেন।",
    },
    cta: { en: "See rooms & prices", bn: "রুম ও দাম দেখুন", target: "rooms" },
  },
  {
    id: "pool", img: poolImg, chapter: "POOL",
    title: { en: "Swim toward the horizon", bn: "দিগন্তের দিকে সাঁতার" },
    copy: {
      en: "A quiet pool tucked among coconut palms, steps from the coral shore. Slide the view — pool, or open sea?",
      bn: "নারকেল গাছের ছায়ায় শান্ত পুল, প্রবাল তীর থেকে মাত্র কয়েক পা দূরে। দৃশ্যটি স্লাইড করে দেখুন — পুল, নাকি খোলা সাগর?",
    },
  },
  {
    id: "gym", img: gymImg, chapter: "MORNING",
    title: { en: "Morning energy, island light", bn: "সকালের উদ্যম, দ্বীপের আলো" },
    copy: {
      en: "Start with a barefoot walk on the morning sand, then the fitness centre from dawn — island light makes every workout feel lighter.",
      bn: "সকালের বালিতে খালি পায়ে হাঁটা দিয়ে শুরু, তারপর ভোর থেকে খোলা ফিটনেস সেন্টার — দ্বীপের আলো প্রতিটি ওয়ার্কআউটকে করে তুলবে হালকা।",
    },
  },
  {
    id: "spa", img: spaImg, chapter: "SPA",
    title: { en: "Slow down, properly", bn: "ঠিকমতো ধীর হোন" },
    copy: {
      en: "A hammock under the coconut palms, herbal steam and sea-breeze quiet. Ninety minutes here feels like a second holiday.",
      bn: "নারকেল গাছের নিচে হ্যামক, ভেষজ স্টিম আর সাগরের হাওয়ার নীরবতা। এখানকার নব্বই মিনিট মানেই আরেকটি ছুটি।",
    },
    cta: { en: "Explore the spa", bn: "স্পা দেখুন", target: "spa" },
  },
  {
    id: "beach", img: beachImg, chapter: "BEACH",
    title: { en: "The beach is already waiting", bn: "সৈকত ইতিমধ্যে অপেক্ষা করছে" },
    copy: {
      en: "Walk straight from the resort to the sand — coconut-palm shade, fresh coconut water and the Bay of Bengal at your feet.",
      bn: "রিসোর্ট থেকে সরাসরি হেঁটে যান বালির তীরে — নারকেল গাছের ছায়া, তাজা ডাবের পানি আর পায়ের কাছে বঙ্গোপসাগর।",
    },
  },
  {
    id: "sunset", img: sunsetImg, chapter: "SUNSET",
    title: { en: "And then, the sunset", bn: "আর তারপর, সূর্যাস্ত" },
    copy: {
      en: "As the sun sinks into the Bay of Bengal, the sky turns gold and rose. Stay a little longer — this is Saint Martin at its finest.",
      bn: "বঙ্গোপসাগরে সূর্য ডুবলে আকাশ হয়ে ওঠে সোনালি ও গোলাপি। আরেকটু থেকে যান — এটাই সেন্টমার্টিনের সবচেয়ে সুন্দর রূপ।",
    },
    cta: { en: "Reserve your sunset", bn: "আপনার সূর্যাস্ত রিজার্ভ করুন", target: "booking" },
  },
];

const CHAPTER_BN: Record<string, string> = { START: "শুরু", ARRIVAL: "আগমন", RESORT: "রিসোর্ট", LOBBY: "লবি", SUITES: "স্যুট", POOL: "পুল", MORNING: "সকাল", SPA: "স্পা", BEACH: "সৈকত", SUNSET: "সূর্যাস্ত" };
const chapterLabel = (chapter: string, lang: Lang) => (lang === "bn" ? CHAPTER_BN[chapter] ?? chapter : chapter);

const UI = {
  en: {
    rooms: "Rooms", dining: "Dining", spa: "Spa", experiences: "Experiences", contact: "Contact",
    book: "Book", skip: "Skip intro", est: "SAINT MARTIN · BANGLADESH",
    checkIn: "Check-in", checkOut: "Check-out", guests: "Guests", search: "Check availability",
    perNight: "/ night", sleeps: "Sleeps", size: "m²", save: "Save room", saved: "Saved",
    bookNow: "Book now", soldOut: "Sold out for these dates", left: "left",
    fitsNo: "Too small for your party", yourBookings: "Your bookings", noBookings: "No bookings yet — your confirmed stays will appear here.",
    cancel: "Cancel", cancelled: "Cancelled", confirmed: "Confirmed", nights: "nights", night: "night",
    name: "Guest name", phone: "Phone number", payment: "Payment method",
    bkash: "bKash", nagad: "Nagad", card: "Card", cash: "Pay at hotel",
    total: "Total", confirmBooking: "Confirm booking", bookingDone: "Booking confirmed!",
    bookingCode: "Confirmation code", done: "Done", close: "Close",
    from: "From", menuTitle: "Dining at Probal Dwip", spaTitle: "Spa & Wellness",
    expTitle: "Experiences", reviewsNote: "All prices in Bangladeshi taka (৳).",
    footerTag: "Probal Dwip Resort · Saint Martin — a premium island escape on the Bay of Bengal.",
    slideLabel: "Slide the view", poolWord: "Pool", volcanoWord: "Open sea",
    journeyHint: "Scroll to explore the resort",
    errName: "Please enter the guest name.", errPhone: "Please enter a valid phone number.",
    processing: "Processing…", checkDates: "Choose dates to see live availability.",
    availFor: "Availability for", tapChapter: "Chapters",
    offers: "Special offers", amenities: "Hotel amenities", gallery: "Gallery",
    reviews: "Guest reviews", stayInfo: "Good to know", faqTitle: "Frequently asked questions",
    contactTitle: "Contact & directions", directions: "Get directions",
    reception: "Reception — open 24 hours, every day",
    newsletter: "Offers in your inbox", emailPh: "Email address", subscribe: "Subscribe",
    newsletterCopy: "Seasonal offers, new experiences and members-only rates — about once a month, never spam.",
    subscribed: "You are subscribed — welcome to Probal Dwip Resort.", alreadySub: "This email is already subscribed.",
    explore: "Explore", rights: "All rights reserved.",
    payNote: "We accept bKash, Nagad, cards and cash at the hotel.",
    codeLabel: "Code", viewPhoto: "View photo", closePhoto: "Close photo",
  },
  bn: {
    rooms: "রুম", dining: "ডাইনিং", spa: "স্পা", experiences: "অভিজ্ঞতা", contact: "যোগাযোগ",
    book: "বুক করুন", skip: "ইন্ট্রো এড়িয়ে যান", est: "সেন্টমার্টিন · বাংলাদেশ",
    checkIn: "চেক-ইন", checkOut: "চেক-আউট", guests: "অতিথি", search: "রুম খালি আছে কিনা দেখুন",
    perNight: "/ রাত", sleeps: "সর্বোচ্চ অতিথি", size: "বর্গমিটার", save: "রুম সেভ করুন", saved: "সেভ করা",
    bookNow: "এখনই বুক করুন", soldOut: "এই তারিখে শেষ", left: "বাকি",
    fitsNo: "এই রুমে অতিথি সংখ্যা বেশি", yourBookings: "আপনার বুকিং", noBookings: "এখনো কোনো বুকিং নেই — নিশ্চিত স্টেগুলো এখানে দেখা যাবে।",
    cancel: "বাতিল করুন", cancelled: "বাতিল", confirmed: "নিশ্চিত", nights: "রাত", night: "রাত",
    name: "অতিথির নাম", phone: "ফোন নম্বর", payment: "পেমেন্টের মাধ্যম",
    bkash: "বিকাশ", nagad: "নগদ", card: "কার্ড", cash: "হোটেলে পেমেন্ট",
    total: "মোট", confirmBooking: "বুকিং নিশ্চিত করুন", bookingDone: "বুকিং নিশ্চিত হয়েছে!",
    bookingCode: "কনফার্মেশন কোড", done: "সম্পন্ন", close: "বন্ধ করুন",
    from: "শুরু", menuTitle: "প্রবাল দ্বীপে ডাইনিং", spaTitle: "স্পা ও ওয়েলনেস",
    expTitle: "অভিজ্ঞতা", reviewsNote: "সব দাম বাংলাদেশি টাকায় (৳)।",
    footerTag: "প্রবাল দ্বীপ রিসোর্ট · সেন্টমার্টিন — বঙ্গোপসাগরের তীরে প্রিমিয়াম দ্বীপ-অবকাশ।",
    slideLabel: "দৃশ্য স্লাইড করুন", poolWord: "পুল", volcanoWord: "খোলা সাগর",
    journeyHint: "রিসোর্টটি ঘুরে দেখতে স্ক্রল করুন",
    errName: "অতিথির নাম লিখুন।", errPhone: "সঠিক ফোন নম্বর দিন।",
    processing: "প্রক্রিয়াকরণ চলছে…", checkDates: "রুম খালি আছে কিনা দেখতে তারিখ বেছে নিন।",
    availFor: "নির্বাচিত তারিখ:", tapChapter: "অধ্যায়",
    offers: "বিশেষ অফার", amenities: "হোটেলের সুবিধাসমূহ", gallery: "গ্যালারি",
    reviews: "অতিথিদের মতামত", stayInfo: "জানা ভালো", faqTitle: "সাধারণ জিজ্ঞাসা",
    contactTitle: "যোগাযোগ ও দিকনির্দেশনা", directions: "দিকনির্দেশনা দেখুন",
    reception: "রিসেপশন — প্রতিদিন ২৪ ঘণ্টা খোলা",
    newsletter: "অফার পাবেন ইনবক্সে", emailPh: "ইমেইল ঠিকানা", subscribe: "সাবস্ক্রাইব করুন",
    newsletterCopy: "ঋতুভিত্তিক অফার, নতুন অভিজ্ঞতা আর সদস্যদের বিশেষ দর — মাসে প্রায় একবার, স্প্যাম কখনোই নয়।",
    subscribed: "সাবস্ক্রাইব সম্পন্ন হয়েছে — প্রবাল দ্বীপ রিসোর্টে স্বাগতম।", alreadySub: "এই ইমেইলটি আগেই সাবস্ক্রাইব করা আছে।",
    explore: "ঘুরে দেখুন", rights: "সর্বস্বত্ব সংরক্ষিত।",
    payNote: "আমরা বিকাশ, নগদ, কার্ড এবং হোটেলে নগদ পেমেন্ট গ্রহণ করি।",
    codeLabel: "কোড", viewPhoto: "ছবি দেখুন", closePhoto: "ছবি বন্ধ করুন",
  },
} as const;

function LionMark({ size = 92 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-hidden="true" className="lion-glow">
      <circle cx="50" cy="50" r="46" stroke="#d4af5a" strokeWidth="1.6" opacity="0.9" />
      <circle cx="50" cy="50" r="41" stroke="#d4af5a" strokeWidth="0.7" opacity="0.5" />
      <circle cx="50" cy="50" r="34" fill="#0d3b4c" stroke="#d4af5a" strokeWidth="1.2" />
      <circle cx="50" cy="39" r="10" fill="#e9c979" />
      <path d="M24 58c6-5 12-5 18 0s12 5 18 0 12-5 16-1" stroke="#7fd1d9" strokeWidth="3" strokeLinecap="round" />
      <path d="M28 68c6-5 12-5 18 0s12 5 18 0 8-4 12-2" stroke="#e2703a" strokeWidth="3" strokeLinecap="round" />
      <path d="M50 49v7M43 52l4 4M57 52l-4 4" stroke="#e2703a" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

// The Muse shell scrolls the app inside its generated root element
// ([data-generated-space-root] is position:fixed with overflow:auto) — the
// window itself never scrolls. Every scroll listener and programmatic
// scroll must target that element, or the page looks frozen: the window
// scroll event never fires and window.scrollTo is a no-op.
function pageScroller(): HTMLElement | null {
  return (
    document.querySelector<HTMLElement>("[data-generated-space-root]") ??
    (document.scrollingElement as HTMLElement | null)
  );
}

function scrollPageTo(top: number) {
  const scroller = pageScroller();
  if (scroller) scroller.scrollTo({ top, behavior: "smooth" });
  else window.scrollTo({ top, behavior: "smooth" });
}

export function App() {
  const queryClient = useQueryClient();
  const [lang, setLang] = useState<Lang>(() => (safeGet("mb-lang") === "bn" ? "bn" : "en"));
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    const savedTheme = safeGet("mb-theme");
    if (savedTheme === "dark" || savedTheme === "light") return savedTheme;
    try {
      return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    } catch {
      return "light";
    }
  });
  const [intro, setIntro] = useState(true);
  const t = UI[lang];
  const bn = lang === "bn";

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    safeSet("mb-theme", theme);
  }, [theme]);
  useEffect(() => { safeSet("mb-lang", lang); document.title = lang === "bn" ? "প্রবাল দ্বীপ রিসোর্ট · সেন্টমার্টিন" : "Probal Dwip Resort · Saint Martin"; }, [lang]);
  useEffect(() => {
    if (!intro) return;
    const id = setTimeout(() => setIntro(false), 3400);
    // While the intro is up, keep the page behind it from scrolling so the
    // journey always starts from the top once the intro lifts. The shell's
    // scroll container is the generated root element, not <body>.
    const scroller = pageScroller();
    const prevOverflow = scroller?.style.overflow ?? "";
    if (scroller) scroller.style.overflow = "hidden";
    return () => {
      clearTimeout(id);
      if (scroller) scroller.style.overflow = prevOverflow;
    };
  }, [intro]);

  // ---- journey scroll progress (damped, butter-smooth) ----
  const journeyRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    // Listen on window AND document: on the public site the window scrolls,
    // inside the Muse shell its root element does — scroll events from
    // either reach window/document, so this works in both. A rAF loop
    // eases the displayed progress toward the real scroll position
    // (lerp), which removes the steppy/jerky scene changes.
    let raf = 0;
    let target = 0;
    let current = 0;
    let running = false;
    const measure = () => {
      const el = journeyRef.current;
      if (!el) return 0;
      const total = el.offsetHeight - window.innerHeight;
      return total > 0 ? Math.min(1, Math.max(0, -el.getBoundingClientRect().top / total)) : 0;
    };
    const tick = () => {
      current += (target - current) * 0.085;
      if (Math.abs(target - current) < 0.0004) {
        current = target;
        setProgress(current);
        running = false;
        return;
      }
      setProgress(current);
      raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      target = measure();
      if (!running) { running = true; raf = requestAnimationFrame(tick); }
    };
    target = current = measure();
    setProgress(current);
    window.addEventListener("scroll", kick, { passive: true });
    document.addEventListener("scroll", kick, { passive: true, capture: true });
    window.addEventListener("resize", kick);
    return () => {
      window.removeEventListener("scroll", kick);
      document.removeEventListener("scroll", kick, true);
      window.removeEventListener("resize", kick);
      cancelAnimationFrame(raf);
    };
  }, []);
  const activeScene = Math.min(SCENES.length - 1, Math.floor(progress * SCENES.length));
  const goScene = (i: number) => {
    const el = journeyRef.current;
    if (!el) return;
    const scroller = pageScroller();
    const total = el.offsetHeight - window.innerHeight;
    const current = scroller ? scroller.scrollTop : window.scrollY;
    const top = current + el.getBoundingClientRect().top + (total * (i + 0.5)) / SCENES.length;
    scrollPageTo(top);
  };

  // ---- data ----
  const state = useQuery({ queryKey: ["state"], queryFn: () => api.getState({}) });
  const savedIds = state.data?.savedRoomIds ?? [];
  const bookings = state.data?.bookings ?? [];
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["state"] });

  const today = useMemo(() => new Date(), []);
  const [checkIn, setCheckIn] = useState(iso(addDays(today, 7)));
  const [checkOut, setCheckOut] = useState(iso(addDays(today, 9)));
  const [guests, setGuests] = useState(2);
  const [avail, setAvail] = useState<Avail | null>(null);
  const [availError, setAvailError] = useState("");
  const check = useMutation({
    mutationFn: async () => await api.checkAvailability({ checkIn, checkOut, guests }),
    onSuccess: (data) => { setAvail(data); setAvailError(""); },
    onError: (e) => { setAvail(null); setAvailError(e instanceof Error ? e.message : "Error"); },
  });
  const availFor = (roomId: string) => avail?.rooms.find((r) => r.roomId === roomId);

  const toggleSaved = useMutation({
    mutationFn: async (roomId: string) => await api.toggleSaved({ roomId }),
    onError: () => {},
    onSettled: invalidate,
  });

  const [sheetRoom, setSheetRoom] = useState<RoomDef | null>(null);
  const [poolSlide, setPoolSlide] = useState(35);

  const displayFont = bn ? "f-bn-display" : "f-display";

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* ---------- INTRO ---------- */}
      {intro && (
        <div
          className="fixed inset-0 z-[90] flex cursor-pointer flex-col items-center justify-center bg-[#08161f] px-6 text-center"
          onClick={() => setIntro(false)}
          role="button"
          aria-label={t.skip}
        >
          <LionMark size={110} />
          <p className="mt-6 text-[11px] font-medium tracking-[0.45em] text-[#d4af5a]">{t.est}</p>
          <h1 className={`${bn ? "f-bn-display" : "f-display"} mt-3 text-5xl font-semibold tracking-wide text-[#f5ecd7] sm:text-6xl`}>
            {bn ? <>প্রবাল দ্বীপ<br />রিসোর্ট</> : <>PROBAL DWIP<br />RESORT</>}
          </h1>
          <p className={`mt-3 text-sm text-[#9db4bf] ${bn ? "f-bn" : ""}`}>
            {bn ? "সেন্টমার্টিন · বঙ্গোপসাগরের প্রবাল তীরে" : "Saint Martin · On the coral shores of the Bay of Bengal"}
          </p>
          <button
            type="button"
            onClick={() => setIntro(false)}
            className="mt-10 min-h-11 rounded-full border border-[#d4af5a]/70 px-7 text-sm font-medium tracking-widest text-[#e9c979] transition hover:bg-[#d4af5a]/10"
          >
            {t.skip} →
          </button>
        </div>
      )}

      {/* ---------- HEADER ---------- */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/30 bg-[#dff3f8]/85 pt-safe backdrop-blur-md dark:bg-[#0e2431]/85" style={{ background: "color-mix(in srgb, var(--ice) 82%, transparent)" }}>
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2 sm:gap-4 sm:px-5">
          <button type="button" onClick={() => scrollPageTo(0)} className="flex shrink-0 items-center gap-1.5 text-left sm:gap-2" aria-label={bn ? "প্রবাল দ্বীপ রিসোর্ট — শুরুতে যান" : "Probal Dwip Resort — back to top"}>
            <LionMark size={30} />
            <span className="leading-none">
              <span className={`${bn ? "f-bn-display" : "f-display"} block text-[15px] font-bold tracking-[0.1em] sm:text-lg sm:tracking-[0.14em]`} style={{ color: "var(--text)" }}>{bn ? "প্রবাল দ্বীপ" : "PROBAL DWIP"}</span>
              <span className="mt-0.5 hidden text-[9px] font-medium tracking-[0.35em] text-[var(--dim)] min-[420px]:block">{t.est}</span>
            </span>
          </button>
          <nav className="ml-auto hidden items-center gap-5 text-[13px] font-medium tracking-wide md:flex" aria-label="Main">
            <button type="button" className="min-h-9 px-1 hover:text-[var(--accent)]" onClick={() => scrollToId("rooms")}>{t.rooms}</button>
            <button type="button" className="min-h-9 px-1 hover:text-[var(--accent)]" onClick={() => scrollToId("offers")}>{t.offers}</button>
            <button type="button" className="min-h-9 px-1 hover:text-[var(--accent)]" onClick={() => scrollToId("gallery")}>{t.gallery}</button>
            <button type="button" className="min-h-9 px-1 hover:text-[var(--accent)]" onClick={() => scrollToId("dining")}>{t.dining}</button>
            <button type="button" className="min-h-9 px-1 hover:text-[var(--accent)]" onClick={() => scrollToId("spa")}>{t.spa}</button>
            <button type="button" className="min-h-9 px-1 hover:text-[var(--accent)]" onClick={() => scrollToId("experiences")}>{t.experiences}</button>
            <button type="button" className="min-h-9 px-1 hover:text-[var(--accent)]" onClick={() => scrollToId("contact")}>{t.contact}</button>
          </nav>
          <div className="ml-auto flex items-center gap-1.5 md:ml-0">
            <div className="flex overflow-hidden rounded-full border border-[var(--border)] text-xs font-semibold" role="group" aria-label="Language">
              <button type="button" onClick={() => setLang("en")} className={`min-h-9 px-2 sm:px-3 ${!bn ? "bg-[var(--navy)] text-white" : "bg-transparent"}`} style={!bn ? { background: "var(--text)", color: "var(--bg)" } : undefined}>EN</button>
              <button type="button" onClick={() => setLang("bn")} className={`f-bn min-h-9 px-2 sm:px-3 ${bn ? "" : "bg-transparent"}`} style={bn ? { background: "var(--text)", color: "var(--bg)" } : undefined}>বাংলা</button>
            </div>
            <button
              type="button"
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="flex min-h-9 min-w-9 items-center justify-center rounded-full border border-[var(--border)]"
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              type="button"
              onClick={() => scrollToId("booking")}
              className="min-h-9 shrink-0 rounded-full bg-[var(--accent)] px-3 text-sm font-semibold tracking-wide text-[var(--on-accent)] shadow-[0_4px_18px_rgba(193,154,61,0.45)] sm:px-4"
            >
              {t.book}
            </button>
          </div>
        </div>
      </header>

      {/* ---------- CINEMATIC JOURNEY ---------- */}
      <div ref={journeyRef} id="journey" className="relative" style={{ height: `${SCENES.length * 130}vh` }}>
        <div className="sticky top-0 h-[100svh] overflow-hidden bg-[#08161f]">
          {SCENES.map((scene, i) => {
            const local = progress * SCENES.length - i; // 0 when scene is centred
            const opacity = Math.max(0, 1 - Math.abs(local) * 1.15);
            const scale = 1.14 - Math.min(0.14, Math.abs(local) * 0.1);
            const drift = local * -46;
            return (
              <div key={scene.id} className="absolute inset-0" style={{ opacity, visibility: Math.abs(local) > 1.25 ? "hidden" : "visible", pointerEvents: opacity > 0.6 ? "auto" : "none", willChange: "opacity" }} aria-hidden={opacity <= 0.6}>
                <img
                  src={scene.img}
                  alt={scene.title.en}
                  className="h-full w-full object-cover"
                  style={{ transform: `scale(${scale}) translateY(${drift}px)`, willChange: "transform" }}
                  loading={i < 2 ? "eager" : "lazy"} decoding="async" fetchPriority={i === 0 ? "high" : undefined}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#04101a]/85 via-transparent to-[#04101a]/35" />
                {scene.id === "start" && (
                  <div className="absolute right-[7%] top-[24%] rotate-2 rounded-md border-4 border-[#1c5d8f] bg-[#eaf6fb] px-3 py-2 text-center shadow-xl sm:right-[12%]">
                    <p className="text-[10px] font-bold tracking-[0.25em] text-[#1c5d8f]">{bn ? "প্রবাল দ্বীপ রিসোর্ট" : "PROBAL DWIP RESORT"}</p>
                    <p className="f-display text-lg font-bold leading-none text-[#0d2735]">{bn ? "পশ্চিম সৈকত" : "WEST BEACH"}</p>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 pb-24 pl-5 pr-16 sm:pl-10 sm:pr-24" style={{ transform: `translateY(${Math.max(0, (1 - Math.max(0, 1 - Math.abs(local))) * 30)}px)` }}>
                  <p className="text-[11px] font-semibold tracking-[0.5em] text-[#e9c979]">{chapterLabel(scene.chapter, lang)}</p>
                  <h2 className={`${displayFont} mt-2 max-w-xl text-4xl font-semibold leading-[1.05] text-white sm:text-6xl`}>
                    {scene.title[lang]}
                  </h2>
                  <p className={`mt-3 max-w-md text-[15px] leading-relaxed text-white/85 ${bn ? "f-bn" : ""}`}>{scene.copy[lang]}</p>
                  {scene.id === "pool" && (
                    <div className="mt-5 max-w-md rounded-2xl bg-black/35 p-4 backdrop-blur-sm">
                      <div className="relative h-28 overflow-hidden rounded-xl">
                        <img src={poolImg} alt={t.poolWord} className="absolute inset-0 h-full w-full object-cover" />
                        <div className="absolute inset-0 overflow-hidden" style={{ width: `${poolSlide}%` }}>
                          <img src={beachImg} alt={t.volcanoWord} className="absolute inset-0 h-full max-w-none object-cover" style={{ width: "28rem" }} />
                        </div>
                        <span className="absolute left-2 top-2 rounded-full bg-black/55 px-2.5 py-0.5 text-[11px] font-semibold text-white">{t.volcanoWord}</span>
                        <span className="absolute right-2 top-2 rounded-full bg-black/55 px-2.5 py-0.5 text-[11px] font-semibold text-white">{t.poolWord}</span>
                      </div>
                      <label className={`mt-3 flex items-center gap-3 text-xs font-medium text-white/90 ${bn ? "f-bn" : ""}`}>
                        <span className="shrink-0">{t.slideLabel}</span>
                        <input
                          type="range" min={0} max={100} value={poolSlide}
                          onChange={(e) => setPoolSlide(Number(e.target.value))}
                          aria-label={t.slideLabel}
                          className="w-full accent-[#d4af5a]"
                        />
                      </label>
                    </div>
                  )}
                  {scene.cta && (
                    <button
                      type="button"
                      onClick={() => scrollToId(scene.cta!.target)}
                      className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--on-accent)] shadow-lg"
                    >
                      {scene.cta[lang]} <ChevronRight size={16} />
                    </button>
                  )}
                  {i === 0 && (
                    <p className={`mt-4 flex items-center gap-2 text-xs tracking-widest text-white/60 ${bn ? "f-bn" : ""}`}>
                      <Car size={14} /> {t.journeyHint}
                    </p>
                  )}
                </div>
              </div>
            );
          })}

          {/* progress rail with car marker */}
          <div className="absolute right-4 top-1/2 z-10 flex -translate-y-1/2 flex-col items-center sm:right-7" aria-hidden="true">
            <div className="relative h-[46svh] w-[3px] rounded-full bg-white/25">
              <div className="absolute left-0 top-0 w-full rounded-full bg-[#d4af5a]" style={{ height: `${progress * 100}%` }} />
              <div
                className="absolute left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#d4af5a] text-[#1c1503] shadow-[0_0_18px_rgba(212,175,90,0.8)]"
                style={{ top: `${progress * 100}%` }}
              >
                <Car size={17} />
              </div>
            </div>
          </div>
          {/* chapter chips */}
          <div className="absolute bottom-4 left-1/2 z-10 flex w-full max-w-3xl -translate-x-1/2 flex-wrap justify-center gap-1 px-3 pb-safe">
            {SCENES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => goScene(i)}
                aria-label={`${t.tapChapter}: ${chapterLabel(s.chapter, lang)}`}
                className={`min-h-8 rounded-full px-2.5 text-[10px] font-semibold tracking-[0.18em] backdrop-blur-sm transition ${i === activeScene ? "bg-[#d4af5a] text-[#1c1503]" : "bg-black/35 text-white/75"}`}
              >
                {chapterLabel(s.chapter, lang)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ---------- BOOKING BAR ---------- */}
      <section id="booking" className="relative z-10 mx-auto -mt-10 w-full max-w-5xl scroll-mt-24 px-4">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_24px_60px_rgba(13,39,53,0.18)]">
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_0.7fr_auto]">
            <label className="block">
              <span className={`mb-1 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[var(--dim)] ${bn ? "f-bn" : ""}`}><CalendarDays size={13} /> {t.checkIn}</span>
              <input {...FIELDS.checkAvailability.checkIn} type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface2)] px-3 text-[var(--text)]" aria-label={t.checkIn} />
            </label>
            <label className="block">
              <span className={`mb-1 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[var(--dim)] ${bn ? "f-bn" : ""}`}><CalendarDays size={13} /> {t.checkOut}</span>
              <input {...FIELDS.checkAvailability.checkOut} type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface2)] px-3 text-[var(--text)]" aria-label={t.checkOut} />
            </label>
            <label className="block">
              <span className={`mb-1 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[var(--dim)] ${bn ? "f-bn" : ""}`}><Users size={13} /> {t.guests}</span>
              <select {...FIELDS.checkAvailability.guests} value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface2)] px-3 text-[var(--text)]" aria-label={t.guests}>
                {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{bnDigits(String(n), lang)}</option>)}
              </select>
            </label>
            <div className="flex items-end">
              <button type="button" onClick={() => check.mutate()} disabled={check.isPending} className="min-h-11 w-full rounded-xl bg-[var(--navy)] px-5 text-sm font-semibold text-white sm:w-auto" style={{ background: "var(--text)", color: "var(--bg)" }}>
                {check.isPending ? t.processing : t.search}
              </button>
            </div>
          </div>
          <p className={`mt-3 text-sm ${bn ? "f-bn" : ""} ${availError ? "text-red-500" : "text-[var(--dim)]"}`} role="status">
            {availError || (avail
              ? `${t.availFor} ${bnDigits(checkIn, lang)} → ${bnDigits(checkOut, lang)} · ${bnDigits(String(avail.nights), lang)} ${avail.nights > 1 ? t.nights : t.night}`
              : t.checkDates)}
          </p>
        </div>
      </section>

      {/* ---------- ROOMS ---------- */}
      <section id="rooms" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-4 pt-14">
        <p className="text-[11px] font-semibold tracking-[0.45em] text-[var(--accent)]">{t.est}</p>
        <h2 className={`${displayFont} mt-2 text-4xl font-semibold sm:text-5xl`}>{t.rooms}</h2>
        <p className={`mt-2 text-sm text-[var(--dim)] ${bn ? "f-bn" : ""}`}>{t.reviewsNote}</p>
        <div className="mt-7 grid gap-6 md:grid-cols-2">
          {ROOMS.map((room) => {
            const a = availFor(room.id);
            const isSaved = savedIds.includes(room.id);
            const unavailable = a !== undefined && (a.available === 0 || !a.fitsGuests);
            return (
              <article key={room.id} className="group overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
                <div className="relative h-56 overflow-hidden sm:h-64">
                  <img src={room.img} alt={room.name.en} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" loading="lazy" />
                  <button
                    type="button"
                    onClick={() => toggleSaved.mutate(room.id)}
                    aria-label={`${t.save}: ${room.name[lang]}`}
                    className="absolute right-3 top-3 flex min-h-10 min-w-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm"
                  >
                    <Heart size={18} fill={isSaved ? "#e2703a" : "none"} color={isSaved ? "#e2703a" : "#fff"} />
                  </button>
                  {a && (
                    <span className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold text-white ${unavailable ? "bg-red-600/90" : "bg-emerald-700/90"}`}>
                      {a.available === 0 ? t.soldOut : !a.fitsGuests ? t.fitsNo : `${bnDigits(String(a.available), lang)} ${t.left}`}
                    </span>
                  )}
                </div>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className={`${displayFont} text-2xl font-semibold leading-tight`}>{room.name[lang]}</h3>
                    <p className="shrink-0 text-right">
                      <span className="text-lg font-bold text-[var(--accent)]">{fmtTaka(room.price, lang)}</span>
                      <span className={`block text-[11px] text-[var(--dim)] ${bn ? "f-bn" : ""}`}>{t.perNight}</span>
                    </p>
                  </div>
                  <p className={`mt-2 text-sm leading-relaxed text-[var(--dim)] ${bn ? "f-bn" : ""}`}>{room.desc[lang]}</p>
                  <div className={`mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--dim)] ${bn ? "f-bn" : ""}`}>
                    <span className="inline-flex items-center gap-1"><Users size={13} /> {t.sleeps} {bnDigits(String(room.capacity), lang)}</span>
                    <span className="inline-flex items-center gap-1"><BedDouble size={13} /> {bnDigits(String(room.size), lang)} {t.size}</span>
                    <span className="inline-flex items-center gap-1"><Wifi size={13} /> Wi-Fi</span>
                    <span className="inline-flex items-center gap-1"><Wind size={13} /> AC</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {room.perks[lang].map((p) => (
                      <span key={p} className={`rounded-full bg-[var(--surface2)] px-2.5 py-1 text-[11px] font-medium ${bn ? "f-bn" : ""}`}>{p}</span>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={unavailable}
                    onClick={() => setSheetRoom(room)}
                    className="mt-5 min-h-11 w-full rounded-xl bg-[var(--accent)] text-sm font-semibold text-[var(--on-accent)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {t.bookNow}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* ---------- DINING / SPA / EXPERIENCES ---------- */}
      <InfoSections lang={lang} displayFont={displayFont} />

      {/* ---------- OFFERS / AMENITIES / GALLERY / REVIEWS / INFO / FAQ / CONTACT ---------- */}
      <ProSections lang={lang} displayFont={displayFont} />

      {/* ---------- MY BOOKINGS ---------- */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-6">
        <h2 className={`${displayFont} text-3xl font-semibold sm:text-4xl`}>{t.yourBookings}</h2>
        {bookings.length === 0 ? (
          <p className={`mt-3 text-sm text-[var(--dim)] ${bn ? "f-bn" : ""}`}>{t.noBookings}</p>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {bookings.map((b) => (
              <BookingCard key={b.id} booking={b} lang={lang} onDone={invalidate} />
            ))}
          </div>
        )}
      </section>

      {/* ---------- FINALE / FOOTER ---------- */}
      <footer className="relative overflow-hidden">
        <img src={sunsetImg} alt="Sunset over the Bay of Bengal at Saint Martin" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#04101a]/75 via-[#04101a]/55 to-[#04101a]/90" />
        <div className="relative mx-auto max-w-6xl px-5 pb-10 pt-16 text-white">
          <div className="flex flex-col items-center text-center">
            <LionMark size={72} />
            <p className="mt-4 text-[11px] font-medium tracking-[0.45em] text-[#e9c979]">{t.est}</p>
            <h2 className={`${bn ? "f-bn-display" : "f-display"} mt-2 text-4xl font-semibold tracking-wide sm:text-5xl`}>{bn ? "প্রবাল দ্বীপ রিসোর্ট" : "PROBAL DWIP RESORT"}</h2>
            <div className="mt-3 flex items-center gap-1 text-[#e9c979]" aria-label="5 star hotel">
              {Array.from({ length: 5 }).map((_, i) => <Star key={i} size={14} fill="#e9c979" />)}
            </div>
            <p className={`mt-3 max-w-md text-sm leading-relaxed text-white/85 ${bn ? "f-bn" : ""}`}>{t.footerTag}</p>
            <button type="button" onClick={() => scrollToId("booking")} className="mt-6 min-h-12 rounded-full bg-[var(--accent)] px-8 text-sm font-semibold text-[var(--on-accent)] shadow-xl">
              {t.book}
            </button>
          </div>

          <div className="mx-auto mt-12 grid max-w-4xl gap-8 text-left sm:grid-cols-3">
            <nav aria-label={t.explore}>
              <h3 className={`text-xs font-bold uppercase tracking-[0.25em] text-[#e9c979] ${bn ? "f-bn normal-case tracking-normal text-sm" : ""}`}>{t.explore}</h3>
              <ul className={`mt-3 space-y-2 text-sm text-white/85 ${bn ? "f-bn" : ""}`}>
                <li><button type="button" className="min-h-8 hover:text-white" onClick={() => scrollToId("rooms")}>{t.rooms}</button></li>
                <li><button type="button" className="min-h-8 hover:text-white" onClick={() => scrollToId("offers")}>{t.offers}</button></li>
                <li><button type="button" className="min-h-8 hover:text-white" onClick={() => scrollToId("dining")}>{t.dining}</button></li>
                <li><button type="button" className="min-h-8 hover:text-white" onClick={() => scrollToId("spa")}>{t.spa}</button></li>
                <li><button type="button" className="min-h-8 hover:text-white" onClick={() => scrollToId("experiences")}>{t.experiences}</button></li>
                <li><button type="button" className="min-h-8 hover:text-white" onClick={() => scrollToId("gallery")}>{t.gallery}</button></li>
              </ul>
            </nav>
            <nav aria-label={t.stayInfo}>
              <h3 className={`text-xs font-bold uppercase tracking-[0.25em] text-[#e9c979] ${bn ? "f-bn normal-case tracking-normal text-sm" : ""}`}>{t.stayInfo}</h3>
              <ul className={`mt-3 space-y-2 text-sm text-white/85 ${bn ? "f-bn" : ""}`}>
                <li><button type="button" className="min-h-8 hover:text-white" onClick={() => scrollToId("stay-info")}>{t.stayInfo} & {bn ? "নীতি" : "policies"}</button></li>
                <li><button type="button" className="min-h-8 hover:text-white" onClick={() => scrollToId("faq")}>{t.faqTitle}</button></li>
                <li><button type="button" className="min-h-8 hover:text-white" onClick={() => scrollToId("reviews")}>{t.reviews}</button></li>
                <li><button type="button" className="min-h-8 hover:text-white" onClick={() => scrollToId("amenities")}>{t.amenities}</button></li>
                <li><button type="button" className="min-h-8 hover:text-white" onClick={() => scrollToId("booking")}>{t.book}</button></li>
              </ul>
            </nav>
            <div>
              <h3 className={`text-xs font-bold uppercase tracking-[0.25em] text-[#e9c979] ${bn ? "f-bn normal-case tracking-normal text-sm" : ""}`}>{t.contact}</h3>
              <ul className={`mt-3 space-y-2.5 text-sm text-white/85 ${bn ? "f-bn" : ""}`}>
                <li className="flex items-start gap-2"><MapPin size={15} className="mt-0.5 shrink-0" /> West Beach, Saint Martin Island, Teknaf, Cox's Bazar</li>
                <li><a href="tel:+8801700000001" className="inline-flex min-h-8 items-center gap-2 hover:text-white"><Phone size={15} /> +880 1700-000001</a></li>
                <li><a href="mailto:stay@probaldwip.example" className="inline-flex min-h-8 items-center gap-2 hover:text-white"><Mail size={15} /> stay@probaldwip.example</a></li>
                <li className="flex items-start gap-2"><Clock size={15} className="mt-0.5 shrink-0" /> {t.reception}</li>
              </ul>
            </div>
          </div>

          <div className="mx-auto mt-10 max-w-4xl border-t border-white/20 pt-5 text-center">
            <p className={`text-xs text-white/70 ${bn ? "f-bn" : ""}`}>
              © {bnDigits("2026", lang)} {bn ? "প্রবাল দ্বীপ রিসোর্ট" : "Probal Dwip Resort"} · {t.rights} {t.payNote}
            </p>
          </div>
        </div>
      </footer>

      {/* ---------- BOOKING SHEET ---------- */}
      {sheetRoom && (
        <BookingSheet
          room={sheetRoom}
          lang={lang}
          defaultIn={checkIn}
          defaultOut={checkOut}
          defaultGuests={guests}
          onClose={() => setSheetRoom(null)}
          onDone={invalidate}
        />
      )}
    </div>
  );
}

function Stars({ n, size = 14 }: { n: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-[var(--accent)]" aria-label={`${n} / 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} size={size} fill={i < n ? "currentColor" : "none"} />
      ))}
    </span>
  );
}

function FaqItem({ q, a, bn }: { q: string; a: string; bn: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className={`flex min-h-12 w-full items-center justify-between gap-3 px-5 py-3 text-left text-[15px] font-semibold ${bn ? "f-bn" : ""}`}
      >
        {q}
        <ChevronDown size={18} className={`shrink-0 text-[var(--accent)] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <p className={`px-5 pb-4 text-sm leading-relaxed text-[var(--dim)] ${bn ? "f-bn" : ""}`}>{a}</p>}
    </div>
  );
}

function NewsletterForm({ lang }: { lang: Lang }) {
  const t = UI[lang];
  const bn = lang === "bn";
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [doneMsg, setDoneMsg] = useState("");
  const sub = useMutation({
    mutationFn: async () => await api.subscribeNewsletter({ email: email.trim() }),
    onSuccess: (data) => { setDoneMsg(data.already ? t.alreadySub : t.subscribed); setError(""); setEmail(""); },
    onError: (e) => setError(e instanceof Error ? e.message : "Error"),
  });
  const submit = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(bn ? "সঠিক ইমেইল ঠিকানা দিন।" : "Please enter a valid email address.");
      return;
    }
    setError("");
    sub.mutate();
  };
  return (
    <div>
      <form
        onSubmit={(e) => { e.preventDefault(); submit(); }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <label className="sr-only" htmlFor="newsletter-email">{t.emailPh}</label>
        <input
          id="newsletter-email"
          {...FIELDS.subscribeNewsletter.email}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t.emailPh}
          className={`min-h-12 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface2)] px-4 text-[var(--text)] ${bn ? "f-bn" : ""}`}
        />
        <button type="submit" disabled={sub.isPending} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-50">
          <Send size={15} /> {sub.isPending ? t.processing : t.subscribe}
        </button>
      </form>
      {error && <p role="alert" className={`mt-2 text-sm text-red-500 ${bn ? "f-bn" : ""}`}>{error}</p>}
      {doneMsg && <p role="status" className={`mt-2 flex items-center gap-1.5 text-sm font-medium text-emerald-600 ${bn ? "f-bn" : ""}`}><Check size={15} /> {doneMsg}</p>}
    </div>
  );
}

function ProSections({ lang, displayFont }: { lang: Lang; displayFont: string }) {
  const t = UI[lang];
  const bn = lang === "bn";
  const [lightbox, setLightbox] = useState<number | null>(null);

  const offers: { title: { en: string; bn: string }; desc: { en: string; bn: string }; code: string; tag: { en: string; bn: string } }[] = [
    {
      tag: { en: "Most popular", bn: "সবচেয়ে জনপ্রিয়" },
      title: { en: "Stay 4 nights, pay for 3", bn: "৪ রাত থাকুন, দাম ৩ রাতের" },
      desc: {
        en: "Every fourth night is on us, in any room, all season. Breakfast included as always.",
        bn: "প্রতি চতুর্থ রাত আমাদের তরফে — যেকোনো রুমে, পুরো মৌসুমে। নাশতা বরাবরের মতোই অন্তর্ভুক্ত।",
      },
      code: "STAY4",
    },
    {
      tag: { en: "Couples", bn: "দম্পতিদের জন্য" },
      title: { en: "Honeymoon in the Coral Sea Suite", bn: "প্রবাল সাগর স্যুটে হানিমুন" },
      desc: {
        en: "Enjoy 20% off the Coral Sea Suite, a candlelit couples' spa ritual and a complimentary sunset drink.",
        bn: "প্রবাল সাগর স্যুটে ২০% ছাড়, দম্পতিদের জন্য মোমবাতির আলোয় স্পা এবং সৌজন্য সূর্যাস্ত-পানীয়।",
      },
      code: "HONEYMOON",
    },
    {
      tag: { en: "Plan ahead", bn: "আগে থেকে পরিকল্পনা" },
      title: { en: "Early booking — 15% off", bn: "আগাম বুকিং — ১৫% ছাড়" },
      desc: {
        en: "Book at least 30 days before arrival and save 15% on the nightly rate, with free date changes.",
        bn: "আসার অন্তত ৩০ দিন আগে বুক করলে রাতের দামে ১৫% ছাড়, সঙ্গে তারিখ বদল সম্পূর্ণ ফ্রি।",
      },
      code: "EARLY15",
    },
  ];

  const amenities: { icon: ReactNode; label: { en: string; bn: string } }[] = [
    { icon: <Wifi size={20} />, label: { en: "Free high-speed Wi-Fi", bn: "ফ্রি হাই-স্পিড Wi-Fi" } },
    { icon: <Waves size={20} />, label: { en: "Infinity pool", bn: "ইনফিনিটি পুল" } },
    { icon: <Umbrella size={20} />, label: { en: "Private beach club", bn: "প্রাইভেট বিচ ক্লাব" } },
    { icon: <Sparkles size={20} />, label: { en: "Spa & sauna", bn: "স্পা ও সনা" } },
    { icon: <Dumbbell size={20} />, label: { en: "Fitness centre", bn: "ফিটনেস সেন্টার" } },
    { icon: <UtensilsCrossed size={20} />, label: { en: "Terrace restaurant", bn: "টেরেস রেস্টুরেন্ট" } },
    { icon: <CupSoda size={20} />, label: { en: "Café & lounge", bn: "ক্যাফে ও লাউঞ্জ" } },
    { icon: <Coffee size={20} />, label: { en: "Breakfast from 6:30 AM", bn: "সকাল ৬:৩০ থেকে নাশতা" } },
    { icon: <Clock size={20} />, label: { en: "24-hour room service", bn: "২৪ ঘণ্টা রুম সার্ভিস" } },
    { icon: <Car size={20} />, label: { en: "Jetty pickup assistance", bn: "জেটি থেকে পিকআপ সহায়তা" } },
    { icon: <Wind size={20} />, label: { en: "Climate control in every room", bn: "প্রতিটি রুমে এসি" } },
    { icon: <Tv size={20} />, label: { en: "Smart TV & minibar", bn: "স্মার্ট টিভি ও মিনিবার" } },
  ];

  const gallery: { img: string; cap: { en: string; bn: string } }[] = [
    { img: palaceImg, cap: { en: "Beach cottages under the palms", bn: "নারকেল গাছের নিচে বিচ কটেজ" } },
    { img: lobbyImg, cap: { en: "The open-air lobby cottage", bn: "খোলা হাওয়ার লবি কটেজ" } },
    { img: suiteImg, cap: { en: "Coral Sea Suite", bn: "প্রবাল সাগর স্যুট" } },
    { img: poolImg, cap: { en: "Pool among coconut palms", bn: "নারকেল বাগানে পুল" } },
    { img: diningImg, cap: { en: "Thatched dining terrace by the sea", bn: "সাগরপাড়ে ছাউনি-ঢাকা ডাইনিং টেরেস" } },
    { img: spaImg, cap: { en: "Hammock rest by the sea", bn: "সাগরপাড়ে হ্যামকে বিশ্রাম" } },
    { img: beachImg, cap: { en: "Coconut palms on the coral shore", bn: "প্রবাল তীরে নারকেল গাছ" } },
    { img: gymImg, cap: { en: "Morning walk on the sand", bn: "বালির তীরে সকালের হাঁটা" } },
    { img: sunsetImg, cap: { en: "Sunset over the Bay of Bengal", bn: "বঙ্গোপসাগরে সূর্যাস্ত" } },
  ];

  const reviews: { name: string; from: { en: string; bn: string }; stars: number; text: { en: string; bn: string } }[] = [
    {
      name: "Farhana R.", from: { en: "Chattogram, Bangladesh", bn: "চট্টগ্রাম, বাংলাদেশ" }, stars: 5,
      text: {
        en: "We watched the sun melt into the sea every evening. The team remembered our names — and our favourite drinks — from day one.",
        bn: "প্রতিদিন সন্ধ্যায় পুল থেকে সূর্যাস্ত দেখেছি। টিম প্রথম দিন থেকেই আমাদের নাম ও পছন্দের পানীয় মনে রেখেছিলেন।",
      },
    },
    {
      name: "Tanvir H.", from: { en: "Dhaka, Bangladesh", bn: "ঢাকা, বাংলাদেশ" }, stars: 5,
      text: {
        en: "Booked with bKash from Dhaka without any fuss. The sea-view room looked exactly like the photos — better, honestly, at sunrise.",
        bn: "ঢাকা থেকে বিকাশে বুক করেছি, কোনো ঝামেলা ছাড়াই। সি-ভিউ রুমটা হুবহু ছবির মতো — সূর্যোদয়ে সত্যি বলতে আরও সুন্দর।",
      },
    },
    {
      name: "Arif & Nusrat", from: { en: "Sylhet, Bangladesh", bn: "সিলেট, বাংলাদেশ" }, stars: 5,
      text: {
        en: "The seafood barbecue under the palms was the highlight of our honeymoon — fresh, generous and beautifully served.",
        bn: "নারকেল গাছের নিচে সিফুড বারবিকিউ ছিল আমাদের হানিমুনের সেরা অভিজ্ঞতা — তাজা, পরিপূর্ণ ও সুন্দরভাবে পরিবেশিত।",
      },
    },
    {
      name: "James & Priya", from: { en: "Singapore", bn: "সিঙ্গাপুর" }, stars: 4,
      text: {
        en: "A premium resort that still feels personal. Breakfast by the sea is unmissable, and the spa is worth every taka.",
        bn: "প্রিমিয়াম রিসোর্ট, অথচ আবহ একদম ব্যক্তিগত। সাগরপাড়ের নাশতা মিস করা যাবে না, আর স্পা প্রতিটি টাকার মূল্য রাখে।",
      },
    },
  ];

  const policies: { icon: ReactNode; title: { en: string; bn: string }; body: { en: string; bn: string } }[] = [
    {
      icon: <CalendarCheck size={20} />,
      title: { en: "Check-in & check-out", bn: "চেক-ইন ও চেক-আউট" },
      body: {
        en: "Check-in from 3:00 PM, check-out until 11:00 AM. Early check-in and late check-out are free when the room allows — just ask at reception.",
        bn: "চেক-ইন বেলা ৩টা থেকে, চেক-আউট সকাল ১১টা পর্যন্ত। রুম খালি থাকলে আগাম চেক-ইন ও দেরিতে চেক-আউট ফ্রি — রিসেপশনে বললেই হবে।",
      },
    },
    {
      icon: <ShieldCheck size={20} />,
      title: { en: "Cancellation", bn: "বাতিলকরণ" },
      body: {
        en: "Free cancellation until 7 days before arrival. Inside 7 days the first night is charged; you can cancel any booking yourself from “Your bookings” on this page.",
        bn: "আসার ৭ দিন আগে পর্যন্ত বাতিল সম্পূর্ণ ফ্রি। ৭ দিনের ভেতরে প্রথম রাতের ভাড়া কাটা হবে; এই পেজের “আপনার বুকিং” থেকেই নিজে বাতিল করতে পারবেন।",
      },
    },
    {
      icon: <CreditCard size={20} />,
      title: { en: "Payment", bn: "পেমেন্ট" },
      body: {
        en: "Pay online with bKash or Nagad, by card, or in cash at the hotel. No deposit is taken for stays under 5 nights.",
        bn: "অনলাইনে বিকাশ বা নগদে, কার্ডে, অথবা হোটেলে নগদে পেমেন্ট করা যায়। ৫ রাতের কম স্টেতে কোনো জামানত নেওয়া হয় না।",
      },
    },
    {
      icon: <Baby size={20} />,
      title: { en: "Children", bn: "শিশু" },
      body: {
        en: "Children are warmly welcome. Under-6s stay free in their parents' room, and cots and high chairs are provided at no charge.",
        bn: "শিশুদের সাদর স্বাগতম। ৬ বছরের কম বয়সীরা বাবা-মায়ের রুমে ফ্রি থাকে, আর কট ও হাই চেয়ার দেওয়া হয় বিনামূল্যে।",
      },
    },
    {
      icon: <PawPrint size={20} />,
      title: { en: "Pets", bn: "পোষা প্রাণী" },
      body: {
        en: "Small pets (up to 8 kg) are welcome in Garden Classic rooms on request — tell us when you book and we will prepare a bed and bowl.",
        bn: "অনুরোধে গার্ডেন ক্লাসিক রুমে ছোট পোষা প্রাণী (সর্বোচ্চ ৮ কেজি) রাখা যায় — বুকিংয়ের সময় জানালে বিছানা ও বাটি প্রস্তুত রাখব।",
      },
    },
    {
      icon: <Clock size={20} />,
      title: { en: "Good to know", bn: "আরও জানুন" },
      body: {
        en: "Quiet hours run from 11 PM to 7 AM. Please help us protect the coral and marine life — do not collect coral or shells from the beach. Pool and beach services depend on weather and sea conditions.",
        bn: "রাত ১১টা থেকে সকাল ৭টা পর্যন্ত নীরবতার সময়। প্রবাল ও সামুদ্রিক প্রাণ রক্ষায় সৈকত থেকে প্রবাল বা ঝিনুক সংগ্রহ করবেন না। পুল ও বিচ সেবা আবহাওয়া ও সাগরের অবস্থার ওপর নির্ভর করে।",
      },
    },
  ];

  const faqs: { q: { en: string; bn: string }; a: { en: string; bn: string } }[] = [
    {
      q: { en: "What time are check-in and check-out?", bn: "চেক-ইন ও চেক-আউটের সময় কখন?" },
      a: {
        en: "Check-in is from 3:00 PM and check-out is until 11:00 AM. If your room is ready earlier — or you need it a little longer — we arrange it free whenever we can.",
        bn: "চেক-ইন বেলা ৩টা থেকে, চেক-আউট সকাল ১১টা পর্যন্ত। রুম আগে তৈরি থাকলে — কিংবা একটু বেশি সময় লাগলে — সম্ভব হলেই ফ্রিতে ব্যবস্থা করে দিই।",
      },
    },
    {
      q: { en: "How do I cancel or change a booking?", bn: "বুকিং বাতিল বা বদল করব কীভাবে?" },
      a: {
        en: "Use the Cancel button beside your booking in “Your bookings” on this page — it takes effect immediately. Cancellation is free until 7 days before arrival; date changes are always free, subject to availability.",
        bn: "এই পেজের “আপনার বুকিং” অংশে বুকিংয়ের পাশের বাতিল বোতামটি ব্যবহার করুন — সঙ্গে সঙ্গে কার্যকর হয়। আসার ৭ দিন আগে পর্যন্ত বাতিল ফ্রি; তারিখ বদল সবসময় ফ্রি, খালি থাকা সাপেক্ষে।",
      },
    },
    {
      q: { en: "Is breakfast included?", bn: "নাশতা কি অন্তর্ভুক্ত?" },
      a: {
        en: "Yes — the Coral Sea Suite and Sea View Deluxe include breakfast, served by the sea from 6:30 to 10:30 AM. Guests in other rooms may add breakfast for ৳1,450 per person.",
        bn: "হ্যাঁ — প্রবাল সাগর স্যুট ও সি ভিউ ডিলাক্সে নাশতা অন্তর্ভুক্ত; সাগরপাড়ে পরিবেশন সকাল ৬:৩০ থেকে ১০:৩০ পর্যন্ত। অন্য রুমের অতিথিরা জনপ্রতি ৳১,৪৫০ দিয়ে নাশতা যোগ করতে পারবেন।",
      },
    },
    {
      q: { en: "How can I pay?", bn: "পেমেন্ট কীভাবে করব?" },
      a: {
        en: "Pay securely with bKash or Nagad when you book, or choose card or cash at the resort. The price shown is the price you pay — no hidden charges.",
        bn: "বুকিংয়ের সময় বিকাশ বা নগদে নিরাপদে পেমেন্ট করুন, অথবা কার্ড কিংবা রিসোর্টে নগদ বেছে নিন। প্রদর্শিত দামই পরিশোধের দাম — কোনো লুকানো চার্জ নেই।",
      },
    },
    {
      q: { en: "Do you help with arrival from the jetty?", bn: "জেটি থেকে আসতে সহায়তা করেন কি?" },
      a: {
        en: "Yes. Share your boat arrival time when you book and our team will meet you at Saint Martin jetty and assist you to the resort.",
        bn: "হ্যাঁ। বুকিংয়ের সময় নৌকার পৌঁছানোর সময় জানালে আমাদের টিম সেন্টমার্টিন জেটিতে আপনাকে গ্রহণ করে রিসোর্টে পৌঁছাতে সহায়তা করবে।",
      },
    },
    {
      q: { en: "How do I reach Saint Martin?", bn: "সেন্টমার্টিনে কীভাবে পৌঁছাব?" },
      a: {
        en: "Travel to Teknaf or Cox's Bazar, then take a permitted boat or ship to Saint Martin, subject to government rules, season and sea conditions. Please confirm your sailing before booking and share the arrival time with us.",
        bn: "টেকনাফ বা কক্সবাজার হয়ে সরকারি নিয়ম, মৌসুম ও সাগরের অবস্থা অনুযায়ী অনুমোদিত নৌকা বা জাহাজে সেন্টমার্টিন আসতে হয়। বুকিংয়ের আগে যাত্রা নিশ্চিত করে পৌঁছানোর সময় আমাদের জানান।",
      },
    },
  ];

  const lb = lightbox !== null ? gallery[lightbox] : undefined;

  return (
    <>
      {/* OFFERS */}
      <section id="offers" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-10">
        <p className="text-[11px] font-semibold tracking-[0.45em] text-[var(--accent)]">{t.est}</p>
        <h2 className={`${displayFont} mt-2 text-4xl font-semibold sm:text-5xl`}>{t.offers}</h2>
        <div className="mt-7 grid gap-5 md:grid-cols-3">
          {offers.map((o) => (
            <article key={o.code} className="flex flex-col rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
              <span className={`inline-flex w-fit items-center gap-1.5 rounded-full bg-[var(--surface2)] px-3 py-1 text-[11px] font-bold text-[var(--accent)] ${bn ? "f-bn" : ""}`}>
                <BadgePercent size={13} /> {o.tag[lang]}
              </span>
              <h3 className={`${displayFont} mt-4 text-2xl font-semibold leading-tight`}>{o.title[lang]}</h3>
              <p className={`mt-2 flex-1 text-sm leading-relaxed text-[var(--dim)] ${bn ? "f-bn" : ""}`}>{o.desc[lang]}</p>
              <p className={`mt-4 flex items-center gap-2 text-sm ${bn ? "f-bn" : ""}`}>
                <span className="text-[var(--dim)]">{t.codeLabel}:</span>
                <span className="rounded-lg border border-dashed border-[var(--accent)] px-2.5 py-0.5 font-mono font-bold tracking-widest text-[var(--accent)]">{o.code}</span>
              </p>
            </article>
          ))}
        </div>
        <p className={`mt-4 text-sm text-[var(--dim)] ${bn ? "f-bn" : ""}`}>
          {bn
            ? "বুকিংয়ের সময় বা চেক-ইনে কোডটি জানান — অফারটি আপনার বিলে যোগ হয়ে যাবে। একটি বুকিংয়ে একটি অফার প্রযোজ্য।"
            : "Mention the code when you book or at check-in and we will apply it to your bill. One offer per booking."}
        </p>
      </section>

      {/* AMENITIES */}
      <section id="amenities" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-10">
        <h2 className={`${displayFont} text-4xl font-semibold sm:text-5xl`}>{t.amenities}</h2>
        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {amenities.map((a) => (
            <div key={a.label.en} className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--surface2)] text-[var(--accent)]">{a.icon}</span>
              <span className={`text-sm font-medium leading-snug ${bn ? "f-bn" : ""}`}>{a.label[lang]}</span>
            </div>
          ))}
        </div>
      </section>

      {/* GALLERY */}
      <section id="gallery" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-10">
        <h2 className={`${displayFont} text-4xl font-semibold sm:text-5xl`}>{t.gallery}</h2>
        <div className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-3">
          {gallery.map((g, i) => (
            <button
              key={g.cap.en}
              type="button"
              onClick={() => setLightbox(i)}
              aria-label={`${t.viewPhoto}: ${g.cap[lang]}`}
              className="group relative h-44 overflow-hidden rounded-2xl sm:h-56"
            >
              <img src={g.img} alt={g.cap.en} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" loading="lazy" />
              <span className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pb-2.5 pt-8 text-left text-[13px] font-medium text-white ${bn ? "f-bn" : ""}`}>
                {g.cap[lang]}
              </span>
            </button>
          ))}
        </div>
      </section>
      {lb && lightbox !== null && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/85 p-4" role="dialog" aria-modal="true" aria-label={lb.cap[lang]}>
          <button type="button" onClick={() => setLightbox(null)} aria-label={t.closePhoto} className="absolute right-4 top-4 flex min-h-11 min-w-11 items-center justify-center rounded-full bg-white/15 text-white">
            <X size={20} />
          </button>
          <button
            type="button"
            onClick={() => setLightbox((lightbox + gallery.length - 1) % gallery.length)}
            aria-label={bn ? "আগের ছবি" : "Previous photo"}
            className="absolute left-3 top-1/2 flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white"
          >
            <ChevronLeft size={22} />
          </button>
          <figure className="max-w-4xl text-center">
            <img src={lb.img} alt={lb.cap.en} className="max-h-[78svh] w-full rounded-2xl object-contain" />
            <figcaption className={`mt-3 text-sm text-white/85 ${bn ? "f-bn" : ""}`}>{lb.cap[lang]}</figcaption>
          </figure>
          <button
            type="button"
            onClick={() => setLightbox((lightbox + 1) % gallery.length)}
            aria-label={bn ? "পরের ছবি" : "Next photo"}
            className="absolute right-3 top-1/2 flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white"
          >
            <ChevronRight size={22} />
          </button>
        </div>
      )}

      {/* REVIEWS */}
      <section id="reviews" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-10">
        <div className="flex flex-wrap items-end gap-x-5 gap-y-2">
          <h2 className={`${displayFont} text-4xl font-semibold sm:text-5xl`}>{t.reviews}</h2>
          <p className={`flex items-center gap-2 pb-1.5 text-sm text-[var(--dim)] ${bn ? "f-bn" : ""}`}>
            <Stars n={5} size={16} /> <strong className="text-[var(--text)]">4.9 / 5</strong>
            {bn ? "· অতিথিদের সামগ্রিক রেটিং" : "· overall guest rating"}
          </p>
        </div>
        <div className="mt-7 grid gap-5 md:grid-cols-2">
          {reviews.map((r) => (
            <figure key={r.name} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
              <Stars n={r.stars} />
              <blockquote className={`mt-3 text-[15px] leading-relaxed ${bn ? "f-bn" : ""}`}>“{r.text[lang]}”</blockquote>
              <figcaption className={`mt-4 text-sm ${bn ? "f-bn" : ""}`}>
                <span className="font-semibold">{r.name}</span>
                <span className="text-[var(--dim)]"> · {r.from[lang]}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* STAY INFO & POLICIES */}
      <section id="stay-info" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-10">
        <h2 className={`${displayFont} text-4xl font-semibold sm:text-5xl`}>{t.stayInfo}</h2>
        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {policies.map((p) => (
            <article key={p.title.en} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface2)] text-[var(--accent)]">{p.icon}</span>
              <h3 className={`${displayFont} mt-4 text-[22px] font-semibold leading-tight`}>{p.title[lang]}</h3>
              <p className={`mt-2 text-sm leading-relaxed text-[var(--dim)] ${bn ? "f-bn" : ""}`}>{p.body[lang]}</p>
            </article>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl scroll-mt-24 px-4 py-10">
        <h2 className={`${displayFont} text-center text-4xl font-semibold sm:text-5xl`}>{t.faqTitle}</h2>
        <div className="mt-7 space-y-3">
          {faqs.map((f) => (
            <FaqItem key={f.q.en} q={f.q[lang]} a={f.a[lang]} bn={bn} />
          ))}
        </div>
      </section>

      {/* CONTACT + NEWSLETTER */}
      <section id="contact" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-10">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className={`${displayFont} text-3xl font-semibold sm:text-4xl`}>{t.contactTitle}</h2>
            <ul className={`mt-5 space-y-3.5 text-[15px] ${bn ? "f-bn" : ""}`}>
              <li className="flex items-start gap-3">
                <MapPin size={18} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                <span>{bn ? "প্রবাল দ্বীপ রিসোর্ট, পশ্চিম সৈকত," : "Probal Dwip Resort, West Beach,"}<br />{bn ? "সেন্টমার্টিন দ্বীপ, টেকনাফ, কক্সবাজার" : "Saint Martin Island, Teknaf, Cox's Bazar"}</span>
              </li>
              <li>
                <a href="tel:+8801700000001" className="inline-flex min-h-9 items-center gap-3 hover:text-[var(--accent)]">
                  <Phone size={18} className="shrink-0 text-[var(--accent)]" /> +880 1700-000001
                </a>
              </li>
              <li>
                <a href="mailto:stay@probaldwip.example" className="inline-flex min-h-9 items-center gap-3 hover:text-[var(--accent)]">
                  <Mail size={18} className="shrink-0 text-[var(--accent)]" /> stay@probaldwip.example
                </a>
              </li>
              <li className="flex items-start gap-3">
                <Clock size={18} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                <span>{t.reception}</span>
              </li>
              <li className="flex items-start gap-3">
                <Car size={18} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                <span>{bn ? "সেন্টমার্টিন জেটি থেকে অল্প দূরত্ব · পৌঁছানোর সময় জানালে পিকআপ সহায়তা" : "A short distance from Saint Martin jetty · pickup assistance on request"}</span>
              </li>
            </ul>
            <a
              href="https://www.google.com/maps/search/?api=1&query=Saint+Martin+Island%2C+Bangladesh"
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--on-accent)]"
            >
              <MapPin size={16} /> {t.directions}
            </a>
          </div>
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className={`${displayFont} text-3xl font-semibold sm:text-4xl`}>{t.newsletter}</h2>
            <p className={`mb-5 mt-3 text-sm leading-relaxed text-[var(--dim)] ${bn ? "f-bn" : ""}`}>{t.newsletterCopy}</p>
            <NewsletterForm lang={lang} />
            <div className={`mt-6 border-t border-[var(--border)] pt-4 text-sm text-[var(--dim)] ${bn ? "f-bn" : ""}`}>
              <p className="flex items-center gap-2 font-medium text-[var(--text)]"><ShieldCheck size={16} className="text-[var(--accent)]" /> {bn ? "নিরাপদ ও সহজ বুকিং" : "Safe, simple booking"}</p>
              <p className="mt-1.5 leading-relaxed">
                {bn
                  ? "এই পেজেই বুক করুন, সঙ্গে সঙ্গে কনফার্মেশন কোড পান, আর যেকোনো সময় নিজেই বাতিল করুন — কোনো লুকানো চার্জ নেই।"
                  : "Book right on this page, get your confirmation code instantly, and cancel yourself any time — no hidden charges, ever."}
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function InfoSections({ lang, displayFont }: { lang: Lang; displayFont: string }) {
  const t = UI[lang];
  const bn = lang === "bn";
  const menu: { name: { en: string; bn: string }; price: number }[] = [
    { name: { en: "Grilled coral fish & island salads", bn: "গ্রিল করা প্রবাল মাছ ও দ্বীপের সালাদ" }, price: 3850 },
    { name: { en: "Saint Martin seafood dinner (per person)", bn: "সেন্টমার্টিন সিফুড ডিনার (জনপ্রতি)" }, price: 7200 },
    { name: { en: "Island breakfast with fresh coconut", bn: "তাজা ডাবসহ দ্বীপের নাশতা" }, price: 1450 },
    { name: { en: "Sunset mocktails & snacks", bn: "সূর্যাস্তের মকটেল ও স্ন্যাকস" }, price: 2600 },
  ];
  const spaList: { name: { en: string; bn: string }; price: number; mins: number }[] = [
    { name: { en: "Coral-stone relaxation massage", bn: "প্রবাল-পাথরের রিল্যাক্সেশন ম্যাসাজ" }, price: 6800, mins: 90 },
    { name: { en: "Herbal steam & sea-salt scrub", bn: "ভেষজ স্টিম ও সামুদ্রিক লবণের স্ক্রাব" }, price: 5400, mins: 60 },
    { name: { en: "Couples candlelit ritual", bn: "দম্পতিদের মোমবাতি রিচুয়াল" }, price: 11900, mins: 120 },
  ];
  const exps: { icon: ReactNode; name: { en: string; bn: string }; desc: { en: string; bn: string }; price: number }[] = [
    {
      icon: <Waves size={20} />,
      name: { en: "Chera Dwip boat morning", bn: "ছেঁড়া দ্বীপে নৌকা-সকাল" },
      desc: { en: "A guided boat trip toward Chera Dwip, subject to permission, tide and sea conditions, with time for photographs.", bn: "অনুমতি, জোয়ার-ভাটা ও সাগরের অবস্থা সাপেক্ষে ছেঁড়া দ্বীপের দিকে গাইডসহ নৌকা ভ্রমণ ও ছবি তোলার সময়।" },
      price: 9800,
    },
    {
      icon: <Sparkles size={20} />,
      name: { en: "West Beach sunset walk", bn: "পশ্চিম সৈকতে সূর্যাস্ত-হাঁটা" },
      desc: { en: "A gentle guided walk along the coral shore at golden hour, ending with tea as the sun sets.", bn: "সোনালি আলোয় প্রবাল তীর ধরে ধীর, গাইডসহ হাঁটা; সূর্যাস্তের সময় চা দিয়ে সমাপ্তি।" },
      price: 12500,
    },
    {
      icon: <UtensilsCrossed size={20} />,
      name: { en: "Island seafood cooking class", bn: "দ্বীপের সিফুড রান্নার ক্লাস" },
      desc: { en: "Prepare fresh island seafood with our chef, then enjoy lunch together by the sea.", bn: "আমাদের শেফের সঙ্গে তাজা দ্বীপ-সিফুড রান্না শিখুন, তারপর সাগরপাড়ে একসঙ্গে লাঞ্চ উপভোগ করুন।" },
      price: 7600,
    },
  ];
  return (
    <>
      <section id="dining" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-10">
        <div className="grid items-center gap-6 md:grid-cols-2">
          <img src={diningImg} alt="Thatched-roof dining terrace facing the sea at Saint Martin" className="h-72 w-full rounded-3xl object-cover shadow-md" loading="lazy" />
          <div>
            <h2 className={`${displayFont} text-4xl font-semibold`}>{t.menuTitle}</h2>
            <p className={`mt-3 text-sm leading-relaxed text-[var(--dim)] ${bn ? "f-bn" : ""}`}>
              {bn
                ? "সাগরমুখী রেস্টুরেন্টে প্রতিদিন তাজা দ্বীপের রান্না — সকালের ধরা মাছ, স্থানীয় সবজি আর হালাল উপকরণে যত্নে তৈরি খাবার।"
                : "Our sea-facing restaurant serves fresh island cooking every day — the morning's catch, local produce and carefully prepared halal dishes."}
            </p>
            <ul className="mt-5 divide-y divide-[var(--border)]">
              {menu.map((m) => (
                <li key={m.name.en} className="flex items-center justify-between gap-3 py-3">
                  <span className={`text-sm font-medium ${bn ? "f-bn" : ""}`}>{m.name[lang]}</span>
                  <span className="shrink-0 font-semibold text-[var(--accent)]">{fmtTaka(m.price, lang)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="spa" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-10">
        <div className="grid items-center gap-6 md:grid-cols-2">
          <div className="order-2 md:order-1">
            <h2 className={`${displayFont} text-4xl font-semibold`}>{t.spaTitle}</h2>
            <div className={`mt-3 flex items-center gap-4 text-sm text-[var(--dim)] ${bn ? "f-bn" : ""}`}>
              <span className="inline-flex items-center gap-1.5"><Dumbbell size={14} /> {bn ? "জিম: ভোর ৬টা – রাত ১০টা" : "Gym: 6 AM – 10 PM"}</span>
              <span className="inline-flex items-center gap-1.5"><Clock size={14} /> {bn ? "স্পা: সকাল ৯টা – রাত ৯টা" : "Spa: 9 AM – 9 PM"}</span>
            </div>
            <ul className="mt-5 divide-y divide-[var(--border)]">
              {spaList.map((s) => (
                <li key={s.name.en} className="flex items-center justify-between gap-3 py-3">
                  <span className={`text-sm font-medium ${bn ? "f-bn" : ""}`}>
                    {s.name[lang]} <span className="text-[var(--dim)]">· {bnDigits(String(s.mins), lang)} {bn ? "মিনিট" : "min"}</span>
                  </span>
                  <span className="shrink-0 font-semibold text-[var(--accent)]">{fmtTaka(s.price, lang)}</span>
                </li>
              ))}
            </ul>
          </div>
          <img src={spaImg} alt="Hammock under coconut palms beside the sea" className="order-1 h-72 w-full rounded-3xl object-cover shadow-md md:order-2" loading="lazy" />
        </div>
      </section>

      <section id="experiences" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-10">
        <h2 className={`${displayFont} text-4xl font-semibold`}>{t.expTitle}</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {exps.map((e) => (
            <article key={e.name.en} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface2)] text-[var(--accent)]">{e.icon}</span>
              <h3 className={`${displayFont} mt-4 text-2xl font-semibold leading-tight`}>{e.name[lang]}</h3>
              <p className={`mt-2 text-sm leading-relaxed text-[var(--dim)] ${bn ? "f-bn" : ""}`}>{e.desc[lang]}</p>
              <p className={`mt-4 text-sm ${bn ? "f-bn" : ""}`}>
                <span className="text-[var(--dim)]">{t.from} </span>
                <span className="font-bold text-[var(--accent)]">{fmtTaka(e.price, lang)}</span>
              </p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

function BookingCard({ booking: b, lang, onDone }: { booking: Booking; lang: Lang; onDone: () => void }) {
  const t = UI[lang];
  const bn = lang === "bn";
  const room = ROOMS.find((r) => r.id === b.roomId);
  const cancel = useMutation({
    mutationFn: async () => await api.cancelBooking({ id: b.id }),
    onError: () => {},
    onSettled: onDone,
  });
  return (
    <article className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="f-display text-xl font-semibold">{room ? room.name[lang] : b.roomId}</h3>
          <p className="mt-0.5 text-xs tracking-widest text-[var(--dim)]">{b.code} · {b.guestName}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${b.status === "confirmed" ? "bg-emerald-700 text-white" : "bg-neutral-400 text-white"}`}>
          {b.status === "confirmed" ? t.confirmed : t.cancelled}
        </span>
      </div>
      <div className={`mt-3 grid grid-cols-2 gap-2 text-sm text-[var(--dim)] ${bn ? "f-bn" : ""}`}>
        <span>{t.checkIn}: {bnDigits(b.checkIn, lang)}</span>
        <span>{t.checkOut}: {bnDigits(b.checkOut, lang)}</span>
        <span>{t.guests}: {bnDigits(String(b.guests), lang)} · {bnDigits(String(b.nights), lang)} {b.nights > 1 ? t.nights : t.night}</span>
        <span>{t.payment}: {b.payment === "bkash" ? t.bkash : b.payment === "nagad" ? t.nagad : b.payment === "card" ? t.card : t.cash}</span>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <span className="text-lg font-bold">{fmtTaka(b.total, lang)}</span>
        {b.status === "confirmed" && (
          <button type="button" onClick={() => cancel.mutate()} disabled={cancel.isPending} className="min-h-10 rounded-full border border-red-300 px-4 text-sm font-medium text-red-600">
            {t.cancel}
          </button>
        )}
      </div>
    </article>
  );
}

function BookingSheet({
  room, lang, defaultIn, defaultOut, defaultGuests, onClose, onDone,
}: {
  room: RoomDef; lang: Lang; defaultIn: string; defaultOut: string; defaultGuests: number;
  onClose: () => void; onDone: () => void;
}) {
  const t = UI[lang];
  const bn = lang === "bn";
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [checkIn, setCheckIn] = useState(defaultIn);
  const [checkOut, setCheckOut] = useState(defaultOut);
  const [guests, setGuests] = useState(Math.min(defaultGuests, room.capacity));
  const [payment, setPayment] = useState<"bkash" | "nagad" | "card" | "cash">("bkash");
  const [formError, setFormError] = useState("");
  const [doneBooking, setDoneBooking] = useState<Booking | null>(null);

  const nights = useMemo(() => {
    const a = new Date(`${checkIn}T00:00:00Z`).getTime();
    const b = new Date(`${checkOut}T00:00:00Z`).getTime();
    return Math.round((b - a) / 86400000);
  }, [checkIn, checkOut]);
  const total = nights > 0 ? nights * room.price : 0;

  const create = useMutation({
    mutationFn: async () =>
      await api.createBooking({ roomId: room.id, guestName: name.trim(), phone: phone.trim(), checkIn, checkOut, guests, payment }),
    onSuccess: (data) => { setDoneBooking(data.booking); onDone(); },
    onError: (e) => setFormError(e instanceof Error ? e.message : "Error"),
  });

  const submit = () => {
    if (name.trim().length < 2) { setFormError(t.errName); return; }
    if (phone.trim().length < 6) { setFormError(t.errPhone); return; }
    if (nights < 1) { setFormError(bn ? "চেক-আউট চেক-ইনের পরে হতে হবে।" : "Check-out must be after check-in."); return; }
    setFormError("");
    create.mutate();
  };

  const payOptions: { id: "bkash" | "nagad" | "card" | "cash"; label: string; color: string }[] = [
    { id: "bkash", label: t.bkash, color: "#e2136e" },
    { id: "nagad", label: t.nagad, color: "#ee4023" },
    { id: "card", label: t.card, color: "#0d2735" },
    { id: "cash", label: t.cash, color: "#5b7180" },
  ];

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={t.bookNow}>
      <div className="max-h-[92svh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[var(--surface)] p-5 pb-safe text-[var(--text)] shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="f-display text-2xl font-semibold">{doneBooking ? t.bookingDone : room.name[lang]}</h3>
            {!doneBooking && <p className="text-sm text-[var(--dim)]">{fmtTaka(room.price, lang)} {t.perNight}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label={t.close} className="flex min-h-10 min-w-10 items-center justify-center rounded-full bg-[var(--surface2)]">
            <X size={18} />
          </button>
        </div>

        {doneBooking ? (
          <div className="py-6 text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-700 text-white"><Check size={30} /></span>
            <p className={`mt-4 text-sm text-[var(--dim)] ${bn ? "f-bn" : ""}`}>{t.bookingCode}</p>
            <p className="f-display mt-1 text-4xl font-bold tracking-[0.2em]">{doneBooking.code}</p>
            <p className={`mt-3 text-sm ${bn ? "f-bn" : ""}`}>
              {bnDigits(doneBooking.checkIn, lang)} → {bnDigits(doneBooking.checkOut, lang)} · {bnDigits(String(doneBooking.nights), lang)} {t.nights} · {fmtTaka(doneBooking.total, lang)}
            </p>
            <button type="button" onClick={onClose} className="mt-6 min-h-11 rounded-full bg-[var(--accent)] px-8 text-sm font-semibold text-[var(--on-accent)]">{t.done}</button>
          </div>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="mt-4 space-y-3">
            <label className="block">
              <span className={`mb-1 block text-xs font-semibold text-[var(--dim)] ${bn ? "f-bn" : ""}`}>{t.name}</span>
              <input {...FIELDS.createBooking.guestName} value={name} onChange={(e) => setName(e.target.value)} className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface2)] px-3" aria-label={t.name} autoComplete="name" />
            </label>
            <label className="block">
              <span className={`mb-1 block text-xs font-semibold text-[var(--dim)] ${bn ? "f-bn" : ""}`}>{t.phone}</span>
              <input {...FIELDS.createBooking.phone} value={phone} onChange={(e) => setPhone(e.target.value)} className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface2)] px-3" aria-label={t.phone} autoComplete="tel" inputMode="tel" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className={`mb-1 block text-xs font-semibold text-[var(--dim)] ${bn ? "f-bn" : ""}`}>{t.checkIn}</span>
                <input {...FIELDS.createBooking.checkIn} type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface2)] px-3" aria-label={t.checkIn} />
              </label>
              <label className="block">
                <span className={`mb-1 block text-xs font-semibold text-[var(--dim)] ${bn ? "f-bn" : ""}`}>{t.checkOut}</span>
                <input {...FIELDS.createBooking.checkOut} type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface2)] px-3" aria-label={t.checkOut} />
              </label>
            </div>
            <label className="block">
              <span className={`mb-1 block text-xs font-semibold text-[var(--dim)] ${bn ? "f-bn" : ""}`}>{t.guests}</span>
              <select {...FIELDS.createBooking.guests} value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface2)] px-3" aria-label={t.guests}>
                {Array.from({ length: room.capacity }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{bnDigits(String(n), lang)}</option>)}
              </select>
            </label>
            <fieldset>
              <legend className={`mb-1 text-xs font-semibold text-[var(--dim)] ${bn ? "f-bn" : ""}`}>{t.payment}</legend>
              <div className="grid grid-cols-4 gap-2">
                {payOptions.map((p) => (
                  <button
                    key={p.id} type="button" onClick={() => setPayment(p.id)}
                    aria-pressed={payment === p.id}
                    className={`min-h-11 rounded-xl border-2 px-1 text-[13px] font-bold ${bn ? "f-bn" : ""}`}
                    style={{ borderColor: payment === p.id ? p.color : "var(--border)", color: p.color, background: payment === p.id ? "var(--surface2)" : "transparent" }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="flex items-center justify-between rounded-xl bg-[var(--surface2)] px-4 py-3">
              <span className={`text-sm ${bn ? "f-bn" : ""}`}>{t.total} {nights > 0 && `(${bnDigits(String(nights), lang)} ${t.nights})`}</span>
              <span className="text-xl font-bold">{fmtTaka(total, lang)}</span>
            </div>
            {formError && <p role="alert" className={`text-sm text-red-500 ${bn ? "f-bn" : ""}`}>{formError}</p>}
            <button type="submit" disabled={create.isPending} className="min-h-12 w-full rounded-xl bg-[var(--accent)] text-sm font-semibold text-[var(--on-accent)] disabled:opacity-50">
              {create.isPending ? t.processing : t.confirmBooking}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
