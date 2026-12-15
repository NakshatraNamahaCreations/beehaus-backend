// ─────────────────────────────────────────────────────────────
// Bee Haus: all site content lives here. Edit this file to
// change text, prices, contact details, suites and images.
//
// Images: drop photos into /public/images and set `image`
// (e.g. image: "/images/tulum.jpg"). Anything without an image
// shows a styled placeholder.
// ─────────────────────────────────────────────────────────────

export const site = {
  name: "Bee Haus",
  tagline: "Bangalore's most intimate retreat",
  description:
    "Themed suites with private jacuzzis and plunge pools in JP Nagar and Banashankari, Bangalore. A hideaway built for couples, honeymooners and anniversaries.",
  phone: "+91 97398 80045",
  phoneHref: "tel:+919739880045",
  whatsapp: "919739880045", // digits only, used for booking enquiries
  email: "bhaus.blr@gmail.com",
  instagram: {
    handle: "@beehaus_official", // TODO: confirm handle
    url: "https://www.instagram.com/beehaus_official",
  },
  checkIn: "2:00 PM",
  checkOut: "10:00 AM",
  arrivals: "Check-in 2:00 PM – 10:00 PM",
  credit: {
    name: "Nakshatra Namaha Creations",
    url: "https://www.nakshatranamahacreations.com",
  },
};

export type LocationId = "jp-nagar" | "6th-stage" | "5th-stage";

export type Location = {
  id: LocationId;
  name: string;
  short: string;
  address: string;
  mapsUrl: string;
  embedUrl: string;
};

export const locations: Location[] = [
  {
    id: "jp-nagar",
    name: "JP Nagar 7th Phase",
    short: "JP Nagar",
    // TODO: confirm the street address for this pin
    address: "JP Nagar 7th Phase, Bangalore",
    mapsUrl:
      "https://www.google.com/maps?q=12.894022941589355,77.57843780517578&z=17&hl=en",
    embedUrl:
      "https://www.google.com/maps?q=12.894022941589355,77.57843780517578&z=17&hl=en&output=embed",
  },
  {
    id: "6th-stage",
    name: "Banashankari 6th Stage",
    short: "6th Stage",
    // TODO: confirm the street address and map pin for this location
    address: "Banashankari 6th Stage, Bangalore 560061",
    mapsUrl: "https://www.google.com/maps?q=Banashankari+6th+Stage,+Bangalore+560061&hl=en",
    embedUrl: "https://www.google.com/maps?q=Banashankari+6th+Stage,+Bangalore+560061&hl=en&output=embed",
  },
  {
    id: "5th-stage",
    name: "Banashankari 5th Stage",
    short: "5th Stage",
    // TODO: confirm the street address for this pin
    address: "Banashankari 5th Stage, Bangalore",
    mapsUrl:
      "https://www.google.com/maps?q=12.900843620300293,77.53178405761719&z=17&hl=en",
    embedUrl:
      "https://www.google.com/maps?q=12.900843620300293,77.53178405761719&z=17&hl=en&output=embed",
  },
];

export const getLocation = (id: LocationId) =>
  locations.find((l) => l.id === id)!;

export type Suite = {
  slug: string;
  name: string;
  theme: string;
  location: LocationId;
  price: number;
  gst: number;
  size?: string;
  guests: number; // most guests the suite takes
  includedGuests?: number; // guests covered by the price (if fewer than `guests`)
  extraGuestFee?: number; // per extra guest, per night, before GST
  short: string;
  description: string;
  features: string[];
  image?: string;
  gallery?: string[];
  tone: string; // placeholder gradient tone
};

export const suites: Suite[] = [
  {
    slug: "tulum",
    name: "Tulum",
    theme: "Boho Chic",
    location: "6th-stage",
    price: 10600,
    gst: 18,
    size: "900 sq ft",
    guests: 3,
    includedGuests: 2,
    extraGuestFee: 1999,
    short: "Rattan, linen and warm earth tones around a sunken jacuzzi.",
    description:
      "Inspired by the jungle hideaways of Tulum, this suite layers rattan, raw linen and warm earth tones around a private sunken jacuzzi. Slow mornings, soft light and nowhere else to be.",
    features: ["Private sunken jacuzzi", "Smart TV", "Walk-in wardrobe", "900 sq ft"],
    image: "/images/tulum-pebble-spa.png",
    gallery: ["/images/tulum-jacuzzi-1.jpg", "/images/tulum-lounge-1.jpg", "/images/tulum-bedroom-1.jpg", "/images/tulum-jacuzzi-2.jpg", "/images/tulum-lounge-2.jpg", "/images/tulum-bedroom-2.jpg"],
    tone: "from-[#c99a5b] to-[#6b4a2b]",
  },
  {
    slug: "riviera",
    name: "Riviera",
    theme: "Mediterranean Serenity",
    location: "6th-stage",
    price: 10600,
    gst: 18,
    size: "900 sq ft",
    guests: 3,
    includedGuests: 2,
    extraGuestFee: 1999,
    short: "Whitewashed calm, sculpted ceilings and a sunken jacuzzi.",
    description:
      "Whitewashed walls, sculpted ceilings and coastal blues bring the Mediterranean coast to Bangalore. Sink into the private jacuzzi and let the evening stretch out.",
    features: ["Private sunken jacuzzi", "Sculpted ceilings", "Smart TV", "900 sq ft"],
    image: "/images/riviera-glow-bedroom.png",
    gallery: ["/images/riviera-lounge-1.jpg", "/images/riviera-bedroom-1.jpg", "/images/riviera-lounge-2.jpg", "/images/riviera-bedroom-2.jpg"],
    tone: "from-[#9fb7c4] to-[#3f5b6b]",
  },
  {
    slug: "sakura",
    name: "Sakura",
    theme: "Blush & Bloom",
    location: "6th-stage",
    price: 10600,
    gst: 18,
    size: "900 sq ft",
    guests: 3,
    includedGuests: 2,
    extraGuestFee: 1999,
    short: "Blush tones, gold pearl wall art and a circular jacuzzi.",
    description:
      "Soft blush tones and gold pearl wall art frame a circular sunken jacuzzi. Sakura is a quiet, blooming space made for anniversaries and long conversations.",
    features: ["Circular sunken jacuzzi", "Gold pearl wall art", "Smart TV", "900 sq ft"],
    image: "/images/sakura-card.jpg",
    gallery: ["/images/sakura-jacuzzi-1.jpg", "/images/sakura-lounge-1.jpg", "/images/sakura-wardrobe-1.jpg", "/images/sakura-jacuzzi-2.jpg", "/images/sakura-wardrobe-2.jpg", "/images/sakura.jpg"],
    tone: "from-[#e6b8b0] to-[#8a4f55]",
  },
  {
    slug: "santorini",
    name: "Santorini",
    theme: "Aegean Grandeur",
    location: "6th-stage",
    price: 10600,
    gst: 18,
    size: "900 sq ft",
    guests: 3,
    includedGuests: 2,
    extraGuestFee: 1999,
    short: "Greece-inspired suite with a private indoor plunge pool.",
    description:
      "Our grandest suite. Greece-inspired arches and Aegean blues open onto a private indoor plunge pool, so you can swim under soft light without leaving the room.",
    features: ["Private indoor plunge pool", "Greece inspired", "Smart TV", "900 sq ft"],
    image: "/images/santorini-citrus-spa.png",
    gallery: ["/images/santorini-pool-1.jpg", "/images/santorini-pool-2.jpg", "/images/santorini-bedroom-1.jpg", "/images/santorini-lounge-2.jpg", "/images/santorini-wardrobe-1.jpg"],
    tone: "from-[#7fa6c9] to-[#24415f]",
  },
  {
    slug: "1-bedroom-flat",
    name: "1 Bedroom Flat",
    theme: "Cosy Stay",
    location: "5th-stage",
    price: 3000,
    gst: 5,
    size: "900 sq ft",
    guests: 2,
    short: "A calm one-bedroom home with a functional kitchen.",
    description:
      "A calm, fully furnished one-bedroom home with a functional kitchen. Good for couples who want the comfort of home on a longer stay.",
    features: ["1 bedroom", "Up to 2 guests", "Functional kitchen", "900 sq ft"],
    image: "/images/flat-1bhk-card.jpg",
    gallery: ["/images/flat-1bhk-2.jpg", "/images/flat-1bhk-3.jpg"],
    tone: "from-[#d8c3a0] to-[#7a6346]",
  },
  {
    slug: "2-bedroom-flat",
    name: "2 Bedroom Flat",
    theme: "Family Stay",
    location: "5th-stage",
    price: 5000,
    gst: 5,
    size: "1000 sq ft",
    guests: 4,
    short: "Two bedrooms and a kitchen, made for small families.",
    description:
      "Two bedrooms, a functional kitchen and room to spread out. A family-friendly base for visits, weekends and celebrations together.",
    features: ["2 bedrooms", "Up to 4 guests", "Functional kitchen", "Family friendly", "1000 sq ft"],
    image: "/images/flat-2bhk-card.jpg",
    gallery: ["/images/flat-2bhk-2.jpg", "/images/flat-2bhk-3.jpg"],
    tone: "from-[#cdb48c] to-[#5e4a33]",
  },
  {
    slug: "4-bedroom-flat",
    name: "4 Bedroom Flat",
    theme: "Group Stay",
    location: "5th-stage",
    price: 7000,
    gst: 5,
    guests: 8,
    short: "Four bedrooms for groups and larger families.",
    description:
      "Four bedrooms and a functional kitchen for groups and larger families. Everyone under one roof, with space to gather.",
    features: ["4 bedrooms", "Up to 8 guests", "Functional kitchen"],
    image: "/images/flat-4bhk-bedroom.jpg",
    gallery: [],
    tone: "from-[#bfa27a] to-[#4d3b28]",
  },
];

export const getSuite = (slug: string) => suites.find((s) => s.slug === slug);

export type Addon = {
  slug: string;
  name: string;
  description: string;
  price: number;
  gst: number;
  image?: string;
  tone: string;
};

export const addons: Addon[] = [
  {
    slug: "birthday",
    name: "Birthday Decor",
    description: "Balloons, candles and a celebration set-up waiting when you walk in.",
    price: 3000,
    gst: 5,
    image: "/images/addon-birthday.jpg",
    tone: "from-[#f0c36b] to-[#a3641f]",
  },
  {
    slug: "anniversary",
    name: "Anniversary Decor",
    description: "Roses, candlelight and soft details to mark another year together.",
    price: 3000,
    gst: 5,
    image: "/images/tulum-jacuzzi-1.jpg",
    tone: "from-[#e8a7a0] to-[#7f3c3c]",
  },
  {
    slug: "honeymoon",
    name: "Honeymoon Decor",
    description: "Petals, fairy lights and a romantic setting for your first nights.",
    price: 3000,
    gst: 5,
    image: "/images/sakura-jacuzzi-1.jpg",
    tone: "from-[#efc9b8] to-[#8b5a4a]",
  },
  {
    slug: "proposal",
    name: "Proposal & Surprises",
    description: "Tell us the plan. We'll set the scene so you can ask the question.",
    price: 3000,
    gst: 5,
    image: "/images/santorini-pool-2.jpg",
    tone: "from-[#d9b36c] to-[#5b3d1c]",
  },
];

export const occasions = {
  features: ["Private Jacuzzis", "Plunge Pool", "Couple Friendly", "Themed Suites"],
  moments: ["Birthdays", "Anniversaries", "Honeymoons", "Proposals"],
};

export const policies = [
  { label: "Check-in", value: `From ${site.checkIn}` },
  { label: "Check-out", value: `Until ${site.checkOut}` },
  { label: "Cancellation", value: "Free up to 7 days before check-in" },
  { label: "Pets", value: "Not permitted" },
  { label: "Smoking", value: "Not allowed indoors (₹2,000 fine)" },
];

export type GalleryCategory = "Suites" | "Spaces" | "Romantic Setups";

export const gallery: {
  label: string;
  category: GalleryCategory;
  image: string;
  tall?: boolean;
}[] = [
  { label: "Tulum jacuzzi", category: "Suites", image: "/images/tulum-jacuzzi-1.jpg", tall: true },
  { label: "Riviera lounge", category: "Suites", image: "/images/riviera-lounge-1.jpg" },
  { label: "Sakura jacuzzi", category: "Suites", image: "/images/sakura-jacuzzi-1.jpg", tall: true },
  { label: "The house", category: "Spaces", image: "/images/about-hero.jpg" },
  { label: "Santorini plunge pool", category: "Suites", image: "/images/santorini-pool-1.jpg" },
  { label: "Evening glow", category: "Romantic Setups", image: "/images/tulum-jacuzzi-2.jpg", tall: true },
  { label: "Tulum lounge", category: "Spaces", image: "/images/tulum-lounge-1.jpg" },
  { label: "Riviera bedroom", category: "Suites", image: "/images/riviera-bedroom-1.jpg" },
  { label: "Sakura wardrobe", category: "Spaces", image: "/images/sakura-wardrobe-1.jpg", tall: true },
  { label: "Santorini pool at night", category: "Romantic Setups", image: "/images/santorini-pool-2.jpg" },
  { label: "Riviera lounge, evening", category: "Spaces", image: "/images/riviera-lounge-2.jpg" },
  { label: "Sakura lounge", category: "Spaces", image: "/images/sakura-lounge-1.jpg" },
  { label: "Santorini bedroom", category: "Suites", image: "/images/santorini-bedroom-1.jpg", tall: true },
  { label: "Tulum bedroom", category: "Suites", image: "/images/tulum-bedroom-1.jpg" },
  { label: "Gallery", category: "Spaces", image: "/images/gallery-hero.jpg" },
];

export const formatINR = (n: number) => "₹" + n.toLocaleString("en-IN");

/** Guests covered by a suite's nightly price. */
export const includedGuests = (s: Pick<Suite, "guests" | "includedGuests">) => Math.min(s.guests, s.includedGuests || s.guests);
/** Extra charge per night (before GST) for guests beyond those the price covers. */
export const extraGuestCharge = (s: Pick<Suite, "guests" | "includedGuests" | "extraGuestFee">, guests: number) =>
  Math.max(0, Math.min(guests, s.guests) - includedGuests(s)) * (s.extraGuestFee ?? 0);
