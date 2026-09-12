export interface ReviewItem {
  name: string
  category: string
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function formatItems(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  const last = items[items.length - 1];
  return `${items.slice(0, -1).join(", ")}, and ${last}`;
}

type CourseKey = "starters" | "mains" | "beverages" | "desserts" | "breads";

const courseKeywords: Record<CourseKey, string[]> = {
  starters: ["starter", "appetiz", "snack", "finger", "chaat", "soup", "salad", "kebab", "tikka", "nacho", "wings", "samosa", "pakora"],
  mains: ["main", "entre", "entree", "curry", "biryani", "grill", "roast", "barbecue", "bbq", "thali", "bowl", "pizza", "burger", "pasta", "noodle", "rice", "mains"],
  beverages: ["beverage", "drink", "juice", "coffee", "tea", "chai", "lassi", "smoothie", "shake", "soda", "milkshake", "water", "mocktail", "cocktail", "cooler"],
  desserts: ["dessert", "sweet", "ice cream", "gelato", "cake", "pastry", "mousse", "halwa", "kheer", "brownie", "pudding"],
  breads: ["bread", "naan", "roti", "paratha", "dosa", "appam", "pav", "bun", "toast"],
};

function courseOf(category: string): CourseKey | null {
  const c = category.toLowerCase();
  for (const key of Object.keys(courseKeywords) as CourseKey[]) {
    if (courseKeywords[key].some((k) => c.includes(k))) return key;
  }
  return null;
}

interface ProgressivePool {
  adj: string[];
  adj2: string[];
  closing: string[];
  templates: string[];
  catTemplates: string[];
}

const pools: Record<number, ProgressivePool> = {
  5: {
    adj: ["amazing", "fantastic", "wonderful", "outstanding", "superb", "phenomenal", "excellent", "brilliant", "incredible", "unforgettable"],
    adj2: ["incredible", "top-notch", "perfectly made", "absolutely delicious", "cooked to perfection", "bursting with flavor", "some of the best I've had"],
    closing: [
      "Highly recommend!",
      "Will definitely be back!",
      "A must-visit spot!",
      "Can't wait to return!",
      "10/10, no notes.",
      "Already planning my next visit!",
      "Easily the best meal I've had in a while.",
      "Booked for next weekend already.",
      "Please open one near me!",
      "Go hungry, leave happy.",
    ],
    templates: [
      "Absolutely {adj}! The {items} were {adj2}. {closing}",
      "Had an {adj} experience at {restaurant}. {items_detail}. {closing}",
      "{restaurant} really knows what they're doing. The {items} were {adj2}. {closing}",
      "Everything was {adj}. The {items} were {adj2} — {closing}",
      "Can't say enough good things. {items_detail}. {closing}",
      "From start to finish, {adj}. The {items} were {adj2}. {closing}",
      "Blown away by {restaurant}. {items_detail}. {closing}",
      "If you haven't tried {restaurant} yet, you're missing out. The {items} were {adj2}. {closing}",
      "{restaurant} just became a new favorite. The {items} were {adj2}. {closing}",
      "Every bite of {items} was {adj2}. {restaurant} nailed it. {closing}",
      "What a find! The {items} were {adj2} and the whole experience was {adj}. {closing}",
      "Hands down one of the best meals I've had. {items_detail}. {closing}",
      "I'm still thinking about the {items}. They were absolutely {adj2}. {closing}",
      "{restaurant} exceeded every expectation. The {items} were {adj2}. {closing}",
      "Great vibe, great food. The {items} were {adj2}. {closing}",
      "Went in with high hopes and {restaurant} delivered. The {items} were {adj2}. {closing}",
    ],
    catTemplates: [
      "{restaurant} really delivered. {category_detail}. {closing}",
      "Highlights for me: {category_detail}. {closing}",
      "Ordered from the menu and loved it all — {category_detail}. {closing}",
      "Every course was spot-on. {category_detail}. {closing}",
      "From the first bite to the last, {category_detail}. {closing}",
      "Honestly {adj} across the board. {category_detail}. {closing}",
    ],
  },
  4: {
    adj: ["great", "really good", "solid", "impressive", "enjoyable", "pleasant", "satisfying", "proper", "delicious"],
    adj2: ["well made", "full of flavor", "cooked nicely", "fresh and tasty", "really satisfying", "done right"],
    closing: [
      "Would come back again.",
      "Definitely recommend.",
      "Great spot, will return.",
      "Happy I tried this place.",
      "Solid choice for a meal out.",
      "Looking forward to my next visit.",
      "Worth the trip.",
      "Will be back for more.",
    ],
    templates: [
      "Really {adj} meal at {restaurant}. The {items} were {adj2}. {closing}",
      "Enjoyed the {items} at {restaurant}. {adj2} and well presented. {closing}",
      "{restaurant} delivered a {adj} experience. The {items} were {adj2}. {closing}",
      "Had the {items} and they were {adj2}. {closing}",
      "Solid food, solid vibes. The {items} were {adj2}. {closing}",
      "The {items} were {adj}. Will definitely be coming back for more. {closing}",
      "A {adj} choice for dinner. {items_detail}. {closing}",
      "Tried the {items} — nice, well executed flavours. {closing}",
      "{restaurant} is worth checking out. {items_detail}. {closing}",
      "Pleasantly impressed. The {items} were {adj2}. {closing}",
      "Good service and good food. The {items} were {adj2}. {closing}",
      "Everything was {adj} and well paced. {items_detail}. {closing}",
    ],
    catTemplates: [
      "A {adj} spread. {category_detail}. {closing}",
      "Liked what we ordered — {category_detail}. {closing}",
      "{restaurant} did a {adj} job overall. {category_detail}. {closing}",
      "Mostly impressed across the menu. {category_detail}. {closing}",
      "{category_detail}, which made for a {adj} experience. {closing}",
    ],
  },
  3: {
    adj: ["decent", "okay", "average", "not bad", "fair", "reasonable", "passable"],
    adj2: ["alright", "nothing special but fine", "standard", "did the job", "adequate", "unremarkable"],
    closing: [
      "It was fine.",
      "Nothing extraordinary but not bad either.",
      "Might come back if in the area.",
      "Had better, had worse.",
      "Does what it says on the tin.",
      "Okay for a casual meal.",
    ],
    templates: [
      "The {items} were {adj2}. {restaurant} is a {adj} option. {closing}",
      "Decent experience at {restaurant}. {items_detail}. {closing}",
      "Had the {items} — they were {adj2}. {closing}",
      "{restaurant} was {adj}. The {items} were {adj2}. {closing}",
      "Nothing wrong with the {items}, just nothing that blew me away. {closing}",
      "Average overall. {items_detail}. {closing}",
      "The {items} did the job, nothing more. {closing}",
      "{restaurant} is fine for a quick bite. {items_detail}. {closing}",
      "It was okay. The {items} were {adj2}, service was hit or miss. {closing}",
      "Not a bad meal — just not memorable. {items_detail}. {closing}",
    ],
    catTemplates: [
      "Pretty standard across the board. {category_detail}. {closing}",
      "{category_detail}. Not bad, but nothing special either. {closing}",
      "Ordered a few things and it was middling. {category_detail}. {closing}",
      "The meal satisfied a craving. {category_detail}. {closing}",
    ],
  },
  2: {
    adj: ["underwhelming", "below average", "disappointing", "lackluster", "mediocre", "flat"],
    adj2: ["undercooked", "bland", "lacking flavor", "not great", "left a lot to be desired", "slightly off"],
    closing: [
      "Hoping it was just an off day.",
      "Was expecting more.",
      "Might give it another try sometime.",
      "Not sure I'd go back.",
      "Feels overpriced for what we got.",
    ],
    templates: [
      "The {items} were {adj2}. Was expecting better from {restaurant}. {closing}",
      "Honestly {adj}. The {items} were {adj2}. {closing}",
      "{restaurant} was {adj}. {items_detail}. {closing}",
      "Was really looking forward to {restaurant} but the {items} were {adj2}. {closing}",
      "Felt let down. The {items} were {adj2}. {closing}",
      "{restaurant} missed the mark today. {items_detail}. {closing}",
      "The {items} didn't quite work out — {adj2}. {closing}",
      "Not up to the mark. {items_detail}. {closing}",
    ],
    catTemplates: [
      "{category_detail}, which was a letdown. {closing}",
      "Most of it was {adj}. {category_detail}. {closing}",
      "{restaurant} fell short. {category_detail}. {closing}",
    ],
  },
  1: {
    adj: ["disappointing", "poor", "not good", "unimpressive", "frustrating", "awful"],
    adj2: ["tasteless", "overcooked", "cold when served", "not fresh", "straight up bad", "ruined the meal"],
    closing: [
      "Wouldn't recommend.",
      "Unfortunately won't be returning.",
      "Really hoped it would be better.",
      "Not worth the price.",
      "Save yourself the disappointment.",
    ],
    templates: [
      "Very {adj} experience. The {items} were {adj2}. {closing}",
      "The {items} were {adj2}. {restaurant} needs to step it up. {closing}",
      "Unfortunately, the {items} were {adj2}. {closing}",
      "{restaurant} was {adj}. The {items} were {adj2}. {closing}",
      "Really disappointed. The {items} were {adj2}. {closing}",
      "{items_detail}, and that really ruined the meal. {closing}",
      "Would not recommend. The {items} were {adj2}. {closing}",
      "Regrettable experience. {items_detail}. {closing}",
    ],
    catTemplates: [
      "{category_detail} — that says it all. {closing}",
      "It didn't go well. {category_detail}. {closing}",
      "{restaurant} dropped the ball. {category_detail}. {closing}",
    ],
  },
};

function buildCategoryDetail(items: ReviewItem[], adj2: string): string {
  const seen: CourseKey[] = [];
  for (const item of items) {
    const course = courseOf(item.category);
    if (course && !seen.includes(course)) seen.push(course);
  }
  if (seen.length === 0) return "";

  const phrases = seen.map((course, idx) => {
    const isLast = idx === seen.length - 1;
    const variant = pick([0, 1, 2]);
    if (variant === 0) return `the ${course} were ${adj2}`;
    if (variant === 1) return `${course} were ${adj2}`;
    return isLast
      ? `as for the ${course}, they were ${adj2}`
      : `the ${course} were ${adj2}`;
  });

  if (phrases.length === 1) return phrases[0];
  return `${phrases.slice(0, -1).join(", ")}, and ${phrases[phrases.length - 1]}`;
}

export function generateReview(
  rating: number,
  selectedItems: (string | ReviewItem)[],
  restaurantName: string
): string {
  const clamped = Math.max(1, Math.min(5, Math.round(rating)));
  const pool = pools[clamped];

  const items: ReviewItem[] = selectedItems.map((s) =>
    typeof s === "string" ? { name: s, category: "" } : s
  );
  const names = items.map((i) => i.name);
  const itemsStr = formatItems(names);

  const adj = pick(pool.adj);
  const adj2 = pick(pool.adj2);
  const closing = pick(pool.closing);
  const categoryDetail = buildCategoryDetail(items, adj2);

  const candidates =
    categoryDetail && pool.catTemplates.length
      ? [...pool.catTemplates, ...pool.templates]
      : pool.templates;
  const template = pick(candidates);

  const detailParts = items.map((item) => `the ${item.name} was ${adj2}`);
  const itemsDetail =
    detailParts.length > 0
      ? detailParts.join(", and ")
      : "the food was " + adj2;

  return template
    .replace("{adj}", adj)
    .replace("{adj2}", adj2)
    .replace("{items}", itemsStr)
    .replace("{items_detail}", itemsDetail)
    .replace("{category_detail}", categoryDetail)
    .replace("{restaurant}", restaurantName)
    .replace("{closing}", closing);
}