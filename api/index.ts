import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

// PIX API Create Charge
app.post("/api/pix/create", async (req, res) => {
  try {
    const { amount, customer, item, utm } = req.body;
    const encryptedUrl = process.env.DUTTYFY_PIX_URL_ENCRYPTED;

    if (!encryptedUrl) {
      console.error("ERRO: DUTTYFY_PIX_URL_ENCRYPTED não configurada.");
      return res.status(500).json({ 
        error: "Configuração da API PIX ausente no servidor. Verifique as variáveis de ambiente na Vercel." 
      });
    }

    const response = await axios.post(encryptedUrl, {
      amount,
      customer,
      item,
      paymentMethod: "PIX",
      utm
    });

    res.json(response.data);
  } catch (error: any) {
    const errorData = error.response?.data || { error: error.message };
    console.error("Erro ao criar PIX:", errorData);
    res.status(error.response?.status || 500).json(errorData);
  }
});

// PIX API Get Status
app.get("/api/pix/status", async (req, res) => {
  try {
    const { transactionId } = req.query;
    const encryptedUrl = process.env.DUTTYFY_PIX_URL_ENCRYPTED;

    if (!encryptedUrl) {
      return res.status(500).json({ error: "Configuração da API PIX ausente." });
    }

    const response = await axios.get(`${encryptedUrl}?transactionId=${encodeURIComponent(transactionId as string)}`);
    res.json(response.data);
  } catch (error: any) {
    console.error("Erro ao verificar status:", error.response?.data || error.message);
    res.status(error.response?.status || 500).json(error.response?.data || { error: "Erro interno ao verificar status" });
  }
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({ 
    status: "ok", 
    env_configured: !!process.env.DUTTYFY_PIX_URL_ENCRYPTED,
    node_env: process.env.NODE_ENV
  });
});

// Export for Vercel
export default app;

// Local development server
if (process.env.NODE_ENV !== "production" || !process.env.VERCEL) {
  const PORT = 3000;
  
  const startLocalServer = async () => {
    if (process.env.NODE_ENV !== "production") {
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(vite.middlewares);
    } else {
      const distPath = path.join(process.cwd(), 'dist');
      app.use(express.static(distPath));
      app.get('*', (req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  };

  startLocalServer();
}
