import fs from "node:fs"
import path from "node:path"

const root = process.cwd()
const categoriesPath = path.join(root, "categories.json")
const projectsDir = path.join(root, "projects")

const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const TAG_RE = /^[a-z0-9-]+$/
const CANISTER_RE = /^[a-z0-9]{5}(?:-[a-z0-9]{5}){3}-cai$/
const ONCHAIN_URL_RE = /^https:\/\/[a-z0-9]{5}(?:-[a-z0-9]{5}){3}-cai\.(?:icp0\.io|ic0\.app|raw\.icp0\.io|raw\.ic0\.app|icp\.xyz)(?:\/.*)?$/
const VALID_STATUSES = new Set(["active", "beta", "archived"])
const SOCIAL_KEYS = ["x", "github", "discord", "telegram", "docs"]

function isHttpsUrl(value) {
  if (typeof value !== "string" || !value.startsWith("https://")) return false
  try {
    const parsed = new URL(value)
    return parsed.protocol === "https:" && parsed.hostname.includes(".")
  } catch {
    return false
  }
}

const categories = JSON.parse(fs.readFileSync(categoriesPath, "utf8"))
const categoryIds = new Set(categories.map((c) => c.id))

const files = fs
  .readdirSync(projectsDir)
  .filter((f) => f.endsWith(".json"))
  .sort()

if (files.length === 0) {
  console.error("No project JSON files found in projects/")
  process.exit(1)
}

const seenIds = new Set()
const errors = []

for (const file of files) {
  const filePath = path.join(projectsDir, file)
  const expectedId = file.replace(/\.json$/, "")
  let data
  try {
    data = JSON.parse(fs.readFileSync(filePath, "utf8"))
  } catch (e) {
    errors.push(`${file}: invalid JSON (${e.message})`)
    continue
  }

  if (typeof data.id !== "string" || !ID_RE.test(data.id) || data.id.length < 2 || data.id.length > 64) {
    errors.push(`${file}: invalid id "${data.id}"`)
  } else if (data.id !== expectedId) {
    errors.push(`${file}: id "${data.id}" must match filename "${expectedId}"`)
  } else if (seenIds.has(data.id)) {
    errors.push(`${file}: duplicate id "${data.id}"`)
  } else {
    seenIds.add(data.id)
  }

  if (typeof data.name !== "string" || data.name.trim().length < 1 || data.name.length > 80) {
    errors.push(`${file}: invalid name`)
  }
  if (typeof data.tagline !== "string" || data.tagline.trim().length < 5 || data.tagline.length > 140) {
    errors.push(`${file}: tagline must be 5..140 chars`)
  }
  if (typeof data.description !== "string" || data.description.trim().length < 20 || data.description.length > 2000) {
    errors.push(`${file}: description must be 20..2000 chars`)
  }
  if (!categoryIds.has(data.category)) {
    errors.push(`${file}: unknown category "${data.category}"`)
  }
  if (data.website !== undefined && data.website !== null && !isHttpsUrl(data.website)) {
    errors.push(`${file}: website must be null or a valid https:// URL`)
  }
  if (typeof data.onchainUrl !== "string" || !ONCHAIN_URL_RE.test(data.onchainUrl)) {
    errors.push(
      `${file}: onchainUrl is required and must use an IC canister gateway (.icp0.io, .ic0.app, .raw.icp0.io, .raw.ic0.app, or .icp.xyz)`
    )
  }
  if (!isHttpsUrl(data.logo)) {
    errors.push(`${file}: logo is required and must be a valid https:// URL`)
  }
  if (data.showcaseImages !== undefined) {
    if (
      !Array.isArray(data.showcaseImages) ||
      data.showcaseImages.length > 9 ||
      data.showcaseImages.some((u) => !isHttpsUrl(u))
    ) {
      errors.push(`${file}: showcaseImages must be <= 9 valid https:// URLs`)
    }
  }
  if (!VALID_STATUSES.has(data.status)) {
    errors.push(`${file}: status must be active | beta | archived`)
  }

  if (data.tags !== undefined) {
    if (!Array.isArray(data.tags) || data.tags.length > 8 || data.tags.some((t) => typeof t !== "string" || !TAG_RE.test(t) || t.length > 32)) {
      errors.push(`${file}: tags must be <= 8 lowercase alphanumeric-hyphen strings`)
    }
  }

  if (data.socials !== undefined) {
    if (typeof data.socials !== "object" || data.socials === null || Array.isArray(data.socials)) {
      errors.push(`${file}: socials must be an object`)
    } else {
      for (const [k, v] of Object.entries(data.socials)) {
        if (!SOCIAL_KEYS.includes(k)) {
          errors.push(`${file}: unknown social key "${k}"`)
        } else if (v !== null && v !== undefined && !isHttpsUrl(v)) {
          errors.push(`${file}: socials.${k} must be null or a valid https:// URL`)
        }
      }
    }
  }

  if (!Array.isArray(data.canisters) || data.canisters.length < 1 || data.canisters.length > 20) {
    errors.push(`${file}: canisters is required and must contain 1..20 entries`)
  } else {
    for (const c of data.canisters) {
      if (!c || typeof c.id !== "string" || !CANISTER_RE.test(c.id)) {
        errors.push(`${file}: invalid canister id "${c?.id}"`)
      }
      if (!c || typeof c.name !== "string" || c.name.trim().length === 0) {
        errors.push(`${file}: canister entry missing name`)
      }
      if (!c || typeof c.role !== "string" || c.role.trim().length === 0) {
        errors.push(`${file}: canister entry missing role`)
      }
    }
  }
}

if (errors.length > 0) {
  console.error("Validation failed:\n" + errors.map((e) => `  - ${e}`).join("\n"))
  process.exit(1)
}

console.log(`Validated ${files.length} projects against ${categories.length} categories.`)
