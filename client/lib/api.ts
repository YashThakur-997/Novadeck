const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:4000";

export interface Restaurant {
  id: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  tableCount: number;
  themeConfig: { primaryColor?: string; font?: string } | null;
  socialLinks: Record<string, string> | null;
  isActive: boolean;
  categories: Category[];
}

export interface Category {
  id: string;
  name: string;
  sortOrder: number;
  items: MenuItem[];
}

export interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  price: string;
  imageUrl: string | null;
  isAvailable: boolean;
}

export const DEFAULT_CHINESE_HUB_RESTAURANT: Restaurant = {
  id: "chinese-hub-04",
  slug: "tasty-bites",
  name: "Chinese Hub 04",
  imageUrl: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=1200&q=80",
  tableCount: 12,
  themeConfig: { primaryColor: "#d91e2b", font: "Inter" },
  socialLinks: { instagram: "chinesehub04", googleReviewId: "ChIJ12345" },
  isActive: true,
  categories: [
    {
      id: "cat-starters",
      name: "Starters",
      sortOrder: 0,
      items: [
        {
          id: "item-paneer-tikka",
          name: "Paneer Tikka",
          description: "Soft cottage cheese marinated with spices and grilled to perfection.",
          price: "240",
          imageUrl: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=600&q=80",
          isAvailable: true,
        },
        {
          id: "item-chilli-paneer",
          name: "Chilli Paneer",
          description: "Crispy cottage cheese cubes tossed in a flavourful Chinese sauce with onions & bell peppers.",
          price: "240",
          imageUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80",
          isAvailable: true,
        },
        {
          id: "item-crispy-fries",
          name: "Crispy French Fries",
          description: "Golden crispy potato fries seasoned with peri-peri herbs",
          price: "150",
          imageUrl: "https://images.unsplash.com/photo-1576107232684-1279f3908594?auto=format&fit=crop&w=600&q=80",
          isAvailable: true,
        },
        {
          id: "item-masala-peanuts",
          name: "Masala Peanuts",
          description: "Crunchy fried peanuts tossed with chopped onions, tomatoes & tangy chaat masala",
          price: "120",
          imageUrl: "https://images.unsplash.com/photo-1525059696034-4967a8e1dca2?auto=format&fit=crop&w=600&q=80",
          isAvailable: true,
        },
      ],
    },
    {
      id: "cat-main-course",
      name: "Main Course",
      sortOrder: 1,
      items: [
        {
          id: "item-veg-biryani",
          name: "Veg Dum Biryani",
          description: "Fragrant basmati rice slow-cooked with garden fresh vegetables and aromatic spices",
          price: "220",
          imageUrl: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80",
          isAvailable: true,
        },
        {
          id: "item-dal-makhani",
          name: "Dal Makhani",
          description: "Slow-cooked creamy black lentils simmered overnight with butter and cream",
          price: "260",
          imageUrl: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80",
          isAvailable: true,
        },
      ],
    },
    {
      id: "cat-rice-noodles",
      name: "Rice & Noodle",
      sortOrder: 2,
      items: [
        {
          id: "item-hakka-noodles",
          name: "Veg Hakka Noodles",
          description: "Classic wok-tossed noodles with shredded vegetables and soya sauce",
          price: "180",
          imageUrl: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=600&q=80",
          isAvailable: true,
        },
        {
          id: "item-schezwan-rice",
          name: "Schezwan Fried Rice",
          description: "Spicy wok-tossed basmati rice with crunchy vegetables and schezwan chili sauce",
          price: "200",
          imageUrl: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=600&q=80",
          isAvailable: true,
        },
      ],
    },
  ],
};

export async function getRestaurant(slug: string): Promise<Restaurant> {
  try {
    const res = await fetch(`${API_BASE}/api/${slug}`, {
      next: { revalidate: 30 },
    });

    if (!res.ok) {
      console.warn(`[getRestaurant] API returned ${res.status} for ${slug}, using fallback data.`);
      return { ...DEFAULT_CHINESE_HUB_RESTAURANT, slug };
    }

    return await res.json();
  } catch (err) {
    console.warn("[getRestaurant] Failed to reach backend, using fallback data:", err);
    return { ...DEFAULT_CHINESE_HUB_RESTAURANT, slug };
  }
}
