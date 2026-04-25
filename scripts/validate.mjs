#!/usr/bin/env node

/**
 * Validates skills against the agentskills.io specification.
 * https://agentskills.io/specification
 *
 * Usage:
 *   node scripts/validate.mjs              # validate all skills
 *   node scripts/validate.mjs code-reviewer # validate specific skill
 */

import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, basename, resolve, dirname, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";

// ── Constants ──────────────────────────────────────────────────────────────

const SKILL_NAME_RE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
const MAX_NAME_LENGTH = 64;
const MAX_DESCRIPTION_LENGTH = 1024;
const MAX_COMPATIBILITY_LENGTH = 500;
const MAX_RECOMMENDED_LINES = 500;

// Directories that are not skills
const IGNORED_DIRS = new Set(["node_modules", ".git", "scripts", "docs", "assets"]);

// ── YAML Frontmatter Parser ────────────────────────────────────────────────
// Minimal YAML parser for frontmatter — handles the subset used by SKILL.md
// without requiring a dependency.

function parseFrontmatter(content) {
  const trimmed = content.trim();
  const lines = trimmed.split(/\r?\n/);

  if (lines.length === 0 || lines[0] !== "---") {
    return { error: "SKILL.md must start with YAML frontmatter (---)" };
  }

  let endLineIndex = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i] === "---") {
      endLineIndex = i;
      break;
    }
  }

  if (endLineIndex === -1) {
    return { error: "SKILL.md frontmatter missing closing ---" };
  }

  const yamlStr = lines.slice(1, endLineIndex).join("\n").trim();
  const body = lines.slice(endLineIndex + 1).join("\n").trim();

  try {
    const frontmatter = parseSimpleYaml(yamlStr);
    return { frontmatter, body };
  } catch (err) {
    return { error: `Invalid YAML in frontmatter: ${err.message}` };
  }
}

function parseSimpleYaml(str) {
  const result = {};
  const lines = str.split("\n");
  let currentKey = null;
  let currentMap = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmedLine = line.trimEnd();

    // Skip empty lines and comments
    if (trimmedLine === "" || trimmedLine.startsWith("#")) continue;

    // Check for top-level key
    const topMatch = trimmedLine.match(/^([a-z][a-z0-9-]*)\s*:\s*(.*)/);
    if (topMatch) {
      const key = topMatch[1];
      const value = topMatch[2].trim();

      if (value === "") {
        // Could be a map — check next lines for indented content
        currentKey = key;
        currentMap = {};
        result[key] = currentMap;
      } else {
        // Simple key: value
        currentKey = null;
        currentMap = null;
        result[key] = unquote(value);
      }
      continue;
    }

    // Check for indented map entry
    if (currentKey && currentMap) {
      const mapMatch = trimmedLine.match(/^\s+([a-z][a-z0-9_-]*)\s*:\s*(.*)/);
      if (mapMatch) {
        currentMap[mapMatch[1]] = unquote(mapMatch[2].trim());
        continue;
      }
    }

    throw new Error(`Unrecognized YAML at line ${i + 1}: "${trimmedLine}"`);
  }

  return result;
}

function unquote(s) {
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  return s;
}

// ── Validation ──────────────────────────────────────────────────────────────

class ValidationResult {
  constructor(skillName) {
    this.skillName = skillName;
    this.errors = [];
    this.warnings = [];
  }

  error(msg) {
    this.errors.push(msg);
  }

  warn(msg) {
    this.warnings.push(msg);
  }

  get passed() {
    return this.errors.length === 0;
  }
}

function validateSkillName(name) {
  const issues = [];
  if (typeof name !== "string" || name.length === 0) {
    issues.push("'name' is required and must be a non-empty string");
    return issues;
  }
  if (name.length > MAX_NAME_LENGTH) {
    issues.push(`'name' exceeds ${MAX_NAME_LENGTH} characters (got ${name.length})`);
  }
  if (name.includes("--")) {
    issues.push("'name' must not contain consecutive hyphens (--)");
  }
  if (!SKILL_NAME_RE.test(name)) {
    issues.push("'name' must be lowercase alphanumeric with hyphens, no leading/trailing hyphens");
  }
  return issues;
}

function validateSkill(dirPath) {
  const dirName = basename(dirPath);
  const result = new ValidationResult(dirName);
  const skillMdPath = join(dirPath, "SKILL.md");

  // Check SKILL.md exists
  if (!existsSync(skillMdPath)) {
    result.error("Missing SKILL.md file");
    return result;
  }

  const content = readFileSync(skillMdPath, "utf-8");
  const lineCount = content.split("\n").length;

  // Parse frontmatter
  const parsed = parseFrontmatter(content);
  if (parsed.error) {
    result.error(parsed.error);
    return result;
  }

  const { frontmatter, body } = parsed;

  // ── Required: name ──
  const nameIssues = validateSkillName(frontmatter.name);
  for (const issue of nameIssues) {
    result.error(issue);
  }

  // Name must match directory
  if (frontmatter.name && frontmatter.name !== dirName) {
    result.error(`'name' ("${frontmatter.name}") does not match directory name ("${dirName}")`);
  }

  // ── Required: description ──
  if (typeof frontmatter.description !== "string" || frontmatter.description.length === 0) {
    result.error("'description' is required and must be a non-empty string");
  } else if (frontmatter.description.length > MAX_DESCRIPTION_LENGTH) {
    result.error(
      `'description' exceeds ${MAX_DESCRIPTION_LENGTH} characters (got ${frontmatter.description.length})`,
    );
  }

  // ── Optional: license ──
  if (frontmatter.license !== undefined && typeof frontmatter.license !== "string") {
    result.error("'license' must be a string if provided");
  }

  // ── Optional: compatibility ──
  if (frontmatter.compatibility !== undefined) {
    if (typeof frontmatter.compatibility !== "string") {
      result.error("'compatibility' must be a string if provided");
    } else if (frontmatter.compatibility.length > MAX_COMPATIBILITY_LENGTH) {
      result.error(
        `'compatibility' exceeds ${MAX_COMPATIBILITY_LENGTH} characters (got ${frontmatter.compatibility.length})`,
      );
    } else if (frontmatter.compatibility.length === 0) {
      result.error("'compatibility' must be non-empty if provided");
    }
  }

  // ── Optional: metadata ──
  if (frontmatter.metadata !== undefined) {
    if (typeof frontmatter.metadata !== "object" || frontmatter.metadata === null) {
      result.error("'metadata' must be a key-value map if provided");
    } else {
      for (const [k, v] of Object.entries(frontmatter.metadata)) {
        if (typeof v !== "string") {
          result.error(`metadata.${k} must be a string value (got ${typeof v})`);
        }
      }
    }
  }

  // ── Optional: allowed-tools ──
  if (frontmatter["allowed-tools"] !== undefined) {
    const tools = frontmatter["allowed-tools"];
    if (typeof tools !== "string") {
      result.error(
        "'allowed-tools' must be a space-separated string per agentskills.io spec (e.g., \"read bash\")",
      );
    } else if (tools.length === 0) {
      result.warn("'allowed-tools' is empty — skill will have no pre-approved tools");
    }
  }

  // ── Body content ──
  if (!body || body.trim().length === 0) {
    result.warn("SKILL.md has no body content — consider adding agent instructions");
  }

  // ── Line count recommendation ──
  if (lineCount > MAX_RECOMMENDED_LINES) {
    result.warn(
      `SKILL.md is ${lineCount} lines (recommended <${MAX_RECOMMENDED_LINES}). Consider moving details to references/`,
    );
  }

  // ── Check for unknown frontmatter fields ──
  const knownFields = new Set(["name", "description", "license", "compatibility", "metadata", "allowed-tools"]);
  for (const key of Object.keys(frontmatter)) {
    if (!knownFields.has(key)) {
      result.warn(`Unknown frontmatter field: '${key}'`);
    }
  }

  return result;
}

function discoverSkillDirs(rootPath) {
  const dirs = [];
  const entries = readdirSync(rootPath);

  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry) || entry.startsWith(".")) continue;
    const entryPath = join(rootPath, entry);
    try {
      if (statSync(entryPath).isDirectory()) {
        dirs.push(entryPath);
      }
    } catch {
      // Skip inaccessible entries
    }
  }

  return dirs;
}

// ── CLI ─────────────────────────────────────────────────────────────────────

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, "..");
const specificSkill = process.argv[2];

console.log("reygent-skills validator");
console.log("Spec: https://agentskills.io/specification\n");

let skillDirs;
if (specificSkill) {
  if (isAbsolute(specificSkill) || specificSkill.includes("..")) {
    console.error(`Error: skill name must be a simple directory name (no absolute paths or "..")`);
    process.exit(1);
  }
  const skillPath = resolve(rootDir, specificSkill);
  if (!skillPath.startsWith(rootDir)) {
    console.error(`Error: skill path must be within the repository`);
    process.exit(1);
  }
  if (!existsSync(skillPath)) {
    console.error(`Error: skill directory "${specificSkill}" not found`);
    process.exit(1);
  }
  skillDirs = [skillPath];
} else {
  skillDirs = discoverSkillDirs(rootDir);
}

if (skillDirs.length === 0) {
  console.log("No skill directories found.");
  process.exit(0);
}

let totalErrors = 0;
let totalWarnings = 0;

for (const dir of skillDirs) {
  const result = validateSkill(dir);
  const icon = result.passed ? "\u2713" : "\u2717";
  const status = result.passed ? "PASS" : "FAIL";

  console.log(`${icon} ${result.skillName} [${status}]`);

  for (const err of result.errors) {
    console.log(`    ERROR: ${err}`);
    totalErrors++;
  }
  for (const warn of result.warnings) {
    console.log(`    WARN:  ${warn}`);
    totalWarnings++;
  }
}

console.log(`\n${skillDirs.length} skill(s) checked: ${totalErrors} error(s), ${totalWarnings} warning(s)`);

if (totalErrors > 0) {
  process.exit(1);
}
