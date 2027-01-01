import app, { ensureDb } from "./app.mjs";

const PORT = Number(process.env.PORT || 3000);
ensureDb().then(() => {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Upright Link ISP server running at http://0.0.0.0:${PORT}`);
  });
});
