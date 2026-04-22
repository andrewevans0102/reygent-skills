# Skill Specification

This document describes the skill format used in reygent-skills, based on the [agentskills.io specification](https://agentskills.io/specification).

## Directory Structure

Each skill is a directory containing at minimum a `SKILL.md` file:

```
skill-name/
├── SKILL.md          # Required: metadata + instructions
├── scripts/          # Optional: executable code
├── references/       # Optional: additional documentation
├── assets/           # Optional: templates, resources
└── ...               # Any additional files
```

The directory name must match the `name` field in the SKILL.md frontmatter.

## SKILL.md Format

The file must start with YAML frontmatter delimited by `---` lines, followed by a Markdown body.

### Frontmatter Fields

| Field | Required | Type | Constraints |
|-------|----------|------|-------------|
| `name` | Yes | string | 1-64 chars. Lowercase `a-z`, digits `0-9`, hyphens `-`. No leading/trailing/consecutive hyphens. Must match directory name. |
| `description` | Yes | string | 1-1024 chars. Describe what the skill does and when to use it. |
| `license` | No | string | License name or reference to bundled file. |
| `compatibility` | No | string | 1-500 chars. Environment requirements. |
| `metadata` | No | map | String key-value pairs for additional properties. |
| `allowed-tools` | No | string | Space-separated tool names. Experimental. |

### Name Rules

- Lowercase letters, numbers, and hyphens only
- 1-64 characters
- Cannot start or end with a hyphen
- Cannot contain consecutive hyphens (`--`)
- Must match parent directory name exactly

Valid: `code-reviewer`, `data-analysis`, `test-gen-2`
Invalid: `Code-Reviewer`, `-code`, `code-`, `code--reviewer`

### Description Guidelines

Good descriptions include:
- What the skill does
- When to use it
- Keywords that help agents identify relevant tasks

```yaml
# Good
description: Reviews code for quality, correctness, and security issues. Use for pull request reviews, code audits, and pre-merge checks.

# Too vague
description: Reviews code.
```

### Allowed Tools

A space-separated string of tool names the skill may use:

```yaml
allowed-tools: read bash
```

Tool names with qualifiers are supported per the agentskills.io spec:

```yaml
allowed-tools: Bash(git:*) Bash(jq:*) Read
```

When consumed by Reygent, qualifiers are stripped and names are lowercased (e.g., `Bash(git:*)` becomes `bash`).

## Body Content

The Markdown body after the frontmatter contains agent instructions. Write whatever helps agents perform the task effectively:

- Step-by-step instructions
- Output format definitions
- Rules and constraints
- Examples of inputs and outputs

Keep `SKILL.md` under 500 lines. Move detailed reference material to separate files in `references/` or `scripts/`.

## Progressive Disclosure

Skills are loaded in stages:

1. **Metadata** (~100 tokens) — `name` and `description` loaded at startup for all skills
2. **Instructions** (<5000 tokens recommended) — Full `SKILL.md` body loaded when skill is activated
3. **Resources** (as needed) — Files in `scripts/`, `references/`, `assets/` loaded on demand

## Validation

Use the included validation utility to check your skills:

```bash
npm run validate
```

This checks all skills in the repository against the agentskills.io specification. To validate a specific skill:

```bash
npm run validate -- code-reviewer
```

See [validate.mjs](../scripts/validate.mjs) for the full validation logic.
