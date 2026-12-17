import express from "express";
import path from "node:path";
import { env } from "./config/env";
import { app, errors } from "./app";
app.use(express.static("client/dist"));
app.get("/{*splat}", (_, res) =>
  res.sendFile(path.resolve("client/dist/index.html")),
);
app.use(errors);
app.listen(
  env.PORT,
  env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1",
  () => console.log("Finora API listening on " + env.PORT),
);
