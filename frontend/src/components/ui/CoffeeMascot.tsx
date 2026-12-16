import { useEffect, useState } from "react";

type Beverage = "coffee" | "tea";

interface MascotProps {
  beverage: Beverage;
  focusField: "email" | "password" | null;
  loading: boolean;
}

type Phase = "idle" | "cupFront" | "pouring" | "served";

const COFFEE_FLAVORS = ["Latte", "Cappuccino", "Espresso"] as const;
const TEA_FLAVORS    = ["Assam", "Darjeeling", "Light"]   as const;

const BEANS = [
  { x: -100, y: -50,  delay: "0s",   dur: "6.2s", size: 10, rot: 20  },
  { x:  104, y: -30,  delay: "1.4s", dur: "7.8s", size: 8,  rot: -15 },
  { x: -80,  y:  60,  delay: "2.8s", dur: "5.6s", size: 7,  rot: 40  },
  { x:  90,  y:  70,  delay: "0.7s", dur: "8.4s", size: 9,  rot: -30 },
  { x: -60,  y: -90,  delay: "3.5s", dur: "6.9s", size: 6,  rot: 55  },
  { x:  70,  y: -100, delay: "1.9s", dur: "7.1s", size: 8,  rot: -40 },
] as const;

function CoffeeBean({ x, y, delay, dur, size, rot }: (typeof BEANS)[number]) {
  return (
    <div
      className="absolute pointer-events-none animate-bean-float"
      style={{
        left: `calc(50% + ${x}px)`,
        top: `calc(50% + ${y}px)`,
        animationDelay: delay,
        animationDuration: dur,
      }}
    >
      <svg width={size} height={Math.round(size * 1.4)} viewBox="0 0 10 14"
           style={{ transform: `rotate(${rot}deg)`, opacity: 0.5 }}>
        <ellipse cx="5" cy="7" rx="4.5" ry="6.5" fill="#6B4226" />
        <path d="M5 1.5 Q6.5 7 5 12.5" stroke="#3B1F0E" strokeWidth="0.9"
              fill="none" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function SteamWisps({ active }: { active: boolean }) {
  if (!active) return null;
  const wisps = [
    { delay: "0s",    dur: "2.0s", dx: -10 },
    { delay: "0.55s", dur: "2.6s", dx:   0 },
    { delay: "1.1s",  dur: "2.2s", dx:  10 },
    { delay: "0.28s", dur: "3.0s", dx:  -5 },
    { delay: "0.82s", dur: "2.8s", dx:   5 },
  ];
  return (
    <div className="absolute left-1/2 -translate-x-1/2 pointer-events-none flex"
         style={{ top: -44, zIndex: 30 }}>
      {wisps.map((w, i) => (
        <div
          key={i}
          className="absolute bottom-0 rounded-full bg-white/45 blur-[3px]"
          style={{
            width: 8, height: 40,
            left: `calc(50% + ${w.dx}px)`,
            animation: `wisp-rise ${w.dur} ease-out ${w.delay} infinite`,
            transformOrigin: "bottom center",
          }}
        />
      ))}
    </div>
  );
}

/**
 * Dramatically enhanced coffee/tea vending machine:
 * – 2× larger body with neon LED side strips
 * – Multi-wisp steam, animated heating coil, drip drops
 * – Floating coffee bean particles + ambient floor glow
 * – Scrolling LCD ticker, glowing control panel
 * – Bubble effects inside the cup while filling
 */
export function CoffeeMascot({ beverage, focusField, loading }: MascotProps) {
  const [phase, setPhase]       = useState<Phase>("idle");
  const [flying, setFlying]     = useState(false);
  const [flavorIdx, setFlavorIdx] = useState(0);

  useEffect(() => {
    if (loading) {
      setPhase("pouring");
      const t1 = setTimeout(() => setPhase("served"), 1800);
      const t2 = setTimeout(() => setFlying(true),  2600);
      return () => { clearTimeout(t1); clearTimeout(t2); };
    }
    setFlying(false);
    if      (focusField === "email")    setPhase("cupFront");
    else if (focusField === "password") setPhase("pouring");
    else                                setPhase("idle");
  }, [focusField, loading]);

  const isCoffee     = beverage === "coffee";
  const flavors      = isCoffee ? COFFEE_FLAVORS : TEA_FLAVORS;
  const flavor       = flavors[flavorIdx] ?? "Latte";
  const liquidHex    = isCoffee ? "#4A2C17" : "#C18B3D";
  const accentHex    = isCoffee ? "#B07851" : "#D4A057";
  const neonColor    = isCoffee ? "#f97316" : "#22d3ee";
  const cupInAlcove  = phase !== "idle";
  const hasLiquid    = phase === "pouring" || phase === "served";
  const steaming     = phase === "pouring" || phase === "served";

  const statusText =
    phase === "idle"     ? "READY TO SERVE"              :
    phase === "cupFront" ? "CUP DETECTED"                :
    phase === "pouring"  ? `BREWING ${flavor.toUpperCase()}` :
                           `${flavor.toUpperCase()} READY ☕`;

  const scrollText = `  ${statusText}  ·  Bloomcraft CAFÉ  ·  ${statusText}  ·  Bloomcraft CAFÉ  `;

  return (
    <div className="relative flex items-end justify-center"
         style={{ width: 340, height: 460 }}>

      {/* ── Ambient floor glow ── */}
      <div
        className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full pointer-events-none"
        style={{
          width: 290, height: 22,
          background: `radial-gradient(ellipse, ${neonColor}55 0%, transparent 70%)`,
          filter: "blur(10px)",
          animation: "neon-pulse 2.5s ease-in-out infinite",
        }}
      />

      {/* ── Floating coffee beans ── */}
      {BEANS.map((b, i) => <CoffeeBean key={i} {...b} />)}

      {/* ── Flying cup overlay ── */}
      {flying && (
        <div className="fixed inset-0 z-50 flex animate-fade-in items-center justify-center bg-[#0a0a1a]/50 backdrop-blur-sm">
          <div className="relative flex h-44 w-44 items-center justify-center">
            <div className="absolute inset-0 animate-rotate-slow rounded-full border-4 border-white/10 border-t-white/80" />
            <div className="relative flex h-20 w-16 flex-col overflow-hidden rounded-b-[1.4rem] rounded-t-md bg-gradient-to-b from-white via-white to-gray-200 shadow-2xl ring-2 ring-black/10">
              <div className="absolute inset-x-2 top-1 h-1 rounded-full bg-gray-300/60" />
              <div className="absolute bottom-1 left-1/2 w-12 -translate-x-1/2 rounded-b-xl rounded-t-sm"
                   style={{ height: "65%", backgroundColor: liquidHex }} />
              <div className="absolute -right-3 top-4 h-7 w-5 rounded-full border-[3px] border-gray-300 bg-transparent" />
            </div>
          </div>
        </div>
      )}

      {/* ══════════ MACHINE BODY ══════════ */}
      <div
        className="relative flex flex-col rounded-[2rem] border-2 border-gray-600/70"
        style={{
          width: 256, height: 400,
          background: "linear-gradient(175deg, #d1d5db 0%, #9ca3af 40%, #6b7280 100%)",
          boxShadow: `0 28px 64px rgba(0,0,0,0.75), inset 0 0 0 1px rgba(255,255,255,0.09), 0 0 50px 6px ${neonColor}1a`,
        }}
      >
        {/* ── Neon side LED strips ── */}
        {(["left-1.5", "right-1.5"] as const).map((side, si) => (
          <div
            key={si}
            className={`absolute top-12 bottom-10 ${side} w-1.5 rounded-full pointer-events-none`}
            style={{
              backgroundColor: neonColor,
              filter: "blur(1.5px)",
              animation: `neon-pulse 2s ease-in-out ${si * 0.5}s infinite`,
            }}
          />
        ))}

        {/* ── Top brand bar ── */}
        <div
          className="flex h-12 items-center justify-center rounded-t-[1.9rem] border-b-2"
          style={{
            background: "linear-gradient(180deg,#f3f4f6 0%,#d1d5db 100%)",
            borderColor: "#9ca3af",
          }}
        >
          <span
            className="text-sm font-black tracking-[0.4em] animate-flicker select-none"
            style={{ color: neonColor, textShadow: `0 0 8px ${neonColor}, 0 0 24px ${neonColor}` }}
          >
            {isCoffee ? "☕ COFFEE" : "🍵 TEA"}
          </span>
        </div>

        {/* ── Scrolling LCD display ── */}
        <div
          className="relative mx-3 mt-3 h-8 overflow-hidden rounded-md border flex items-center"
          style={{ background: "#0d1117", borderColor: "#374151", boxShadow: "inset 0 2px 8px rgba(0,0,0,0.8)" }}
        >
          {/* Scanlines */}
          <div className="pointer-events-none absolute inset-0 rounded-md" style={{
            background: "repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,255,0,0.03) 2px,rgba(0,255,0,0.03) 4px)"
          }} />
          {/* Scrolling text */}
          <div
            className="flex whitespace-nowrap font-mono text-[9px] font-bold tracking-wider"
            style={{
              color: "#4ade80",
              animation: "lcd-scroll 12s linear infinite",
              paddingLeft: 8,
              textShadow: "0 0 6px #4ade80",
            }}
          >
            {scrollText + scrollText}
          </div>
          {/* Blinking LED */}
          <div
            className="absolute right-2 top-1/2 -translate-y-1/2 h-2 w-2 rounded-full shrink-0"
            style={{
              backgroundColor: phase === "pouring" ? "#ef4444" : "#22c55e",
              boxShadow: `0 0 6px ${phase === "pouring" ? "#ef4444" : "#22c55e"}`,
              animation: phase === "pouring"
                ? "neon-pulse 0.6s ease-in-out infinite"
                : "led-blink 4s infinite",
            }}
          />
        </div>

        {/* ── Flavor menu ── */}
        <div className="mx-3 mt-2.5 flex flex-col gap-1.5">
          {flavors.map((f, i) => {
            const sel = i === flavorIdx;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFlavorIdx(i)}
                className="flex h-8 items-center justify-between rounded-lg border px-3 text-[11px] font-bold transition-all duration-200"
                style={sel ? {
                  background: `linear-gradient(90deg,${liquidHex}55,${liquidHex}22)`,
                  borderColor: accentHex + "99",
                  color: isCoffee ? "#3B1F0E" : "#2c1a08",
                  boxShadow: `0 0 10px ${accentHex}44, inset 0 0 6px ${accentHex}22`,
                } : {
                  background: "rgba(255,255,255,0.55)",
                  borderColor: "rgba(156,163,175,0.5)",
                  color: "#4b5563",
                }}
              >
                <span className="flex items-center gap-2">
                  <span
                    className="flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 transition-all"
                    style={sel ? {
                      borderColor: accentHex,
                      backgroundColor: accentHex,
                      boxShadow: `0 0 6px ${accentHex}`,
                    } : { borderColor: "#9ca3af", backgroundColor: "white" }}
                  >
                    {sel && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                  </span>
                  {f}
                </span>
                <span className="font-mono text-[8px] opacity-60 tracking-widest">
                  {isCoffee ? "C" : "T"}{i + 1}
                </span>
              </button>
            );
          })}
        </div>

        {/* ── Dispensing alcove ── */}
        <div
          className="relative mx-3 mt-3 overflow-hidden rounded-2xl border-2"
          style={{
            height: 116,
            background: "linear-gradient(180deg,#030712 0%,#111827 100%)",
            borderColor: "#374151",
            boxShadow: "inset 0 8px 20px rgba(0,0,0,0.85)",
          }}
        >
          {/* Top shadow */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-black/70 to-transparent" />

          {/* ── Heating coil ── */}
          <div
            className="absolute left-3 right-3 top-3 h-1 rounded-full"
            style={{
              animation: steaming ? "heating-glow 1.2s ease-in-out infinite" : undefined,
              backgroundColor: steaming ? undefined : "#374151",
            }}
          />

          {/* ── Chrome spout ── */}
          <div className="absolute left-1/2 top-5 z-20 flex -translate-x-1/2 flex-col items-center">
            <div className="h-3 w-9 rounded-t-lg"
                 style={{ background: "linear-gradient(180deg,#e5e7eb,#9ca3af)", boxShadow: "0 2px 6px rgba(0,0,0,0.5)" }} />
            <div className="h-2.5 w-4 rounded-b-lg"
                 style={{ background: "linear-gradient(180deg,#9ca3af,#4b5563)", boxShadow: "0 2px 8px rgba(0,0,0,0.6)" }} />
            <div className="h-0.5 w-2 rounded-full bg-black/70" />
          </div>

          {/* ── Steam wisps ── */}
          <SteamWisps active={steaming} />

          {/* ── Pour stream ── */}
          {phase === "pouring" && (
            <div
              className="absolute left-1/2 z-10 origin-top -translate-x-1/2 animate-pour-down rounded-full"
              style={{
                top: "3.2rem", width: 6, height: 54,
                backgroundColor: liquidHex,
                boxShadow: `0 0 10px ${liquidHex}, 0 0 20px ${accentHex}88`,
              }}
            />
          )}

          {/* ── Cup ── */}
          {cupInAlcove && !flying && (
            <div className="absolute bottom-2 left-1/2 z-10 -translate-x-1/2">
              <div
                className="relative flex flex-col overflow-hidden rounded-b-[1.4rem] rounded-t-md shadow-2xl ring-1 ring-gray-300/60"
                style={{ width: 54, height: 62, background: "linear-gradient(135deg,#ffffff,#f3f4f6)" }}
              >
                {/* Rim */}
                <div className="pointer-events-none absolute inset-x-2 top-1 h-1 rounded-full bg-gray-400/50" />
                {/* Empty tint */}
                {!hasLiquid && (
                  <div className="absolute inset-1 rounded-b-[1.2rem] rounded-t-sm bg-gray-100/70" />
                )}
                {/* Liquid + bubbles */}
                {hasLiquid && (
                  <div
                    className="absolute bottom-1 left-1/2 w-10 -translate-x-1/2 animate-cup-fill overflow-hidden rounded-b-[1.2rem] rounded-t-sm"
                    style={{ backgroundColor: liquidHex }}
                  >
                    <div className="absolute top-0 inset-x-0 h-1 rounded-full bg-white/25" />
                    {[...Array(4)].map((_, bi) => (
                      <div
                        key={bi}
                        className="absolute rounded-full bg-white/40"
                        style={{
                          width: 3, height: 3,
                          left: `${18 + bi * 20}%`,
                          bottom: `${10 + bi * 9}%`,
                          animation: `bubble-rise ${1.4 + bi * 0.3}s ease-out ${bi * 0.4}s infinite`,
                        }}
                      />
                    ))}
                  </div>
                )}
                {/* Handle */}
                <div
                  className="absolute -right-3 top-3 rounded-full border-[2.5px] border-gray-200 bg-transparent"
                  style={{ width: 16, height: 22 }}
                />
              </div>
            </div>
          )}

          {/* ── Side drip drops (pouring only) ── */}
          {phase === "pouring" && [0, 1].map((di) => (
            <div
              key={di}
              className="absolute bottom-0 rounded-b-full"
              style={{
                width: 6, height: 12,
                backgroundColor: liquidHex,
                left: di === 0 ? "calc(50% - 16px)" : "calc(50% + 10px)",
                animation: `drip-drop 2.4s ease-in ${di * 0.85}s infinite`,
              }}
            />
          ))}
        </div>

        {/* ── Drip tray ── */}
        <div
          className="mx-3 mt-1 mb-2 rounded-lg border flex items-center justify-center"
          style={{
            height: 14,
            background: "linear-gradient(180deg,#9ca3af,#6b7280)",
            borderColor: "#4b5563",
            boxShadow: "inset 0 2px 4px rgba(0,0,0,0.4)",
          }}
        >
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-2.5 w-px mx-2 rounded-full bg-gray-500/50" />
          ))}
        </div>

        {/* ── Bottom control panel ── */}
        <div
          className="mx-3 mb-3 flex items-center justify-between rounded-xl px-4 py-1.5 border"
          style={{ background: "#1f2937", borderColor: "#374151" }}
        >
          {/* Power button */}
          <div
            className="h-5 w-5 rounded-full border-2 flex items-center justify-center relative"
            style={{ borderColor: "#22c55e", boxShadow: "0 0 6px #22c55e", background: "#0f172a" }}
          >
            <div className="h-2 w-0.5 rounded-full bg-green-400" />
            <div className="absolute h-3.5 w-3.5 rounded-full border border-green-400/30" />
          </div>
          {/* Temp indicator dots */}
          <div className="flex gap-1">
            {[0, 1, 2, 3].map((d) => {
              const active = d < (steaming ? 4 : 1);
              return (
                <div
                  key={d}
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: active ? neonColor : "#374151",
                    boxShadow: active ? `0 0 4px ${neonColor}` : "none",
                    animation: active ? `neon-pulse ${1.2 + d * 0.2}s ease-in-out infinite` : "none",
                  }}
                />
              );
            })}
          </div>
          {/* Cup-size selector bars */}
          <div className="flex gap-1 items-end">
            {[4, 6, 8].map((h, si) => (
              <div
                key={h}
                className="rounded-sm"
                style={{
                  width: 5, height: h,
                  backgroundColor: si === 1 ? accentHex : "#4b5563",
                  boxShadow: si === 1 ? `0 0 4px ${accentHex}` : "none",
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Caption */}
      <span
        className="absolute bottom-0 left-1/2 -translate-x-1/2 text-xs font-semibold whitespace-nowrap"
        style={{ color: accentHex, textShadow: `0 0 10px ${accentHex}99` }}
      >
        {phase === "cupFront"
          ? "☕ Cup placed — ready to brew"
          : phase === "pouring"
            ? `⚡ Brewing ${flavor}…`
            : phase === "served"
              ? `✅ ${flavor} ready!`
              : `Select your ${isCoffee ? "coffee" : "tea"}`}
      </span>
    </div>
  );
}
