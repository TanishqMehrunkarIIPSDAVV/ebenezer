import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1),
  MONGODB_DB_NAME: z.string().min(1).default('ebenezer_reporting'),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_EXPIRY: z.string().default('15m'),
  JWT_REFRESH_EXPIRY: z.string().default('7d'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  SCHOOL_TIMEZONE: z.string().default('Asia/Kolkata'),
  DNS_SERVERS: z.string().default('1.1.1.1,8.8.8.8'),
  MAX_FILE_SIZE_MB: z.coerce.number().positive().default(10),
  CSRF_COOKIE_NAME: z.string().default('edrs_csrf'),
  CSRF_HEADER_NAME: z.string().default('x-edrs-csrf'),
  SMTP_ENABLED: z.enum(['true', 'false']).default('false'),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  SMTP_FROM: z.string().optional().default(''),
  INITIAL_DIRECTOR_ID: z.string().optional().default(''),
  INITIAL_DIRECTOR_EMAIL: z.string().optional().default(''),
  INITIAL_DIRECTOR_PASSWORD: z.string().optional().default(''),
  INITIAL_PRINCIPAL_ID: z.string().optional().default(''),
  INITIAL_PRINCIPAL_EMAIL: z.string().optional().default(''),
  INITIAL_PRINCIPAL_PASSWORD: z.string().optional().default('')
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const fields = parsed.error.issues.map((issue) => issue.path.join('.') + ': ' + issue.message);
  throw new Error(`Invalid environment configuration:\n${fields.join('\n')}`);
}

export const env = parsed.data;
