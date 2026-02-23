import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";

import { analyzeRouter } from "./routes/analyze";

dotenv.config();

const app = express();

app.use(
  cors({
    origin: "*",
  })
);

app.use(express.json());

app.use("/api/analyze", analyzeRouter);

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Backend server listening on port ${PORT}`);
});

