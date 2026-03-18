import fs from 'fs';
import path from 'path';
import { splitTextIntoChunks } from './utils/textSplitter.js';
import { cosineSimilarity } from './utils/vectorUtils.js';
import { generateEmbedding } from './services/embeddingService.js';
import { processDocument, saveEmbeddings, loadEmbeddings } from "./services/documentService.js";

export class RAGChatbot {
  constructor() {
    this.chunks = [];
    this.embeddings = [];
  }
  
  async initialize(filePath) {
    // Load the embedding model
    console.log("Loading embedding model...");
    // this.embedder = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
    
    // Generate embeddings file path
    const embeddingsPath = this.getEmbeddingsPath(filePath);
    
    // Check if embeddings already exist
    if (fs.existsSync(embeddingsPath)) {
      console.log("Loading existing embeddings...");
   const data = loadEmbeddings(embeddingsPath);

this.chunks = data.embeddings.map(item => item.text);
this.embeddings = data.embeddings.map(item => item.embedding);
     
    } else {
      const data = await processDocument(filePath);

    this.chunks = data.chunks;
    this.embeddings = data.embeddings;

    saveEmbeddings(embeddingsPath, this.chunks, this.embeddings);

  

    }
  }

  getEmbeddingsPath(filePath) {
    // Create a unique embeddings filename based on the input file
    const fileName = path.basename(filePath, path.extname(filePath));
    return path.join(process.cwd(), `${fileName}_embeddings.json`);
  }

  saveEmbeddings(embeddingsPath) {
    try {
      const dataToSave = {
        chunks: this.chunks,
        embeddings: this.embeddings
      };
      
      fs.writeFileSync(embeddingsPath, JSON.stringify(dataToSave, null, 2));
      console.log(`Embeddings saved to ${embeddingsPath}`);
    } catch (error) {
      console.error("Error saving embeddings:", error);
    }
  }

  async loadAndProcessDocument(filePath) {
    try {
      // Read the file
      const text = fs.readFileSync(filePath, 'utf8');
      
      // Split text into chunks
      this.chunks = splitTextIntoChunks(text);
      
      // Generate embeddings for each chunk
      console.log("Generating embeddings...");
      this.embeddings = [];
      for (const chunk of this.chunks) {
        const embedding = await generateEmbedding(chunk);
        this.embeddings.push(embedding);
      }
      
      console.log(`Created ${this.embeddings.length} embeddings`);
    } catch (error) {
      console.error("Error processing document:", error);
      throw error;
    }
  }

  // splitTextIntoChunks(text, chunkSize = 500, overlap = 50) {
  //   const chunks = [];
  //   let startIndex = 0;
    
  //   while (startIndex < text.length) {
  //     let endIndex = Math.min(startIndex + chunkSize, text.length);
      
  //     // Try to find a good break point
  //     if (endIndex < text.length) {
  //       const searchArea = text.substring(Math.max(endIndex - 100, startIndex), endIndex);
  //       const lastSentenceBreak = Math.max(
  //         searchArea.lastIndexOf('. '),
  //         searchArea.lastIndexOf('.\n'),
  //         searchArea.lastIndexOf('\n\n')
  //       );
        
  //       if (lastSentenceBreak !== -1) {
  //         endIndex = Math.max(endIndex - 100, startIndex) + lastSentenceBreak + 2;
  //       }
  //     }
      
  //     const chunk = text.substring(startIndex, endIndex).trim();
  //     if (chunk) {
  //       chunks.push(chunk);
  //     }
      
  //     // Move start index with overlap
  //     startIndex = Math.max(endIndex - overlap, startIndex + 1);
  //   }
    
  //   return chunks;
  // }

  // async generateEmbedding(text) {
  //   try {
  //     const output = await this.embedder(text, { pooling: 'mean', normalize: true });
  //     return {
  //       text,
  //       embedding: Array.from(output.data)
  //     };
  //   } catch (error) {
  //     console.error("Error generating embedding:", error);
  //     throw error;
  //   }
  // }

  // cosineSimilarity(a, b) {
  //   // Ensure vectors are of the same length
  //   if (a.length !== b.length) {
  //     throw new Error('Vectors must be of equal length');
  //   }

  //   // Calculate dot product
  //   const dotProduct = a.reduce((sum, a_i, i) => sum + a_i * b[i], 0);
    
  //   // Calculate magnitudes
  //   const magnitudeA = Math.sqrt(a.reduce((sum, a_i) => sum + a_i * a_i, 0));
  //   const magnitudeB = Math.sqrt(b.reduce((sum, b_i) => sum + b_i * b_i, 0));

  //   // Avoid division by zero
  //   if (magnitudeA === 0 || magnitudeB === 0) {
  //     return 0;
  //   }

  //   // Calculate cosine similarity
  //   return dotProduct / (magnitudeA * magnitudeB);
  // }

  async findMostRelevantChunks(query, topK = 5) {
     if (!this.embeddings || this.embeddings.length === 0) {
    throw new Error("No embeddings found. Please upload or initialize documents first.");
  }
    // Generate embedding for the query
  const queryEmbedding = await generateEmbedding(query);

    // Calculate similarity scores
    const similarities = this.embeddings.map((embedding, index) => ({
  similarity: cosineSimilarity(queryEmbedding, embedding),
  text: this.chunks[index],
  index
}))

    // Sort by similarity in descending order and take top K
    return similarities
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK);
  }

  async generateResponse(prompt) {
    // Find most relevant chunks
    const relevantChunks = await this.findMostRelevantChunks(prompt);

    // Construct context from relevant chunks
    const context = relevantChunks.map(chunk => chunk.text).join('\n\n');

    // Generate a well-structured response
    const response = this.generateEnhancedResponse(context, prompt, relevantChunks);

    return {
      response,
      relevantChunks: relevantChunks
    };
  }

  generateEnhancedResponse(context, prompt, relevantChunks) {
    // Extract key concepts from the prompt
    const keywords = this.extractKeywords(prompt);
    
    // Extract relevant sentences containing keywords
    let relevantSentences = [];
    relevantChunks.forEach(chunk => {
      const sentences = chunk.text.split(/(?<=[.!?])\s+/);
      sentences.forEach(sentence => {
        const normalizedSentence = sentence.trim();
        if (normalizedSentence) {
          const sentenceScore = this.calculateSentenceRelevance(normalizedSentence, keywords);
          if (sentenceScore > 0) {
            relevantSentences.push({
              text: normalizedSentence,
              score: sentenceScore,
              similarity: chunk.similarity
            });
          }
        }
      });
    });
    
    // Sort and deduplicate sentences
    relevantSentences = this.deduplicateAndSortSentences(relevantSentences);
    
    // Generate coherent response
    return this.formatResponse(prompt, relevantSentences);
  }
  
  extractKeywords(text) {
    // Simple keyword extraction (can be improved with NLP libraries)
    const stopWords = new Set([
      'a', 'an', 'the', 'and', 'or', 'but', 'of', 'to', 'in', 'on', 'for', 'with', 
      'by', 'at', 'from', 'is', 'are', 'was', 'were', 'be', 'been', 'have', 'has', 
      'had', 'do', 'does', 'did', 'about', 'what', 'which', 'who', 'whom', 'whose',
      'when', 'where', 'why', 'how', 'can', 'could', 'would', 'should', 'will', 'i',
      'me', 'my', 'mine', 'you', 'your', 'yours', 'we', 'us', 'our', 'ours'
    ]);
    
    return text.toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 2 && !stopWords.has(word));
  }
  
  calculateSentenceRelevance(sentence, keywords) {
    const lowercaseSentence = sentence.toLowerCase();
    let score = 0;
    
    // Count keywords present in the sentence
    keywords.forEach(keyword => {
      const regex = new RegExp(`\\b${keyword}\\b`, 'i');
      if (regex.test(lowercaseSentence)) {
        score += 1;
      }
    });
    
    return score;
  }
  
  deduplicateAndSortSentences(sentences) {
    // Remove duplicate sentences
    const uniqueSentences = [];
    const seenSentences = new Set();
    
    for (const sentence of sentences) {
      const normalized = sentence.text.toLowerCase().replace(/\s+/g, ' ').trim();
      if (!seenSentences.has(normalized)) {
        seenSentences.add(normalized);
        uniqueSentences.push(sentence);
      }
    }
    
    // Sort by relevance score and chunk similarity
    return uniqueSentences.sort((a, b) => {
      // Primary sort by relevance score
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      // Secondary sort by chunk similarity
      return b.similarity - a.similarity;
    }).slice(0, 7); // Limit to top sentences
  }
  
  formatResponse(prompt, relevantSentences) {
    // If no relevant sentences found
    if (relevantSentences.length === 0) {
      const noInfoResponses = [
        "I don't have specific information about that in my knowledge base. Could you try rephrasing your question?",
        "This topic doesn't appear to be covered in the document. Would you like to ask about something else?",
        "I couldn't find relevant information on this subject. Perhaps try a different question?",
        "The document doesn't seem to address this query. Can I help with something else?",
        "There's no matching information in my knowledge base for this question."
      ];
      return noInfoResponses[Math.floor(Math.random() * noInfoResponses.length)];
    }
    
    // Check if it's a question
    const isQuestion = /^(who|what|when|where|why|how|can|could|would|should|is|are|do|does|did)/i.test(prompt.trim()) || prompt.includes('?');
    
    // Categorize common question types
    const whatQuestion = /^what|definition|meaning|explain/i.test(prompt);
    const howQuestion = /^how/i.test(prompt);
    const whyQuestion = /^why/i.test(prompt);
    const whenQuestion = /^when/i.test(prompt);
    const whereQuestion = /^where/i.test(prompt);
    
    // Dynamic introductory phrases
    const definitionIntros = [
      "",
      "According to the text, ",
      "The document states that ",
      "In essence, ",
      "The text defines this as: ",
      "To put it simply, ",
      "The definition provided is: ",
      "The concept refers to "
    ];
    
    const explanationIntros = [
      "",
      "The process works by ",
      "Here's how it functions: ",
      "The mechanism involves ",
      "The text explains that ",
      "This works through ",
      "The approach involves "
    ];
    
    const generalIntros = [
      "",
      "The information suggests that ",
      "From what I can gather, ",
      "The document indicates that ",
      "Based on the text, ",
      "The source mentions that ",
      "It appears that "
    ];
    
    const infoRequestIntros = [
      "Here's what I found: ",
      "The document contains the following: ",
      "I discovered this information: ",
      "The text provides these details: ",
      "Here's the relevant information: ",
      "The source material states: "
    ];
    
    // Format response based on question type
    let response = '';
    const introIndex = Math.floor(Math.random() * 7); // Random intro selection
    
    if (whatQuestion) {
      // For definition-type questions
      response = `${definitionIntros[introIndex]}${relevantSentences[0].text}`;
      
      if (relevantSentences.length > 1) {
        response += ` ${relevantSentences.slice(1, 3).map(s => s.text).join(' ')}`;
      }
    } else if (howQuestion || whyQuestion) {
      // For process or explanatory questions
      response = `${explanationIntros[introIndex % explanationIntros.length]}${relevantSentences[0].text}`;
      
      if (relevantSentences.length > 1) {
        response += ` ${relevantSentences.slice(1, 4).map(s => s.text).join(' ')}`;
      }
    } else if (whenQuestion || whereQuestion) {
      // For temporal or location questions
      response = `${generalIntros[introIndex % generalIntros.length]}${relevantSentences[0].text}`;
      
      if (relevantSentences.length > 1) {
        response += ` ${relevantSentences.slice(1, 2).map(s => s.text).join(' ')}`;
      }
    } else if (isQuestion) {
      // For other questions
      response = `${generalIntros[introIndex % generalIntros.length]}${relevantSentences[0].text}`;
      
      if (relevantSentences.length > 1) {
        response += ` ${relevantSentences.slice(1, 3).map(s => s.text).join(' ')}`;
      }
    } else {
      // For non-questions (treat as information request)
      const infoIntroIndex = Math.floor(Math.random() * infoRequestIntros.length);
      response = infoRequestIntros[infoIntroIndex] + relevantSentences.slice(0, 5).map(s => s.text).join(' ');
    }
    
    // Clean up the response
    response = this.cleanAndFormatText(response);
    
    // Add a confidence note if few relevant sentences found
    if (relevantSentences.length < 2) {
      const lowConfidenceNotes = [
        "Note: Limited information was found on this topic in the document.",
        "The document contains minimal information about this subject.",
        "This appears to be a topic with limited coverage in the source material.",
        "There's relatively little content about this in the document."
      ];
      const noteIndex = Math.floor(Math.random() * lowConfidenceNotes.length);
      response += `\n\n${lowConfidenceNotes[noteIndex]}`;
    }
    
    return response;
  }
  
  cleanAndFormatText(text) {
    // Fix spacing after periods
    text = text.replace(/\.(\S)/g, '. $1');
    
    // Fix multiple spaces
    text = text.replace(/\s+/g, ' ');
    
    // Fix unmatched parentheses, brackets, and quotes
    const brackets = [
      { open: '(', close: ')' },
      { open: '[', close: ']' },
      { open: '{', close: '}' },
      { open: '"', close: '"' }
    ];
    
    let cleanText = text;
    for (const pair of brackets) {
      const openCount = (cleanText.match(new RegExp(`\\${pair.open}`, 'g')) || []).length;
      const closeCount = (cleanText.match(new RegExp(`\\${pair.close}`, 'g')) || []).length;
      
      if (openCount > closeCount) {
        cleanText += pair.close.repeat(openCount - closeCount);
      }
    }
    
    return cleanText.trim();
  }

  // Optional: Command-line interface for testing
  async startChat() {
    console.log("Enhanced RAG Chatbot initialized. Type 'exit' to quit.");
    
    const readline = await import('readline');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    const askQuestion = () => {
      rl.question("\nYou: ", async (prompt) => {
        if (prompt.toLowerCase() === 'exit') {
          console.log("Goodbye! Thank you for using the Enhanced RAG Chatbot.");
          rl.close();
          return;
        }

        try {
          console.log("\nProcessing your question...");
          const result = await this.generateResponse(prompt);
          
          console.log("\n-------------------------------------------------------------");
          console.log("\nASSISTANT:");
          console.log(result.response);
          console.log("\n-------------------------------------------------------------");
          
          // Only show debugging info if requested
          const showSources = prompt.toLowerCase().includes("--show-sources");
          if (showSources) {
            console.log("\nTop relevant sources:");
            result.relevantChunks.forEach((chunk, index) => {
              console.log(`\n[Source ${index + 1} - Similarity: ${chunk.similarity.toFixed(4)}]`);
              console.log(chunk.text.substring(0, 150) + "...");
            });
            console.log("\n-------------------------------------------------------------");
          }
        } catch (error) {
          console.error("Error generating response:", error);
        }

        // Continue the chat loop
        askQuestion();
      });
    };

    askQuestion();
  }
}

// Main execution function - will run only if file is executed directly
export async function initializeChatbot(filePath) {
  const chatbot = new RAGChatbot();
  
  console.log("\n╔════════════════════════════════════════════════════════════╗");
  console.log("║                     ENHANCED RAG CHATBOT                    ║");
  console.log("╚════════════════════════════════════════════════════════════╝");
  console.log("\nInitializing knowledge base...");
  
  // Initialize with document
  await chatbot.initialize(filePath);
  
  console.log("\n✓ Knowledge base loaded successfully!");
  console.log("✓ Ready to answer your questions!");
  
  return chatbot;
}

// Run the chatbot only if this file is executed directly (not imported)
if (import.meta.url === import.meta.main) {
  const chatbot = await initializeChatbot("1. Artificial Intelligence and Robotics Author Javier Andreu Perez,Fani Deligianni,Daniele Ravi.txt");
  console.log("\nTip: Add '--show-sources' to your question to see the source chunks");
  await chatbot.startChat();
}