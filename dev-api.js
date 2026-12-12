import http from "node:http";
import chat from "./backend/chat.js";
import desempenho from "./api/desempenho.js";
import ola from "./api/ola.js";

const rotas = {
  "/api/chat": chat,
  "/api/desempenho": desempenho,
  "/api/ola": ola,
};

http
  .createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    const handler = rotas[url.pathname];

    if (!handler) {
      res.statusCode = 404;
      return res.end();
    }

    let corpo = "";
    req.on("data", (c) => (corpo += c));
    req.on("end", () => {
      try {
        req.body = JSON.parse(corpo || "{}");
      } catch {
        req.body = {};
      }
      res.status = (c) => {
        res.statusCode = c;
        return res;
      };
      res.json = (o) => {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(o));
      };
      handler(req, res);
    });
  })
  .listen(3001, () => console.log("API em http://localhost:3001"));