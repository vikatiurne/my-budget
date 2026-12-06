import app from "./index";
import { connectDB } from "./db";

const start = async () => {
  await connectDB();

  const port = Number(process.env.PORT ?? 5001);
  app.listen(port, "0.0.0.0", () => {
    console.log(`Server started on PORT: ${port}`);
  });
};

start().catch((error: unknown) => {
  console.error("Failed to start API:", error);
  process.exit(1);
});
