import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import allRoutes from "./routes/allroutes.js";

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true
}));
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
  })
);
// app.use(morgan("dev"));
app.use((req, res, next) => {
  const start = Date.now();

  res.on("finish", () => {
    const log = {
      timestampIST: new Date().toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
      }),
       method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      responseTime: `${Date.now() - start}ms`,
      userId: req.user?.id || req.body?.userId || null,
    };

    console.log(log);
  });
  next();
});

app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

app.get("/", (req, res) => {
  res.send("Backend running...");
});

app.use("/api", allRoutes);

export default app;