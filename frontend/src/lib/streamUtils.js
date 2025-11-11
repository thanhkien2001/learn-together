/**
 * Utility functions for Stream Chat
 */

const STREAM_API_KEY = import.meta.env.VITE_STREAM_API_KEY;

/**
 * Check if Stream API key is configured
 * @returns {boolean} True if API key is configured, false otherwise
 */
export const isStreamApiKeyConfigured = () => {
  return STREAM_API_KEY && 
         STREAM_API_KEY !== 'your_stream_api_key_here' && 
         STREAM_API_KEY.trim() !== '';
};

/**
 * Get Stream API key with validation
 * @returns {string|null} API key if configured, null otherwise
 */
export const getStreamApiKey = () => {
  if (!isStreamApiKeyConfigured()) {
    console.warn('Stream API key is not configured. Please set VITE_STREAM_API_KEY in .env file');
    return null;
  }
  return STREAM_API_KEY;
};

/**
 * Validate Stream API key format
 * @param {string} apiKey - API key to validate
 * @returns {boolean} True if format is valid
 */
export const isValidStreamApiKeyFormat = (apiKey) => {
  if (!apiKey || apiKey === 'your_stream_api_key_here') {
    return false;
  }
  // Stream API keys are typically alphanumeric strings
  return /^[a-zA-Z0-9]+$/.test(apiKey.trim());
};

