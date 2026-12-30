"use client";

import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Dialog } from "radix-ui";
import { X } from "lucide-react";
import { useSiteLanguage } from "../site-language";
import { viewerMotion } from "./viewer-motion";
import "./media-viewer.css";

type Player = RefObject<HTMLVideoElement | null>;

// Keep the same decoder, playback position and native controls in both views.
function placeVideo(video: HTMLVideoElement, parent: HTMLElement & { moveBefore?: (node: Node, child: Node | null) => void }) {
  if (parent.moveBefore && parent.isConnected && video.isConnected) {
    parent.moveBefore(video, null);
  } else {
    const playing = !video.paused && !video.ended;
    parent.append(video);
    if (playing) void video.play().catch(() => {});
  }
}

type Props = {
  src: string;
  title: string;
  className: string;
  children: ReactNode;
  player?: Player;
};

type Motion = ReturnType<typeof viewerMotion>;

function ViewerMedia({ src, title, player, trigger, backdrop, button, motion }: Pick<Props, "src" | "title" | "player"> & {
  trigger: RefObject<HTMLAnchorElement | null>;
  backdrop: RefObject<HTMLDivElement | null>;
  button: RefObject<HTMLButtonElement | null>;
  motion: RefObject<Motion | null>;
}) {
  const slot = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  useLayoutEffect(() => {
    const video = player?.current;
    const media = video ?? image.current;
    const origin = video ? video.parentElement : trigger.current?.querySelector("img");
    if (!media || !origin) return;

    if (video && slot.current) placeVideo(video, slot.current);
    origin.setAttribute("data-viewer-source", "");
    if (backdrop.current && button.current) {
      motion.current = viewerMotion(media, origin, backdrop.current, button.current);
    }
    return () => {
      motion.current?.dispose();
      motion.current = null;
      if (video) placeVideo(video, origin);
      origin.removeAttribute("data-viewer-source");
    };
  }, [player, trigger, backdrop, button, motion]);

  return player ? <div className="work-viewer-video" ref={slot} /> : <img ref={image} src={src} alt={title} />;
}

export function MediaViewer({ src, title, className, children, player }: Props) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLAnchorElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const motion = useRef<Motion | null>(null);
  function close() {
    if (motion.current) motion.current.close(() => setOpen(false));
    else setOpen(false);
  }
  const { translate } = useSiteLanguage();
  const label = translate(player ? "Enlarge video" : "Open full image");
  const name = translate(title);
  return <Dialog.Root open={open} onOpenChange={next => { if (!next) close(); }}>
    <Dialog.Trigger asChild>
      <a ref={trigger} className={className} href={src} aria-label={name + " — " + label}
        onClick={event => {
          // Preserve explicit new-tab shortcuts and the non-scripted link.
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          setOpen(true);
        }}>{children}</a>
    </Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay ref={backdrop} className="work-viewer-backdrop" />
      <Dialog.Content className="work-viewer" aria-describedby={undefined}
        onCloseAutoFocus={event => {
          // Returning focus must not center a partly visible thumbnail.
          event.preventDefault();
          trigger.current?.focus({ preventScroll: true });
        }}
        onClick={event => { if (event.target === event.currentTarget) close(); }}>
        <Dialog.Title className="sr-only">{name}</Dialog.Title>
        <Dialog.Close ref={button} className="work-viewer-close" aria-label={translate("Close")}>
          <X aria-hidden="true" />
        </Dialog.Close>
        <ViewerMedia src={src} title={name} player={player} trigger={trigger} backdrop={backdrop} button={button} motion={motion} />
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
