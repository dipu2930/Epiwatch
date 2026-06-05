const levels = ['debug', 'info', 'warn', 'error'] as const;
type Level = typeof levels[number];

const colors: Record<Level, string> = {
  debug: '\x1b[36m',
  info: '\x1b[32m',
  warn: '\x1b[33m',
  error: '\x1b[31m',
};
const reset = '\x1b[0m';

function log(level: Level, message: string, meta?: any) {
  const ts = new Date().toISOString();
  const color = colors[level];
  const metaStr = meta ? ' ' + JSON.stringify(meta) : '';
  console.log(`${color}[${level.toUpperCase()}]${reset} ${ts} — ${message}${metaStr}`);
}

export const logger = {
  debug: (msg: string, meta?: any) => log('debug', msg, meta),
  info: (msg: string, meta?: any) => log('info', msg, meta),
  warn: (msg: string, meta?: any) => log('warn', msg, meta),
  error: (msg: string, meta?: any) => log('error', msg, meta),
};
