import React, {useEffect, useRef, useState} from 'react';
import {getConfig, getHudItemRect} from './constants';
import type {HudControlId, HudSettings} from './types';

export interface TouchState {
  stickX: number; // raw -1..1
  stickY: number;
  stickActive: boolean;
  aimDeltaX: number;
  aimDeltaY: number;
  aimDragging: boolean;
  held: Record<string, boolean>;
  taps: Record<string, number>;
  usingTouch: boolean;
}

const isCoarsePointer = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches ?? false);

export const createTouchState = (
  usingTouch = isCoarsePointer(),
): TouchState => ({
  stickX: 0,
  stickY: 0,
  stickActive: false,
  aimDeltaX: 0,
  aimDeltaY: 0,
  aimDragging: false,
  held: {},
  taps: {},
  usingTouch,
});

/**
 * Input-following touch controls visibility:
 * shown on coarse pointers & touch/pen; hidden on mouse click & non-input keydown.
 */
export function useTouchMode(
  touch: React.MutableRefObject<TouchState>,
): boolean {
  const [showTouchControls, setShowTouchControls] = useState(isCoarsePointer);

  useEffect(() => {
    touch.current.usingTouch = isCoarsePointer();
    let deferredTouch: boolean | null = null;
    let flushTimer = 0;

    const clearDeferred = () => {
      deferredTouch = null;
      if (flushTimer) {
        window.clearTimeout(flushTimer);
        flushTimer = 0;
      }
    };

    const clearActiveTouches = () => {
      Object.assign(touch.current, {
        stickX: 0,
        stickY: 0,
        stickActive: false,
        aimDeltaX: 0,
        aimDeltaY: 0,
        aimDragging: false,
        held: {},
        taps: {},
      });
    };

    const onPointerDown = (e: PointerEvent) => {
      const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
      touch.current.usingTouch = isTouch;
      if (!isTouch) clearActiveTouches();
      const inModal = (e.target as Element | null)?.closest?.(
        '[data-playground-modal="true"], [data-overlay-container], dialog, [role="dialog"]',
      );
      if (inModal) {
        if (flushTimer) {
          window.clearTimeout(flushTimer);
          flushTimer = 0;
        }
        deferredTouch = isTouch;
        return;
      }
      clearDeferred();
      setShowTouchControls(isTouch);
    };

    const flushNow = () => {
      if (deferredTouch === null) return;
      const next = deferredTouch;
      clearDeferred();
      if (!next) clearActiveTouches();
      setShowTouchControls(next);
    };

    const scheduleFallbackFlush = () => {
      if (deferredTouch === null) return;
      if (flushTimer) window.clearTimeout(flushTimer);
      flushTimer = window.setTimeout(flushNow, 120);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        e.isComposing ||
        e.keyCode === 229 ||
        el?.isContentEditable ||
        el?.closest?.('input, textarea, select')
      ) {
        return;
      }
      if (
        e.key === 'Unidentified' ||
        e.key.startsWith('AudioVolume') ||
        e.key.startsWith('Media')
      ) {
        return;
      }
      clearDeferred();
      touch.current.usingTouch = false;
      clearActiveTouches();
      setShowTouchControls(false);
    };

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('click', flushNow, false);
    window.addEventListener('pointerup', scheduleFallbackFlush, true);
    window.addEventListener('pointercancel', scheduleFallbackFlush, true);
    window.addEventListener('blur', flushNow);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      clearDeferred();
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('click', flushNow, false);
      window.removeEventListener('pointerup', scheduleFallbackFlush, true);
      window.removeEventListener('pointercancel', scheduleFallbackFlush, true);
      window.removeEventListener('blur', flushNow);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [touch]);

  return showTouchControls;
}

export function useTouchReset(
  touch: React.MutableRefObject<TouchState>,
  resetKey?: unknown,
  showTouchControls?: boolean,
  isGameMenuOpen?: boolean,
) {
  useEffect(() => {
    touch.current = createTouchState(touch.current.usingTouch);
  }, [touch, resetKey, isGameMenuOpen]);

  useEffect(() => {
    if (showTouchControls === false) {
      touch.current = createTouchState(touch.current.usingTouch);
    }
  }, [touch, showTouchControls]);

  useEffect(() => {
    const reset = () => {
      touch.current = createTouchState(touch.current.usingTouch);
    };
    const onVisibility = () => {
      if (document.hidden) reset();
    };
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', reset);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [touch]);
}

export function shapeStick(
  x: number,
  y: number,
  deadZone = 0.14,
  expo = 1.5,
) {
  const r = Math.hypot(x, y);
  if (r <= deadZone) return {x: 0, y: 0};
  const k = Math.pow(Math.min(1, (r - deadZone) / (1 - deadZone)), expo) / r;
  return {x: x * k, y: y * k};
}

export function approach(
  current: number,
  target: number,
  rate: number,
  dt: number,
) {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

const showPressed = (el: HTMLElement, pressed: boolean) => {
  el.style.opacity = pressed ? '0.9' : '';
};

export function FloatingStick({
  touch,
  radius = 58,
  axis = 'xy',
  className = '',
  style,
}: {
  touch: React.MutableRefObject<TouchState>;
  radius?: number;
  axis?: 'xy' | 'x';
  className?: string;
  style?: React.CSSProperties;
}) {
  const pointerId = useRef<number | null>(null);
  const origin = useRef({x: 0, y: 0});
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);

  const centerStick = () => {
    Object.assign(touch.current, {stickX: 0, stickY: 0, stickActive: false});
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate(0px, 0px)';
    }
  };

  useEffect(
    () => () => {
      Object.assign(touch.current, {stickX: 0, stickY: 0, stickActive: false});
    },
    [touch],
  );

  const release = (e: React.PointerEvent) => {
    if (e.pointerId !== pointerId.current) return;
    pointerId.current = null;
    centerStick();
    if (baseRef.current) {
      Object.assign(baseRef.current.style, {left: '50%', top: '50%'});
    }
  };

  return (
    <div
      aria-label="عصا الحركة"
      data-testid="mobile-joystick"
      className={`absolute touch-none select-none pointer-events-auto ${className}`}
      style={{WebkitTouchCallout: 'none', ...style}}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.stopPropagation();
        pointerId.current = e.pointerId;
        if (e.currentTarget.isConnected) {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {}
        }
        origin.current = {x: e.clientX, y: e.clientY};
        const rect = e.currentTarget.getBoundingClientRect();
        const half = 56;
        if (baseRef.current) {
          const cx = Math.max(
            half,
            Math.min(Math.max(half, rect.width - half), e.clientX - rect.left),
          );
          const cy = Math.max(
            half,
            Math.min(Math.max(half, rect.height - half), e.clientY - rect.top),
          );
          baseRef.current.style.left = `${cx}px`;
          baseRef.current.style.top = `${cy}px`;
        }
        centerStick();
        touch.current.stickActive = true;
      }}
      onPointerMove={(e) => {
        if (e.pointerId !== pointerId.current) return;
        const dx = e.clientX - origin.current.x;
        const dy = axis === 'x' ? 0 : e.clientY - origin.current.y;
        const len = Math.hypot(dx, dy);
        const k = len > radius ? radius / len : 1;
        touch.current.stickX = (dx * k) / radius;
        touch.current.stickY = (dy * k) / radius;
        if (knobRef.current) {
          knobRef.current.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
        }
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}>
      <div
        ref={baseRef}
        className="absolute -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border-2 border-amber-300/70 bg-slate-900/50 opacity-65 shadow-lg"
        style={{left: '50%', top: '50%'}}>
        <div
          ref={knobRef}
          className="absolute left-1/2 top-1/2 -ml-6 -mt-6 w-12 h-12 rounded-full bg-amber-300/85 border border-white/80 shadow"
        />
      </div>
    </div>
  );
}

export function HoldButton({
  touch,
  name,
  className = '',
  style,
  children,
}: {
  touch: React.MutableRefObject<TouchState>;
  name: string;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}) {
  const pointerId = useRef<number | null>(null);
  const lastPos = useRef({x: 0, y: 0});

  useEffect(
    () => () => {
      touch.current.held[name] = false;
    },
    [touch, name],
  );

  const release = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerId !== pointerId.current) return;
    pointerId.current = null;
    touch.current.held[name] = false;
    if (name === 'fire') {
      touch.current.aimDragging = false;
    }
    showPressed(e.currentTarget, false);
  };

  return (
    <button
      type="button"
      className={`touch-none select-none pointer-events-auto opacity-65 ${className}`}
      style={{WebkitTouchCallout: 'none', ...style}}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.stopPropagation();
        pointerId.current = e.pointerId;
        lastPos.current = {x: e.clientX, y: e.clientY};
        if (e.currentTarget.isConnected) {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {}
        }
        touch.current.held[name] = true;
        touch.current.taps[name] = (touch.current.taps[name] ?? 0) + 1;
        if (name === 'fire') {
          touch.current.aimDragging = true;
        }
        showPressed(e.currentTarget, true);
      }}
      onPointerMove={(e) => {
        if (e.pointerId !== pointerId.current || name !== 'fire') return;
        const dx = e.clientX - lastPos.current.x;
        const dy = e.clientY - lastPos.current.y;
        lastPos.current = {x: e.clientX, y: e.clientY};
        touch.current.aimDeltaX += dx;
        touch.current.aimDeltaY += dy;
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}>
      {children}
    </button>
  );
}

export function TapButton({
  touch,
  name,
  className = '',
  style,
  children,
}: {
  touch: React.MutableRefObject<TouchState>;
  name: string;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}) {
  const unpress = (e: React.PointerEvent<HTMLButtonElement>) =>
    showPressed(e.currentTarget, false);

  return (
    <button
      type="button"
      className={`touch-none select-none pointer-events-auto opacity-65 ${className}`}
      style={{WebkitTouchCallout: 'none', ...style}}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (e.currentTarget.isConnected) {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {}
        }
        touch.current.taps[name] = (touch.current.taps[name] ?? 0) + 1;
        showPressed(e.currentTarget, true);
      }}
      onPointerUp={unpress}
      onPointerCancel={unpress}
      onLostPointerCapture={unpress}>
      {children}
    </button>
  );
}

function LookDragPad({
  touch,
}: {
  touch: React.MutableRefObject<TouchState>;
}) {
  const pointerId = useRef<number | null>(null);
  const lastPos = useRef({x: 0, y: 0});

  const release = (e: React.PointerEvent) => {
    if (e.pointerId !== pointerId.current) return;
    pointerId.current = null;
    touch.current.aimDragging = false;
  };

  return (
    <div
      aria-label="منطقة النظر والتصويب"
      className="absolute right-0 top-0 bottom-0 w-1/2 touch-none select-none pointer-events-auto"
      style={{WebkitTouchCallout: 'none'}}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (pointerId.current !== null) return;
        pointerId.current = e.pointerId;
        lastPos.current = {x: e.clientX, y: e.clientY};
        touch.current.aimDragging = true;
        if (e.currentTarget.isConnected) {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {}
        }
      }}
      onPointerMove={(e) => {
        if (e.pointerId !== pointerId.current) return;
        const dx = e.clientX - lastPos.current.x;
        const dy = e.clientY - lastPos.current.y;
        lastPos.current = {x: e.clientX, y: e.clientY};
        touch.current.aimDeltaX += dx;
        touch.current.aimDeltaY += dy;
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
    />
  );
}

export function TouchControlsOverlay({
  touchRef,
  isAiming,
  isMelee,
  noAds = false,
  isSprinting,
  isCrouching,
  isProne,
  isSliding,
  peekState,
  scopeShortAr,
  canDoubleJump,
  canDeployBipod = false,
  bipodDeployed = false,
  hudSettings,
  stageWidth,
  stageHeight,
}: {
  touchRef: React.MutableRefObject<TouchState>;
  isAiming: boolean;
  isMelee: boolean;
  noAds?: boolean;
  isSprinting: boolean;
  isCrouching: boolean;
  isProne: boolean;
  isSliding: boolean;
  peekState: -1 | 0 | 1;
  scopeShortAr: string;
  canDoubleJump: boolean;
  canDeployBipod?: boolean;
  bipodDeployed?: boolean;
  hudSettings: HudSettings;
  stageWidth: number;
  stageHeight: number;
}) {
  const stickRadius = getConfig('stickRadiusPx');
  const rectOf = (id: HudControlId) =>
    getHudItemRect(id, hudSettings, stageWidth, stageHeight);

  const boxStyle = (id: HudControlId): React.CSSProperties => {
    const r = rectOf(id);
    return {
      position: 'absolute',
      left: `${r.left}px`,
      top: `${r.top}px`,
      width: `${r.width}px`,
      height: `${r.height}px`,
      transform: `scale(${r.scale})`,
      transformOrigin: 'center center',
      opacity: r.opacity,
    };
  };

  const classicBtn =
    'border-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_3px_0_rgba(0,0,0,0.72)] active:translate-y-[1px]';

  const rFireLeft = rectOf('fireLeft');
  const rPeekLeft = rectOf('peekLeft');
  const rPeekRight = rectOf('peekRight');
  const rProne = rectOf('prone');
  const rJoy = rectOf('joystick');
  const rAim = rectOf('aim');
  const rScope = rectOf('cycleScope');
  const rBipod = rectOf('bipod');
  const rReload = rectOf('reload');
  const rJump = rectOf('jump');
  const rSlide = rectOf('crouchSlide');
  const rFireRight = rectOf('fireRight');

  return (
    <div className="absolute inset-0 z-20 pointer-events-none select-none overflow-hidden">
      {/* Right-half FPS Look Surface behind standalone action buttons */}
      <LookDragPad touch={touchRef} />

      {/* EVERY SINGLE TOUCH CONTROL IS STANDALONE & INDEPENDENTLY POSITIONED (ZERO GROUPING!) */}

      {/* 1. Primary Fire Left (Standalone) */}
      {rFireLeft.visible && (
        <HoldButton
          touch={touchRef}
          name="fireLeft"
          style={boxStyle('fireLeft')}
          className={`rounded-xl border-red-300/90 bg-red-800/90 text-white font-black text-[11px] flex flex-col items-center justify-center leading-tight ${classicBtn}`}>
          <span>{isMelee ? 'ضرب' : 'إطلاق'}</span>
          <span className="text-[8px] text-red-200">
            {isMelee ? 'Hit' : 'Fire'}
          </span>
        </HoldButton>
      )}

      {/* 2. Peek Left (Standalone) */}
      {rPeekLeft.visible && (
        <TapButton
          touch={touchRef}
          name="peekLeft"
          style={boxStyle('peekLeft')}
          className={`rounded-lg font-black text-[10px] flex flex-col items-center justify-center leading-none ${classicBtn} ${
            peekState === -1
              ? 'border-amber-300 bg-amber-500 text-zinc-950'
              : 'border-zinc-500 bg-zinc-900/85 text-zinc-100'
          }`}>
          <span>↖</span>
          <span className="text-[7px]">ميل/L</span>
        </TapButton>
      )}

      {/* 3. Peek Right (Standalone) */}
      {rPeekRight.visible && (
        <TapButton
          touch={touchRef}
          name="peekRight"
          style={boxStyle('peekRight')}
          className={`rounded-lg font-black text-[10px] flex flex-col items-center justify-center leading-none ${classicBtn} ${
            peekState === 1
              ? 'border-amber-300 bg-amber-500 text-zinc-950'
              : 'border-zinc-500 bg-zinc-900/85 text-zinc-100'
          }`}>
          <span>↗</span>
          <span className="text-[7px]">ميل/R</span>
        </TapButton>
      )}

      {/* 4. Prone (Standalone) */}
      {rProne.visible && (
        <TapButton
          touch={touchRef}
          name="prone"
          style={boxStyle('prone')}
          className={`rounded-lg font-extrabold text-[8px] flex flex-col items-center justify-center leading-tight ${classicBtn} ${
            isProne
              ? 'border-emerald-300 bg-emerald-600 text-white'
              : 'border-zinc-500 bg-zinc-900/85 text-zinc-100'
          }`}>
          <span>انبطاح</span>
          <span className="text-[7px] opacity-80">Prone</span>
        </TapButton>
      )}

      {/* 5. Movement Joystick (Standalone) */}
      {rJoy.visible && (
        <FloatingStick
          touch={touchRef}
          radius={stickRadius}
          axis="xy"
          style={boxStyle('joystick')}
        />
      )}

      {/* 6. Aim / ADS (Standalone) */}
      {!noAds && rAim.visible && (
        <TapButton
          touch={touchRef}
          name="aimToggle"
          style={boxStyle('aim')}
          className={`rounded-xl font-extrabold text-[10px] flex flex-col items-center justify-center leading-tight ${classicBtn} ${
            isAiming
              ? 'border-amber-300 bg-zinc-200 text-zinc-950'
              : 'border-zinc-500 bg-zinc-900/90 text-zinc-100'
          }`}>
          <span>{isMelee ? 'تركيز' : 'منظار'}</span>
          <span className="text-[7px] opacity-85">
            {isMelee ? 'Focus' : scopeShortAr}
          </span>
        </TapButton>
      )}

      {/* 7. Quick Scope Switch (Standalone) */}
      {!isMelee && !noAds && rScope.visible && (
        <TapButton
          touch={touchRef}
          name="cycleScope"
          style={boxStyle('cycleScope')}
          className={`rounded-lg border-cyan-400/80 bg-cyan-950/90 text-cyan-200 font-black text-[8px] flex flex-col items-center justify-center leading-tight ${classicBtn}`}>
          <span>🔭 سكوب</span>
          <span className="text-[7px] opacity-85">Switch</span>
        </TapButton>
      )}

      {/* 8. Deployable 180° Bipod (Standalone) */}
      {canDeployBipod && rBipod.visible && (
        <TapButton
          touch={touchRef}
          name="bipod"
          style={boxStyle('bipod')}
          className={`rounded-lg font-black text-[8px] flex flex-col items-center justify-center leading-tight ${classicBtn} ${
            bipodDeployed
              ? 'border-emerald-300 bg-emerald-600 text-white shadow-[0_0_12px_rgba(16,185,129,0.65)]'
              : 'border-amber-400/85 bg-amber-950/90 text-amber-200'
          }`}>
          <span>▼ مسند</span>
          <span className="text-[7px] opacity-90">
            {bipodDeployed ? '180° ON' : 'Bipod'}
          </span>
        </TapButton>
      )}

      {/* 9. Reload (Standalone) */}
      {!isMelee && rReload.visible && (
        <TapButton
          touch={touchRef}
          name="reload"
          style={boxStyle('reload')}
          className={`rounded-lg border-zinc-500 bg-zinc-900/90 text-amber-200 font-extrabold text-[9px] flex flex-col items-center justify-center leading-tight ${classicBtn}`}>
          <span>تلقيم</span>
          <span className="text-[7px] opacity-80">Reload</span>
        </TapButton>
      )}

      {/* 10. Jump ×2 (COMPLETELY SEPARATED from Slide & Fire!) */}
      {rJump.visible && (
        <TapButton
          touch={touchRef}
          name="jump"
          style={boxStyle('jump')}
          className={`rounded-xl font-extrabold text-[9px] flex flex-col items-center justify-center leading-tight ${classicBtn} ${
            canDoubleJump
              ? 'border-amber-200 bg-amber-600 text-white'
              : 'border-zinc-500 bg-zinc-900/90 text-zinc-100'
          }`}>
          <span>قفز</span>
          <span className="text-[7px] opacity-85">
            {canDoubleJump ? 'Jump ×2' : 'Jump'}
          </span>
        </TapButton>
      )}

      {/* 11. Slide / Crouch (COMPLETELY SEPARATED from Jump & Fire!) */}
      {rSlide.visible && (
        <TapButton
          touch={touchRef}
          name="crouchSlide"
          style={boxStyle('crouchSlide')}
          className={`rounded-xl font-extrabold text-[9px] flex flex-col items-center justify-center leading-tight ${classicBtn} ${
            isSliding || isSprinting
              ? 'border-emerald-300 bg-emerald-700 text-white'
              : isCrouching
                ? 'border-amber-200 bg-amber-500 text-zinc-950'
                : 'border-zinc-500 bg-zinc-900/90 text-zinc-100'
          }`}>
          <span>
            {isSliding || isSprinting
              ? 'تزحلق'
              : isCrouching
                ? 'وقوف'
                : 'انحناء'}
          </span>
          <span className="text-[7px] opacity-85">
            {isSliding || isSprinting
              ? 'Slide'
              : isCrouching
                ? 'Stand'
                : 'Crouch'}
          </span>
        </TapButton>
      )}

      {/* 12. Secondary Flexible Fire Right (COMPLETELY SEPARATED from Jump & Slide!) */}
      {rFireRight.visible && (
        <HoldButton
          touch={touchRef}
          name="fire"
          style={boxStyle('fireRight')}
          className={`rounded-xl border-red-300/85 bg-red-800/92 text-white font-black text-xs flex flex-col items-center justify-center leading-tight ${classicBtn}`}>
          <span>{isMelee ? 'ضرب' : 'إطلاق'}</span>
          <span className="text-[8px] text-red-200">
            {isMelee ? 'Hit' : 'Fire'}
          </span>
        </HoldButton>
      )}
    </div>
  );
}
