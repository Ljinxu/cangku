import { PrismaClient } from '@prisma/client';
import path from 'path';

// In Electron packaged app, use userData directory for the database.
// In development, use the default prisma directory.
function getDatabaseUrl(): string {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }
  // Default for development
  const dbPath = path.resolve(__dirname, '../../prisma/dev.db');
  return `file:${dbPath}`;
}

// Set DATABASE_URL before creating PrismaClient so Prisma picks it up
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = getDatabaseUrl();
}

const prisma = new PrismaClient();

export default prisma;
