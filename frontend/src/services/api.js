import axios from 'axios';

const API_URL = process.env.NODE_ENV === 'production' 
  ? '' 
  : 'http://localhost:5000';

// Check chatbot status
export const checkStatus = async () => {
  try {
    const response = await axios.get(`${API_URL}/api/status`);
    return response.data;
  } catch (error) {
    console.error('Error checking chatbot status:', error);
    throw error;
  }
};

// Send a query to the chatbot
export const sendQuery = async (query, showSources = false) => {
  try {
    const response = await axios.post(`${API_URL}/api/chat`, { 
      query, 
      showSources 
    });
    
    return response.data;
  } catch (error) {
    console.error('Error sending query:', error);
    throw error;
  }
};