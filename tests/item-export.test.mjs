import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { test } from "node:test";
import sharp from "sharp";
import { projects } from "../app/portfolio-data.ts";
import { projectFiles } from "../app/project-files/files.ts";
import { featuredWorkIds } from "../app/work/featured-data.ts";
import { workStories } from "../app/work/work-stories.ts";
import { labExperiments } from "../app/lab-data.ts";

const read = path => readFileSync(new URL("../out/" + path, import.meta.url), "utf8");
const decode = value => value.replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&#x27;", "'").replaceAll("&lt;", "<").replaceAll("&gt;", ">");
const meta = (html, key) => {
  const tag = [...html.matchAll(/<meta\b[^>]*>/g)].map(match => match[0]).find(tag => tag.includes(`property="${key}"`) || tag.includes(`name="${key}"`));
  return tag ? decode(tag.match(/content="([^"]*)"/)[1]) : null;
};

test("all current individual pages export with their own canonical URL, title, description and cover", () => {
  for (const [kind, items] of [["work", projects], ["project-files", projectFiles]]) {
    for (const item of items) {
      const html = read(`${kind}/${item.id}/index.html`);
      const url = `https://springyearn.github.io/${kind}/${item.id}/`;
      assert.ok(html.includes(`rel="canonical" href="${url}"`), url);
      assert.equal(meta(html, "og:url"), url);
      assert.equal(meta(html, "og:title"), `${item.title} / SpringYearn`);
      assert.ok(meta(html, "og:description").length > 20);
      assert.equal(meta(html, "og:image"), `https://springyearn.github.io/share/${kind}/${item.id}/cover.png`);
      assert.equal(meta(html, "twitter:image"), meta(html, "og:image"));
      assert.equal(meta(html, "og:image:width"), "1200");
      assert.equal(meta(html, "og:image:height"), "630");
    }
  }
});

test("every preview cover is a distinct, valid 1200 by 630 PNG", () => {
  const home = read("index.html");
  assert.equal(meta(home, "og:title"), "SpringYearn — Visual Artist & Editor");
  assert.equal(meta(home, "og:image"), "https://springyearn.github.io/share/home-cover.png");
  assert.equal(meta(home, "og:image:type"), "image/png");
  assert.equal(meta(home, "twitter:image"), meta(home, "og:image"));

  const covers = [
    "home-cover.png",
    ...projects.map(item => `work/${item.id}/cover.png`),
    ...projectFiles.map(item => `project-files/${item.id}/cover.png`),
    ...labExperiments.map(item => `lab/${item.id.toLowerCase()}/cover.png`),
  ];
  const hashes = new Set();
  for (const cover of covers) {
    const png = readFileSync(new URL(`../out/share/${cover}`, import.meta.url));
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.equal(png.readUInt32BE(16), 1200);
    assert.equal(png.readUInt32BE(20), 630);
    hashes.add(createHash("sha256").update(png).digest("hex"));
  }
  assert.equal(hashes.size, covers.length);
});

test("resource links unfurl the selected item and preserve its original access level", () => {
  const lab = read("lab/index.html");
  const builds = JSON.parse(readFileSync(new URL("../app/lab/builds.json", import.meta.url), "utf8"));
  for (const [kind, items] of [["lab", labExperiments], ["project-files", projectFiles]]) {
    for (const item of items) {
      const id = item.id.toLowerCase();
      const path = `share/${kind}/${id}/`;
      const source = kind === "lab" ? lab : read(`project-files/${id}/index.html`);
      assert.ok(source.includes(`href="/${path}"`), path);
      const html = read(path + "index.html");
      const url = "https://springyearn.github.io/" + path;
      assert.equal(meta(html, "og:url"), url);
      assert.equal(meta(html, "og:image"), url + "cover.png");
      assert.equal(meta(html, "twitter:image"), url + "cover.png");
      assert.ok(meta(html, "og:title").includes(item.title));
      assert.ok(html.includes('class="share-copy"'));
      assert.ok(html.includes(encodeURIComponent(url)));
      if (kind === "lab") {
        assert.ok(html.includes('id="project-notes"'));
        assert.ok(!html.includes(`href="/lab/#${id}-notes"`));
        assert.equal(html.includes('type="password"'), Boolean(builds[item.id]), path);
        assert.doesNotMatch(html, /href="[^"]*\/lab-builds\//);
      } else {
        assert.ok(decode(html).includes('href="' + item.downloadUrl + '"'), path);
        assert.doesNotMatch(html, /type="password"/);
      }
    }
  }
});

test("home lists five practices and the board starts without an introductory paragraph", () => {
  const home = read("index.html");
  const practices = [...home.matchAll(/<span class="editorial-capability-name">([^<]+)<\/span>/g)];
  assert.deepEqual(practices.map(row => decode(row[1])), [
    "Editorial & Finishing", "Motion & Kinetic Type", "3D & VFX", "Graphic & Illustration", "Web & Visual Systems",
  ]);
  assert.ok(home.includes("Minima 2.0 concept trailer"));
  assert.ok(home.includes("1,000+ followers on each platform"));
  const intro = read("whiteboard/index.html").match(/<section class="section-block board-intro">[\s\S]*?<\/section>/)?.[0];
  assert.ok(intro && !intro.includes("<p>"));
});

test("the archive includes the VCT reel and retains the three selected works", () => {
  assert.deepEqual(featuredWorkIds, ["02", "01", "03"]);
  assert.equal(projects.length, 28);
  const archive = read("work/index.html");
  for (const id of featuredWorkIds) assert.ok(archive.includes(`href="/work/${id}/"`));
  for (const project of projects) assert.ok(archive.includes(`data-project-id="${project.id}"`));
});

test("external font styles do not block parsing and still work without JavaScript", () => {
  const head = read("index.html").split("</head>")[0];
  const fallback = head.match(/<noscript>([\s\S]*?)<\/noscript>/)?.[1];
  assert.ok(fallback);
  const normal = head.replace(fallback, "");
  for (const provider of ["fonts.googleapis.com", "api.fontshare.com"]) {
    const link = html => [...html.matchAll(/<link\b[^>]*>/g)].map(([tag]) => tag)
      .filter(tag => tag.includes("https://" + provider + "/"));
    assert.ok(link(normal).some(tag => tag.includes('rel="preload"') && tag.includes('as="style"')));
    assert.ok(!link(normal).some(tag => tag.includes('rel="stylesheet"')));
    assert.ok(link(fallback).some(tag => tag.includes('rel="stylesheet"')));
  }
});

test("offscreen archive artwork retains original stills and video posters without scripts", () => {
  const cards = read("work/index.html").match(/<article\b[^>]*class="archive-entry"[\s\S]*?<\/article>/g) ?? [];
  assert.equal(cards.length, projects.length);
  for (const project of projects) {
    const card = cards.find(item => item.includes(`data-project-id="${project.id}"`));
    assert.ok(card?.includes(`href="/work/${project.id}/"`));
    const fallback = card.match(/<noscript>([\s\S]*?)<\/noscript>/)?.[1];
    assert.ok(fallback?.includes(`src="${project.poster ?? project.thumbnail}"`));
    assert.doesNotMatch(card.replace(fallback, ""), /<(img|video)\b/);
  }
});

test("VCT links to the credited official post and exports its own artwork and story", () => {
  const project = projects.find(item => item.id === "29");
  const html = read("work/29/index.html");
  assert.equal(project.category, "editing");
  assert.equal(project.href, "https://x.com/ValorantEsports/status/2102684410382287046");
  assert.ok(read("index.html").includes(project.href));
  assert.ok(html.includes('class="item-preview-link is-video-destination" href="' + project.href + '"'));
  assert.ok(html.includes("Watch on X"));
  assert.ok(html.includes('href="/work/#work-29"'));
  assert.ok(html.includes("DaVinci Resolve Studio"));
  assert.ok(meta(html, "og:description").includes("VALORANT Champions 2026"));
  for (const src of [project.thumbnail, project.gallery[0].src]) {
    assert.ok(html.includes(src));
    assert.equal(readFileSync(new URL("../out" + src, import.meta.url)).toString("ascii", 8, 12), "WEBP");
  }
  for (const locale of ["en", "zh", "ja", "ko", "ru", "vi"]) {
    const paragraphs = workStories["29"].text[locale].paragraphs;
    assert.equal(paragraphs.length, 3);
    assert.ok(paragraphs[0].includes("VALORANT") && paragraphs[0].includes("VCT"));
    assert.ok(paragraphs.every(p => p.trim().length > 0));
  }
  assert.deepEqual(workStories["29"].text.zh.paragraphs, [
    "為VALORANT製作的VCT倒數預告片。",
    "其實為了更偏向大眾審美，我稍為克制了一些個人的風格，整體更偏向一個正式的官方影片。",
    "途中改了好幾版，最後終於做出還算滿意的效果了",
  ]);
  assert.ok(meta(html, "og:description").startsWith(workStories["29"].summary.en));
  for (const paragraph of workStories["29"].text.en.paragraphs) assert.ok(decode(html).includes(paragraph));
});

test("project-file pages preserve original downloads and distinguish supplied ZIP media from AEP", () => {
  for (const file of projectFiles) {
    const html = read(`project-files/${file.id}/index.html`);
    assert.ok(html.includes(`href="${file.downloadUrl.replaceAll("&", "&amp;")}"`), file.id);
    assert.ok(html.includes(file.filename.replaceAll("'", "&#x27;")), file.id);
    assert.ok(html.includes(file.filename.endsWith(".zip") ? "ZIP includes media." : "AEP does not include media."));
  }
});
test("the three work stories retain supplied results, software versions and linked credit",()=>{
  assert.deepEqual(Object.keys(workStories).sort(),["01","02","03","04","14","28","29"]);
  assert.deepEqual(workStories["02"].software,["DaVinci Resolve 19","Blender 4.5"]);
  assert.deepEqual(workStories["01"].software,["DaVinci Resolve 20","Blender 4.5"]);
  assert.deepEqual(workStories["03"].software,["DaVinci Resolve 19","Blender 4.4"]);
  for(const id of featuredWorkIds){
    assert.deepEqual(Object.keys(workStories[id].text).sort(),["en","ja","ko","ru","vi","zh"]);
    for(const story of Object.values(workStories[id].text))assert.ok(story.paragraphs.length>=2&&story.paragraphs.every(p=>p.trim().length>10));
    const html=read(`work/${id}/index.html`);assert.ok(html.includes('class="section-block item-story"'));for(const software of workStories[id].software)assert.ok(html.includes(software));
  }
  assert.match(workStories["02"].text.zh.paragraphs.join(' '),/ACEEC 25.*第 7 名.*ATLAS T2/);
  assert.match(workStories["01"].text.zh.paragraphs.join(' '),/2026.*Zeruel.*Avalon/);
  assert.match(workStories["03"].text.zh.paragraphs.join(' '),/EPHEC.*第三名.*2025.*Blender.*Sage/);
  assert.ok(read('work/03/index.html').includes('href="https://www.youtube.com/@drgz3D"'));
  assert.ok(read('work/14/index.html').includes('class="section-block item-story"'));
});

test("the shared header has an accessible, logo-only home link", () => {
  for (const path of ["index.html", "work/index.html", "work/02/index.html", "resources/index.html", "lab/index.html", "project-files/index.html", "whiteboard/index.html"]) {
    const header = read(path).match(/<header\b[^>]*>([\s\S]*?)<\/header>/)?.[1] ?? "";
    const logo = header.match(/(<a\b[^>]*\bclass="wordmark"[^>]*>)([\s\S]*?)<\/a>/);
    assert.ok(logo, path);
    assert.match(logo[1], /href="\/#top"/);
    assert.match(logo[1], /aria-label="SpringYearn home"/);
    assert.match(logo[2], /<img\b[^>]*\bsrc="\/logo\.png"/);
    assert.equal(logo[2].replace(/<[^>]*>/g, "").trim(), "");
  }
});

test("homepage sections are named by their headings and the showreel leads to the archive", () => {
  const home = read("index.html").split("</header>")[1].split("</main>")[0];
  assert.match(home, /<p class="editorial-hero-overline mono-label">VISUAL ARTIST &amp; EDITOR \/\/ TAIWAN<\/p>/);
  const headline = home.match(/<h1 id="hero-title"[^>]*>([\s\S]*?)<\/h1>/)?.[1];
  assert.ok(headline);
  assert.equal(headline.replace(/<[^>]*>/g, ""), "SPRING YEARN");
  assert.match(home, /<h1 id="hero-title"[^>]*aria-label="SPRING YEARN"/);
  const letters = [...headline.matchAll(/<span class="letter-slot"><span>([A-Z])<\/span><\/span>/g)];
  assert.equal(letters.map(([, glyph]) => glyph).join(""), "SPRINGYEARN");
  assert.doesNotMatch(home, /editorial-hero-actions/);
  const slides = [...home.matchAll(/<a\b[^>]*class="editorial-feature-link"[^>]*>[\s\S]*?<\/a>/g)];
  const previews = [...home.matchAll(/<button\b[^>]*class="feature-preview"[^>]*>/g)];
  assert.equal(previews.length, featuredWorkIds.length - 1);
  assert.doesNotMatch(home, /editorial-practice-intro|feature-position/);
  assert.deepEqual(slides.map(([slide]) => slide.match(/href="\/work\/(\d+)\/"/)?.[1]), featuredWorkIds);
  for (const [position, [slide]] of slides.entries()) {
    const work = projects.find(project => project.id === featuredWorkIds[position]);
    assert.ok(slide.includes('src="' + work.thumbnail + '"'));
    assert.ok(slide.includes(">" + work.title + "</h3>"));
    assert.equal(slide.includes('inert=""'), position > 0);
    if (position) assert.ok(previews[position - 1][0].includes("Show featured work: " + work.title));
  }
  for (const label of ["Previous featured work", "Pause slideshow", "Next featured work"]) {
    assert.ok(home.includes('aria-label="' + label + '"'));
  }
  for (const name of ["work", "profile", "history", "contact"]) {
    assert.ok(home.match(new RegExp('<section id="' + name + '"[^>]*aria-labelledby="' + name + '-title"')));
    assert.ok(home.includes('<h2 id="' + name + '-title">'));
  }
  assert.doesNotMatch(home, /class="editorial-index|class="editorial-facts/);
  const homeLinks = [...home.matchAll(/<a\b[^>]*>/g)].map(([tag]) => tag);
  const homeWorks = home.match(/<section id="work"[^>]*>[\s\S]*?<\/section>/)?.[0];
  const archiveEntries = homeLinks.filter(tag => tag.includes('href="/work/"'));
  assert.equal(archiveEntries.length, 1);
  assert.ok(homeWorks?.includes(archiveEntries[0]), "The archive link belongs in the Works section");
  const card = homeWorks.match(/<a\b[^>]*class="editorial-work-card"[^>]*>[\s\S]*?<\/a>/)?.[0];
  assert.ok(card?.startsWith(archiveEntries[0]));
  assert.match(card, /<img\b[^>]*\bsrc="\/works\/home-reel-poster\.webp/);
  assert.doesNotMatch(card, /class="editorial-work-archive"/);
  assert.match(card, /<h2 id="work-title"><span data-reveal-text="true">Explore Works<\/span><\/h2>/);
  const video = card.match(/<video\b[^>]*>/)?.[0];
  assert.ok(video);
  for (const attr of ["autoplay", "muted", "loop", "playsinline"]) {
    assert.match(video, new RegExp(`\\b${attr}=""`, "i"));
  }
  assert.match(video, /poster="\/works\/home-reel-poster\.webp/);
  assert.doesNotMatch(video, /\bsrc=/i, "Defer the MP4 until visibility, motion and data-saving preferences are checked");
  assert.doesNotMatch(homeWorks, /href="\/work\/\d+\//);
  const resourcesLink = homeWorks.match(/<a\b[^>]*id="lab"[^>]*>[\s\S]*?<\/a>/)?.[0];
  assert.match(resourcesLink, /href="\/resources\/"/);
  assert.match(resourcesLink, /Free project files and tools/);
  const annualReels = [...homeWorks.matchAll(/<a\b[^>]*href="https:\/\/youtu\.be\/([^"?]+)[^"]*"[^>]*>(\d{4})</g)];
  assert.deepEqual(annualReels.map(([, id, year]) => [year, id]), [
    ["2026", "XQLZiY20Omw"],
    ["2025", "nC9t-suMW7Y"],
    ["2024", "B97PZErKCOQ"],
  ]);
  for (const panel of ["editorial-showreel", "editorial-profile-intro", "editorial-brand", "editorial-practice",
    "editorial-history-heading", "editorial-event", "editorial-contact-info", "editorial-socials"]) {
    assert.ok([...home.matchAll(new RegExp(`class="${panel}"[^>]*>`, "g"))].some(([tag]) => tag.includes("data-reveal=")), panel);
  }
  assert.ok(home.includes('<h2 id="history-title"><span data-reveal-text="true">Milestones</span></h2>'));
  const timeline = home.match(/<ol class="editorial-timeline">[\s\S]*?<\/ol>/)?.[0];
  assert.ok(timeline);
  const entries = [...timeline.matchAll(/<li class="editorial-timeline-row"[^>]*>[\s\S]*?<\/li>/g)].map(([entry]) => entry);
  assert.equal(entries.length, 8);
  assert.ok(entries.every(entry => entry.includes('class="milestone-symbol"')));
  assert.ok(entries.at(-2).includes(">LATE 2026</strong>"));
  assert.ok(entries.at(-2).includes("<span>Commercial &amp; Freelance</span>"));
  assert.ok(entries.at(-2).includes('<h3><span data-reveal-text="true">$10,000+ in Editing Projects</span></h3>'));
  assert.ok(entries.at(-2).includes("<p>Cumulative earnings from independent and commercial editing projects officially exceeded $10,000 USD.</p>"));
  assert.ok(entries.at(-1).includes(">ONGOING</strong>"));
  assert.equal([...timeline.matchAll(/data-linked=""/g)].length, 3);
  const historyLinks = [...timeline.matchAll(/<a class="editorial-timeline-link" href="([^"]*)" target="_blank" rel="noreferrer"/g)];
  assert.deepEqual(historyLinks.map(([, href]) => href), [
    "https://youtu.be/ByVA3G0X1IU?si=8x4yM1sRhwDJtD0b",
    "https://youtube.com/@dfh-r6869?si=Ck2eNc0wMIyhQmBU",
    "https://x.com/ValorantEsports/status/2102684410382287046?s=20",
  ]);
});

test("LAB cards show short introductions while tool pages keep the full notes inline", () => {
  const html = read("lab/index.html").split("</header>")[1].split("</main>")[0];
  const summaries = JSON.parse(readFileSync(new URL("../app/lab/summaries.json", import.meta.url), "utf8"));
  const builds = JSON.parse(readFileSync(new URL("../app/lab/builds.json", import.meta.url), "utf8"));
  const cards = [...html.matchAll(/<article class="lab-card"[^>]*>[\s\S]*?<\/article>/g)].map(([card]) => decode(card));
  assert.equal(cards.length, labExperiments.length);
  assert.doesNotMatch(html, /lab-authorship-intro|class="lab-intro"/);
  for (const project of labExperiments) {
    const card = cards.find(markup => markup.includes('id="' + project.id.toLowerCase() + '"'));
    const summary = summaries[project.id];
    for (const lang of ["en", "zh", "ja", "ko", "ru", "vi"]) {
      assert.ok(summary[lang]?.trim(), project.id + " " + lang);
    }
    assert.ok(card.includes(summary.en) && !card.includes(project.body.en));
    assert.ok(card.includes('class="lab-download-total"'));
    assert.doesNotMatch(card, /<details|Project notes|lab-progress/);
    const page = decode(read(`share/lab/${project.id.toLowerCase()}/index.html`));
    const details = page.split('<details id="project-notes"')[1].split('</main>')[0];
    assert.match(details, /<summary>[\s\S]*?Project notes[\s\S]*?<\/summary>/);
    assert.ok(details.includes(project.body.en));
    if (project.checkpoint) assert.ok(details.includes(project.checkpoint.body.en));
    assert.equal(details.match(/class="lab-checkpoint-heading"/g)?.length, project.history.length);
    assert.equal(card.includes('class="lab-download-button"'), Boolean(builds[project.id]));
    assert.doesNotMatch(card, /<dialog|type="password"/, "Mount the card form only when requested");
  }
});

test("archive covers and titles lead to details while sharing stays in individual pages", () => {
  const work = read("work/index.html"), files = read("project-files/index.html");
  assert.ok(!work.includes('class="item-share-button"'));
  assert.ok(!files.includes('class="item-share-button"'));
  for (const project of projects) {
    assert.ok([...work.matchAll(/<a\b[^>]*>/g)].some(([tag]) => tag.includes('class="work-detail-link"') && tag.includes(`href="/work/${project.id}/"`)), project.id);
    assert.ok(read(`work/${project.id}/index.html`).includes('class="item-share-button"'));
  }
  for (const file of projectFiles) {
    assert.ok(files.includes(`href="/project-files/${file.id}/"`), file.id);
    assert.ok(read(`project-files/${file.id}/index.html`).includes('class="item-share-button"'));
  }
});

test("preview links explain their destination and Project Files retains one detail CTA per item", () => {
  const files = read("project-files/index.html");
  assert.ok(!files.includes('class="pf-detail-badge"'));
  assert.equal([...files.matchAll(/class="item-details-cta"/g)].length, projectFiles.length);
  assert.ok(read("work/01/index.html").includes("Watch on YouTube"));
  assert.ok(read("work/05/index.html").includes("Open on Instagram"));
  assert.ok(read("work/14/index.html").includes("Open full image"));
  assert.ok(read("project-files/500lbs/index.html").includes("Watch on YouTube"));
  for (const path of ["work/01", "work/05", "project-files/500lbs"]) {
    const html = read(path + "/index.html");
    assert.ok(html.includes("item-preview-caption"));
    assert.match(html, /<a class="item-preview-link[^"]*"[^>]*aria-label="[^"]*opens in a new tab"/);
  }
  assert.ok(!read("project-files/ratchet/index.html").includes('class="item-preview-play"'));
});

test("each gallery image reserves its natural aspect ratio before the file loads", async () => {
  for (const project of projects) {
    const html = read(`work/${project.id}/index.html`);
    for (const { src } of project.gallery ?? []) {
      const tag = html.match(/<img\b[^>]*>/g).find(image => image.includes(`src="${src}"`));
      const { width, height } = await sharp(readFileSync(new URL("../public" + src, import.meta.url))).metadata();
      assert.ok(tag.includes(`width="${width}"`) && tag.includes(`height="${height}"`), src);
    }
  }
});

test("local originals and gallery photos open in-page while external destinations stay external", () => {
  for (const project of projects) {
    const html = read(`work/${project.id}/index.html`);
    const links = [...html.matchAll(/<a\b[^>]*>/g)].map(([tag]) => decode(tag));
    const original = links.find(tag => tag.includes(`href="${project.href}"`));
    assert.ok(original, project.id);
    if (project.href.startsWith("https://")) {
      assert.match(original, /target="_blank"/, project.id);
    }
    for (const src of [project.href, ...(project.gallery ?? []).map(image => image.src)]) {
      if (!src.startsWith("/works/")) continue;
      const link = links.find(tag => tag.includes(`href="${src}"`));
      assert.ok(link, src);
      assert.doesNotMatch(link, /target="_blank"|opens in a new tab/, src);
      assert.match(link, /aria-haspopup="dialog"/, src);
    }
  }
});

test("local MP4 originals contain the complete media declared by their containers", () => {
  for (const { href } of projects) {
    if (!href.startsWith("/works/") || !href.endsWith(".mp4")) continue;
    const file = readFileSync(new URL("../out" + href, import.meta.url));
    let hasMedia = false;
    for (let pos = 0; pos < file.length;) {
      const size = file.readUInt32BE(pos);
      const type = file.toString("ascii", pos + 4, pos + 8);
      const bytes = size === 1 ? Number(file.readBigUInt64BE(pos + 8)) : size || file.length - pos;
      assert.ok(bytes >= 8 && pos + bytes <= file.length, `${href} has a truncated ${type} box`);
      if (type === "mdat") hasMedia = true;
      pos += bytes;
    }
    assert.ok(hasMedia, href);
  }
});
