import { useEffect, useMemo, useRef } from 'react';
import { renderHomeHero } from '../homeHero';
import { getPixelIcons } from '../pixelIcons';
import { beamSpeedMultiplier, type PrismSettings } from '../settings';

interface HomeScreenProps {
  settings: PrismSettings;
  campaignCompletedCount: number;
  campaignTotalCount: number;
  onStartCampaign: () => void;
  onOpenTutorial: () => void;
  onOpenCreate: () => void;
  onOpenSettings: () => void;
}

export function HomeScreen({
  settings,
  campaignCompletedCount,
  campaignTotalCount,
  onStartCampaign,
  onOpenTutorial,
  onOpenCreate,
  onOpenSettings,
}: HomeScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const icons = useMemo(() => getPixelIcons(), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const syncSize = () => {
      canvas.width = Math.max(320, window.innerWidth);
      canvas.height = Math.max(320, window.innerHeight);
    };
    syncSize();
    window.addEventListener('resize', syncSize);

    const speedMult = beamSpeedMultiplier(settings.beamSpeed);
    let rafId = 0;
    const loop = (t: number) => {
      renderHomeHero(ctx, canvas.width, canvas.height, t, speedMult, settings.showGrid);
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('resize', syncSize);
      window.cancelAnimationFrame(rafId);
    };
  }, [settings.beamSpeed, settings.showGrid]);

  return (
    <div className="home-screen">
      <canvas
        id="homeCanvas"
        ref={canvasRef}
        className="pixel-canvas fixed inset-0 h-full w-full"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col items-center gap-6 px-4">
        {/* Crisp centered pixel-bevelled logo lockup with 4-wavelength corner studs */}
        <div className="pixel-lockup w-[280px] px-5 py-4 text-center">
          <span className="pointer-events-none absolute top-1.5 left-1.5 h-1.5 w-1.5 bg-[#ffffff]" aria-hidden="true" />
          <span className="pointer-events-none absolute top-1.5 right-1.5 h-1.5 w-1.5 bg-[#00f0ff]" aria-hidden="true" />
          <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-1.5 w-1.5 bg-[#f042ff]" aria-hidden="true" />
          <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-1.5 w-1.5 bg-[#ffae24]" aria-hidden="true" />

          <h1 className="font-pixel pixel-title-shadow text-[40px] leading-none font-bold tracking-[0.18em] pl-[0.18em] text-[#f2f5f9]">
            PRISM
          </h1>
          <div className="mx-auto my-3 h-[2px] w-full bg-[#2a3240]" aria-hidden="true" />
          <p className="font-pixel text-[10px] leading-[1.4] tracking-[0.06em] text-[#a3b0c2] uppercase">
            Optical Sandbox &amp; Level Creator
          </p>
        </div>

        {/* 4 uniform 280x48px pixel-bevel menu buttons with matching 16x16 pixel sprites */}
        <nav className="home-menu" aria-label="Main menu">
          <button
            type="button"
            onClick={onStartCampaign}
            className="home-btn primary relative flex items-center justify-center"
          >
            <img
              src={icons.play}
              alt=""
              width={16}
              height={16}
              className="pixel-sprite absolute left-4 h-4 w-4 shrink-0"
            />
            <span>Start</span>
            {campaignCompletedCount > 0 && (
              <span className="font-pixel absolute right-3 text-[10px] text-[#e2e8f0]">
                {campaignCompletedCount}/{campaignTotalCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenTutorial}
            className="home-btn relative flex items-center justify-center"
          >
            <img
              src={icons.book}
              alt=""
              width={16}
              height={16}
              className="pixel-sprite absolute left-4 h-4 w-4 shrink-0"
            />
            <span>Tutorial</span>
          </button>

          <button
            type="button"
            onClick={onOpenCreate}
            className="home-btn relative flex items-center justify-center"
          >
            <img
              src={icons.hammer}
              alt=""
              width={16}
              height={16}
              className="pixel-sprite absolute left-4 h-4 w-4 shrink-0"
            />
            <span>Create</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="home-btn relative flex items-center justify-center"
          >
            <img
              src={icons.gear}
              alt=""
              width={16}
              height={16}
              className="pixel-sprite absolute left-4 h-4 w-4 shrink-0"
            />
            <span>Settings</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
