import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding database...");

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

  // ─── CLIENT 1: Tasty Bites ───────────────────────
  const tastyBites = await prisma.restaurant.create({
    data: {
      name: "Tasty Bites",
      slug: "tasty-bites",
      tableCount: 12,
      themeConfig: { primaryColor: "#FF5733", font: "Inter" },
      socialLinks: { instagram: "tastybites", googleReviewId: "abc123" },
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

  // Categories for Tasty Bites
  const starters = await prisma.category.create({
    data: { name: "Starters", sortOrder: 0, restaurantId: tastyBites.id },
  });
  const mains = await prisma.category.create({
    data: { name: "Main Course", sortOrder: 1, restaurantId: tastyBites.id },
  });
  const desserts = await prisma.category.create({
    data: { name: "Desserts", sortOrder: 2, restaurantId: tastyBites.id },
  });

  // Menu items
  await prisma.menuItem.createMany({
    data: [
      { name: "Spring Rolls", description: "Crispy vegetable rolls", price: 5.99, categoryId: starters.id, restaurantId: tastyBites.id },
      { name: "Garlic Bread", description: "Toasted with butter and garlic", price: 4.49, categoryId: starters.id, restaurantId: tastyBites.id },
      { name: "Chicken Wings", description: "Spicy buffalo wings", price: 8.99, categoryId: starters.id, restaurantId: tastyBites.id },
      { name: "Classic Burger", description: "Beef patty with cheese and fries", price: 12.99, categoryId: mains.id, restaurantId: tastyBites.id },
      { name: "Margherita Pizza", description: "Fresh mozzarella and basil", price: 11.49, categoryId: mains.id, restaurantId: tastyBites.id },
      { name: "Grilled Salmon", description: "With lemon butter sauce", price: 16.99, categoryId: mains.id, restaurantId: tastyBites.id },
      { name: "Chocolate Cake", description: "Rich dark chocolate layer cake", price: 6.99, categoryId: desserts.id, restaurantId: tastyBites.id },
      { name: "Cheesecake", description: "New York style", price: 7.49, categoryId: desserts.id, restaurantId: tastyBites.id },
    ],
  });
  console.log(`Client 1 created: ${client1.email} / admin123 (Tasty Bites)`);

  // ─── CLIENT 2: Spice Garden ──────────────────────
  const spiceGarden = await prisma.restaurant.create({
    data: {
      name: "Spice Garden",
      slug: "spice-garden",
      tableCount: 16,
      themeConfig: { primaryColor: "#28A745", font: "Poppins" },
      socialLinks: { instagram: "spicegarden", facebook: "spicegardenofficial" },
    },
  });

  const client2 = await prisma.user.create({
    data: {
      email: "client@spicegarden.com",
      passwordHash: adminPasswordHash,
      role: "CLIENT",
      restaurantId: spiceGarden.id,
    },
  });

  const vegStarters = await prisma.category.create({
    data: { name: "Veg Starters", sortOrder: 0, restaurantId: spiceGarden.id },
  });
  const curries = await prisma.category.create({
    data: { name: "Curries", sortOrder: 1, restaurantId: spiceGarden.id },
  });

  await prisma.menuItem.createMany({
    data: [
      { name: "Paneer Tikka", description: "Grilled cottage cheese cubes", price: 7.99, categoryId: vegStarters.id, restaurantId: spiceGarden.id },
      { name: "Samosa", description: "Crispy pastry with spiced potatoes", price: 3.99, categoryId: vegStarters.id, restaurantId: spiceGarden.id },
      { name: "Butter Chicken", description: "Creamy tomato-based curry", price: 13.99, categoryId: curries.id, restaurantId: spiceGarden.id },
      { name: "Palak Paneer", description: "Spinach and cottage cheese", price: 11.99, categoryId: curries.id, restaurantId: spiceGarden.id },
    ],
  });
  console.log(`Client 2 created: ${client2.email} / admin123 (Spice Garden)`);

  console.log("\n--- Seed Complete ---");
  console.log("Admin: admin@novadeck.com / admin123");
  console.log("Client 1: client@tastybites.com / admin123");
  console.log("Client 2: client@spicegarden.com / admin123");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
