import { spawn } from "node:child_process";

const isWindows = process.platform === "win32";
const npm = isWindows ? "npm.cmd" : "npm";

// Node.js on Windows cannot spawn .cmd files without a shell (spawn EINVAL),
// so route npm through the shell there. Arguments are fixed strings only.
function spawnNpm(args) {
  return spawn(npm, args, { stdio: "inherit", shell: isWindows });
}

function run(args, label) {
  const child = spawnNpm(args);
  child.on("error", (error) => {
    console.error(`${label} failed to start: ${error.message}`);
    process.exitCode = 1;
  });
  child.on("exit", (code) => {
    if (code !== 0 && code !== null) {
      console.error(`${label} exited with code ${code}`);
      process.exitCode = code;
    }
  });
  return child;
}

const build = spawnNpm(["run", "build", "-w", "@nnip/shared"]);
build.on("error", (error) => {
  console.error(`Shared build failed to start: ${error.message}`);
  process.exit(1);
});
build.on("exit", (code) => {
  if (code !== 0) {
    process.exit(code ?? 1);
  }
  const api = run(["run", "dev", "-w", "@nnip/api"], "API");
  const web = run(["run", "dev", "-w", "@nnip/web"], "Web");
  const stop = () => {
    api.kill("SIGTERM");
    web.kill("SIGTERM");
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
});
