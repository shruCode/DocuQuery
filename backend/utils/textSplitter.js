export function splitTextIntoChunks(text, chunkSize = 500, overlap = 50) {
  const chunks = [];
  let startIndex = 0;

  while (startIndex < text.length) {
    let endIndex = Math.min(startIndex + chunkSize, text.length);

    if (endIndex < text.length) {
      const searchArea = text.substring(Math.max(endIndex - 100, startIndex), endIndex);
      const lastSentenceBreak = Math.max(
        searchArea.lastIndexOf('. '),
        searchArea.lastIndexOf('.\n'),
        searchArea.lastIndexOf('\n\n')
      );

      if (lastSentenceBreak !== -1) {
        endIndex = Math.max(endIndex - 100, startIndex) + lastSentenceBreak + 2;
      }
    }

    const chunk = text.substring(startIndex, endIndex).trim();
    if (chunk) {
      chunks.push(chunk);
    }

    startIndex = Math.max(endIndex - overlap, startIndex + 1);
  }

  return chunks;
}