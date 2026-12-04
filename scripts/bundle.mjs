import fs from "node:fs"
import path from "node:path"

const root = process.cwd()
const categories = JSON.parse(fs.readFileSync(path.join(root, "categories.json"), "utf8"))
const projectsDir = path.join(root, "projects")
const distDir = path.join(root, "dist")

const projects = fs
  .readdirSync(projectsDir)
  .filter((f) => f.endsWith(".json"))
  .sort()
  .map((f) => JSON.parse(fs.readFileSync(path.join(projectsDir, f), "utf8")))
  .sort((a, b) => {
    if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1
    return a.name.localeCompare(b.name)
  })

const categoryCounts = {}
for (const cat of categories) {
  categoryCounts[cat.id] = 0
}
for (const p of projects) {
  categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1
}

const bundle = {
  version: 1,
  generatedAt: new Date().toISOString(),
  stats: {
    totalProjects: projects.length,
    featuredProjects: projects.filter((p) => p.featured).length,
    totalCanisters: projects.reduce((sum, p) => sum + (p.canisters?.length || 0), 0),
    categoryCounts,
  },
  categories,
  projects,
}

fs.mkdirSync(distDir, { recursive: true })
fs.writeFileSync(path.join(distDir, "directory.json"), JSON.stringify(bundle, null, 2) + "\n")
console.log(`Bundled ${projects.length} projects into dist/directory.json`)
