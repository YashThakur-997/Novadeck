"use client"

import { useCallback, useMemo, type ReactNode } from "react"
import { AuthContext, type AuthContextValue, type AuthUser } from "@/lib/auth-context"

interface DemoItem {
  id: string
  name: string
  description: string | null
  price: string
  imageUrl: string | null
  isAvailable: boolean
  categoryId: string
}

interface DemoCategory {
  id: string
  name: string
  sortOrder: number
  items: DemoItem[]
}

const demoUser: AuthUser = {
  id: "demo",
  email: "owner@tastybites.in",
  role: "CLIENT",
  restaurantId: "demo",
}

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2)

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const categoriesRef: DemoCategory[] = [
  {
    id: uid(),
    name: "Starters",
    sortOrder: 0,
    items: [
      { id: uid(), name: "Paneer Tikka", description: "Wood-fired, smoky and charred", price: "320", imageUrl: null, isAvailable: true, categoryId: "" },
      { id: uid(), name: "Hara Bhara Kebab", description: "Spinach and green pea patties", price: "280", imageUrl: null, isAvailable: true, categoryId: "" },
      { id: uid(), name: "Garlic Mushroom", description: "Sauteed in garlic butter", price: "290", imageUrl: null, isAvailable: false, categoryId: "" },
    ],
  },
  {
    id: uid(),
    name: "Mains",
    sortOrder: 1,
    items: [
      { id: uid(), name: "Butter Chicken", description: "Creamy tomato gravy, char-grilled", price: "380", imageUrl: null, isAvailable: true, categoryId: "" },
      { id: uid(), name: "Dal Makhani", description: "Slow-cooked overnight, black lentils", price: "260", imageUrl: null, isAvailable: true, categoryId: "" },
      { id: uid(), name: "Garlic Naan", description: "Soft tandoor bread, garlic butter", price: "45", imageUrl: null, isAvailable: true, categoryId: "" },
    ],
  },
  {
    id: uid(),
    name: "Beverages",
    sortOrder: 2,
    items: [
      { id: uid(), name: "Masala Chai", description: "Slow-brewed with fresh spices", price: "80", imageUrl: null, isAvailable: true, categoryId: "" },
      { id: uid(), name: "Sweet Lassi", description: "Chilled curd, cardamom", price: "120", imageUrl: null, isAvailable: false, categoryId: "" },
    ],
  },
]

for (const cat of categoriesRef) {
  for (const item of cat.items) item.categoryId = cat.id
}

const settingsRef = {
  name: "Tasty Bites",
  slug: "tasty-bites",
  imageUrl: null as string | null,
  tableCount: 12,
  themeConfig: { primaryColor: "#16a34a" },
  socialLinks: {
    instagram: "@tastybites",
    facebook: "tastybites",
    website: "https://tastybites.in",
    phone: "+91 98765 43210",
    email: "hello@tastybites.in",
    googleReviewId: "",
  },
}

export function DemoAuthProvider({ children }: { children: ReactNode }) {
  const api: AuthContextValue["api"] = useCallback(async (path, options = {}) => {
    const method = options.method ?? "GET"

    await delay(180)

    if (method !== "GET") {
      return undefined as never
    }

    if (path === "/api/client/categories") {
      return clone(categoriesRef) as never
    }

    if (path === "/api/client/settings") {
      return clone(settingsRef) as never
    }

    if (path === "/api/client/upload-signature") {
      throw new Error("Image upload isn't available in this preview.")
    }

    throw new Error(`Unhandled demo request: ${method} ${path}`)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user: demoUser,
      loading: false,
      login: async () => demoUser,
      logout: () => {},
      api,
    }),
    [api]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}