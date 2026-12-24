import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { TEMPLE_CHAMBERS } from '../../content/gallery';
import { getLenis, prefersReducedMotion } from '../../lib/motion';
import ShowcaseStage from '../ShowcaseStage';
import { TempleScene } from './TempleScene';

gsap.registerPlugin(ScrollTrigger);

type Props = {
  onOpen: (photoIndex: number, from: HTMLElement) => void;
  held: boolean;
};

export default function TempleShowcase({ onOpen, held }: Props) {
  const [fallback, setFallback] = useState(() => prefersReducedMotion());
  const [ready, setReady] = useState(false);
  const [room, setRoom] = useState(0);
  const [hintVisible, setHintVisible] = useState(true);

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const daylightRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<TempleScene | null>(null);
  const stRef = useRef<ScrollTrigger | null>(null);
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  useEffect(() => {
    sceneRef.current?.setHeld(held);
  }, [held]);

  useEffect(() => {
    if (fallback) return;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const nav = document.querySelector<HTMLElement>('[data-site-nav]');
    const setNav = (show: boolean) => {
      if (!nav) return;
      nav.style.opacity = show ? '1' : '0';
      nav.style.pointerEvents = show ? '' : 'none';
    };

    let scene: TempleScene;
    try {
      scene = new TempleScene(canvas, stage, {
        onReady: () => setReady(true),
        onRoomChange: (idx) => setRoom(idx),
        onOpenPhoto: (galleryIdx) => {
          if (canvasRef.current) onOpenRef.current(galleryIdx, canvasRef.current);
        },
        onDaylight: (amount) => {
          const el = daylightRef.current;
          if (!el) return;
          el.style.opacity = String(amount);
          el.style.visibility = amount > 0.005 ? 'visible' : 'hidden';
          // the dark captions and buttons leave with the dark
          const hud = hudRef.current;
          if (hud) {
            hud.style.opacity = String(1 - amount);
            hud.style.visibility = amount > 0.95 ? 'hidden' : 'visible';
          }
        },
      });
      sceneRef.current = scene;
    } catch {
      setFallback(true);
      return;
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        scene.setActive(entry.isIntersecting);
      },
      { rootMargin: '150px 0px' },
    );
    io.observe(stage);

    const st = ScrollTrigger.create({
      trigger: stage,
      start: 'top top',
      end: () => `+=${Math.round(window.innerHeight * (window.innerWidth < 768 ? 3.8 : 5.2))}`,
      pin: true,
      scrub: 0.6,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onToggle: (self) => {
        setNav(!self.isActive);
      },
      onUpdate: (self) => {
        scene.setProgress(self.progress);
        if (barRef.current) {
          barRef.current.style.transform = `scaleX(${self.progress.toFixed(4)})`;
        }
        setHintVisible(self.progress < 0.04);
      },
    });
    stRef.current = st;

    return () => {
      setNav(true);
      st.kill();
      stRef.current = null;
      io.disconnect();
      scene.dispose();
      sceneRef.current = null;
    };
  }, [fallback]);

  const scrollToY = (y: number) => {
    const lenis = getLenis();
    if (lenis) {
      lenis.scrollTo(y, { duration: 0.9 });
    } else {
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  const jumpToRoom = (index: number) => {
    const st = stRef.current;
    const scene = sceneRef.current;
    if (!st || !scene) return;
    const p = scene.roomProgress(index);
    scrollToY(st.start + (st.end - st.start) * p);
  };

  const skipTemple = () => {
    const st = stRef.current;
    if (!st) return;
    scrollToY(st.end + 8);
  };

  if (fallback) {
    return <ShowcaseStage onOpen={onOpen} held={held} />;
  }

  const current = TEMPLE_CHAMBERS[room] ?? TEMPLE_CHAMBERS[0];

  return (
    <div ref={stageRef} className="temple-stage" data-torch="dark">
      <canvas
        ref={canvasRef}
        className="temple-canvas"
        aria-label="Interactive 3D temple walkthrough with LeadCS 12.0 photos on the walls"
      />

      {!ready && (
        <div className="temple-loading" aria-live="polite">
          <span>Lighting the torches…</span>
        </div>
      )}

      <div ref={daylightRef} className="temple-daylight" aria-hidden="true" />

      <div ref={hudRef} className="temple-hud">
        <div className="temple-top">
          <p className={`temple-hint ${hintVisible ? '' : 'temple-hint--hidden'}`}>
            Scroll to walk · Click any photo
          </p>
          <button type="button" onClick={skipTemple} className="temple-skip">
            Skip walkthrough
          </button>
        </div>

        <div className="temple-bottom">
          <div className="temple-caption">
            <p className="temple-caption__title font-monument">{current.title}</p>
            <p className="temple-caption__line">{current.line}</p>
          </div>

          <div className="temple-tabs" role="tablist" aria-label="Temple chambers">
            {TEMPLE_CHAMBERS.map((ch, i) => (
              <button
                key={ch.title}
                type="button"
                role="tab"
                aria-selected={i === room}
                onClick={() => jumpToRoom(i)}
                className={`temple-tab ${i === room ? 'temple-tab--active' : ''}`}
              >
                {ch.title}
              </button>
            ))}
          </div>

          <div className="temple-progress" aria-hidden="true">
            <div ref={barRef} className="temple-progress__bar" />
          </div>
        </div>
      </div>
    </div>
  );
}
