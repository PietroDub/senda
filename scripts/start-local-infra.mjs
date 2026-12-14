import { spawn } from 'node:child_process';
import { mkdir, readdir } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';

const port = Number(process.env.LOCAL_MONGO_PORT ?? 27019);
const host = '127.0.0.1';
const dataDir = path.resolve('.local', 'mongodb');
const logPath = path.join(dataDir, 'mongod.log');

function run(command, args, { quiet = false } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: process.cwd(),
      windowsHide: true,
      stdio: quiet ? ['ignore', 'ignore', 'ignore'] : 'inherit',
    });
    let stderr = '';
    if (quiet) child.stderr?.on('data', (chunk) => (stderr += chunk));
    child.once('error', reject);
    child.once('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(stderr.trim() || `${command} saiu com código ${code}`));
    });
  });
}

async function findMongod() {
  if (process.env.MONGOD_PATH) return process.env.MONGOD_PATH;
  if (process.platform === 'win32') {
    const serverRoot = path.join(process.env.ProgramFiles ?? 'C:\\Program Files', 'MongoDB', 'Server');
    try {
      const versions = (await readdir(serverRoot, { withFileTypes: true }))
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
      for (const version of versions) {
        const executable = path.join(serverRoot, version, 'bin', 'mongod.exe');
        try {
          await run(executable, ['--version'], { quiet: true });
          return executable;
        } catch {
          // Try the next installed MongoDB version.
        }
      }
    } catch {
      // Fall back to PATH below.
    }
  }
  return process.platform === 'win32' ? 'mongod.exe' : 'mongod';
}

function isPortInUse() {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(true));
    server.once('listening', () => server.close(() => resolve(false)));
    server.listen(port, host);
  });
}

async function runMongosh(evalScript, { quiet = false } = {}) {
  await run(
    process.platform === 'win32' ? 'mongosh.exe' : 'mongosh',
    [
      `mongodb://${host}:${port}/admin?serverSelectionTimeoutMS=3000`,
      '--quiet',
      '--eval',
      evalScript,
    ],
    { quiet },
  );
}

async function waitForMongo() {
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    try {
      await runMongosh('db.adminCommand({ ping: 1 }).ok', { quiet: true });
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 1_500));
    }
  }
  throw new Error('O MongoDB local não respondeu em 90 segundos. Consulte .local/mongodb/mongod.log.');
}

async function main() {
  if (await isPortInUse()) {
    try {
      await runMongosh(
        `if (db.hello().setName !== 'rs0' || !db.hello().isWritablePrimary) quit(2)`,
        { quiet: true },
      );
      console.log(`MongoDB local já está pronto em ${host}:${port}.`);
      return;
    } catch {
      throw new Error(
        `A porta ${port} já está ocupada por outro serviço. Altere LOCAL_MONGO_PORT e DATABASE_URL nos arquivos .env.`,
      );
    }
  }

  await mkdir(dataDir, { recursive: true });
  const mongod = await findMongod();
  const child = spawn(
    mongod,
    [
      '--dbpath',
      dataDir,
      '--replSet',
      'rs0',
      '--bind_ip',
      host,
      '--port',
      String(port),
      '--logpath',
      logPath,
      '--logappend',
    ],
    { cwd: process.cwd(), detached: true, stdio: 'ignore', windowsHide: true },
  );
  child.once('error', (error) => {
    console.error(`Não foi possível iniciar o mongod (${mongod}): ${error.message}`);
  });
  child.unref();

  await waitForMongo();
  try {
    await runMongosh(
      `if (db.hello().setName !== 'rs0') rs.initiate({_id: 'rs0', members: [{_id: 0, host: '${host}:${port}'}]})`,
      { quiet: true },
    );
  } catch (error) {
    if (!String(error).includes('already initialized')) throw error;
  }

  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    try {
      await runMongosh(
        `if (db.hello().setName !== 'rs0' || !db.hello().isWritablePrimary) quit(2)`,
        { quiet: true },
      );
      console.log(`MongoDB local pronto em ${host}:${port} (replica set rs0).`);
      console.log(`Dados locais em ${dataDir}. Para desligar, encerre o processo mongod.`);
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 1_500));
    }
  }
  throw new Error(`O replica set não elegeu um primário. Consulte ${logPath}.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
