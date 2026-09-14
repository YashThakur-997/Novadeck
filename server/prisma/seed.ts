import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const rawConnectionString =
  process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5432/novadeck";

const connectionString = rawConnectionString.replace(/[?&]sslmode=[^&]+/g, "");
const isLocal = connectionString.includes("localhost") || connectionString.includes("127.0.0.1");

const pool = new Pool({
  connectionString,
  ssl: isLocal ? false : { rejectUnauthorized: false },
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding database with MenuFlow dining data...");

  // Clean existing data
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.tableSession.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();
  await prisma.restaurant.deleteMany();

  // ─── ADMIN USER ──────────────────────────────────
  const adminPasswordHash = await bcrypt.hash("admin123", 12);
  const admin = await prisma.user.create({
    data: {
      email: "admin@novadeck.com",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
    },
  });
  console.log(`Admin created: ${admin.email} / admin123`);

  // ─── RESTAURANT: Chinese Hub 04 (Tasty Bites Demo) ─────
  const tastyBites = await prisma.restaurant.create({
    data: {
      name: "Chinese Hub 04",
      slug: "tasty-bites",
      tableCount: 12,
      imageUrl: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=1200&q=80",
      themeConfig: { primaryColor: "#d91e2b", font: "Inter" },
      socialLinks: { instagram: "chinesehub04", googleReviewId: "ChIJ12345" },
    },
  });

  const client1 = await prisma.user.create({
    data: {
      email: "client@tastybites.com",
      passwordHash: adminPasswordHash, // admin123
      role: "CLIENT",
      restaurantId: tastyBites.id,
    },
  });

  // Categories
  const starters = await prisma.category.create({
    data: { name: "Starters", sortOrder: 0, restaurantId: tastyBites.id },
  });
  const mains = await prisma.category.create({
    data: { name: "Main Course", sortOrder: 1, restaurantId: tastyBites.id },
  });
  const riceNoodles = await prisma.category.create({
    data: { name: "Rice & Noodle", sortOrder: 2, restaurantId: tastyBites.id },
  });
  const beverages = await prisma.category.create({
    data: { name: "Beverages", sortOrder: 3, restaurantId: tastyBites.id },
  });
  const desserts = await prisma.category.create({
    data: { name: "Desserts", sortOrder: 4, restaurantId: tastyBites.id },
  });

  // Items for Starters
  await prisma.menuItem.createMany({
    data: [
      {
        name: "Paneer Tikka",
        description: "Soft cottage cheese marinated with spices and grilled to perfection.",
        price: 240,
        imageUrl: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: starters.id,
        restaurantId: tastyBites.id,
      },
      {
        name: "Chilli Paneer",
        description: "Crispy cottage cheese cubes tossed in a flavourful Chinese sauce with onions & bell peppers.",
        price: 240,
        imageUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: starters.id,
        restaurantId: tastyBites.id,
      },
      {
        name: "Veg Spring Rolls",
        description: "Crispy fried rolls filled with fresh seasoned vegetables",
        price: 180,
        imageUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: starters.id,
        restaurantId: tastyBites.id,
      },
      {
        name: "Masala Peanuts",
        description: "Crunchy fried peanuts tossed with chopped onions, tomatoes & tangy chaat masala",
        price: 120,
        imageUrl: "https://images.unsplash.com/photo-1525059696034-4967a8e1dca2?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: starters.id,
        restaurantId: tastyBites.id,
      },
      {
        name: "Crispy French Fries",
        description: "Golden crispy potato fries seasoned with peri-peri herbs",
        price: 150,
        imageUrl: "https://images.unsplash.com/photo-1576107232684-1279f3908594?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: starters.id,
        restaurantId: tastyBites.id,
      },
    ],
  });

  // Items for Main Course
  await prisma.menuItem.createMany({
    data: [
      {
        name: "Veg Dum Biryani",
        description: "Fragrant basmati rice slow-cooked with garden fresh vegetables and aromatic spices",
        price: 220,
        imageUrl: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: mains.id,
        restaurantId: tastyBites.id,
      },
      {
        name: "Dal Makhani",
        description: "Slow-cooked creamy black lentils simmered overnight with butter and cream",
        price: 260,
        imageUrl: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: mains.id,
        restaurantId: tastyBites.id,
      },
    ],
  });

  // Items for Rice & Noodles
  await prisma.menuItem.createMany({
    data: [
      {
        name: "Veg Hakka Noodles",
        description: "Classic wok-tossed noodles with shredded vegetables and soya sauce",
        price: 180,
        imageUrl: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: riceNoodles.id,
        restaurantId: tastyBites.id,
      },
      {
        name: "Schezwan Fried Rice",
        description: "Spicy wok-tossed basmati rice with crunchy vegetables and schezwan chili sauce",
        price: 200,
        imageUrl: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: riceNoodles.id,
        restaurantId: tastyBites.id,
      },
    ],
  });

  // Items for Beverages
  await prisma.menuItem.createMany({
    data: [
      {
        name: "Chilled Coca-Cola",
        description: "330ml ice-cold refreshing soft drink",
        price: 60,
        imageUrl: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: beverages.id,
        restaurantId: tastyBites.id,
      },
      {
        name: "Cold Coffee",
        description: "Rich blended iced coffee topped with chocolate drizzle",
        price: 120,
        imageUrl: "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: beverages.id,
        restaurantId: tastyBites.id,
      },
    ],
  });

  // Items for Desserts
  await prisma.menuItem.createMany({
    data: [
      {
        name: "Chocolate Brownie",
        description: "Warm fudgy chocolate brownie with chocolate fudge sauce",
        price: 150,
        imageUrl: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: desserts.id,
        restaurantId: tastyBites.id,
      },
      {
        name: "Vanilla Ice Cream",
        description: "Double scoop of creamy rich vanilla bean ice cream",
        price: 100,
        imageUrl: "https://images.unsplash.com/photo-1570197788417-0e82375c9371?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: desserts.id,
        restaurantId: tastyBites.id,
      },
    ],
  });

  console.log(`Seeded MenuFlow Diner (Tasty Bites) with dishes!`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
