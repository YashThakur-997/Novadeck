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

const pools: Record<number, { adj: string[]; adj2: string[]; closing: string[]; templates: string[] }> = {
  5: {
    adj: ["amazing", "fantastic", "wonderful", "outstanding", "superb", "phenomenal", "excellent", "brilliant"],
    adj2: ["incredible", "top-notch", "perfectly made", "absolutely delicious", "cooked to perfection", "bursting with flavor"],
    closing: [
      "Highly recommend!",
      "Will definitely be back!",
      "A must-visit spot!",
      "Can't wait to return!",
      "10/10, no notes.",
      "Already planning my next visit!",
      "Easily the best meal I've had in a while.",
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
    ],
  },
  4: {
    adj: ["great", "really good", "solid", "impressive", "enjoyable", "pleasant", "satisfying"],
    adj2: ["well made", "full of flavor", "cooked nicely", "fresh and tasty", "really satisfying"],
    closing: [
      "Would come back again.",
      "Definitely recommend.",
      "Great spot, will return.",
      "Happy I tried this place.",
      "Solid choice for a meal out.",
      "Looking forward to my next visit.",
    ],
    templates: [
      "Really {adj} meal at {restaurant}. The {items} were {adj2}. {closing}",
      "Enjoyed the {items} at {restaurant}. {adj2} and well presented. {closing}",
      "{restaurant} delivered a {adj} experience. The {items} were {adj2}. {closing}",
      "Had the {items} and they were {adj2}. {closing}",
      "Solid food, solid vibes. The {items} were {adj2}. {closing}",
      "The {items} were {adj}. Will definitely be coming back for more. {closing}",
    ],
  },
  3: {
    adj: ["decent", "okay", "average", "not bad", "fair", "reasonable"],
    adj2: ["alright", "nothing special but fine", "standard", "did the job", "adequate"],
    closing: [
      "It was fine.",
      "Nothing extraordinary but not bad either.",
      "Might come back if in the area.",
      "Had better, had worse.",
      "Does what it says on the tin.",
    ],
    templates: [
      "The {items} were {adj2}. {restaurant} is a {adj} option. {closing}",
      "Decent experience at {restaurant}. {items_detail}. {closing}",
      "Had the {items} — they were {adj2}. {closing}",
      "{restaurant} was {adj}. The {items} were {adj2}. {closing}",
      "Nothing wrong with the {items}, just nothing that blew me away. {closing}",
    ],
  },
  2: {
    adj: ["underwhelming", "below average", "disappointing", "lackluster", "mediocre"],
    adj2: ["undercooked", "bland", "lacking flavor", "not great", "left a lot to be desired"],
    closing: [
      "Hoping it was just an off day.",
      "Was expecting more.",
      "Might give it another try sometime.",
      "Not sure I'd go back.",
    ],
    templates: [
      "The {items} were {adj2}. Was expecting better from {restaurant}. {closing}",
      "Honestly {adj}. The {items} were {adj2}. {closing}",
      "{restaurant} was {adj}. {items_detail}. {closing}",
      "Was really looking forward to {restaurant} but the {items} were {adj2}. {closing}",
    ],
  },
  1: {
    adj: ["disappointing", "poor", "not good", "unimpressive", "frustrating"],
    adj2: ["tasteless", "overcooked", "cold when served", "not fresh", "straight up bad"],
    closing: [
      "Wouldn't recommend.",
      "Unfortunately won't be returning.",
      "Really hoped it would be better.",
      "Not worth the price.",
    ],
    templates: [
      "Very {adj} experience. The {items} were {adj2}. {closing}",
      "The {items} were {adj2}. {restaurant} needs to step it up. {closing}",
      "Unfortunately, the {items} were {adj2}. {closing}",
      "{restaurant} was {adj}. The {items} were {adj2}. {closing}",
    ],
  },
};

export function generateReview(
  rating: number,
  selectedItems: string[],
  restaurantName: string
): string {
  const clamped = Math.max(1, Math.min(5, Math.round(rating)));
  const pool = pools[clamped];
  const itemsStr = formatItems(selectedItems);
  const template = pick(pool.templates);

  const detailParts = selectedItems.map((item) => {
    const adj = pick(pool.adj2);
    return `the ${item} was ${adj}`;
  });
  const itemsDetail = detailParts.length > 0
    ? detailParts.join(", and ")
    : "the food was " + pick(pool.adj2);

  return template
    .replace("{adj}", pick(pool.adj))
    .replace("{adj2}", pick(pool.adj2))
    .replace("{items}", itemsStr)
    .replace("{items_detail}", itemsDetail)
    .replace("{restaurant}", restaurantName)
    .replace("{closing}", pick(pool.closing));
}
