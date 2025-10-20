export type LoggerConfig = {
  logDir?: string;
  verbose?: boolean;
};

export interface ILogger {
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string | Error, meta?: Record<string, unknown>): void;
  debug?(message: string, meta?: Record<string, unknown>): void;
  fatal?(message: string | Error, meta?: Record<string, unknown>): void;
  child?(bindings: Record<string, unknown>): ILogger;
}
