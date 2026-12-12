import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { workPageIds } from "../../../../portfolio-data";
import { LabArtwork } from "../../../lab-artwork";
import { resourceParams, sharedResource } from "../../../resources";
import { getShareItem } from "../../../../share-data";

export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() {
  return [...workPageIds.map(id => ({ kind: "work", id })), ...resourceParams()];
}

async function thumbnail(src: string | null, widescreen = false) {
  if (!src) return null;
  try {
    let input: Buffer;
    if (src.startsWith("/")) input = await readFile(path.join(process.cwd(), "public", src.slice(1)));
    else {
      const response = await fetch(src, { signal: AbortSignal.timeout(8000), cache: "force-cache" });
      if (!response.ok) return null;
      input = Buffer.from(await response.arrayBuffer());
    }
    const preview = sharp(input);
    // The existing YouTube thumbnails include a 4:3 matte around widescreen footage.
    if (widescreen) preview.resize(640, 360, { fit: "cover" });
    else preview.resize(760, 520, { fit: "inside", withoutEnlargement: true });
    const png = await preview.png().toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch { return null; }
}

// Share the same hierarchy and palette across work, tool and project-file cards.
// ImageResponse uses a static instance of the site's Syne at weight 680 (see public/fonts/OFL-Syne.txt).
export async function GET(_request: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  const item = kind === "work" ? getShareItem("work", id) : sharedResource(kind, id);
  if (!item) return new Response("Not found", { status: 404 });

  const [image, display] = await Promise.all([
    item.kind === "lab" ? null : thumbnail(item.image, item.kind === "project-files"),
    readFile(path.join(process.cwd(), "app/share/syne-680.ttf")),
  ]);
  const title = item.title.replace(/\s*\/\s*平凡$/, "");
  const longestWord = Math.max(...title.split(" ").map(word => word.length));
  const size = Math.min(56, Math.floor(520 / longestWord));
  const section = item.kind === "lab" ? item.code : item.kind === "work" ? `WORK / ${id}` : "PROJECT FILES";
  const note = item.kind === "lab" ? item.available ? "Authorized testing" : "Project notes"
    : item.kind === "project-files" ? "Free project file" : null;
  const contain = "fit" in item && item.fit === "contain";
  return new ImageResponse(
    <div style={{ display: "flex", width: 1200, height: 630, color: "#e3e2dd", background: "#18191a", padding: 54, flexDirection: "column", justifyContent: "space-between" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 26 }}>
        <span>SpringYearn</span>
        <span style={{ color: "#c2d497", fontSize: 19, letterSpacing: 3 }}>{section}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", width: "100%", marginBottom: 42 }}>
        <div style={{ width: 640, height: 400, display: "flex", background: "#202122" }}>
          {image ? <img src={image} alt="" width={640} height={400} style={{ objectFit: contain ? "contain" : "cover" }} /> :
            LabArtwork({ id: item.kind === "lab" ? item.code : id })}
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: 408, marginLeft: 44 }}>
          <div style={{ display: "flex", fontSize: size, letterSpacing: -1.1, lineHeight: 1.1, marginBottom: 24 }}>{title}</div>
          <div style={{ display: "flex", fontSize: 22, color: "#c2d497" }}>{item.label}</div>
          {note && <div style={{ display: "flex", fontSize: 20, color: "#b0b0aa", marginTop: 12 }}>{note}</div>}
        </div>
      </div>
    </div>, { width: 1200, height: 630, fonts: [{ name: "Syne", data: display }] },
  );
}
