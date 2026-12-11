import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { workPageIds } from "../../../../portfolio-data";
import { LabArtwork } from "../../../lab-artwork";
import { resourceParams, sharedResource, type SharedResource } from "../../../resources";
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

async function resourceCover(item: SharedResource) {
  const lab = item.kind === "lab";
  const image = lab ? null : await thumbnail(item.image, true);
  const largestWord = Math.max(...item.title.split(" ").map(word => word.length));
  const size = Math.min(62, Math.floor(700 / largestWord));
  return new ImageResponse(
    <div style={{ display: "flex", width: 1200, height: 630, color: "#e3e2dd", background: "#18191a", padding: 54, flexDirection: "column", justifyContent: "space-between" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 24 }}>
        <span style={{ fontWeight: 700 }}>SpringYearn</span>
        <span style={{ color: "#c2d497", fontSize: 19, letterSpacing: 3 }}>{lab ? item.code : "PROJECT FILES"}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", width: "100%", marginBottom: 42 }}>
        <div style={{ width: 640, height: 400, display: "flex" }}>
          {image ? <img src={image} alt="" width={640} height={400} style={{ objectFit: "cover" }} /> :
            LabArtwork({ id: lab ? item.code : item.id })}
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: 408, marginLeft: 44 }}>
          <div style={{ display: "flex", fontWeight: 700, fontSize: size, letterSpacing: -1.8, lineHeight: 1.08, marginBottom: 24 }}>{item.title}</div>
          <div style={{ display: "flex", fontSize: 23, color: "#c2d497" }}>{item.label}</div>
          <div style={{ display: "flex", fontSize: 20, color: "#b0b0aa", marginTop: 12 }}>
            {lab ? item.available ? "Authorized testing" : "Project notes" : "Free project file"}
          </div>
        </div>
      </div>
    </div>, { width: 1200, height: 630 },
  );
}

export async function GET(_request: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  if (kind !== "work") {
    const resource = sharedResource(kind, id);
    return resource ? resourceCover(resource) : new Response("Not found", { status: 404 });
  }
  const item = getShareItem(kind, id);
  if (!item) return new Response("Not found", { status: 404 });
  const image = await thumbnail(item.image);
  const title = item.title.replace(/\s*\/\s*平凡$/, "");
  return new ImageResponse(<div style={{ display: "flex", width: "100%", height: "100%", padding: 44, background: "#f7f8f5", color: "#11110f", fontFamily: "sans-serif" }}>
    <div style={{ display: "flex", width: "100%", height: "100%", border: "1px solid #4e6c70", padding: 30, position: "relative" }}>
      <div style={{ display: "flex", position: "absolute", top: 25, left: 30, right: 30, justifyContent: "space-between", fontSize: 17, letterSpacing: 3, color: "#4e6c70" }}><span>SPRINGYEARN</span><span>WORK / ARCHIVE</span></div>
      {image && <div style={{ display: "flex", width: 560, height: 350, alignSelf: "center", marginRight: 38, background: "#e7eee6", border: "1px solid #bdcfce" }}><img src={image} alt="" style={{ width: "100%", height: "100%", objectFit: item.fit === "contain" ? "contain" : "cover" }} /></div>}
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", flex: 1, paddingTop: 30, paddingBottom: 30 }}>
        <div style={{ display: "flex", fontSize: image ? 46 : 78, lineHeight: 1.08, fontWeight: 700, letterSpacing: -2, marginBottom: 28 }}>{title}</div>
        <div style={{ display: "flex", fontSize: 23, lineHeight: 1.4, color: "#4e6c70" }}>{item.label}</div>
      </div>
      <div style={{ display: "flex", position: "absolute", bottom: 24, left: 30, right: 30, justifyContent: "space-between", borderTop: "1px solid #bdcfce", paddingTop: 16, fontSize: 16, color: "#4e6c70" }}><span>A work by SpringYearn</span><span>SY / {id}</span></div>
    </div>
  </div>, { width: 1200, height: 630 });
}
