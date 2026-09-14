import "dotenv/config";
import app from "./app";
import { expireStaleSessions } from "./controllers/order.controller";

const PORT = Number(process.env.PORT ?? 4000);
const HOST = process.env.HOST ?? "0.0.0.0";

app.listen(PORT, HOST, () => {
  console.log(`Server is running on http://${HOST}:${PORT}`);

  // Auto-expire stale sessions every 5 minutes in the background
  const FIVE_MINUTES = 5 * 60 * 1000;
  setInterval(async () => {
    try {
      await expireStaleSessions();
    } catch (err) {
      console.error("[SessionExpiry] Background cleanup error:", err);
    }
  }, FIVE_MINUTES);

  // Run once immediately on startup to clean up any sessions that
  // expired while the server was offline.
  void expireStaleSessions().catch((err) =>
    console.error("[SessionExpiry] Initial cleanup error:", err)
  );
});
