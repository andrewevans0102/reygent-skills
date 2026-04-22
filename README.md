# reygent-skills

Community skills for [Reygent](https://github.com/andrewevans0102/reygent) — an AI agent CLI harness.

Skills are self-contained agent definitions that follow the [agentskills.io](https://agentskills.io) spec. Each skill lives in its own directory with a `SKILL.md` manifest.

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

```yaml
---
name: my-skill
description: What this skill does
license: MIT
metadata:
  role: skill
  author: your-name
allowed-tools:
  - read
  - bash
---

# My Skill

Instructions for the agent go here...
```

### Required Fields

- `name` — lowercase, hyphens only, 1-64 chars
- `description` — human-readable summary

### Optional Fields

- `license` — SPDX identifier
- `compatibility` — semver range for reygent version
- `metadata` — key-value pairs (role, author, version, etc.)
- `allowed-tools` — tools the agent can use (e.g., read, write, bash, search)

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

MIT
