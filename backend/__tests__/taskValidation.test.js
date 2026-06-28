const { validateTask, validateTasks, formatValidationError } = require('../taskValidation');

describe('Task Validation', () => {
  describe('validateTask', () => {
    it('should validate a valid git task', () => {
      const task = {
        type: 'git',
        operation: 'status',
        path: '/workspace',
      };
      
      const result = validateTask(task);
      expect(result.valid).toBe(true);
      expect(result.errors).toEqual([]);
    });

    it('should reject git task without operation', () => {
      const task = {
        type: 'git',
        path: '/workspace',
      };
      
      const result = validateTask(task);
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should validate a valid file task', () => {
      const task = {
        type: 'file',
        operation: 'read',
        path: '/workspace/file.js',
      };
      
      const result = validateTask(task);
      expect(result.valid).toBe(true);
    });

    it('should reject file task without path', () => {
      const task = {
        type: 'file',
        operation: 'read',
      };
      
      const result = validateTask(task);
      expect(result.valid).toBe(false);
    });

    it('should validate a valid AI task', () => {
      const task = {
        type: 'ai',
        operation: 'chat',
        model: 'gpt-4',
        messages: [{ role: 'user', content: 'Hello' }],
      };
      
      const result = validateTask(task);
      expect(result.valid).toBe(true);
    });

    it('should reject AI task without messages', () => {
      const task = {
        type: 'ai',
        operation: 'chat',
        model: 'gpt-4',
      };
      
      const result = validateTask(task);
      expect(result.valid).toBe(false);
    });
  });

  describe('validateTasks', () => {
    it('should validate multiple tasks', () => {
      const tasks = [
        { type: 'git', operation: 'status', path: '/workspace' },
        { type: 'file', operation: 'read', path: '/workspace/file.js' },
      ];
      
      const result = validateTasks(tasks);
      expect(result.valid).toBe(true);
      expect(result.errors).toEqual([]);
    });

    it('should return errors for invalid tasks', () => {
      const tasks = [
        { type: 'git', operation: 'status', path: '/workspace' },
        { type: 'file', operation: 'read' }, // Missing path
      ];
      
      const result = validateTasks(tasks);
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('formatValidationError', () => {
    it('should format validation error', () => {
      const error = {
        field: 'path',
        message: 'Path is required',
      };
      
      const formatted = formatValidationError(error);
      expect(formatted).toContain('path');
      expect(formatted).toContain('Path is required');
    });
  });
});
