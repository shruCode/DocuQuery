import fs from "fs";
import path from "path";
import { splitTextIntoChunks } from "../utils/textSplitter.js";
import { generateEmbedding } from "./embeddingService.js";

export async function processDocument(filePath) {
  const text = fs.readFileSync(filePath, "utf8");

  const chunks = splitTextIntoChunks(text);

  console.log("Generating embeddings...");

  const embeddings = [];

  for (const chunk of chunks) {
    const embedding = await generateEmbedding(chunk);

    embeddings.push({
      text: chunk,
      embedding
    });
  }

  console.log(`Created ${embeddings.length} embeddings`);

  return {
    chunks,
    embeddings
  };
}

export function saveEmbeddings(embeddingsPath, chunks, embeddings) {

 const formatted = embeddings.map((item, index) => ({
    text: chunks[index],
    embedding: item.embedding || item
  }));


  fs.writeFileSync(embeddingsPath, JSON.stringify(formatted, null, 2));

  console.log(`Embeddings saved to ${embeddingsPath}`);

  return embeddingsPath;
}

export function loadEmbeddings(embeddingsPath) {
  const data = JSON.parse(fs.readFileSync(embeddingsPath, "utf8"));

  return {
    chunks: data.chunks,
    embeddings: data.embeddings
  };
}