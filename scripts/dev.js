const { spawn } = require("child_process");
const fs = require("fs");
const net = require("net");
const path = require("path");

const root = path.resolve(__dirname, "..");

const backendPath = path.join(root, "go_ai_email_generation");
const frontendPath = path.join(root, "go_ai_frontend");
const backendEnv = loadEnvFile(path.join(backendPath, ".env"));
const backendPort = backendEnv.PORT || process.env.PORT || "8080";

const processes = [
  {
    name: "backend",
    color: "\x1b[36m",
    cwd: backendPath,
    command: "go",
    args: ["run", "."],
    shell: false,
  },
  {
    name: "frontend",
    color: "\x1b[33m",
    cwd: frontendPath,
    command: "npm.cmd",
    args: ["run", "dev"],
    shell: true,
  },
];

const reset = "\x1b[0m";
let shuttingDown = false;
const children = [];

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return {};
  }

  const env = {};
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const index = line.indexOf("=");
    if (index === -1) {
      continue;
    }

    const key = line.slice(0, index).trim();
    let value = line.slice(index + 1).trim();
    value = value.replace(/^['"]|['"]$/g, "");

    if (key) {
      env[key] = value;
    }
  }

  return env;
}

function prefixLines(stream, format) {
  let buffer = "";

  stream.on("data", (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop();

    for (const line of lines) {
      console.log(format(line));
    }
  });

  stream.on("end", () => {
    if (buffer) {
      console.log(format(buffer));
      buffer = "";
    }
  });
}

function shutdown(code = 0) {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  for (const child of children) {
    child.kill("SIGINT");
  }

  setTimeout(() => process.exit(code), 200);
}

function waitForPort(port, host = "127.0.0.1", timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const startedAt = Date.now();

    function tryConnect() {
      const socket = new net.Socket();

      socket.setTimeout(1000);
      socket.once("connect", () => {
        socket.destroy();
        resolve();
      });

      socket.once("timeout", () => {
        socket.destroy();
        retry();
      });

      socket.once("error", () => {
        socket.destroy();
        retry();
      });

      socket.connect(Number(port), host);
    }

    function retry() {
      if (Date.now() - startedAt >= timeoutMs) {
        reject(new Error(`backend did not open port ${port} within ${timeoutMs / 1000}s`));
        return;
      }

      setTimeout(tryConnect, 500);
    }

    tryConnect();
  });
}

function runCommand(proc) {
  const child = spawn(proc.command, proc.args, {
    cwd: proc.cwd,
    shell: proc.shell ?? false,
    stdio: ["inherit", "pipe", "pipe"],
  });

  children.push(child);

  const format = (line) => `${proc.color}[${proc.name}]${reset} ${line}`;
  prefixLines(child.stdout, format);
  prefixLines(child.stderr, format);

  child.on("exit", (code) => {
    if (!shuttingDown && code !== 0) {
      console.error(format(`stopped with exit code ${code}`));
      shutdown(code || 1);
      return;
    }

    if (!shuttingDown) {
      console.log(format("stopped"));
      shutdown(0);
    }
  });

  child.on("error", (error) => {
    console.error(format(`failed to start: ${error.message}`));
    shutdown(1);
  });
}

function runSetupStep(proc) {
  return new Promise((resolve, reject) => {
    const child = spawn(proc.command, proc.args, {
      cwd: proc.cwd,
      shell: proc.shell ?? false,
      stdio: ["inherit", "pipe", "pipe"],
    });

    const format = (line) => `${proc.color}[${proc.name}]${reset} ${line}`;
    prefixLines(child.stdout, format);
    prefixLines(child.stderr, format);

    child.on("exit", (code) => {
      if (code !== 0) {
        reject(new Error(`${proc.name} exited with code ${code}`));
        return;
      }

      resolve();
    });

    child.on("error", (error) => {
      reject(error);
    });
  });
}

async function main() {
  const frontendNodeModules = path.join(frontendPath, "node_modules");

  console.log(`${processes[0].color}[backend]${reset} expected port: ${backendPort}`);

  if (!fs.existsSync(frontendNodeModules)) {
    console.log(`${processes[1].color}[frontend]${reset} node_modules not found, running npm install`);
    await runSetupStep({
      name: "frontend",
      color: processes[1].color,
      cwd: frontendPath,
      command: "npm.cmd",
      args: ["install"],
      shell: true,
    });
  }

  for (const proc of processes) {
    runCommand(proc);
  }

  waitForPort(backendPort)
    .then(() => {
      console.log(`${processes[0].color}[backend]${reset} running on http://localhost:${backendPort}`);
    })
    .catch((error) => {
      if (!shuttingDown) {
        console.error(`${processes[0].color}[backend]${reset} ${error.message}`);
      }
    });
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

main().catch((error) => {
  console.error(`startup failed: ${error.message}`);
  shutdown(1);
});
