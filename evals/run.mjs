#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(
  fs.readFileSync(path.join(root, "evals", "tasks.json"), "utf-8"),
);
const baseTag = manifest.baseTag ?? "eval-base";
const requested = process.env.EVAL_TASKS
  ? process.env.EVAL_TASKS.split(",")
  : null;
const tasks = requested
  ? manifest.tasks.filter((task) => requested.includes(task.id))
  : manifest.tasks;
const runs = Number(process.env.EVAL_RUNS ?? "1");
const k = Number(process.env.EVAL_K ?? "1");
const timeoutMs = Number(process.env.EVAL_TIMEOUT_MS ?? "240000");
const resultsDir = path.join(root, "evals", "results");
const rawDir = path.join(resultsDir, "raw");
const appDir = path.join(root, "target-app");

fs.mkdirSync(rawDir, { recursive: true });

function sh(command, args, cwd, timeout = timeoutMs) {
  const started = Date.now();
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf-8",
    timeout,
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, CI: "1", NEXT_TELEMETRY_DISABLED: "1" },
  });

  return {
    ok: result.status === 0,
    status: result.status,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
    ms: Date.now() - started,
  };
}

function resetWorkspace() {
  spawnSync(
    "git",
    [
      "checkout",
      baseTag,
      "--",
      "target-app",
      "README.md",
      "docs",
      "results",
      "spec.md",
    ],
    { cwd: root, encoding: "utf-8" },
  );
  spawnSync("git", ["clean", "-fdq", "target-app"], {
    cwd: root,
    encoding: "utf-8",
  });
}

function collectUsage(value, usage) {
  if (value === null || typeof value !== "object") {
    return;
  }

  if (value.tokens && typeof value.tokens === "object") {
    usage.input += Number(value.tokens.input ?? 0);
    usage.output += Number(value.tokens.output ?? 0);
  }

  if (typeof value.cost === "number") {
    usage.cost += value.cost;
  }

  for (const child of Object.values(value)) {
    collectUsage(child, usage);
  }
}

function parseUsage(stdout) {
  const usage = { input: 0, output: 0, cost: 0 };

  for (const line of stdout.split("\n")) {
    if (!line.trim().startsWith("{")) {
      continue;
    }

    try {
      collectUsage(JSON.parse(line), usage);
    } catch {
      // Ignore non-JSON lines.
    }
  }

  return usage;
}

function passAtK(n, c, kValue) {
  if (c === 0) {
    return 0;
  }

  if (n - c < kValue) {
    return 1;
  }

  const choose = (a, b) => {
    let result = 1;
    for (let i = 1; i <= b; i += 1) {
      result = (result * (a - b + i)) / i;
    }
    return result;
  };

  return 1 - choose(n - c, kValue) / choose(n, kValue);
}

const hiddenRoot = fs.mkdtempSync(path.join(os.tmpdir(), "weatherflow-eval-checks-"));
const checksSource = path.join(root, "evals", "checks");
const checksHidden = path.join(hiddenRoot, "checks");

if (fs.existsSync(checksSource)) {
  fs.renameSync(checksSource, checksHidden);
}

const records = [];

try {
  for (const task of tasks) {
    for (let run = 1; run <= runs; run += 1) {
      resetWorkspace();

      const agent = sh(
        "opencode",
        ["run", "--auto", "--format", "json", task.prompt],
        root,
        timeoutMs,
      );
      const usage = parseUsage(agent.stdout);
      const rawName = `${task.id}-run-${run}.jsonl`;
      fs.writeFileSync(
        path.join(rawDir, rawName),
        `${agent.stdout}\n${agent.stderr}`,
        "utf-8",
      );

      fs.copyFileSync(
        path.join(checksHidden, `${task.id}.test.ts`),
        path.join(
          appDir,
          "src",
          "services",
          "weather",
          `__eval-${task.id}.test.ts`,
        ),
      );

      const test = sh(
        "npx",
        ["vitest", "run", `src/services/weather/__eval-${task.id}.test.ts`],
        appDir,
      );
      fs.writeFileSync(
        path.join(rawDir, `${task.id}-run-${run}-test.log`),
        `${test.stdout}\n${test.stderr}`,
        "utf-8",
      );

      const types = test.ok ? sh("npx", ["tsc", "--noEmit"], appDir) : { ok: false, ms: 0 };
      const build = test.ok && types.ok
        ? sh("npm", ["run", "build"], appDir)
        : { ok: false, ms: 0 };

      const stage = !test.ok
        ? "check"
        : !types.ok
          ? "types"
          : !build.ok
            ? "build"
            : "pass";

      records.push({
        task: task.id,
        run,
        passed: stage === "pass",
        stage,
        agentDone: agent.ok,
        agentMs: agent.ms,
        testMs: test.ms,
        typesMs: types.ms,
        buildMs: build.ms,
        totalMs: agent.ms + test.ms + types.ms + build.ms,
        tokens: usage.input + usage.output,
        cost: usage.cost,
        raw: path.join("evals", "results", "raw", rawName),
      });
    }
  }
} finally {
  resetWorkspace();
  if (fs.existsSync(checksHidden)) {
    fs.renameSync(checksHidden, checksSource);
  }
  fs.rmSync(hiddenRoot, { recursive: true, force: true });
}

const summary = tasks.map((task) => {
  const taskRuns = records.filter((record) => record.task === task.id);
  const passes = taskRuns.filter((record) => record.passed).length;
  const total = taskRuns.length;

  return {
    task: task.id,
    runs: total,
    passes,
    successRate: total === 0 ? 0 : passes / total,
    passAtK: passAtK(total, passes, Math.min(k, total)),
    tokens: taskRuns.reduce((sum, record) => sum + (record.tokens ?? 0), 0),
    cost: taskRuns.reduce((sum, record) => sum + (record.cost ?? 0), 0),
    runtimeMs: taskRuns.reduce((sum, record) => sum + (record.totalMs ?? 0), 0),
    failures: taskRuns
      .filter((record) => !record.passed)
      .map((record) => ({ run: record.run, stage: record.stage })),
  };
});

const output = {
  generatedAt: new Date().toISOString(),
  baseTag,
  runs,
  k,
  tasks: summary,
  records,
};

fs.writeFileSync(
  path.join(resultsDir, "results.json"),
  JSON.stringify(output, null, 2),
  "utf-8",
);

const lines = [
  "# M3 Eval Results",
  "",
  `Generated: ${output.generatedAt}`,
  `Base tag: \`${baseTag}\` · runs per task: ${runs} · k: ${k}`,
  "",
  "| Task | Passes | Success rate | pass@k | Tokens | Cost | Runtime (s) |",
  "| --- | --- | --- | --- | --- | --- | --- |",
  ...summary.map(
    (row) =>
      `| ${row.task} | ${row.passes}/${row.runs} | ${(row.successRate * 100).toFixed(0)}% | ` +
      `${row.passAtK.toFixed(2)} | ${row.tokens} | ${row.cost.toFixed(4)} | ` +
      `${(row.runtimeMs / 1000).toFixed(1)} |`,
  ),
  "",
];

fs.writeFileSync(path.join(resultsDir, "results.md"), lines.join("\n"), "utf-8");
console.log(lines.join("\n"));
