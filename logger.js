/**
 * The shared winston logger: writes colourised output to the console and
 * structured JSON to logs/error.log and logs/combined.log.
 */

const winston = require('winston');

// Configure the logger
const logger = winston.createLogger({
  level: 'info', // Log levels: error, warn, info, http, verbose, debug, silly
  format: winston.format.combine(
    winston.format.timestamp({
      format: 'YYYY-MM-DD HH:mm:ss'
    }),
    winston.format.errors({ stack: true }),
    winston.format.splat(), // logger.info('User %s has %d orders', 'John', 5);
    winston.format.json() // Structured JSON format
  ),
  defaultMeta: { service: 'your-app-name' },
  transports: [ // where logs go
    // Console output (for development)
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(), //make logs colourful in console
        winston.format.simple() //Human-readable format
      )
    }),
    // File output (for production)
    new winston.transports.File({ 
      filename: 'logs/error.log', 
      level: 'error' 
    }),
    new winston.transports.File({ 
      filename: 'logs/combined.log' 
    })
  ]
});

module.exports = logger;