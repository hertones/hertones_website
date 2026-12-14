import { useEffect, useRef, useState } from "react";

interface HoverVideoProps {
  src: string;
  poster: string;
  alt: string;
  className?: string;
  /** Play the video on its own as soon as the card reaches the viewport, on every
   *  screen. Without it the video plays on hover (desktop) or tap (touch). */
  autoPlay?: boolean;
}

/** Shows a still poster; plays the video on hover (desktop) or tap (touch).
 *  The video file starts downloading as soon as the card nears the viewport,
 *  so playback begins instantly with no loading gap. */
const HoverVideo = ({ src, poster, alt, className, autoPlay = false }: HoverVideoProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLVideoElement>(null);
  const wantPlay = useRef(false);
  const [loaded, setLoaded] = useState(autoPlay);
  const [playing, setPlaying] = useState(false);

  // Preload the video file when the card approaches the viewport.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setLoaded(true);
          io.disconnect();
        }
      },
      { rootMargin: "400px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Play once the file is ready: on its own when asked, otherwise on hover or tap.
  useEffect(() => {
    if (!loaded) return;
    if (autoPlay || wantPlay.current) void ref.current?.play().catch(() => undefined);
  }, [loaded, autoPlay]);

  // Autoplaying videos resume when the tab comes back into view.
  useEffect(() => {
    if (!autoPlay) return;
    const resume = () => {
      if (document.visibilityState === "visible") void ref.current?.play().catch(() => undefined);
    };
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("pageshow", resume);
    return () => {
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", resume);
    };
  }, [autoPlay]);

  const play = () => {
    wantPlay.current = true;
    setLoaded(true);
    const v = ref.current;
    if (v && v.src) void v.play().catch(() => undefined);
  };

  const stop = () => {
    wantPlay.current = false;
    const v = ref.current;
    if (v) {
      v.pause();
      v.currentTime = 0;
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full"
      onPointerEnter={(e) => !autoPlay && e.pointerType === "mouse" && play()}
      onPointerLeave={(e) => !autoPlay && e.pointerType === "mouse" && stop()}
      onClick={() => {
        if (autoPlay) return;
        if (window.matchMedia("(hover: hover)").matches) return;
        if (playing) stop();
        else play();
      }}
    >
      <video
        ref={ref}
        src={loaded ? src : undefined}
        className={className}
        muted
        loop
        autoPlay={autoPlay}
        onCanPlay={() => {
          if (autoPlay || wantPlay.current) void ref.current?.play().catch(() => undefined);
        }}
        playsInline
        preload={loaded ? "auto" : "none"}
        onPlaying={() => setPlaying(true)}
        onPause={() => {
          // An autoplaying video must never sit still: resume whenever it pauses.
          if (autoPlay) void ref.current?.play().catch(() => undefined);
          else setPlaying(false);
        }}
        aria-label={alt}
      />
      <img
        src={poster}
        alt={alt}
        loading="lazy"
        decoding="async"
        width={928}
        height={1152}
        className={`${className} absolute inset-0 ${playing ? "opacity-0" : "opacity-100"}`}
      />
    </div>
  );
};

export default HoverVideo;
