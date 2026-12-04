import fs from "node:fs"
import path from "node:path"

const PAGE_SIZE = 12
const root = process.cwd()
const categories = JSON.parse(fs.readFileSync(path.join(root, "categories.json"), "utf8"))
const projectsDir = path.join(root, "projects")
const distDir = path.join(root, "dist")
const pagesDir = path.join(distDir, "pages")
const catsDir = path.join(distDir, "categories")

const projects = fs
  .readdirSync(projectsDir)
  .filter((f) => f.endsWith(".json"))
  .sort()
  .map((f) => JSON.parse(fs.readFileSync(path.join(projectsDir, f), "utf8")))
  .sort((a, b) => {
    if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1
    return a.name.localeCompare(b.name)
  })

const isCompleteVerified = (p) =>
  Boolean(
    p.verified ||
      (p.website &&
        p.website !== p.onchainUrl &&
        p.onchainUrl &&
        p.logo &&
        p.description &&
        p.canisters?.length > 0 &&
        p.socials &&
        Object.values(p.socials).some(Boolean))
  )

const toSummary = (p) => ({
  id: p.id,
  name: p.name,
  tagline: p.tagline,
  category: p.category,
  website: p.website || null,
  onchainUrl: p.onchainUrl,
  logo: p.logo,
  canisterCount: p.canisters?.length || 0,
  canisterIds: (p.canisters || []).map((c) => c.id),
  tags: p.tags || [],
  featured: Boolean(p.featured),
  verified: isCompleteVerified(p),
})

const summaries = projects.map(toSummary)

const categoryCounts = {}
for (const cat of categories) {
  categoryCounts[cat.id] = 0
}
for (const p of projects) {
  categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1
}

const totalPages = Math.max(1, Math.ceil(summaries.length / PAGE_SIZE))

const indexPayload = {
  version: 2,
  generatedAt: new Date().toISOString(),
  pageSize: PAGE_SIZE,
  totalPages,
  stats: {
    totalProjects: projects.length,
    featuredProjects: projects.filter((p) => p.featured).length,
    totalCanisters: projects.reduce((sum, p) => sum + (p.canisters?.length || 0), 0),
    categoryCounts,
  },
  categories,
}

fs.rmSync(pagesDir, { recursive: true, force: true })
fs.rmSync(catsDir, { recursive: true, force: true })
fs.mkdirSync(pagesDir, { recursive: true })
fs.mkdirSync(catsDir, { recursive: true })

fs.writeFileSync(path.join(distDir, "index.json"), JSON.stringify(indexPayload, null, 2) + "\n")
fs.writeFileSync(path.join(distDir, "search-index.json"), JSON.stringify(summaries) + "\n")

for (let page = 1; page <= totalPages; page++) {
  const slice = summaries.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  fs.writeFileSync(
    path.join(pagesDir, `${page}.json`),
    JSON.stringify({ page, totalPages, projects: slice }, null, 2) + "\n"
  )
}

for (const cat of categories) {
  const catProjects = summaries.filter((p) => p.category === cat.id)
  fs.writeFileSync(
    path.join(catsDir, `${cat.id}.json`),
    JSON.stringify({ category: cat.id, projects: catProjects }, null, 2) + "\n"
  )
}

const fullBundle = {
  version: 1,
  generatedAt: indexPayload.generatedAt,
  stats: indexPayload.stats,
  categories,
  projects,
}
fs.writeFileSync(path.join(distDir, "directory.json"), JSON.stringify(fullBundle, null, 2) + "\n")

console.log(
  `Bundled ${projects.length} projects -> index.json, ${totalPages} pages, ${categories.length} category files`
)
