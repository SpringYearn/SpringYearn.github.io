import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteOrigin } from "../../../share-data";
import { ResourceFrame } from "../../../resources/resource-frame";
import { resourceParams, sharedResource } from "../../resources";
import { LabDemo } from "../../lab-demo";
import { LabArtwork } from "../../lab-artwork";
import { ShareSheet } from "../../share-sheet";
import "../../share.css";

export const dynamicParams = false;
export function generateStaticParams() { return resourceParams(); }

type Props = { params: Promise<{ kind: string; id: string }> };

async function resolveResource(params: Props["params"]) {
  const { kind, id } = await params;
  const resource = sharedResource(kind, id);
  if (!resource) notFound();
  const url = new URL(`/share/${kind}/${id}/`, siteOrigin).href;
  return { resource, url };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { resource, url } = await resolveResource(params);
  const title = `${resource.title} / SpringYearn ${resource.kind === "lab" ? "LAB" : "Project Files"}`;
  const description = resource.description;
  const image = new URL("cover.png", url).href;
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, type: "website", siteName: "SpringYearn",
      images: [{ url: image, width: 1200, height: 630, alt: resource.title }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function SharedResourcePage({ params }: Props) {
  const { resource, url } = await resolveResource(params);
  return <ResourceFrame section={resource.kind}>
    <ShareSheet resource={resource} url={url}>
      {resource.kind === "lab" && <LabDemo id={resource.code}><LabArtwork id={resource.code} /></LabDemo>}
    </ShareSheet>
  </ResourceFrame>;
}
