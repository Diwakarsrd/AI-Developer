// Project persistence layer — stores projects in localStorage
// Each project: { id, name, goal, files, createdAt, updatedAt }

const PROJECTS_KEY = "ai_dev_projects_v1";

export function loadProjects() {
  try {
    return JSON.parse(localStorage.getItem(PROJECTS_KEY)) || [];
  } catch {
    return [];
  }
}

export function saveProject(project) {
  const projects = loadProjects();
  const idx = projects.findIndex(p => p.id === project.id);
  const updated = { ...project, updatedAt: Date.now() };
  if (idx >= 0) projects[idx] = updated;
  else projects.unshift(updated);
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects.slice(0, 20)));
  } catch {}
  return updated;
}

export function deleteProject(id) {
  const projects = loadProjects().filter(p => p.id !== id);
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  } catch {}
}

export function createProject(name, goal = "") {
  return {
    id: `proj_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,
    name: name || "Untitled Project",
    goal,
    files: {},
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function exportProjectAsZip(project) {
  // Generates a shell script that recreates all files
  const lines = ["#!/bin/bash", "set -e", `echo "Setting up ${project.name}..."`, ""];
  for (const [path, content] of Object.entries(project.files || {})) {
    const dir = path.split("/").slice(0, -1).join("/");
    if (dir) lines.push(`mkdir -p '${dir}'`);
    lines.push(`cat > '${path}' << 'ENDOFFILE'\n${content}\nENDOFFILE`);
    lines.push("");
  }
  lines.push(`echo "Done! Files created in current directory."`);
  if (project.runCommand) lines.push(`echo "Run: ${project.runCommand}"`);

  const blob = new Blob([lines.join("\n")], { type: "text/plain" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${project.name.replace(/\s+/g, "-").toLowerCase()}-setup.sh`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function formatRelativeTime(ts) {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}
