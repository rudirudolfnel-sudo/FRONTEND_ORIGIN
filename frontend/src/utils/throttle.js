// Throttle utility for WebSocket high-frequency events

/**
 * Create a throttled function that only invokes func at most once per every wait milliseconds
 * @param {Function} func - The function to throttle
 * @param {number} wait - The number of milliseconds to throttle invocations to
 * @param {Object} options - Options
 * @param {boolean} options.leading - Invoke on the leading edge of the timeout
 * @param {boolean} options.trailing - Invoke on the trailing edge of the timeout
 * @returns {Function} - The throttled function
 */
export function throttle(func, wait = 300, options = {}) {
  const { leading = true, trailing = true } = options;
  let timeoutId;
  let lastArgs;
  let lastThis;
  let lastCallTime = 0;
  let lastInvokeTime = 0;
  let result;

  function invokeFunc(time) {
    const args = lastArgs;
    const thisArg = lastThis;
    lastArgs = lastThis = null;
    lastInvokeTime = time;
    result = func.apply(thisArg, args);
    return result;
  }

  function leadingEdge(time) {
    lastInvokeTime = time;
    timeoutId = setTimeout(timerExpired, wait);
    return leading ? invokeFunc(time) : result;
  }

  function remainingWait(time) {
    const timeSinceLastCall = time - lastCallTime;
    const timeSinceLastInvoke = time - lastInvokeTime;
    const timeWaiting = wait - timeSinceLastCall;
    return timeSinceLastInvoke > wait ? Math.min(timeSinceLastCall, timeWaiting) : timeWaiting;
  }

  function shouldInvoke(time) {
    const timeSinceLastCall = time - lastCallTime;
    const timeSinceLastInvoke = time - lastInvokeTime;
    return lastCallTime === 0 || timeSinceLastCall >= wait || timeSinceLastInvoke < 0;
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
    if (trailing && lastArgs) {
      return invokeFunc(time);
    }
    lastArgs = lastThis = null;
    return result;
  }

  function throttled(...args) {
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

  throttled.cancel = function() {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
    lastArgs = lastThis = null;
    timeoutId = null;
    lastCallTime = 0;
    lastInvokeTime = 0;
  };

  throttled.flush = function() {
    return timeoutId === null ? result : trailingEdge(Date.now());
  };

  throttled.pending = function() {
    return timeoutId !== null;
  };

  return throttled;
}

/**
 * Create a throttled version of a WebSocket event handler
 * @param {Function} handler - The event handler to throttle
 * @param {number} interval - The throttle interval in milliseconds
 * @param {string} eventName - The event name for logging
 * @returns {Function} - The throttled handler
 */
export function createThrottledWebSocketHandler(handler, interval = 300, eventName = 'event') {
  const throttledHandler = throttle(handler, interval);
  
  return function(...args) {
    console.log(`[WS] Throttled ${eventName} (pending: ${throttledHandler.pending()})`);
    return throttledHandler(...args);
  };
}

/**
 * Create a throttled state updater for React components
 * @param {Function} setState - The setState function
 * @param {number} interval - The throttle interval in milliseconds
 * @returns {Function} - The throttled state updater
 */
export function createThrottledStateUpdater(setState, interval = 300) {
  const throttledUpdater = throttle((newState) => {
    setState(newState);
  }, interval);
  
  return throttledUpdater;
}

/**
 * Create a rate limiter that allows at most maxCalls calls per period milliseconds
 * @param {Function} func - The function to rate limit
 * @param {number} maxCalls - Maximum number of calls allowed
 * @param {number} period - Time period in milliseconds
 * @returns {Function} - The rate-limited function
 */
export function rateLimit(func, maxCalls = 10, period = 1000) {
  let calls = [];
  
  return function(...args) {
    const now = Date.now();
    
    // Remove calls outside the current period
    calls = calls.filter(callTime => now - callTime < period);
    
    if (calls.length >= maxCalls) {
      console.warn(`[RATE LIMIT] Function called ${calls.length} times in ${period}ms, throttling`);
      return;
    }
    
    calls.push(now);
    return func.apply(this, args);
  };
}
