import { useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowRight, Minus, Plus, X } from "lucide-react";
import { clampGalleryZoom } from "@/lib/galleryZoom";

interface Photo { url: string; alt: string; }

export default function GalleryPhotoViewer({ photos, initialIndex, onClose }: {
  photos: Photo[];
  initialIndex: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);
  const photo = photos[index];
  const changePhoto = (direction: number) => {
    setIndex((current) => (current + direction + photos.length) % photos.length);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };
  const changeZoom = (value: number) => {
    const next = clampGalleryZoom(value);
    setZoom(next);
    if (next === 1) setPan({ x: 0, y: 0 });
  };
  const control = "flex h-11 w-11 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-sm focus-visible:outline-2 focus-visible:outline-accent";

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[100] bg-background" />
        <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-[101] overflow-hidden bg-background outline-hidden"
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") changePhoto(-1);
            if (event.key === "ArrowRight") changePhoto(1);
            if (event.key === "+" || event.key === "=") changeZoom(zoom + 0.5);
            if (event.key === "-") changeZoom(zoom - 0.5);
          }}>
          <Dialog.Title className="sr-only">Product photo viewer</Dialog.Title>
          <div className="absolute left-5 top-6 z-10 font-body text-sm" aria-live="polite">{index + 1}/{photos.length}</div>
          <Dialog.Close aria-label="Close photo viewer" className={`${control} absolute right-4 top-4 z-10`}><X size={20} /></Dialog.Close>
          <div data-testid="zoom-photo-surface" className={`absolute inset-0 flex items-center justify-center overflow-hidden ${zoom > 1 ? "cursor-grab active:cursor-grabbing touch-none" : "cursor-zoom-in"}`}
            onDoubleClick={() => changeZoom(zoom === 1 ? 2 : 1)}
            onPointerDown={(event) => {
              if (zoom <= 1) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = { x: event.clientX, y: event.clientY, startX: pan.x, startY: pan.y };
            }}
            onPointerMove={(event) => {
              if (!drag.current) return;
              const bounds = event.currentTarget.getBoundingClientRect();
              const limitX = bounds.width * (zoom - 1) / 2;
              const limitY = bounds.height * (zoom - 1) / 2;
              setPan({ x: Math.max(-limitX, Math.min(limitX, drag.current.startX + event.clientX - drag.current.x)), y: Math.max(-limitY, Math.min(limitY, drag.current.startY + event.clientY - drag.current.y)) });
            }}
            onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
            {photo && <img src={photo.url} alt={photo.alt} width={1080} height={1920} draggable={false} className="h-full w-full object-contain select-none" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }} />}
          </div>
          {photos.length > 1 && <>
            <button aria-label="Previous enlarged photo" onClick={() => changePhoto(-1)} className={`${control} absolute left-4 top-1/2 z-10 -translate-y-1/2`}><ArrowLeft size={20} /></button>
            <button aria-label="Next enlarged photo" onClick={() => changePhoto(1)} className={`${control} absolute right-4 top-1/2 z-10 -translate-y-1/2`}><ArrowRight size={20} /></button>
          </>}
          <div className="absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-3 rounded-full border border-border bg-background px-3 py-2">
            <button aria-label="Zoom out" disabled={zoom === 1} onClick={() => changeZoom(zoom - 0.5)} className={`${control} disabled:opacity-40`}><Minus size={18} /></button>
            <output aria-label="Photo zoom" className="w-12 text-center font-body text-sm">{Math.round(zoom * 100)}%</output>
            <button aria-label="Zoom in" disabled={zoom === 4} onClick={() => changeZoom(zoom + 0.5)} className={`${control} disabled:opacity-40`}><Plus size={18} /></button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}