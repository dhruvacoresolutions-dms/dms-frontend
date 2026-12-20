import { readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const root = process.cwd()

function collectSourceFiles(directory: string): string[] {
  const entries = readdirSync(directory)

  return entries.flatMap((entry) => {
    const fullPath = path.join(directory, entry)
    if (statSync(fullPath).isDirectory()) {
      return collectSourceFiles(fullPath)
    }
    if (
      /\.(ts|tsx)$/.test(entry) &&
      !entry.endsWith(".test.ts") &&
      !entry.endsWith(".test.tsx")
    ) {
      return [fullPath]
    }
    return []
  })
}

function activeLines(filePath: string): string[] {
  return readFileSync(filePath, "utf8")
    .split("\n")
    .filter((line) => {
      const trimmed = line.trim()
      return (
        trimmed &&
        !trimmed.startsWith("//") &&
        !trimmed.startsWith("/*") &&
        !trimmed.startsWith("*")
      )
    })
}

describe("admin SFA endpoint isolation", () => {
  it("does not contain active /api/v1/sfa/* calls in admin source files", () => {
    const files = [
      ...collectSourceFiles(path.join(root, "app")),
      ...collectSourceFiles(path.join(root, "features")),
      ...collectSourceFiles(path.join(root, "components")),
      ...collectSourceFiles(path.join(root, "lib")),
    ]

    const violations = files.flatMap((filePath) =>
      activeLines(filePath)
        .filter((line) => line.includes("/api/v1/sfa/"))
        .map((line) => `${path.relative(root, filePath)}: ${line.trim()}`)
    )

    expect(violations).toEqual([])
  })

  it("does not wire SFA feature APIs into admin route screens", () => {
    const appFiles = collectSourceFiles(path.join(root, "app"))
    const violations = appFiles.filter((filePath) => {
      const source = activeLines(filePath).join("\n")
      return /features\/(visit-plans|coverage-plans)\//.test(source)
    })

    expect(violations).toEqual([])
  })
})
