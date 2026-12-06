import { useEffect, useRef, useState } from 'react';
import { Zap } from 'lucide-react';
import { useNavigationStore } from '../../stores/useNavigationStore';

const MAX_RADIUS = 38;

function detectTouchViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.innerWidth < 768
  );
}

export function VirtualJoystick() {
  const mode = useNavigationStore((s) => s.mode);
  const isSprinting = useNavigationStore((s) => s.isSprinting);
  const setJoystick = useNavigationStore((s) => s.setJoystick);
  const setSprinting = useNavigationStore((s) => s.setSprinting);

  const baseRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [showTouchUi, setShowTouchUi] = useState(detectTouchViewport);
  const activePointerId = useRef<number | null>(null);
  const sprintPointerId = useRef<number | null>(null);

  useEffect(() => {
    const update = () => setShowTouchUi(detectTouchViewport());
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  if (mode !== 'free' || !showTouchUi) return null;

  const updateFromClient = (clientX: number, clientY: number) => {
    const rect = baseRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    setJoystick(dx / MAX_RADIUS, -dy / MAX_RADIUS);
  };

  const resetStick = () => {
    activePointerId.current = null;
    setKnob({ x: 0, y: 0 });
    setJoystick(0, 0);
  };

  const endSprint = (pointerId?: number) => {
    if (pointerId !== undefined && sprintPointerId.current !== pointerId) return;
    sprintPointerId.current = null;
    setSprinting(false);
  };

  return (
    <>
      <div
        className="pointer-events-auto fixed z-30 flex flex-col items-center gap-1.5"
        style={{
          bottom: 'max(6.25rem, calc(env(safe-area-inset-bottom) + 5rem))',
          left: 'max(1rem, env(safe-area-inset-left))',
        }}
      >
        <div
          ref={baseRef}
          onPointerDown={(e) => {
            e.stopPropagation();
            if (activePointerId.current !== null) return;
            activePointerId.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateFromClient(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (activePointerId.current !== e.pointerId) return;
            e.stopPropagation();
            updateFromClient(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (activePointerId.current !== e.pointerId) return;
            e.stopPropagation();
            resetStick();
          }}
          onPointerCancel={(e) => {
            if (activePointerId.current === e.pointerId) resetStick();
          }}
          className="relative flex h-24 w-24 touch-none items-center justify-center rounded-full border-2 border-[#FDF8F3]/75 bg-[#4A3228]/50 shadow-lg backdrop-blur-md"
        >
          <div
            className="h-10 w-10 rounded-full bg-[#FDF8F3]/95 shadow-md transition-transform duration-75"
            style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
          />
        </div>
        <span className="rounded-full bg-[#4A3228]/70 px-2.5 py-0.5 text-[10px] font-medium text-[#FDF8F3] backdrop-blur">
          Di chuyển
        </span>
      </div>

      <div
        className="pointer-events-auto fixed z-30 flex flex-col items-center gap-1"
        style={{
          bottom: 'max(6.75rem, calc(env(safe-area-inset-bottom) + 5.5rem))',
          right: 'max(1rem, env(safe-area-inset-right))',
        }}
      >
        <button
          type="button"
          aria-label="Giữ để đi nhanh"
          onPointerDown={(e) => {
            e.stopPropagation();
            sprintPointerId.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            setSprinting(true);
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            endSprint(e.pointerId);
          }}
          onPointerCancel={(e) => endSprint(e.pointerId)}
          className={`flex h-14 w-14 touch-none items-center justify-center rounded-full border-2 shadow-lg backdrop-blur-md transition ${
            isSprinting
              ? 'scale-95 border-[#FFF2D6] bg-[#C95F73] text-white'
              : 'border-[#FDF8F3]/75 bg-[#4A3228]/55 text-[#FDF8F3]'
          }`}
        >
          <Zap className="h-5 w-5" />
        </button>
        <span className="rounded-full bg-[#4A3228]/70 px-2 py-0.5 text-[10px] font-medium text-[#FDF8F3] backdrop-blur">
          Đi nhanh
        </span>
      </div>
    </>
  );
}
