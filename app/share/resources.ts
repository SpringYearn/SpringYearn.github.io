import { labExperiments } from "../lab-data";
import builds from "../lab/builds.json";
import summaries from "../lab/summaries.json";
import { projectFiles } from "../project-files/files";
import { getShareItem } from "../share-data";

export function resourceParams() {
  return [
    ...labExperiments.map(project => ({ kind: "lab", id: project.id.toLowerCase() })),
    ...projectFiles.map(file => ({ kind: "project-files", id: file.id })),
  ];
}

export function sharedResource(kind: string, id: string) {
  if (kind === "lab") {
    const project = labExperiments.find(item => item.id.toLowerCase() === id);
    if (!project) return null;
    const summary = summaries[project.id as keyof typeof summaries];
    const available = Object.hasOwn(builds, project.id);
    return {
      kind, id, title: project.title, code: project.id,
      label: project.platform === "blender" ? "Blender" : "DaVinci Resolve / Fusion",
      summary, available,
      notes: { type: project.type, status: project.status, body: project.body, history: project.history, checkpoint: project.checkpoint },
      description: summary.en + (available ? " For authorized testers only." : " Research project. No public download."),
    } as const;
  }
  if (kind !== "project-files") return null;
  const file = projectFiles.find(item => item.id === id);
  const metadata = getShareItem(kind, id);
  if (!file || !metadata) return null;
  const software = file.software === "ae" ? "After Effects" : "DaVinci Resolve";
  return { kind, id, file, title: file.title, label: software, image: metadata.image, description: metadata.description } as const;
}

export type SharedResource = NonNullable<ReturnType<typeof sharedResource>>;
