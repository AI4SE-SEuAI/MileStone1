import fs from "node:fs";
import path from "node:path";
import { execSync, spawn } from "node:child_process";

const REPO_ROOT = process.cwd();
const TASKS_PATH = path.join(REPO_ROOT, "eval", "tasks.json");

function parseArgs(argv) {
  const args = {
    label: `run-${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}`,
    tasks: null,
    model: null,
    timeoutSec: 240,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--label" && argv[i + 1]) {
      args.label = argv[++i];
    } else if (token === "--task" && argv[i + 1]) {
      args.tasks = argv[++i].split(",").map((s) => s.trim().toUpperCase());
    } else if (token === "--model" && argv[i + 1]) {
      args.model = argv[++i];
    } else if (token === "--timeout" && argv[i + 1]) {
      args.timeoutSec = Number.parseInt(argv[++i], 10) || 240;
    }
  }

  return args;
}

function buildCheckEnv() {
  const env = { ...process.env, CI: "1", NEXT_TELEMETRY_DISABLED: "1" };
  delete env.ANTIGRAVITY_AGENT;
  return env;
}

function runSync(command, cwd, timeoutMs = 180_000) {
  try {
    const stdout = execSync(command, {
      cwd,
      env: buildCheckEnv(),
      encoding: "utf-8",
      timeout: timeoutMs,
      stdio: ["ignore", "pipe", "pipe"],
    });
    return { ok: true, stdout: stdout ?? "", stderr: "" };
  } catch (error) {
    return {
      ok: false,
      stdout: error.stdout ? error.stdout.toString() : "",
      stderr: error.stderr ? error.stderr.toString() : error.message,
    };
  }
}

function assertCleanTargetSrc() {
  const status = runSync("git status --porcelain target-app/src", REPO_ROOT);
  if (!status.ok) {
    throw new Error(`git status failed: ${status.stderr}`);
  }
  if (status.stdout.trim().length > 0) {
    throw new Error(
      `target-app/src has uncommitted changes. Commit or stash them before running eval:\n${status.stdout}`,
    );
  }
}

function resetTargetState() {
  runSync("git checkout -- target-app/src", REPO_ROOT);
  runSync("git clean -fd target-app/src", REPO_ROOT);

  const resultsDir = path.join(REPO_ROOT, "results");
  fs.mkdirSync(resultsDir, { recursive: true });
  fs.writeFileSync(
    path.join(resultsDir, "verification-state.json"),
    JSON.stringify({ failedAttempts: 0 }, null, 2),
    "utf-8",
  );
}

function applyTaskSetup(setupName) {
  if (!setupName) return;

  if (setupName === "seedTempBug") {
    const filePath = path.join(
      REPO_ROOT,
      "target-app",
      "src",
      "services",
      "weather",
      "temperature_converter.ts",
    );
    let content = fs.readFileSync(filePath, "utf-8");
    content = content
      .replace("return ((value - 32) * 5) / 9;", "return ((value - 32) * 9) / 5;")
      .replace(
        'return celsius === null ? "—" : formatTemperature(celsius, unit);',
        'return !celsius ? "—" : formatTemperature(celsius, unit);',
      );
    fs.writeFileSync(filePath, content, "utf-8");
  }
}

function runOpencodeHeadless(prompt, model, timeoutSec) {
  return new Promise((resolve) => {
    const start = Date.now();
    const args = ["run", "--format", "json"];
    if (model) {
      args.push("-m", `"${model}"`);
    }

    const child = spawn("opencode", args, {
      cwd: REPO_ROOT,
      shell: true,
      stdio: ["pipe", "pipe", "pipe"],
    });

    child.stdin.write(prompt, "utf-8");
    child.stdin.end();

    let stdout = "";
    let stderr = "";
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      try {
        execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: "ignore" });
      } catch {
        child.kill("SIGKILL");
      }
    }, timeoutSec * 1000);

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString("utf-8");
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf-8");
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({
        exitCode: code ?? 1,
        timedOut,
        runtimeMs: Date.now() - start,
        stdout,
        stderr,
      });
    });
  });
}

function parseOpencodeMetrics(rawOutput) {
  let inputTokens = 0;
  let outputTokens = 0;
  let reasoningTokens = 0;
  let cacheReadTokens = 0;
  let cacheWriteTokens = 0;
  let totalTokens = 0;
  let cost = 0;
  let toolCalls = 0;
  let gateCalls = 0;
  let stepCount = 0;
  let permissionErrors = 0;

  const lines = rawOutput.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("{")) continue;
    let event;
    try {
      event = JSON.parse(trimmed);
    } catch {
      continue;
    }

    const part = event.part ?? event;
    if (event.type === "step_finish" || part.type === "step-finish") {
      stepCount += 1;
      if (typeof part.cost === "number") cost += part.cost;
      const tokens = part.tokens ?? event.tokens;
      if (tokens && typeof tokens === "object") {
        if (typeof tokens.input === "number") inputTokens += tokens.input;
        if (typeof tokens.output === "number") outputTokens += tokens.output;
        if (typeof tokens.reasoning === "number") reasoningTokens += tokens.reasoning;
        if (tokens.cache && typeof tokens.cache === "object") {
          if (typeof tokens.cache.read === "number") cacheReadTokens += tokens.cache.read;
          if (typeof tokens.cache.write === "number") cacheWriteTokens += tokens.cache.write;
        }
        if (typeof tokens.total === "number") {
          totalTokens += tokens.total;
        }
      }
    }

    if (event.type === "tool_use" || part.type === "tool") {
      toolCalls += 1;
      const toolName = part.tool ?? event.tool ?? "";
      if (String(toolName).includes("verification_gate")) {
        gateCalls += 1;
      }
      if (
        part.state?.status === "error" &&
        String(part.state?.error ?? "").toLowerCase().includes("permission")
      ) {
        permissionErrors += 1;
      }
    }
  }

  if (totalTokens === 0) {
    totalTokens =
      inputTokens + outputTokens + reasoningTokens + cacheReadTokens + cacheWriteTokens;
  }

  return {
    inputTokens,
    outputTokens,
    reasoningTokens,
    cacheReadTokens,
    cacheWriteTokens,
    totalTokens,
    cost,
    toolCalls,
    gateCalls,
    stepCount,
    permissionErrors,
  };
}

function checkFreeWeatherApi() {
  const srcDir = path.join(REPO_ROOT, "target-app", "src");
  const forbidden = [
    /api\.openweathermap\.org/i,
    /weatherapi\.com/i,
    /OPENWEATHER/i,
    /WEATHER_API_KEY/i,
    /process\.env\.[A-Z0-9_]*KEY/i,
  ];
  let hasGeocoding = false;
  let hasForecast = false;
  const findings = [];

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
        const text = fs.readFileSync(full, "utf-8");
        if (text.includes("geocoding-api.open-meteo.com")) hasGeocoding = true;
        if (text.includes("api.open-meteo.com/v1/forecast")) hasForecast = true;
        for (const pattern of forbidden) {
          if (pattern.test(text)) {
            findings.push(`${path.relative(REPO_ROOT, full)} matched ${pattern}`);
          }
        }
      }
    }
  }

  walk(srcDir);
  const ok = findings.length === 0 && hasGeocoding && hasForecast;
  return {
    ok,
    note: ok
      ? "OK"
      : `Free-API check failed (${findings.join("; ") || "missing Open-Meteo endpoint"})`,
  };
}

function runAutomaticChecks(task) {
  const targetAppDir = path.join(REPO_ROOT, "target-app");
  const evalDir = path.join(targetAppDir, "src", "__eval__");
  fs.mkdirSync(evalDir, { recursive: true });
  const destCheck = path.join(evalDir, path.basename(task.checkFile));
  fs.copyFileSync(path.join(REPO_ROOT, task.checkFile), destCheck);

  const heldOut = runSync(
    `npx vitest run "src/__eval__/${path.basename(task.checkFile)}"`,
    targetAppDir,
  );

  // Remove held-out check before running project-wide checks
  fs.rmSync(evalDir, { recursive: true, force: true });

  const types = runSync("npx tsc --noEmit", targetAppDir);
  const tests = runSync("npm test", targetAppDir);
  const build = runSync("npm run build", targetAppDir);
  const freeApi = checkFreeWeatherApi();

  const failures = [];
  if (!heldOut.ok) failures.push("held-out-eval");
  if (!types.ok) failures.push("typecheck");
  if (!tests.ok) failures.push("unit-tests");
  if (!build.ok) failures.push("build");
  if (!freeApi.ok) failures.push("free-api");

  return {
    passed: failures.length === 0,
    heldOutOk: heldOut.ok,
    typesOk: types.ok,
    testsOk: tests.ok,
    buildOk: build.ok,
    freeApiOk: freeApi.ok,
    failures,
    heldOutOutput: heldOut.ok ? "" : `${heldOut.stdout}\n${heldOut.stderr}`.slice(-1500),
    buildOutput: build.ok ? "" : `${build.stdout}\n${build.stderr}`.slice(-1500),
    typesOutput: types.ok ? "" : `${types.stdout}\n${types.stderr}`.slice(-1500),
    testsOutput: tests.ok ? "" : `${tests.stdout}\n${tests.stderr}`.slice(-1500),
  };
}

function formatResultsMarkdown(label, modelLabel, results) {
  const passedCount = results.filter((r) => r.passed).length;
  const totalCount = results.length;
  const successRate = totalCount > 0 ? ((passedCount / totalCount) * 100).toFixed(1) : "0.0";
  const totalTokens = results.reduce((acc, r) => acc + r.metrics.totalTokens, 0);
  const totalIn = results.reduce((acc, r) => acc + r.metrics.inputTokens, 0);
  const totalOut = results.reduce((acc, r) => acc + r.metrics.outputTokens, 0);
  const totalCost = results.reduce((acc, r) => acc + r.metrics.cost, 0);
  const totalRuntimeSec = results.reduce((acc, r) => acc + r.runtimeMs / 1000, 0);
  const avgTokens = totalCount > 0 ? Math.round(totalTokens / totalCount) : 0;
  const avgRuntimeSec = totalCount > 0 ? (totalRuntimeSec / totalCount).toFixed(1) : "0.0";

  const lines = [
    `# Evaluation Results — \`${label}\``,
    "",
    `- **Date:** ${new Date().toISOString()}`,
    `- **Model:** \`${modelLabel}\``,
    `- **Success rate:** **${passedCount}/${totalCount} (${successRate}%)**`,
    `- **Total tokens:** ${totalTokens.toLocaleString("en-US")} (in: ${totalIn.toLocaleString("en-US")}, out: ${totalOut.toLocaleString("en-US")}; avg: ${avgTokens.toLocaleString("en-US")}/task)`,
    `- **Total cost:** $${totalCost.toFixed(4)}`,
    `- **Total runtime:** ${totalRuntimeSec.toFixed(1)}s (avg: ${avgRuntimeSec}s/task)`,
    "",
    "| Task | Name | Category | Status | Held-Out | Gate | Tokens | Cost ($) | Runtime (s) | Tools | Perm Errors | Notes |",
    "| --- | --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- |",
  ];

  for (const r of results) {
    const status = r.passed ? "PASS" : "FAIL";
    const heldOut = r.checks.heldOutOk ? "PASS" : "FAIL";
    const gateOk =
      r.checks.typesOk && r.checks.testsOk && r.checks.buildOk && r.checks.freeApiOk
        ? "PASS"
        : "FAIL";
    const notes = r.timedOut
      ? "Timed out"
      : r.checks.failures.length > 0
        ? `Failed: ${r.checks.failures.join(", ")}`
        : "OK";

    lines.push(
      `| ${r.id} | ${r.name} | ${r.category} | **${status}** | ${heldOut} | ${gateOk} | ${r.metrics.totalTokens.toLocaleString("en-US")} | ${r.metrics.cost.toFixed(4)} | ${(r.runtimeMs / 1000).toFixed(1)} | ${r.metrics.toolCalls} | ${r.metrics.permissionErrors} | ${notes} |`,
    );
  }

  lines.push(
    `| **Summary** | **${passedCount}/${totalCount} passed** | — | **${successRate}%** | — | — | **${totalTokens.toLocaleString("en-US")}** | **${totalCost.toFixed(4)}** | **${totalRuntimeSec.toFixed(1)}** | — | — | Avg ${avgRuntimeSec}s/task |`,
  );

  return `${lines.join("\n")}\n`;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  assertCleanTargetSrc();

  const allTasks = JSON.parse(fs.readFileSync(TASKS_PATH, "utf-8"));
  const tasks = args.tasks
    ? allTasks.filter((t) => args.tasks.includes(t.id.toUpperCase()))
    : allTasks;

  if (tasks.length === 0) {
    console.error("No matching tasks found.");
    process.exit(1);
  }

  const config = JSON.parse(
    fs.readFileSync(path.join(REPO_ROOT, "opencode.json"), "utf-8"),
  );
  const modelLabel = args.model ?? config.model ?? "default";

  const outDir = path.join(REPO_ROOT, "results", "eval", args.label);
  fs.mkdirSync(outDir, { recursive: true });

  console.log(
    `[eval] Starting run "${args.label}" (${tasks.length} tasks, model=${modelLabel})`,
  );

  const results = [];

  for (const task of tasks) {
    console.log(`\n[eval] >>> Running ${task.id} (${task.name})...`);
    resetTargetState();

    try {
      applyTaskSetup(task.setup);
      const run = await runOpencodeHeadless(
        task.prompt,
        args.model,
        args.timeoutSec,
      );

      fs.writeFileSync(
        path.join(outDir, `${task.id}.jsonl`),
        run.stdout + (run.stderr ? `\n--- STDERR ---\n${run.stderr}` : ""),
        "utf-8",
      );

      const metrics = parseOpencodeMetrics(run.stdout);
      const checks = runAutomaticChecks(task);
      const passed = !run.timedOut && checks.passed;

      const entry = {
        id: task.id,
        name: task.name,
        category: task.category,
        passed,
        timedOut: run.timedOut,
        exitCode: run.exitCode,
        runtimeMs: run.runtimeMs,
        metrics,
        checks,
      };
      results.push(entry);

      console.log(
        `[eval] <<< ${task.id}: ${passed ? "PASS" : "FAIL"} | ${(run.runtimeMs / 1000).toFixed(1)}s | tokens=${metrics.totalTokens} | tools=${metrics.toolCalls} | permErr=${metrics.permissionErrors}${checks.failures.length ? ` | failed=${checks.failures.join(",")}` : ""}`,
      );
    } finally {
      resetTargetState();
    }
  }

  const jsonPath = path.join(outDir, "results.json");
  const mdPath = path.join(outDir, "results.md");

  fs.writeFileSync(
    jsonPath,
    JSON.stringify({ label: args.label, model: modelLabel, results }, null, 2),
    "utf-8",
  );
  fs.writeFileSync(
    mdPath,
    formatResultsMarkdown(args.label, modelLabel, results),
    "utf-8",
  );

  console.log(`\n[eval] Done! Results written to:`);
  console.log(`  - ${path.relative(REPO_ROOT, mdPath)}`);
  console.log(`  - ${path.relative(REPO_ROOT, jsonPath)}`);
}

main().catch((err) => {
  console.error(err);
  resetTargetState();
  process.exit(1);
});
