let chatbotInstance = null;

export function setChatbot(instance) {
  chatbotInstance = instance;
}

export function getChatbot() {
  return chatbotInstance;
}