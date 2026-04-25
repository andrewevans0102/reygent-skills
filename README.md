# reygent-skills

Community skills for [Reygent](https://github.com/andrewevans0102/reygent) — an AI agent CLI harness.

Skills are self-contained agent definitions that follow the [agentskills.io](https://agentskills.io/specification) spec. Each skill lives in its own directory with a `SKILL.md` manifest.

## Available Skills

| Skill | Description |
|-------|-------------|
| [code-reviewer](./code-reviewer/) | Code quality and best-practice review |
| [doc-writer](./doc-writer/) | Documentation generation from source code |
| [test-generator](./test-generator/) | Test scaffolding for existing code |

## Usage

Copy a skill directory into your project's `.reygent/skills/` folder:

```bash
# Initialize reygent in your project
reygent init

# Copy a skill
cp -r path/to/reygent-skills/code-reviewer .reygent/skills/

# Use it like any agent
reygent agent code-reviewer
```

## Creating a Skill

Each skill needs a directory with a `SKILL.md` file containing YAML frontmatter and markdown instructions:

```markdown
---
name: my-skill
description: What this skill does and when to use it
license: MIT
metadata:
  role: skill
  author: your-name
allowed-tools: read bash
---

# My Skill

Instructions for the agent go here...
```

### Required Fields

- `name` — 1-64 chars, lowercase letters, numbers, hyphens. No leading/trailing/consecutive hyphens. Must match directory name.
- `description` — 1-1024 chars. What the skill does and when to use it.

### Optional Fields

- `license` — License name or reference to bundled file
- `compatibility` — 1-500 chars. Environment requirements (tools, runtime, etc.)
- `metadata` — Key-value string pairs (role, author, version, etc.)
- `allowed-tools` — Space-separated string of tool names (e.g., `read write bash`)

See [docs/specification.md](./docs/specification.md) for the full specification reference.

## Validation

Validate your skills against the agentskills.io spec:

```bash
# Validate all skills
npm run validate

# Validate a specific skill
npm run validate -- code-reviewer
```

The validator checks:
- SKILL.md exists and has valid YAML frontmatter
- Required fields (`name`, `description`) present and within constraints
- Name matches directory name, follows naming rules
- Optional fields have correct types and lengths
- `allowed-tools` is a space-separated string (per spec)
- Warns on long files, empty body, unknown fields

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

MIT
