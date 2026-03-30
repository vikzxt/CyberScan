import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import net from "net";
import path from "path";

const PORT_DATA: Record<number, { service: string; risk: string }> = {
  21: { service: "FTP", risk: "Alto risco" },
  22: { service: "SSH", risk: "Médio risco" },
  23: { service: "Telnet", risk: "Alto risco" },
  25: { service: "SMTP", risk: "Médio risco" },
  53: { service: "DNS", risk: "Baixo risco" },
  80: { service: "HTTP", risk: "Baixo risco" },
  110: { service: "POP3", risk: "Médio risco" },
  139: { service: "NetBIOS", risk: "Médio risco" },
  143: { service: "IMAP", risk: "Médio risco" },
  443: { service: "HTTPS", risk: "Baixo risco" },
  445: { service: "SMB", risk: "Alto risco" },
  3306: { service: "MySQL", risk: "Médio risco" },
  3389: { service: "RDP", risk: "Alto risco" },
};

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
    },
  });

  const PORT = 3000;

  io.on("connection", (socket) => {
    console.log("Client connected");

    socket.on("start-scan", async ({ target, startPort, endPort }) => {
      console.log(`Scanning ${target} from ${startPort} to ${endPort}`);
      
      const scanPort = (port: number): Promise<{ port: number; open: boolean; service: string; risk: string } | null> => {
        return new Promise((resolve) => {
          const socketConn = new net.Socket();
          socketConn.setTimeout(400);

          socketConn.on("connect", () => {
            const info = PORT_DATA[port] || { service: "Desconhecido", risk: "Baixo risco" };
            socketConn.destroy();
            resolve({ port, open: true, ...info });
          });

          socketConn.on("timeout", () => {
            socketConn.destroy();
            resolve(null);
          });

          socketConn.on("error", () => {
            socketConn.destroy();
            resolve(null);
          });

          socketConn.connect(port, target);
        });
      };

      const totalPorts = endPort - startPort + 1;
      let scannedCount = 0;

      // Scan in chunks to avoid overwhelming the system
      const chunkSize = 50;
      for (let i = startPort; i <= endPort; i += chunkSize) {
        const currentChunkEnd = Math.min(i + chunkSize - 1, endPort);
        const promises = [];

        for (let port = i; port <= currentChunkEnd; port++) {
          promises.push(
            scanPort(port).then((result) => {
              scannedCount++;
              socket.emit("scan-progress", {
                progress: Math.round((scannedCount / totalPorts) * 100),
                currentPort: port,
              });
              if (result) {
                socket.emit("port-found", result);
              }
            })
          );
        }

        await Promise.all(promises);
        
        // Check if client is still connected
        if (!socket.connected) break;
      }

      socket.emit("scan-complete");
    });
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
