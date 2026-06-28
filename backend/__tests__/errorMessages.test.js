const { getErrorMessage, createError, formatApiError, getSuggestedAction } = require('../errorMessages');

describe('Error Messages', () => {
  describe('getErrorMessage', () => {
    it('should return message for known error code', () => {
      const message = getErrorMessage('API_KEY_INVALID');
      expect(message).toBeDefined();
      expect(typeof message).toBe('string');
    });

    it('should return generic message for unknown error code', () => {
      const message = getErrorMessage('UNKNOWN_ERROR');
      expect(message).toBeDefined();
    });

    it('should return message with context', () => {
      const message = getErrorMessage('API_KEY_INVALID', { provider: 'openai' });
      expect(message).toBeDefined();
    });
  });

  describe('createError', () => {
    it('should create a coded error', () => {
      const error = createError('API_KEY_INVALID', 'Invalid API key');
      
      expect(error).toBeInstanceOf(Error);
      expect(error.code).toBe('API_KEY_INVALID');
      expect(error.message).toBe('Invalid API key');
    });

    it('should include suggested action', () => {
      const error = createError('API_KEY_INVALID', 'Invalid API key', 'Check your API key in settings');
      
      expect(error.suggestedAction).toBe('Check your API key in settings');
    });
  });

  describe('formatApiError', () => {
    it('should format API error response', () => {
      const error = {
        code: 'API_KEY_INVALID',
        message: 'Invalid API key',
      };
      
      const formatted = formatApiError(error);
      expect(formatted).toHaveProperty('code');
      expect(formatted).toHaveProperty('message');
      expect(formatted).toHaveProperty('suggestedAction');
    });

    it('should handle plain error objects', () => {
      const error = new Error('Something went wrong');
      const formatted = formatApiError(error);
      
      expect(formatted).toHaveProperty('message');
    });
  });

  describe('getSuggestedAction', () => {
    it('should return suggested action for error code', () => {
      const action = getSuggestedAction('API_KEY_INVALID');
      expect(action).toBeDefined();
      expect(typeof action).toBe('string');
    });

    it('should return null for unknown error code', () => {
      const action = getSuggestedAction('UNKNOWN_ERROR_CODE');
      expect(action).toBeNull();
    });
  });
});
