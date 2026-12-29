"use client";

import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Dialog } from "radix-ui";
import { X } from "lucide-react";
import { useSiteLanguage } from "../site-language";
import "./media-viewer.css";

type Player = RefObject<HTMLVideoElement | null>;

// Keep a single decoder, timeline and set of native controls. Reserve its
// inline space until the player is back so the page cannot jump underneath.
function ExpandedVideo({ player }: { player: Player }) {
  const slot = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const video = player.current;
    const inline = video?.parentElement;
    const stage = slot.current;
    if (!video || !inline || !stage) return;

    const place = (parent: HTMLElement & { moveBefore?: (node: Node, child: Node | null) => void }) => {
      if (parent.moveBefore && parent.isConnected && video.isConnected) {
        parent.moveBefore(video, null);
      } else {
        const playing = !video.paused && !video.ended;
        parent.append(video);
        if (playing) void video.play().catch(() => {});
      }
    };

    const height = inline.style.height;
    inline.style.height = inline.getBoundingClientRect().height + "px";
    place(stage);
    return () => {
      place(inline);
      inline.style.height = height;
    };
  }, [player]);

  return <div className="work-viewer-video" ref={slot} />;
}

type Props = {
  src: string;
  title: string;
  className: string;
  children: ReactNode;
  player?: Player;
};

export function MediaViewer({ src, title, className, children, player }: Props) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLAnchorElement>(null);
  const { translate } = useSiteLanguage();
  const label = translate(player ? "Enlarge video" : "Open full image");
  const name = translate(title);
  return <Dialog.Root open={open} onOpenChange={next => { if (!next) setOpen(false); }}>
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
      <Dialog.Overlay className="work-viewer-backdrop" />
      <Dialog.Content className="work-viewer" aria-describedby={undefined}
        onCloseAutoFocus={event => {
          // Returning focus must not center a partly visible thumbnail.
          event.preventDefault();
          trigger.current?.focus({ preventScroll: true });
        }}
        onClick={event => { if (event.target === event.currentTarget) setOpen(false); }}>
        <Dialog.Title className="sr-only">{name}</Dialog.Title>
        <Dialog.Close className="work-viewer-close" aria-label={translate("Close")}>
          <X aria-hidden="true" />
        </Dialog.Close>
        {player ? <ExpandedVideo player={player} /> : (
          <img src={src} alt={name} onLoad={({ currentTarget: image }) => {
            image.style.setProperty("--art-ratio", String(image.naturalWidth / image.naturalHeight));
          }} />
        )}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
