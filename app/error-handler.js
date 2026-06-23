(function() {
  "use strict";

  // ErrorHandler - Sistema centralizado de manejo de errores y logging
  function ErrorHandler() {
    this.errors = [];
    this.maxErrors = 100;
    this.logLevel = this.getLogLevel();
    this.isProduction = this.detectEnvironment();
  }

  ErrorHandler.prototype.initialize = function() {
    // Capturar errores no manejados
    window.addEventListener('error', (event) => {
      this.handleError({
        type: 'javascript_error',
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        stack: event.error?.stack,
        timestamp: new Date().toISOString()
      });
    });

    // Capturar promesas rechazadas no manejadas
    window.addEventListener('unhandledrejection', (event) => {
      this.handleError({
        type: 'unhandled_promise_rejection',
        message: event.reason?.message || String(event.reason),
        stack: event.reason?.stack,
        timestamp: new Date().toISOString()
      });
    });

    // Sobrescribir console.error para capturar logs
    const originalError = console.error;
    console.error = (...args) => {
      originalError.apply(console, args);
      
      this.handleError({
        type: 'console_error',
        message: args.map(arg => 
          typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
        ).join(' '),
        timestamp: new Date().toISOString()
      });
    };

    this.log('ErrorHandler inicializado', 'info');
  };

  ErrorHandler.prototype.handleError = function(error) {
    // Sanitizar error
    const sanitizedError = this.sanitizeError(error);
    
    // Agregar a la lista de errores
    this.errors.push(sanitizedError);
    
    // Mantener límite de errores
    if (this.errors.length > this.maxErrors) {
      this.errors = this.errors.slice(-this.maxErrors);
    }
    
    // Log según nivel
    this.logError(sanitizedError);
    
    // En producción, enviar a servicio de monitoreo
    if (this.isProduction) {
      this.sendToMonitoring(sanitizedError);
    }
    
    // Mostrar feedback al usuario si es crítico
    if (this.isCriticalError(sanitizedError)) {
      this.showUserFeedback(sanitizedError);
    }
  };

  ErrorHandler.prototype.sanitizeError = function(error) {
    // Eliminar información sensible
    const sanitized = { ...error };
    
    // Eliminar posibles URLs con tokens
    if (sanitized.filename) {
      sanitized.filename = sanitized.filename.replace(/[?&][^=]*=[^&]*/g, '?');
    }
    
    // Limitar longitud del stack trace
    if (sanitized.stack && sanitized.stack.length > 2000) {
      sanitized.stack = sanitized.stack.substring(0, 2000) + '...';
    }
    
    // Añadir información de contexto
    sanitized.userAgent = navigator.userAgent;
    sanitized.url = window.location.href;
    sanitized.timestamp = error.timestamp || new Date().toISOString();
    
    return sanitized;
  };

  ErrorHandler.prototype.logError = function(error) {
    const level = this.getErrorLevel(error);
    
    switch (level) {
      case 'critical':
        console.error('🔴 CRITICAL:', error.message, error);
        break;
      case 'error':
        console.error('🟠 ERROR:', error.message);
        break;
      case 'warning':
        console.warn('🟡 WARNING:', error.message);
        break;
      default:
        console.log('ℹ️ INFO:', error.message);
    }
  };

  ErrorHandler.prototype.getErrorLevel = function(error) {
    if (error.type === 'javascript_error' || error.type === 'unhandled_promise_rejection') {
      return 'critical';
    }
    if (error.type === 'state_mutation_error' || error.type === 'render_error') {
      return 'error';
    }
    if (error.type === 'console_error') {
      return 'warning';
    }
    return 'info';
  };

  ErrorHandler.prototype.isCriticalError = function(error) {
    const criticalTypes = [
      'javascript_error',
      'unhandled_promise_rejection',
      'state_corruption',
      'security_error'
    ];
    
    return criticalTypes.includes(error.type) || 
           error.message.includes('Cannot read property') ||
           error.message.includes('Cannot access property');
  };

  ErrorHandler.prototype.showUserFeedback = function(error) {
    // Crear notificación de error
    const notification = document.createElement('div');
    notification.className = 'error-notification';
    notification.innerHTML = `
      <div class="error-content">
        <h4>⚠️ Error detectado</h4>
        <p>${this.getUserFriendlyMessage(error)}</p>
        <button onclick="this.parentElement.parentElement.remove()">Cerrar</button>
      </div>
    `;
    
    // Estilos inline para la notificación
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #fee;
      border: 1px solid #fcc;
      border-radius: 8px;
      padding: 16px;
      max-width: 400px;
      z-index: 10000;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    `;
    
    document.body.appendChild(notification);
    
    // Auto-eliminar después de 10 segundos
    setTimeout(() => {
      if (notification.parentElement) {
        notification.remove();
      }
    }, 10000);
  };

  ErrorHandler.prototype.getUserFriendlyMessage = function(error) {
    const messages = {
      'javascript_error': 'Ha ocurrido un error inesperado en la aplicación.',
      'unhandled_promise_rejection': 'Una operación no se pudo completar correctamente.',
      'state_mutation_error': 'Error al actualizar el estado del juego.',
      'render_error': 'Error al mostrar la interfaz.',
      'network_error': 'Error de conexión. Verifica tu conexión a internet.',
      'file_error': 'Error al leer el archivo. Intenta nuevamente.',
      'security_error': 'Error de seguridad. Contacta al administrador.'
    };
    
    return messages[error.type] || 'Ha ocurrido un error inesperado.';
  };

  ErrorHandler.prototype.sendToMonitoring = function(error) {
    // En un entorno real, esto enviaría a un servicio como Sentry, LogRocket, etc.
    // Por ahora, solo lo guardamos en localStorage para análisis
    try {
      const monitoringData = localStorage.getItem('error-monitoring') || '[]';
      const errors = JSON.parse(monitoringData);
      errors.push(error);
      
      // Mantener solo últimos 500 errores
      if (errors.length > 500) {
        errors.splice(0, errors.length - 500);
      }
      
      localStorage.setItem('error-monitoring', JSON.stringify(errors));
    } catch (e) {
      // Evitar recursión infinita si falla localStorage
      console.warn('No se pudo guardar error en monitoring:', e);
    }
  };

  ErrorHandler.prototype.getLogLevel = function() {
    // Determinar nivel de log basado en entorno
    const urlParams = new URLSearchParams(window.location.search);
    const debugParam = urlParams.get('debug');
    
    if (debugParam === 'verbose') return 'verbose';
    if (debugParam === 'error') return 'error';
    if (this.detectEnvironment()) return 'error'; // Producción
    
    return 'info'; // Desarrollo por defecto
  };

  ErrorHandler.prototype.detectEnvironment = function() {
    return window.location.hostname !== 'localhost' && 
           window.location.hostname !== '127.0.0.1' &&
           !window.location.hostname.includes('.local');
  };

  ErrorHandler.prototype.log = function(message, level = 'info') {
    if (!this.shouldLog(level)) return;
    
    const timestamp = new Date().toISOString();
    const logEntry = {
      message,
      level,
      timestamp,
      url: window.location.href
    };
    
    console.log(`[${timestamp}] ${level.toUpperCase()}: ${message}`);
    
    // Guardar logs importantes en localStorage
    if (level === 'error' || level === 'critical') {
      try {
        const logs = JSON.parse(localStorage.getItem('app-logs') || '[]');
        logs.push(logEntry);
        
        // Mantener solo últimos 1000 logs
        if (logs.length > 1000) {
          logs.splice(0, logs.length - 1000);
        }
        
        localStorage.setItem('app-logs', JSON.stringify(logs));
      } catch (e) {
        // Ignorar errores de localStorage
      }
    }
  };

  ErrorHandler.prototype.shouldLog = function(level) {
    const levels = ['verbose', 'info', 'warning', 'error', 'critical'];
    const currentLevelIndex = levels.indexOf(this.logLevel);
    const messageLevelIndex = levels.indexOf(level);
    
    return messageLevelIndex >= currentLevelIndex;
  };

  ErrorHandler.prototype.wrapFunction = function(fn, context = 'unknown') {
    return (...args) => {
      try {
        return fn.apply(this, args);
      } catch (error) {
        this.handleError({
          type: 'function_error',
          message: `Error in ${context}: ${error.message}`,
          stack: error.stack,
          context,
          args: args.map(arg => 
            typeof arg === 'object' ? '[Object]' : String(arg)
          ),
          timestamp: new Date().toISOString()
        });
        
        // Relanzar error si es crítico
        if (this.isCriticalError({ type: 'function_error' })) {
          throw error;
        }
        
        return null;
      }
    };
  };

  ErrorHandler.prototype.wrapAsyncFunction = function(fn, context = 'unknown') {
    return async (...args) => {
      try {
        return await fn.apply(this, args);
      } catch (error) {
        this.handleError({
          type: 'async_function_error',
          message: `Async error in ${context}: ${error.message}`,
          stack: error.stack,
          context,
          args: args.map(arg => 
            typeof arg === 'object' ? '[Object]' : String(arg)
          ),
          timestamp: new Date().toISOString()
        });
        
        // Relanzar error si es crítico
        if (this.isCriticalError({ type: 'async_function_error' })) {
          throw error;
        }
        
        return null;
      }
    };
  };

  ErrorHandler.prototype.getErrors = function(type = null, limit = 50) {
    let errors = [...this.errors];
    
    if (type) {
      errors = errors.filter(error => error.type === type);
    }
    
    return errors.slice(-limit);
  };

  ErrorHandler.prototype.clearErrors = function() {
    this.errors = [];
    this.log('Error log cleared', 'info');
  };

  ErrorHandler.prototype.exportErrorReport = function() {
    const report = {
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href,
      errors: this.getErrors(null, 100),
      logs: this.getLogs(100),
      systemInfo: this.getSystemInfo()
    };
    
    const blob = new Blob([JSON.stringify(report, null, 2)], { 
      type: 'application/json' 
    });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `error-report-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    
    URL.revokeObjectURL(url);
  };

  ErrorHandler.prototype.getLogs = function(limit = 100) {
    try {
      const logs = JSON.parse(localStorage.getItem('app-logs') || '[]');
      return logs.slice(-limit);
    } catch (e) {
      return [];
    }
  };

  ErrorHandler.prototype.getSystemInfo = function() {
    return {
      userAgent: navigator.userAgent,
      language: navigator.language,
      platform: navigator.platform,
      cookieEnabled: navigator.cookieEnabled,
      onLine: navigator.onLine,
      screenResolution: `${screen.width}x${screen.height}`,
      viewportSize: `${window.innerWidth}x${window.innerHeight}`,
      memory: performance.memory ? {
        usedJSHeapSize: performance.memory.usedJSHeapSize,
        totalJSHeapSize: performance.memory.totalJSHeapSize,
        jsHeapSizeLimit: performance.memory.jsHeapSizeLimit
      } : null
    };
  };

  // Crear instancia global
  const errorHandler = new ErrorHandler();
  
  // Auto-inicialización
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => errorHandler.initialize());
  } else {
    errorHandler.initialize();
  }
  
  // Exponer API global
  window.MagicErrorHandler = errorHandler;
  
  // Exponer funciones de conveniencia
  window.safeExecute = (fn, context) => errorHandler.wrapFunction(fn, context);
  window.safeExecuteAsync = (fn, context) => errorHandler.wrapAsyncFunction(fn, context);
  
  // Añadir estilos CSS para notificaciones de error
  const errorStyles = `
    .error-notification {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      line-height: 1.4;
    }
    
    .error-content h4 {
      margin: 0 0 8px 0;
      color: #d32f2f;
    }
    
    .error-content p {
      margin: 0 0 12px 0;
      color: #666;
    }
    
    .error-content button {
      background: #d32f2f;
      color: white;
      border: none;
      padding: 6px 12px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 12px;
    }
    
    .error-content button:hover {
      background: #b71c1c;
    }
  `;
  
  const styleSheet = document.createElement('style');
  styleSheet.textContent = errorStyles;
  document.head.appendChild(styleSheet);

})();
