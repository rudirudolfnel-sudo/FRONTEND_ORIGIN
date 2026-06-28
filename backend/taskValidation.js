// Task validation utility for AgentPanel and other task execution systems

/**
 * Task validation rules
 */
const validationRules = {
  // Git operations
  git: {
    stage: {
      required: ['files'],
      optional: ['workspacePath'],
      validate: (data) => {
        if (!Array.isArray(data.files) && typeof data.files !== 'string') {
          return { valid: false, error: 'files must be an array or string' };
        }
        return { valid: true };
      },
    },
    unstage: {
      required: ['files'],
      optional: ['workspacePath'],
      validate: (data) => {
        if (!Array.isArray(data.files) && typeof data.files !== 'string') {
          return { valid: false, error: 'files must be an array or string' };
        }
        return { valid: true };
      },
    },
    commit: {
      required: ['message'],
      optional: ['workspacePath'],
      validate: (data) => {
        if (!data.message || typeof data.message !== 'string' || !data.message.trim()) {
          return { valid: false, error: 'Commit message is required and must be non-empty' };
        }
        if (data.message.length > 2000) {
          return { valid: false, error: 'Commit message is too long (max 2000 characters)' };
        }
        return { valid: true };
      },
    },
    blame: {
      required: ['filePath'],
      optional: ['workspacePath'],
      validate: (data) => {
        if (!data.filePath || typeof data.filePath !== 'string') {
          return { valid: false, error: 'filePath is required' };
        }
        return { valid: true };
      },
    },
  },
  
  // File operations
  file: {
    read: {
      required: ['filePath'],
      optional: ['workspacePath'],
      validate: (data) => {
        if (!data.filePath || typeof data.filePath !== 'string') {
          return { valid: false, error: 'filePath is required' };
        }
        return { valid: true };
      },
    },
    write: {
      required: ['filePath', 'content'],
      optional: ['workspacePath'],
      validate: (data) => {
        if (!data.filePath || typeof data.filePath !== 'string') {
          return { valid: false, error: 'filePath is required' };
        }
        if (data.content === undefined || data.content === null) {
          return { valid: false, error: 'content is required' };
        }
        return { valid: true };
      },
    },
    delete: {
      required: ['filePath'],
      optional: ['workspacePath'],
      validate: (data) => {
        if (!data.filePath || typeof data.filePath !== 'string') {
          return { valid: false, error: 'filePath is required' };
        }
        return { valid: true };
      },
    },
  },
  
  // AI/LLM operations
  ai: {
    chat: {
      required: ['messages'],
      optional: ['model', 'temperature', 'maxTokens'],
      validate: (data) => {
        if (!Array.isArray(data.messages) || data.messages.length === 0) {
          return { valid: false, error: 'messages must be a non-empty array' };
        }
        for (const msg of data.messages) {
          if (!msg.role || !msg.content) {
            return { valid: false, error: 'Each message must have role and content' };
          }
          if (!['system', 'user', 'assistant'].includes(msg.role)) {
            return { valid: false, error: 'Invalid message role' };
          }
        }
        if (data.temperature !== undefined) {
          if (typeof data.temperature !== 'number' || data.temperature < 0 || data.temperature > 2) {
            return { valid: false, error: 'temperature must be between 0 and 2' };
          }
        }
        if (data.maxTokens !== undefined) {
          if (typeof data.maxTokens !== 'number' || data.maxTokens < 1) {
            return { valid: false, error: 'maxTokens must be a positive number' };
          }
        }
        return { valid: true };
      },
    },
  },
  
  // Memory server operations
  memory: {
    createSkill: {
      required: ['name'],
      optional: ['description', 'category', 'tags', 'source', 'metadata', 'chunks'],
      validate: (data) => {
        if (!data.name || typeof data.name !== 'string' || !data.name.trim()) {
          return { valid: false, error: 'name is required and must be non-empty' };
        }
        if (data.name.length > 100) {
          return { valid: false, error: 'name is too long (max 100 characters)' };
        }
        if (data.description && data.description.length > 500) {
          return { valid: false, error: 'description is too long (max 500 characters)' };
        }
        return { valid: true };
      },
    },
    createSession: {
      required: ['workspacePath'],
      optional: ['userId'],
      validate: (data) => {
        if (!data.workspacePath || typeof data.workspacePath !== 'string') {
          return { valid: false, error: 'workspacePath is required' };
        }
        return { valid: true };
      },
    },
  },
};

/**
 * Validate a task against its rules
 * @param {string} category - The task category
 * @param {string} action - The task action
 * @param {Object} data - The task data
 * @returns {Object} - Validation result with valid flag and error message
 */
function validateTask(category, action, data) {
  if (!category || !action) {
    return { valid: false, error: 'Category and action are required' };
  }

  const rules = validationRules[category]?.[action];
  
  if (!rules) {
    // No validation rules defined, allow by default
    return { valid: true };
  }

  // Check required fields
  for (const field of rules.required) {
    if (data[field] === undefined || data[field] === null) {
      return { 
        valid: false, 
        error: `Required field '${field}' is missing` 
      };
    }
  }

  // Run custom validation
  if (rules.validate) {
    return rules.validate(data);
  }

  return { valid: true };
}

/**
 * Validate multiple tasks
 * @param {Array} tasks - Array of tasks to validate
 * @returns {Object} - Validation result with valid flag and errors
 */
function validateTasks(tasks) {
  if (!Array.isArray(tasks)) {
    return { valid: false, error: 'Tasks must be an array' };
  }

  const errors = [];
  
  for (let i = 0; i < tasks.length; i++) {
    const task = tasks[i];
    const result = validateTask(task.category, task.action, task.data);
    
    if (!result.valid) {
      errors.push({
        index: i,
        task: `${task.category}:${task.action}`,
        error: result.error,
      });
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return { valid: true };
}

/**
 * Create a validation error message
 * @param {Object} validationResult - The validation result
 * @returns {string} - A user-friendly error message
 */
function formatValidationError(validationResult) {
  if (validationResult.valid) {
    return '';
  }

  if (validationResult.errors) {
    return `Task validation failed:\n${validationResult.errors.map(e => 
      `- Task ${e.index + 1} (${e.task}): ${e.error}`
    ).join('\n')}`;
  }

  return `Task validation failed: ${validationResult.error}`;
}

/**
 * Middleware to validate tasks before execution
 * @param {Object} req - Express request
 * @param {Object} res - Express response
 * @param {Function} next - Express next function
 */
function taskValidationMiddleware(req, res, next) {
  try {
    const { tasks, category, action, data } = req.body;
    
    let validationResult;
    
    if (tasks) {
      // Validate multiple tasks
      validationResult = validateTasks(tasks);
    } else if (category && action) {
      // Validate single task
      validationResult = validateTask(category, action, data || {});
    } else {
      // No task data to validate
      return next();
    }

    if (!validationResult.valid) {
      console.log('[VALIDATION] Task validation failed:', validationResult);
      return res.status(400).json({ 
        error: 'Task validation failed',
        details: validationResult,
        message: formatValidationError(validationResult),
      });
    }

    console.log('[VALIDATION] Task validation passed');
    next();
  } catch (error) {
    console.error('[VALIDATION] Error during validation:', error);
    res.status(500).json({ error: 'Validation error', message: error.message });
  }
}

/**
 * Sanitize task data to remove potentially dangerous fields
 * @param {Object} data - The task data
 * @param {Array} allowedFields - Allowed field names
 * @returns {Object} - Sanitized data
 */
function sanitizeTaskData(data, allowedFields) {
  const sanitized = {};
  
  for (const field of allowedFields) {
    if (data[field] !== undefined) {
      sanitized[field] = data[field];
    }
  }

  return sanitized;
}

/**
 * Get allowed fields for a task
 * @param {string} category - The task category
 * @param {string} action - The task action
 * @returns {Array} - Array of allowed field names
 */
function getAllowedFields(category, action) {
  const rules = validationRules[category]?.[action];
  
  if (!rules) {
    return [];
  }

  return [...rules.required, ...rules.optional];
}

module.exports = {
  validationRules,
  validateTask,
  validateTasks,
  formatValidationError,
  taskValidationMiddleware,
  sanitizeTaskData,
  getAllowedFields,
};
