import { app, BrowserWindow, dialog } from 'electron';
import path from 'path';
import fs from 'fs';
import { execSync } from 'child_process';

let mainWindow: BrowserWindow | null = null;
let serverInstance: any = null;

const SERVER_PORT = 23456; // Use a non-common port to avoid conflicts

/**
 * Get the path to the user data directory for storing the SQLite database.
 */
function getUserDataPath(): string {
  return app.getPath('userData');
}

/**
 * Initialize the database: copy migration files and run prisma migrate if needed.
 */
function initDatabase(): void {
  const userDataDir = getUserDataPath();
  const dbPath = path.join(userDataDir, 'warehouse.db');

  // Set DATABASE_URL for Prisma
  process.env.DATABASE_URL = `file:${dbPath}`;

  // If database doesn't exist, we need to run migrations
  if (!fs.existsSync(dbPath)) {
    console.log('Database not found, running initial migration...');
    try {
      // Determine the prisma schema path
      const schemaPath = getResourcePath('prisma/schema.prisma');
      const migrationsPath = getResourcePath('prisma/migrations');

      // Create a temporary directory for prisma to work with
      const tempPrismaDir = path.join(userDataDir, 'prisma');
      if (!fs.existsSync(tempPrismaDir)) {
        fs.mkdirSync(tempPrismaDir, { recursive: true });
      }

      // Copy schema and migrations to temp dir
      fs.copyFileSync(schemaPath, path.join(tempPrismaDir, 'schema.prisma'));

      // Copy migrations directory
      const destMigrationsDir = path.join(tempPrismaDir, 'migrations');
      copyDirSync(migrationsPath, destMigrationsDir);

      // Update the schema to point to the correct db path
      let schemaContent = fs.readFileSync(path.join(tempPrismaDir, 'schema.prisma'), 'utf-8');
      schemaContent = schemaContent.replace(
        /url\s*=\s*env\("DATABASE_URL"\)/,
        `url = "file:${dbPath.replace(/\\/g, '/')}"`
      );
      fs.writeFileSync(path.join(tempPrismaDir, 'schema.prisma'), schemaContent);

      // Run prisma migrate deploy
      const prismaPath = getResourcePath('node_modules/.prisma/../../.bin/prisma');
      const nodePath = process.execPath;

      // Use prisma migrate deploy for production
      execSync(
        `"${nodePath}" "${getResourcePath('node_modules/prisma/build/index.js')}" migrate deploy --schema "${path.join(tempPrismaDir, 'schema.prisma')}"`,
        {
          env: {
            ...process.env,
            DATABASE_URL: `file:${dbPath}`,
          },
          stdio: 'pipe',
        }
      );
      console.log('Database migration completed successfully.');
    } catch (err) {
      console.error('Failed to initialize database:', err);
      // If migration fails, try to create the database directly
      // The Prisma client will create tables on first use with db push approach
    }
  } else {
    console.log('Database found at:', dbPath);
  }
}

/**
 * Get the path to a resource file, handling both dev and packaged scenarios.
 */
function getResourcePath(relativePath: string): string {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, relativePath);
  }
  return path.join(__dirname, '..', relativePath);
}

/**
 * Recursively copy a directory.
 */
function copyDirSync(src: string, dest: string): void {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

/**
 * Start the Express backend server.
 */
async function startBackendServer(): Promise<void> {
  // Set environment variables before importing the server
  process.env.NODE_ENV = 'production';
  process.env.ELECTRON = 'true';

  // Set the client dist path
  const clientDistPath = getResourcePath('client-dist');
  process.env.CLIENT_DIST_PATH = clientDistPath;

  // Import and start the server
  const { startServer } = require(getResourcePath('server-dist/app.js'));
  serverInstance = startServer(SERVER_PORT);
  console.log(`Backend server started on port ${SERVER_PORT}`);
}

/**
 * Create the main application window.
 */
function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 600,
    title: '仓库进销存管理系统',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Load the app from the local Express server
  mainWindow.loadURL(`http://localhost:${SERVER_PORT}`);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// App lifecycle
app.whenReady().then(async () => {
  try {
    initDatabase();
    await startBackendServer();
    createWindow();
  } catch (err) {
    console.error('Failed to start application:', err);
    dialog.showErrorBox('启动失败', `应用启动失败: ${err}`);
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (serverInstance) {
    serverInstance.close();
  }
  app.quit();
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});
