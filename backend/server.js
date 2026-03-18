import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { RAGChatbot } from './ragbot.js';
import uploadRoutes from "./routes/uploadRoutes.js";
import { setChatbot } from "./services/chatbotInstance.js";



const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'frontend/build')));
app.use("/api", uploadRoutes);

// Initialize the chatbot
 let chatbot = null;
let isInitializing = false;
let initError = null;

async function initializeChatbot() {
  if (chatbot !== null || isInitializing) return;

  try {
    isInitializing = true;
    console.log("Initializing RAG Chatbot...");

   chatbot = new RAGChatbot();
setChatbot(chatbot);
    const documentPath = path.join(
      __dirname,
      "ai_robotics.txt"
    );

    await chatbot.initialize(documentPath);

    console.log("✓ RAG Chatbot initialized successfully!");
    isInitializing = false;
  } catch (error) {
    console.error("Error initializing chatbot:", error);
    initError = error.message;
    isInitializing = false;
  }
}

// Initialize chatbot when server starts
initializeChatbot();

// API endpoint to check status
app.get('/api/status', (req, res) => {
  if (chatbot !== null) {
    res.json({ status: 'ready' });
  } else if (isInitializing) {
    res.json({ status: 'initializing' });
  } else if (initError) {
    res.json({ status: 'error', error: initError });
  } else {
    res.json({ status: 'not_initialized' });
    // Start initialization if not started
    initializeChatbot();
  }
});

// API endpoint to query the chatbot
app.post('/api/chat', async (req, res) => {
  try {
    const { query, showSources } = req.body;

    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }

    if (!chatbot) {
      if (isInitializing) {
        return res.status(503).json({
          error: 'Chatbot is still initializing. Please try again in a moment.'
        });
      } else {
        // Try to initialize again
        await initializeChatbot();

        if (!chatbot) {
          return res.status(500).json({
            error: 'Failed to initialize chatbot. Please refresh the page.'
          });
        }
      }
    }

    const result = await chatbot.generateResponse(query);
    if (!result || !result.response) {
      console.error("Chatbot returned an empty response!");
      return res.status(500).json({ error: "Chatbot failed to generate a response." });
    }

    res.json({
      response: result.response,
      sources: showSources ? result.relevantChunks : null
    });
  } catch (error) {
    console.error("Error processing query:", error);
    res.status(500).json({ error: 'Error processing your query' });
  }
});

// Serve React app in production
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend/build', 'index.html'));
});

// Start the server
app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});

export default app;