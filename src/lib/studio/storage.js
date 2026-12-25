import { backend } from "@/api/backend";
import { parseProject } from "@/lib/studio/project";

// A design is saved on a document record: the studio's project goes in
// `design_scene`, and `design.owned` marks the records the studio made itself.

const flag = (project, owned) => ({ format: project.ratio, studio: 2, owned });

export async function createDesign(project) {
  return backend.entities.Book.create({
    title: project.name,
    status: "draft",
    progress: 0,
    word_count: 0,
    last_opened_at: new Date().toISOString(),
    design_scene: JSON.stringify(project),
    design: flag(project, true),
  });
}

export async function listDesigns() {
  const page = await backend.entities.Book.list({ sort: "-updated_date", limit: 200 });
  return (page?.items || [])
    .map((row) => ({ row, project: parseProject(row.design_scene) }))
    .filter((item) => item.project);
}

export async function saveDesign(id, project, owned) {
  return backend.entities.Book.update(id, {
    title: project.name,
    design_scene: JSON.stringify(project),
    design: flag(project, owned),
  });
}

export async function removeDesign(row) {
  if (row.design?.owned) return backend.entities.Book.delete(row.id);
  return backend.entities.Book.update(row.id, { design_scene: null });
}
