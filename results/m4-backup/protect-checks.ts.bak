import fs from "node:fs";
import path from "node:path";

const ENV_PATTERN = /(^|[\\/])\.env(\.|$)/;
const SECRET_WORDS = /\b(cat|head|tail|less|more|printenv|env)\b/;

function isSecretPath(candidate) {
  const normalized = candidate.replace(/\\/g, "/");

  if (normalized.endsWith(".env.example")) {
    return false;
  }

  return ENV_PATTERN.test(normalized) || normalized.includes("/secrets/");
}

function isSecretCommand(command) {
  if (!SECRET_WORDS.test(command)) {
    return false;
  }

  return command
    .split(/\s+/)
    .some((token) => isSecretPath(token.replace(/['"]/g, "")));
}

export const ProtectSecrets = async (ctx) => {
  return {
    "tool.execute.before": async (input, output) => {
      const args = output.args ?? {};

      if ((input.tool === "read" || input.tool === "edit") && typeof args.filePath === "string") {
        const absolute = path.resolve(ctx.worktree, args.filePath);

        if (isSecretPath(absolute)) {
          throw new Error(`Blocked ${input.tool} of a secret file: ${args.filePath}`);
        }
      }

      if (input.tool === "bash" && typeof args.command === "string") {
        if (isSecretCommand(args.command)) {
          throw new Error(
            `Blocked secret access in bash: ${args.command.slice(0, 120)}`,
          );
        }
      }
    },
  };
};
