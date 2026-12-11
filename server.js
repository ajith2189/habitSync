const cds = require("@sap/cds");
const path = require("path");

cds.on("bootstrap", (app) => {
  const express = require("express");
  const distDir = path.join(__dirname, "frontend", "dist");

  app.use(express.static(distDir));

  app.use((req, res, next) => {
    if (
      req.method === "GET" &&
      !req.path.startsWith("/odata") &&
      !req.path.startsWith("/$") &&
      req.accepts("html")
    ) {
      res.sendFile(path.join(distDir, "index.html"));
    } else {
      next();
    }
  });
});

cds.on("served", async () => {
  try {
    await SELECT.one.from("habitSync.User");
  } catch {
    await cds.deploy(await cds.load("*")).to(cds.db);
  }
});

module.exports = cds.server;
