const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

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

export async function getRestaurant(slug: string): Promise<Restaurant> {
  try {
    const res = await fetch(`${API_BASE}/api/${slug}`, {
      next: { revalidate: 60 },
    });

    if (!res.ok) {
      throw new Error(`Restaurant not found: ${slug} (HTTP ${res.status})`);
    }

    return res.json();
  } catch (err) {
    console.error("[getRestaurant]", err);
    throw err;
  }
}
