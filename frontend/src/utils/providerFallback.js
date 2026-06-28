// Provider fallback utility for AI API calls

/**
 * Try multiple providers in sequence until one succeeds
 * @param {Array} providers - Array of provider functions to try
 * @param {Object} options - Options for fallback behavior
 * @param {Function} options.onFallback - Callback called when falling back to next provider
 * @param {Function} options.shouldFallback - Function to determine if error warrants fallback
 * @returns {Promise} - Promise that resolves with the first successful result
 */
export async function withProviderFallback(providers, options = {}) {
  const {
    onFallback = null,
    shouldFallback = () => true,
  } = options;

  const errors = [];

  for (let i = 0; i < providers.length; i++) {
    const provider = providers[i];
    
    try {
      const result = await provider();
      return result;
    } catch (error) {
      errors.push({ provider: provider.name || `Provider ${i + 1}`, error });
      
      // Check if we should try the next provider
      if (!shouldFallback(error)) {
        throw error;
      }

      // If this was the last provider, throw the last error
      if (i === providers.length - 1) {
        throw new Error(`All providers failed. Last error: ${error.message}`);
      }

      // Call fallback callback
      if (onFallback) {
        onFallback(i + 1, providers.length, error);
      }
    }
  }

  throw new Error('No providers available');
}

/**
 * Create a provider function with retry and fallback support
 * @param {Function} apiCall - The API call function
 * @param {string} providerName - Name of the provider
 * @returns {Function} - Provider function that can be used in fallback chain
 */
export function createProvider(apiCall, providerName) {
  const provider = async (...args) => {
    return apiCall(...args);
  };
  provider.name = providerName;
  return provider;
}

/**
 * Default AI provider fallback order
 * Can be customized based on user preferences or availability
 */
export const DEFAULT_PROVIDER_ORDER = [
  'openai',
  'anthropic',
  'google',
  'groq',
];

/**
 * Get provider-specific API call function
 * @param {string} provider - Provider name
 * @param {Object} config - Configuration object with API keys and settings
 * @returns {Function} - API call function for the provider
 */
export function getProviderAPI(provider, config) {
  const providers = {
    openai: async (messages, options = {}) => {
      const response = await fetch('http://localhost:3001/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages,
          model: options.model || 'gpt-4',
          provider: 'openai',
          ...options,
        }),
      });
      if (!response.ok) throw new Error(`OpenAI API failed: ${response.statusText}`);
      return response.json();
    },
    
    anthropic: async (messages, options = {}) => {
      const response = await fetch('http://localhost:3001/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages,
          model: options.model || 'claude-3-5-sonnet-20241022',
          provider: 'anthropic',
          ...options,
        }),
      });
      if (!response.ok) throw new Error(`Anthropic API failed: ${response.statusText}`);
      return response.json();
    },
    
    google: async (messages, options = {}) => {
      const response = await fetch('http://localhost:3001/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages,
          model: options.model || 'gemini-pro',
          provider: 'google',
          ...options,
        }),
      });
      if (!response.ok) throw new Error(`Google API failed: ${response.statusText}`);
      return response.json();
    },
    
    groq: async (messages, options = {}) => {
      const response = await fetch('http://localhost:3001/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages,
          model: options.model || 'llama-3.3-70b-versatile',
          provider: 'groq',
          ...options,
        }),
      });
      if (!response.ok) throw new Error(`Groq API failed: ${response.statusText}`);
      return response.json();
    },
  };

  return providers[provider] || null;
}

/**
 * Execute AI chat call with provider fallback
 * @param {Array} messages - Chat messages
 * @param {Object} options - Options including preferred provider and model
 * @param {Array} options.providerOrder - Custom provider order (optional)
 * @returns {Promise} - Promise that resolves with the chat response
 */
export async function chatWithFallback(messages, options = {}) {
  const {
    preferredProvider = null,
    providerOrder = DEFAULT_PROVIDER_ORDER,
    model = null,
    onFallback = null,
  } = options;

  // If a preferred provider is specified, try it first
  let orderedProviders = [...providerOrder];
  if (preferredProvider && orderedProviders.includes(preferredProvider)) {
    orderedProviders = [
      preferredProvider,
      ...orderedProviders.filter(p => p !== preferredProvider),
    ];
  }

  // Create provider functions
  const providerFunctions = orderedProviders
    .map(provider => {
      const apiFn = getProviderAPI(provider);
      if (!apiFn) return null;
      return createProvider(
        () => apiFn(messages, { model, ...options }),
        provider
      );
    })
    .filter(Boolean);

  if (providerFunctions.length === 0) {
    throw new Error('No valid providers available');
  }

  return withProviderFallback(providerFunctions, {
    onFallback: (attempt, total, error) => {
      console.warn(`Provider ${attempt}/${total} failed, trying next...`, error.message);
      if (onFallback) onFallback(attempt, total, error);
    },
  });
}
