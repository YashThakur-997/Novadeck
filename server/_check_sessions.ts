import prisma from "./utils/prisma";
(async () => {
  const target = await prisma.tableSession.findFirst({
    where: { paymentReceived: true },
    orderBy: { createdAt: "desc" },
  });
  if (!target) {
    console.log("no paid session found");
    await prisma.$disconnect();
    return;
  }
  console.log("BEFORE:", target.id, target.orderType);

  const updated = await prisma.tableSession.update({
    where: { id: target.id },
    data: { orderType: "PARCEL" },
  });
  console.log("AFTER UPDATE:", updated.id, updated.orderType);

  const reread = await prisma.tableSession.findUnique({ where: { id: target.id } });
  console.log("REREAD:", reread?.id, reread?.orderType);

  await prisma.tableSession.update({
    where: { id: target.id },
    data: { orderType: "DINE_IN" },
  });
  console.log("REVERTED to DINE_IN");
  await prisma.$disconnect();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});