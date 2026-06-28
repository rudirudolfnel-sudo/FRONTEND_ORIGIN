// Model Router
// Abstracts multiple model providers (OpenAI, Anthropic, Hugging Face, Nvidia, etc.)
// Handles provider-specific request/response formats and fallback logic

class ModelRouter {
  constructor() {
    this.providers = {
      openai: new OpenAIProvider(),
      anthropic: new AnthropicProvider(),
      gemini: new GeminiProvider(),
      nvidia: new NvidiaProvider(),
      huggingface: new HuggingFaceProvider(),
      groq: new GroqProvider(),
      local: new LocalProvider(),
    };
    this.fallbackChain = ['openai', 'anthropic', 'huggingface', 'nvidia'];
  }

  detectProvider(model) {
    const settings = this.getSettings();
    
    // Check if model is in provider-specific lists
    if (settings.nvidia?.models?.includes(model) || 
        model.includes('nvidia') || 
        model.startsWith('meta/') ||
        model.startsWith('mistralai/')) {
      return 'nvidia';
    }
    
    if (settings.huggingface?.models?.includes(model) || model.includes('/')) {
      return 'huggingface';
    }
    
    // Check model name patterns
    if (model.startsWith('gpt-') || model.startsWith('o1')) return 'openai';
    if (model.startsWith('claude')) return 'anthropic';
    if (model.startsWith('gemini')) return 'gemini';
    if (model.startsWith('llama') || model.startsWith('mistral')) return 'local';
    
    // Default to groq
    return 'groq';
  }

  getSettings() {
    try {
      return JSON.parse(localStorage.getItem('devante-settings') || '{}');
    } catch {
      return {};
    }
  }

  getApiKey(provider) {
    const settings = this.getSettings();
    
    switch (provider) {
      case 'nvidia': return settings.nvidia?.apiKey || '';
      case 'huggingface': return settings.huggingface?.token || '';
      default: return settings.apiKeys?.[provider] || '';
    }
  }

  async chat(model, messages, options = {}) {
    const provider = this.detectProvider(model);
    const providerInstance = this.providers[provider];
    
    if (!providerInstance) {
      throw new Error(`Provider not found: ${provider}`);
    }

    const apiKey = this.getApiKey(provider);
    if (!apiKey && provider !== 'local') {
      throw new Error(`No API key configured for ${provider}`);
    }

    try {
      return await providerInstance.chat(model, messages, apiKey, options);
    } catch (error) {
      console.error(`${provider} provider failed:`, error);
      
      // Try fallback if enabled
      if (options.enableFallback !== false) {
        return this.tryFallback(model, messages, options, provider);
      }
      
      throw error;
    }
  }

  async tryFallback(model, messages, options, failedProvider) {
    const fallbackIndex = this.fallbackChain.indexOf(failedProvider);
    
    if (fallbackIndex === -1) {
      throw new Error(`Provider ${failedProvider} not in fallback chain`);
    }

    for (let i = fallbackIndex + 1; i < this.fallbackChain.length; i++) {
      const fallbackProvider = this.fallbackChain[i];
      const providerInstance = this.providers[fallbackProvider];
      
      if (!providerInstance) continue;

      const apiKey = this.getApiKey(fallbackProvider);
      if (!apiKey && fallbackProvider !== 'local') continue;

      console.log(`Trying fallback provider: ${fallbackProvider}`);
      
      try {
        // Use a compatible model for the fallback provider
        const fallbackModel = providerInstance.getCompatibleModel(model);
        return await providerInstance.chat(fallbackModel, messages, apiKey, options);
      } catch (error) {
        console.error(`Fallback provider ${fallbackProvider} also failed:`, error);
        continue;
      }
    }

    throw new Error('All providers failed');
  }

  async stream(model, messages, options = {}) {
    const provider = this.detectProvider(model);
    const providerInstance = this.providers[provider];
    
    if (!providerInstance || !providerInstance.stream) {
      throw new Error(`Streaming not supported by provider: ${provider}`);
    }

    const apiKey = this.getApiKey(provider);
    if (!apiKey && provider !== 'local') {
      throw new Error(`No API key configured for ${provider}`);
    }

    return providerInstance.stream(model, messages, apiKey, options);
  }

  getAvailableModels() {
    const settings = this.getSettings();
    const models = [];

    // Standard models
    models.push(
      { value: 'gpt-4', label: 'GPT-4', provider: 'openai' },
      { value: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo', provider: 'openai' },
      { value: 'claude-3', label: 'Claude 3.5 Sonnet', provider: 'anthropic' },
      { value: 'gemini-pro', label: 'Gemini Pro', provider: 'gemini' },
    );

    // Nvidia models
    if (settings.nvidia?.models) {
      settings.nvidia.models.forEach(model => {
        models.push({ value: model, label: `[Nvidia] ${model}`, provider: 'nvidia' });
      });
    }

    // Hugging Face models
    if (settings.huggingface?.models) {
      settings.huggingface.models.forEach(model => {
        const modelId = model.modelId || model.id || model;
        models.push({ value: modelId, label: `[HF] ${modelId}`, provider: 'huggingface' });
      });
    }

    // Local models
    if (settings.local?.models) {
      settings.local.models.forEach(model => {
        models.push({ value: model, label: `[Local] ${model}`, provider: 'local' });
      });
    }

    return models;
  }

  getProviderCapabilities(provider) {
    const providerInstance = this.providers[provider];
    return providerInstance ? providerInstance.capabilities : {};
  }
}

// ─── Provider Implementations ─────────────────────────────────────────────────

class BaseProvider {
  constructor() {
    this.capabilities = {
      streaming: false,
      embedding: false,
      vision: false,
      functionCalling: false,
    };
  }

  getCompatibleModel(model) {
    // Return a default compatible model for this provider
    return this.defaultModel;
  }
}

class OpenAIProvider extends BaseProvider {
  constructor() {
    super();
    this.capabilities = {
      streaming: true,
      embedding: true,
      vision: true,
      functionCalling: true,
    };
    this.defaultModel = 'gpt-3.5-turbo';
    this.baseUrl = 'https://api.openai.com/v1';
  }

  async chat(model, messages, apiKey, options = {}) {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: options.maxTokens || 4096,
        temperature: options.temperature || 0.7,
        stream: false,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || `OpenAI error ${response.status}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  }

  async stream(model, messages, apiKey, options = {}) {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: options.maxTokens || 4096,
        temperature: options.temperature || 0.7,
        stream: true,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || `OpenAI error ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    return {
      async *[Symbol.asyncIterator]() {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              if (data === '[DONE]') return;

              try {
                const parsed = JSON.parse(data);
                const content = parsed.choices[0]?.delta?.content;
                if (content) yield content;
              } catch (e) {
                // Skip invalid JSON
              }
            }
          }
        }
      },
    };
  }
}

class AnthropicProvider extends BaseProvider {
  constructor() {
    super();
    this.capabilities = {
      streaming: true,
      embedding: false,
      vision: true,
      functionCalling: true,
    };
    this.defaultModel = 'claude-3-haiku-20240307';
    this.baseUrl = 'https://api.anthropic.com/v1';
  }

  async chat(model, messages, apiKey, options = {}) {
    const response = await fetch(`${this.baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: model || this.defaultModel,
        max_tokens: options.maxTokens || 4096,
        messages: messages.map(m => ({
          role: m.role === 'user' ? 'user' : 'assistant',
          content: m.content,
        })),
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || `Anthropic error ${response.status}`);
    }

    const data = await response.json();
    return data.content[0].text;
  }
}

class HuggingFaceProvider extends BaseProvider {
  constructor() {
    super();
    this.capabilities = {
      streaming: false,
      embedding: true,
      vision: true,
      functionCalling: false,
    };
    this.defaultModel = 'gpt2';
    this.baseUrl = 'https://api-inference.huggingface.co/models';
  }

  async chat(model, messages, apiKey, options = {}) {
    const response = await fetch(`${this.baseUrl}/${model}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        inputs: messages[messages.length - 1].content,
        parameters: {
          max_new_tokens: options.maxTokens || 4096,
          temperature: options.temperature || 0.7,
        },
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || `Hugging Face error ${response.status}`);
    }

    const data = await response.json();
    // HF returns different formats depending on model
    return Array.isArray(data) ? data[0]?.generated_text : data.generated_text || JSON.stringify(data);
  }
}

class NvidiaProvider extends BaseProvider {
  constructor() {
    super();
    this.capabilities = {
      streaming: false,
      embedding: false,
      vision: false,
      functionCalling: false,
    };
    this.defaultModel = 'meta/llama-3.1-8b-instruct';
    this.baseUrl = 'https://integrate.api.nvidia.com/v1';
  }

  async chat(model, messages, apiKey, options = {}) {
    const settings = this.getSettings();
    const baseUrl = settings.nvidia?.baseUrl || this.baseUrl;
    
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'Accept': 'application/json',
        'User-Agent': 'Devante-IDE/1.0',
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: options.maxTokens || 4096,
        stream: false,
        temperature: options.temperature || 0.7,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Nvidia error ${response.status}: ${error}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  }
}

class GeminiProvider extends BaseProvider {
  constructor() {
    super();
    this.capabilities = {
      streaming: true,
      embedding: false,
      vision: true,
      functionCalling: true,
    };
    this.defaultModel = 'gemini-pro';
    this.baseUrl = 'https://generativelanguage.googleapis.com/v1beta';
  }

  async chat(model, messages, apiKey, options = {}) {
    const response = await fetch(`${this.baseUrl}/${model}:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: messages.map(m => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.content }],
        })),
        generationConfig: {
          maxOutputTokens: options.maxTokens || 4096,
          temperature: options.temperature || 0.7,
        },
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || `Gemini error ${response.status}`);
    }

    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
  }
}

class GroqProvider extends BaseProvider {
  constructor() {
    super();
    this.capabilities = {
      streaming: true,
      embedding: false,
      vision: false,
      functionCalling: true,
    };
    this.defaultModel = 'llama3-8b-8192';
    this.baseUrl = 'https://api.groq.com/openai/v1';
  }

  async chat(model, messages, apiKey, options = {}) {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model || this.defaultModel,
        messages,
        max_tokens: options.maxTokens || 4096,
        temperature: options.temperature || 0.7,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || `Groq error ${response.status}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  }
}

class LocalProvider extends BaseProvider {
  constructor() {
    super();
    this.capabilities = {
      streaming: true,
      embedding: false,
      vision: false,
      functionCalling: false,
    };
    this.defaultModel = 'llama3';
    this.baseUrl = 'http://localhost:11434/api';
  }

  async chat(model, messages, apiKey, options = {}) {
    const response = await fetch(`${this.baseUrl}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: model || this.defaultModel,
        messages,
        stream: false,
        options: {
          num_predict: options.maxTokens || 4096,
          temperature: options.temperature || 0.7,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Local model error ${response.status}`);
    }

    const data = await response.json();
    return data.message.content;
  }
}

// Singleton instance
const modelRouter = new ModelRouter();

export default modelRouter;
