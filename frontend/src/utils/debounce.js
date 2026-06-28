// Debounce utility for WebSocket rapid updates

/**
 * Create a debounced function that delays invoking func until after wait milliseconds
 * have elapsed since the last time the debounced function was invoked
 * @param {Function} func - The function to debounce
 * @param {number} wait - The number of milliseconds to delay
 * @param {Object} options - Options
 * @param {boolean} options.leading - Invoke on the leading edge of the timeout
 * @param {boolean} options.trailing - Invoke on the trailing edge of the timeout
 * @returns {Function} - The debounced function
 */
export function debounce(func, wait = 300, options = {}) {
  const { leading = false, trailing = true } = options;
  let timeoutId;
  let lastArgs;
  let lastThis;
  let lastCallTime = 0;
  let result;

  function invokeFunc() {
    const args = lastArgs;
    const thisArg = lastThis;
    lastArgs = lastThis = null;
    result = func.apply(thisArg, args);
    return result;
  }

  function shouldInvoke(time) {
    const timeSinceLastCall = time - lastCallTime;
    return timeSinceLastCall >= wait;
  }

  function remainingWait(time) {
    const timeSinceLastCall = time - lastCallTime;
    return Math.max(wait - timeSinceLastCall, 0);
  }

  function timerExpired() {
    const time = Date.now();
    if (shouldInvoke(time)) {
      return trailingEdge(time);
    }
    timeoutId = setTimeout(timerExpired, remainingWait(time));
  }

  function trailingEdge(time) {
    timeoutId = null;
    if (trailing) {
      return invokeFunc();
    }
    lastArgs = lastThis = null;
    return result;
  }

  function leadingEdge(time) {
    lastCallTime = time;
    timeoutId = setTimeout(timerExpired, wait);
    return leading ? invokeFunc() : result;
  }

  function debounced(...args) {
    const time = Date.now();
    const isInvoking = shouldInvoke(time);

    lastArgs = args;
    lastThis = this;
    lastCallTime = time;

    if (isInvoking) {
      if (timeoutId === null) {
        return leadingEdge(lastCallTime);
      }
      if (trailing) {
        timeoutId = setTimeout(timerExpired, wait);
        return result;
      }
    }
    if (timeoutId === null) {
      timeoutId = setTimeout(timerExpired, wait);
    }
    return result;
  }

  debounced.cancel = function() {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
    lastArgs = lastThis = null;
    timeoutId = null;
    lastCallTime = 0;
  };

  debounced.flush = function() {
    return timeoutId === null ? result : trailingEdge(Date.now());
  };

  debounced.pending = function() {
    return timeoutId !== null;
  };

  return debounced;
}

/**
 * Create a debounced version of a WebSocket event handler
 * @param {Function} handler - The event handler to debounce
 * @param {number} delay - The debounce delay in milliseconds
 * @param {string} eventName - The event name for logging
 * @returns {Function} - The debounced handler
 */
export function createDebouncedWebSocketHandler(handler, delay = 300, eventName = 'event') {
  const debouncedHandler = debounce(handler, delay);
  
  return function(...args) {
    console.log(`[WS] Debounced ${eventName} (queue size: ${debouncedHandler.pending() ? 1 : 0})`);
    return debouncedHandler(...args);
  };
}

/**
 * Create a debounced state updater for React components
 * @param {Function} setState - The setState function
 * @param {number} delay - The debounce delay in milliseconds
 * @returns {Function} - The debounced state updater
 */
export function createDebouncedStateUpdater(setState, delay = 300) {
  const debouncedUpdater = debounce((newState) => {
    setState(newState);
  }, delay);
  
  return debouncedUpdater;
}
