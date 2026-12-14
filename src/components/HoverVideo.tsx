import { useEffect, useRef, useState } from "react";

interface HoverVideoProps {
  src: string;
  poster: string;
  alt: string;
  className?: string;
  /** On phones and tablets (below the desktop breakpoint) the video plays on its
   *  own, with no hover needed. Desktop keeps the hover-to-play behaviour. */
  autoPlayOnSmallScreens?: boolean;
}

/** Below this width the screen is a phone or a tablet (Tailwind's lg breakpoint). */
const SMALL_SCREEN_QUERY = "(max-width: 1023.98px)";

/** Shows a still poster; plays the video on hover (desktop) or tap (touch).
 *  The video file starts downloading as soon as the card nears the viewport,
 *  so playback begins instantly with no loading gap. */
const HoverVideo = ({
  src,
  poster,
  alt,
  className,
  autoPlayOnSmallScreens = false,
}: HoverVideoProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLVideoElement>(null);
  const wantPlay = useRef(false);
  const [loaded, setLoaded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [smallScreen, setSmallScreen] = useState(false);

  const autoPlay = autoPlayOnSmallScreens && smallScreen;

  // Track whether we're on a phone or tablet rather than a desktop.
  useEffect(() => {
    const mq = window.matchMedia(SMALL_SCREEN_QUERY);
    const update = () => setSmallScreen(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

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

  // Play once the file is ready: automatically on phones/tablets, on hover on desktop.
  useEffect(() => {
    if (!loaded) return;
    if (autoPlay || wantPlay.current) void ref.current?.play().catch(() => undefined);
  }, [loaded, autoPlay]);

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
      onPointerEnter={(e) => e.pointerType === "mouse" && play()}
      onPointerLeave={(e) => e.pointerType === "mouse" && stop()}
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
        playsInline
        preload={loaded ? "auto" : "none"}
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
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
