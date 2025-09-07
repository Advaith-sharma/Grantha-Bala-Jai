import express from "express";
import dotenv from "dotenv";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";

import authRoutes from "./routes/auth.routes.js";
import booksRoutes from "./routes/books.routes.js";
import requestsRoutes from "./routes/requests.routes.js";
import issuesRoutes from "./routes/issues.routes.js";
import adminRoutes from "./routes/admin.routes.js";

dotenv.config();
const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.get("/", (_req, res) => res.json({ ok: true, service: "library-backend" }));

app.use("/auth", authRoutes);
app.use("/books", booksRoutes);
app.use("/requests", requestsRoutes);
app.use("/issues", issuesRoutes);
app.use("/admin", adminRoutes);

// 404
app.use((_req, res) => res.status(404).json({ error: "Not found" }));

// Error handler
// (keep messages concise; expose status if set)
app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.status || 500;
  const message = err.message || "Server error";
  res.status(status).json({ error: message });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Server on http://localhost:${PORT}`));
