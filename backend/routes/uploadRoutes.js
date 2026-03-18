import express from "express";
import { upload } from "../middleware/uploadMiddleware.js";
import { processDocument } from "../services/documentService.js";
import { getChatbot } from "../services/chatbotInstance.js";



const router = express.Router();

router.post("/upload", upload.single("document"), async (req, res) => {

  try {

    const filePath = req.file.path;

    const result = await processDocument(filePath);

    const chatbot = getChatbot();

if (!chatbot) {
  return res.status(500).json({
    error: "Chatbot not initialized"
  });
}
    // ❗ RESET chatbot memory (VERY IMPORTANT)
    chatbot.chunks = [];
    chatbot.embeddings = [];
    // Add new document to chatbot memory
    result.embeddings.forEach((item) => {
      chatbot.chunks.push(item.text);
      chatbot.embeddings.push(item.embedding);
    });

    res.json({
      message: "Document processed successfully",
      chunks: result.chunks.length
    });

  } catch (error) {

    console.error(error);

    res.status(500).json({
      error: "Document processing failed"
    });

  }

});

export default router;