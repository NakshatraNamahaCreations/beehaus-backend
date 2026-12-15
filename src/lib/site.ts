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

// The order here is the order shown everywhere (menus, dropdowns, tabs)
export const locations: Location[] = [
  {
    id: "6th-stage",
    name: "Banashankari 6th Stage",
    short: "6th Stage",
    address: "1613, 2nd Block, Banashankari 6th Stage, Bangalore 560061, Karnataka",
    mapsUrl: "https://www.google.com/maps?q=12.88972,77.512352&z=17&hl=en",
    embedUrl: "https://www.google.com/maps?q=12.88972,77.512352&z=17&hl=en&output=embed",
  },
  {
    id: "5th-stage",
    name: "Banashankari 5th Stage",
    short: "5th Stage",
    // TODO: confirm the street address for this pin
    address: "Banashankari 5th Stage, Bangalore, Karnataka",
    mapsUrl:
      "https://www.google.com/maps?q=12.900843620300293,77.53178405761719&z=17&hl=en",
    embedUrl:
      "https://www.google.com/maps?q=12.900843620300293,77.53178405761719&z=17&hl=en&output=embed",
  },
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
];

export const getLocation = (id: LocationId) =>
  locations.find((l) => l.id === id)!;

/** A suite's offer: % or ₹ off each night (before GST), for check-ins up to `until` (YYYY-MM-DD, optional). */
export type SuiteOffer = { type: "percent" | "fixed"; value: number; label?: string; until?: string };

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
  units?: number; // identical rooms/flats of this kind (default 1); stays bookable until all are taken
  offer?: SuiteOffer; // a discount shown on the website and taken off the nightly price
  short: string;
  description: string;
  features: string[];
  amenities?: string[]; // the full "In the suite" list on the suite's page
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
    short: "Rattan, linen and warm earth tones wrapped around a sunken private jacuzzi — a slow, sun-drenched escape without leaving the city.",
    description:
      "Inspired by the jungle hideaways of the Mexican coast, Tulum is all texture and warmth. Sculptural lighting throws soft shadows across woven surfaces, a plush lounge invites long conversations, and the sunken jacuzzi sits at the heart of it all — waiting for the two of you. Romantic Jacuzzi Room – A Perfect Getaway for Two Enjoy the perfect city staycation in our romantic jacuzzi room, designed for couples and special occasions. Relax in a private jacuzzi, watch beautiful sunsets from your private balcony, or unwind with Netflix. Craving your favourite food? Simply order from Swiggy or Zomato and enjoy a cozy evening together. Whether it's an anniversary, birthday, surprise date, or a spontaneous romantic escape, enjoy privacy, comfort, and quality time together. Your perfect space to relax, reconnect, and create beautiful memories.",
    features: ["Sunken private jacuzzi", "Smart TV", "Walk-in wardrobe"],
    amenities: ["Private temperature-controlled jacuzzi", "Private balcony", "Netflix-ready smart TV", "Walk-in wardrobe", "Sculptural ambient lighting", "Complimentary Wi-Fi", "Mini fridge & cutlery", "Air conditioning", "Daily Housekeeping"],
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
    short: "Beige interiors and coastal calm, centred on a sunken jacuzzi for two. Breezy, bright and quietly indulgent.",
    description:
      "Riviera borrows the easy light of an escape. Organic, sculpted ceilings curve overhead, Beige walls keep everything airy, and gold pebble accents glint around a private sunken jacuzzi. A relaxed lounge completes the feeling of a long summer afternoon. Romantic Jacuzzi Room – A Perfect Getaway for Two Enjoy the perfect city staycation in our romantic jacuzzi room, designed for couples and special occasions. Relax in a private jacuzzi, watch beautiful sunsets from your private balcony, or unwind with Netflix. Craving your favourite food? Simply order from Swiggy or Zomato and enjoy a cozy evening together. Whether it's an anniversary, birthday, surprise date, or a spontaneous romantic escape, enjoy privacy, comfort, and quality time together. Your perfect space to relax, reconnect, and create beautiful memories.",
    features: ["Sunken private jacuzzi", "Sculpted ceilings"],
    amenities: ["Private temperature-controlled jacuzzi", "Private balcony", "Netflix-ready smart TV", "Walk-in wardrobe", "Sculptural ambient lighting", "Complimentary Wi-Fi", "Mini fridge & cutlery", "Air conditioning", "Daily Housekeeping"],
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
    short: "Soft blush hues, gold pearl wall art and a circular sunken jacuzzi — a suite that feels like cherry blossom season.",
    description:
      "Sakura is tender and playful. Glowing niches are carved into an organic ceiling, gold pearls scatter across blush walls, and a circular sunken jacuzzi anchors the room. A blush wardrobe with a wavy mirror and a striped lounge add a little whimsy. Romantic Jacuzzi Room – A Perfect Getaway for Two Enjoy the perfect city staycation in our romantic jacuzzi room, designed for couples and special occasions. Relax in a private jacuzzi, watch beautiful sunsets from your private balcony, or unwind with Netflix. Craving your favourite food? Simply order from Swiggy or Zomato and enjoy a cozy evening together. Whether it's an anniversary, birthday, surprise date, or a spontaneous romantic escape, enjoy privacy, comfort, and quality time together. Your perfect space to relax, reconnect, and create beautiful memories.",
    features: ["Circular sunken jacuzzi", "Gold pearl wall art", "Blush-pink theme"],
    amenities: ["Private temperature-controlled jacuzzi", "Private balcony", "Netflix-ready smart TV", "Walk-in wardrobe", "Sculptural ambient lighting", "Complimentary Wi-Fi", "Mini fridge & cutlery", "Air conditioning"],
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
    extraGuestFee: 2000,
    short: "Our most dramatic space: Experience the charm of Santorini, Greece, with beautiful whitewashed walls, Mediterranean-inspired aesthetics, and your own private plunge pool.",
    description:
      "Santorini is our grandest suite. Glowing walls pour light onto a private indoor plunge pool, a white lion sculpture keeps watch, and gold accents frame the wardrobe alcove. Striped platform beds make it easy to linger long after the swim. Santorini Plunge Pool Room – A Perfect Getaway for Two Experience a Santorini-inspired escape in the city with our private plunge pool room, designed for couples and special occasions. Take a refreshing dip in your private plunge pool, enjoy beautiful sunsets from your private balcony, or unwind with Netflix. Craving your favourite food? Simply order from Swiggy or Zomato and enjoy a cozy evening together. Whether it's an anniversary, birthday, surprise date, or a spontaneous romantic getaway, enjoy privacy, comfort, and quality time in a beautiful Greece-inspired setting. Your perfect space to relax, reconnect, and create unforgettable memories.",
    features: ["Private indoor plunge pool", "Greece Inspired"],
    amenities: ["Private plunge pool", "Private balcony", "Netflix-ready smart TV", "Walk-in wardrobe", "Sculptural ambient lighting", "Complimentary Wi-Fi", "Mini fridge & cutlery", "Air conditioning", "Daily Housekeeping"],
    image: "/images/santorini-citrus-spa.png",
    gallery: ["/images/santorini-pool-1.jpg", "/images/santorini-pool-2.jpg", "/images/santorini-bedroom-1.jpg", "/images/santorini-lounge-2.jpg", "/images/santorini-wardrobe-1.jpg"],
    tone: "from-[#7fa6c9] to-[#24415f]",
  },
  {
    slug: "1-bedroom-flat",
    name: "1 Bedroom Flat",
    theme: "Luxury and Spacious",
    location: "5th-stage",
    price: 3000,
    units: 10,
    gst: 5,
    size: "900 sq ft",
    guests: 2,
    short: "A comfortable one-bedroom flat for two — your own private space at Banashankari 5th Stage.",
    description:
      "A home of your own in South Bangalore: air-conditioned rooms, a functional kitchen, Wi-Fi and a smart TV, with a lift, power backup, parking and daily housekeeping — everything you need for a relaxed, easy stay.",
    features: ["1 bedroom", "Up to 2 guests", "Functional kitchen"],
    amenities: ["Air conditioning", "Wi-Fi", "Smart TV", "Functional kitchen", "Lift & power backup", "Daily housekeeping", "Covered Parking"],
    image: "/images/flat-1bhk-card.jpg",
    gallery: ["/images/flat-1bhk-2.jpg", "/images/flat-1bhk-3.jpg"],
    tone: "from-[#d8c3a0] to-[#7a6346]",
  },
  {
    slug: "2-bedroom-flat",
    name: "2 Bedroom Flat",
    theme: "Luxury and Spacious",
    location: "5th-stage",
    price: 5000,
    units: 6,
    gst: 5,
    size: "1000 Sqft",
    guests: 4,
    short: "Two bedrooms for families and friends travelling together — your own flat at Banashankari 5th Stage.",
    description:
      "A home of your own in South Bangalore: air-conditioned rooms, a functional kitchen, Wi-Fi and a smart TV, with a lift, power backup, parking and daily housekeeping — everything you need for a relaxed, easy stay.",
    features: ["2 bedrooms", "Up to 4 guests", "Functional kitchen", "Family Friendly"],
    amenities: ["Air conditioning", "Wi-Fi", "Smart TV", "Functional kitchen", "Lift & power backup", "Daily housekeeping", "Covered Parking"],
    image: "/images/flat-2bhk-card.jpg",
    gallery: ["/images/flat-2bhk-2.jpg", "/images/flat-2bhk-3.jpg"],
    tone: "from-[#cdb48c] to-[#5e4a33]",
  },
  {
    slug: "4-bedroom-flat",
    name: "4 Bedroom Flat",
    theme: "",
    location: "5th-stage",
    price: 7000,
    gst: 5,
    guests: 8,
    short: "Our largest stay — four bedrooms for big families and groups of up to eight at Banashankari 5th Stage.",
    description:
      "A home of your own in South Bangalore: air-conditioned rooms, a functional kitchen, Wi-Fi and a smart TV, with a lift, power backup and daily housekeeping — everything you need for a relaxed, easy stay.",
    features: ["4 bedrooms", "Up to 8 guests", "Functional kitchen"],
    amenities: ["Air conditioning", "Wi-Fi", "Smart TV", "Functional kitchen", "Lift & power backup", "Daily housekeeping"],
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
  occasion?: string; // filled in as the booking's occasion when the guest picks this add-on
  locations?: LocationId[]; // where it is offered (none set: JP Nagar and 6th Stage, as before)
};

/** Occasions a guest can choose when booking a suite where add-ons are offered. */
export const OCCASIONS = ["Romantic Getaway", "Anniversary", "Honeymoon", "Birthday Celebration", "Just Because", "Other"];

/** Is this add-on offered at this location? */
export const addonOffered = (a: Pick<Addon, "locations">, location: LocationId) =>
  a.locations?.length ? a.locations.includes(location) : location === "jp-nagar" || location === "6th-stage";

export const addons: Addon[] = [
  {
    slug: "birthday",
    name: "Birthday Decor",
    description: "Balloons, banners and a little sparkle waiting in your suite — the surprise starts the moment the door opens.",
    price: 3000,
    gst: 5,
    image: "/images/addon-birthday.jpg",
    tone: "from-[#f0c36b] to-[#a3641f]",
    occasion: "Birthday Celebration",
    locations: ["6th-stage"],
  },
  {
    slug: "anniversary",
    name: "Anniversary Decor",
    description: "Rose petals, soft lights and a setup styled around the two of you — another year together, celebrated properly.",
    price: 3000,
    gst: 5,
    image: "/images/tulum-jacuzzi-1.jpg",
    tone: "from-[#e8a7a0] to-[#7f3c3c]",
    occasion: "Anniversary",
    locations: ["6th-stage"],
  },
  {
    slug: "honeymoon",
    name: "Honeymoon Decor",
    description: "A romantic room makeover for newlyweds, from the bed to the jacuzzi, ready before you check in.",
    price: 3000,
    gst: 5,
    image: "/images/sakura-jacuzzi-1.jpg",
    tone: "from-[#efc9b8] to-[#8b5a4a]",
    occasion: "Honeymoon",
    locations: ["6th-stage"],
  },
  {
    slug: "proposal",
    name: "Proposal & Surprises",
    description: "Planning to pop the question or surprise someone special? Share the idea and we'll decorate the suite to match.",
    price: 3000,
    gst: 5,
    image: "/images/santorini-pool-2.jpg",
    tone: "from-[#d9b36c] to-[#5b3d1c]",
    occasion: "Romantic Getaway",
    locations: ["6th-stage"],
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
/** The offer that applies to a stay checking in on `checkIn` (today if not given), or null. */
export const activeOffer = (s: Pick<Suite, "offer">, checkIn?: string) =>
  s.offer && s.offer.value > 0 && (!s.offer.until || !checkIn || checkIn <= s.offer.until) ? s.offer : null;
/** Money off a stay's base fee for the suite's offer (before GST). */
export const offerDiscount = (s: Pick<Suite, "offer">, nightly: number[], checkIn?: string) => {
  const o = activeOffer(s, checkIn);
  if (!o) return 0;
  const stay = nightly.reduce((a, b) => a + b, 0);
  return Math.min(stay, Math.round(o.type === "percent" ? (stay * Math.min(o.value, 100)) / 100 : o.value * nightly.length));
};
/** Short text for an offer, e.g. "15% off" or "₹1,000 off / night". */
export const offerText = (o: SuiteOffer) => o.label || (o.type === "percent" ? `${o.value}% off` : `₹${o.value.toLocaleString("en-IN")} off / night`);
/** How many identical rooms/flats a listing has (1 unless set). */
export const unitsOf = (s?: Pick<Suite, "units">) => Math.max(1, Math.floor(s?.units ?? 1));
