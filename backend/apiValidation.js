// Async validation utility for API keys

/**
 * Validate an API key by making a test request to the provider
 * @param {string} provider - The API provider (e.g., 'openai', 'anthropic', 'nvidia')
 * @param {string} apiKey - The API key to validate
 * @returns {Promise<Object>} - Validation result with valid flag and message
 */
async function validateApiKey(provider, apiKey) {
  if (!apiKey || typeof apiKey !== 'string' || !apiKey.trim()) {
    return { valid: false, message: 'API key is required' };
  }

  const validators = {
    openai: validateOpenAIKey,
    anthropic: validateAnthropicKey,
    nvidia: validateNvidiaKey,
    huggingface: validateHuggingFaceKey,
    github: validateGitHubKey,
  };

  const validator = validators[provider.toLowerCase()];
  
  if (!validator) {
    return { valid: true, message: 'No validator available for this provider' };
  }

  try {
    const result = await validator(apiKey);
    return result;
  } catch (error) {
    console.error(`[API VALIDATION] Error validating ${provider} key:`, error);
    return { valid: false, message: `Validation failed: ${error.message}` };
  }
}

/**
 * Validate OpenAI API key
 * @param {string} apiKey - The API key
 * @returns {Promise<Object>} - Validation result
 */
async function validateOpenAIKey(apiKey) {
  try {
    const response = await fetch('https://api.openai.com/v1/models', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    });

    if (response.status === 401) {
      return { valid: false, message: 'Invalid API key' };
    }

    if (response.status === 429) {
      return { valid: true, message: 'API key is valid but rate limited' };
    }

    if (response.ok) {
      return { valid: true, message: 'API key is valid' };
    }

    return { valid: false, message: `Validation failed with status ${response.status}` };
  } catch (error) {
    if (error.message.includes('fetch')) {
      return { valid: false, message: 'Network error during validation' };
    }
    throw error;
  }
}

/**
 * Validate Anthropic API key
 * @param {string} apiKey - The API key
 * @returns {Promise<Object>} - Validation result
 */
async function validateAnthropicKey(apiKey) {
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-3-haiku-20240307',
        max_tokens: 1,
        messages: [{ role: 'user', content: 'test' }],
      }),
    });

    if (response.status === 401) {
      return { valid: false, message: 'Invalid API key' };
    }

    if (response.status === 429) {
      return { valid: true, message: 'API key is valid but rate limited' };
    }

    if (response.ok || response.status === 400) {
      // 400 might be due to minimal payload, but key is valid
      return { valid: true, message: 'API key is valid' };
    }

    return { valid: false, message: `Validation failed with status ${response.status}` };
  } catch (error) {
    if (error.message.includes('fetch')) {
      return { valid: false, message: 'Network error during validation' };
    }
    throw error;
  }
}

/**
 * Validate NVIDIA API key
 * @param {string} apiKey - The API key
 * @returns {Promise<Object>} - Validation result
 */
async function validateNvidiaKey(apiKey) {
  try {
    const response = await fetch('https://integrate.api.nvidia.com/v1/models', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    });

    if (response.status === 401) {
      return { valid: false, message: 'Invalid API key' };
    }

    if (response.status === 429) {
      return { valid: true, message: 'API key is valid but rate limited' };
    }

    if (response.ok) {
      return { valid: true, message: 'API key is valid' };
    }

    return { valid: false, message: `Validation failed with status ${response.status}` };
  } catch (error) {
    if (error.message.includes('fetch')) {
      return { valid: false, message: 'Network error during validation' };
    }
    throw error;
  }
}

/**
 * Validate Hugging Face API key
 * @param {string} apiKey - The API key
 * @returns {Promise<Object>} - Validation result
 */
async function validateHuggingFaceKey(apiKey) {
  try {
    const response = await fetch('https://huggingface.co/api/whoami', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    });

    if (response.status === 401) {
      return { valid: false, message: 'Invalid API key' };
    }

    if (response.ok) {
      const data = await response.json();
      return { valid: true, message: `API key is valid (user: ${data.name || 'unknown'})` };
    }

    return { valid: false, message: `Validation failed with status ${response.status}` };
  } catch (error) {
    if (error.message.includes('fetch')) {
      return { valid: false, message: 'Network error during validation' };
    }
    throw error;
  }
}

/**
 * Validate GitHub API key
 * @param {string} apiKey - The API key
 * @returns {Promise<Object>} - Validation result
 */
async function validateGitHubKey(apiKey) {
  try {
    const response = await fetch('https://api.github.com/user', {
      method: 'GET',
      headers: {
        'Authorization': `token ${apiKey}`,
      },
    });

    if (response.status === 401) {
      return { valid: false, message: 'Invalid API key' };
    }

    if (response.status === 403) {
      return { valid: false, message: 'API key has insufficient permissions' };
    }

    if (response.ok) {
      const data = await response.json();
      return { valid: true, message: `API key is valid (user: ${data.login || 'unknown'})` };
    }

    return { valid: false, message: `Validation failed with status ${response.status}` };
  } catch (error) {
    if (error.message.includes('fetch')) {
      return { valid: false, message: 'Network error during validation' };
    }
    throw error;
  }
}

/**
 * Validate multiple API keys in parallel
 * @param {Object} apiKeys - Object with provider as key and API key as value
 * @returns {Promise<Object>} - Validation results for each provider
 */
async function validateApiKeys(apiKeys) {
  const results = {};
  const promises = [];

  for (const [provider, key] of Object.entries(apiKeys)) {
    if (key) {
      promises.push(
        validateApiKey(provider, key).then(result => {
          results[provider] = result;
        })
      );
    } else {
      results[provider] = { valid: false, message: 'No API key provided' };
    }
  }

  await Promise.all(promises);
  return results;
}

/**
 * Debounced validation to avoid excessive API calls
 * @param {Function} validator - The validation function
 * @param {number} delay - Debounce delay in milliseconds
 * @returns {Function} - Debounced validation function
 */
function createDebouncedValidator(validator, delay = 1000) {
  let timeoutId;
  let pendingPromise = null;

  return function(...args) {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    if (pendingPromise) {
      return pendingPromise;
    }

    pendingPromise = new Promise((resolve) => {
      timeoutId = setTimeout(async () => {
        try {
          const result = await validator(...args);
          resolve(result);
        } catch (error) {
          resolve({ valid: false, message: error.message });
        } finally {
          pendingPromise = null;
        }
      }, delay);
    });

    return pendingPromise;
  };
}

/**
 * Create a debounced validator for a specific provider
 * @param {string} provider - The provider name
 * @param {number} delay - Debounce delay in milliseconds
 * @returns {Function} - Debounced validation function
 */
function createProviderValidator(provider, delay = 1000) {
  const validator = (apiKey) => validateApiKey(provider, apiKey);
  return createDebouncedValidator(validator, delay);
}

module.exports = {
  validateApiKey,
  validateApiKeys,
  validateOpenAIKey,
  validateAnthropicKey,
  validateNvidiaKey,
  validateHuggingFaceKey,
  validateGitHubKey,
  createDebouncedValidator,
  createProviderValidator,
};
