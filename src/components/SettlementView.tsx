import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Anvil,
  Backpack,
  Coins,
  Compass,
  Flame,
  Hammer,
  Heart,
  Home,
  Lock,
  PackageOpen,
  Sparkles,
  Swords,
  Trash2,
  X,
} from 'lucide-react';
import {
  ComputedStats,
  EquipSlot,
  GameState,
  GearItem,
  HeroClassId,
  NavTab,
} from '../types/game';
import {
  RARITY_CONFIG,
  STAGES,
  canEquipGear,
  getGearStats,
} from '../data/gameData';
import { formatCompact } from '../utils/format';
import { GearIcon, HeroSprite } from './GameArt';
import { OreLogo, ResourceSprite } from './ResourceArt';
import { PrayerRewardItem, SanctuaryView } from './SanctuaryView';
import { sound } from '../utils/sound';

type StationId =
  | 'sanctuary'
  | 'familiar'
  | 'lodge'
  | 'cauldron'
  | 'chest'
  | 'cart'
  | 'smithy'
  | 'gate';

interface IdleExtras {
  ore?: number;
  essence?: number;
  shards?: number;
}

interface FloatingHit {
  id: number;
  val: number;
  crit: boolean;
  offsetX: number;
}

interface SettlementViewProps {
  state: GameState;
  stats: ComputedStats;
  onCollectIdle: (gold: number, exp: number, extras?: IdleExtras) => void;
  onRestCampfire: () => void;
  onPray: (count: 1 | 10) => PrayerRewardItem[] | null;
  onSetPrayerFocus: (cls: HeroClassId) => void;
  onExchangeSeal: () => void;
  onUnlockSkillWithShards: (skillId: string) => void;
  onUpgradeSkill: (skillId: string) => void;
  onSmeltRefinedOre: () => void;
  onBuyOre: () => void;
  onEquipItem: (item: GearItem) => void;
  onSellItem: (uid: string) => void;
  onSalvageItem: (uid: string) => void;
  onAutoEquip: () => void;
  onSellAllLower: () => { count: number; gold: number };
  onSalvageAllLower: () => {
    count: number;
    ore: number;
    refinedOre: number;
    shards: number;
  };
  onNavigate: (tab: NavTab) => void;
}

const WORLD_WIDTH = 1320;
const DUMMY_X = 1125;

interface PendingTarget {
  x: number;
  onArrive?: () => void;
}

export const SettlementView: React.FC<SettlementViewProps> = ({
  state,
  stats,
  onCollectIdle,
  onRestCampfire,
  onPray,
  onSetPrayerFocus,
  onExchangeSeal,
  onUnlockSkillWithShards,
  onUpgradeSkill,
  onSmeltRefinedOre,
  onBuyOre,
  onEquipItem,
  onSellItem,
  onSalvageItem,
  onAutoEquip,
  onSellAllLower,
  onSalvageAllLower,
  onNavigate,
}) => {
  const [activeStation, setActiveStation] = useState<StationId | null>(null);
  const [bagMsg, setBagMsg] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());

  // Hero state inside the Main Hub
  const [heroX, setHeroX] = useState<number>(640);
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [isWalking, setIsWalking] = useState(false);
  const [heroAction, setHeroAction] = useState<'idle' | 'attack'>('idle');
  const [dummyShake, setDummyShake] = useState(false);
  const [dummyHits, setDummyHits] = useState<FloatingHit[]>([]);

  const pendingRef = useRef<PendingTarget | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const hitIdRef = useRef(1);
  const [viewportWidth, setViewportWidth] = useState(680);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 2000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const measure = () => {
      if (viewportRef.current) {
        setViewportWidth(viewportRef.current.clientWidth || 680);
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  // Supply Cart per-minute accumulation (max 8h)
  const elapsedSec = Math.max(
    0,
    Math.min(8 * 3600, Math.floor((now - state.lastIdleCollectAt) / 1000))
  );
  const goldPerMin = 18 + state.highestStage * 12;
  const expPerMin = 14 + state.highestStage * 10;
  const idleGold = Math.floor((elapsedSec / 60) * goldPerMin);
  const idleExp = Math.floor((elapsedSec / 60) * expPerMin);
  const idleOre = Math.min(24, Math.floor(elapsedSec / 90));
  const idleEssence = Math.min(24, Math.floor(elapsedSec / 120));
  const idleShards = Math.min(16, Math.floor(elapsedSec / 180));

  const currentStageDef =
    STAGES.find((s) => s.id === state.currentStage) ?? STAGES[0];

  const hasCartReady =
    idleGold >= 2 || idleExp >= 2 || idleOre > 0 || idleEssence > 0 || idleShards > 0;
  const needsRest = state.energy < 300;
  const hasSealsReady = state.prayerSeals > 0;

  const triggerDummyStrike = () => {
    sound.playHit();
    setFacing('right');
    setHeroAction('attack');
    setDummyShake(true);
    const isCrit = Math.random() * 100 < stats.critRate;
    const rawDmg = stats.atk * (0.94 + Math.random() * 0.14);
    const dmg = Math.max(1, Math.round(isCrit ? rawDmg * (stats.critDmg / 100) : rawDmg));
    const hid = hitIdRef.current++;
    const offsetX = Math.round((Math.random() - 0.5) * 32);
    setDummyHits((prev) => [...prev.slice(-4), { id: hid, val: dmg, crit: isCrit, offsetX }]);
    setTimeout(() => setHeroAction('idle'), 200);
    setTimeout(() => setDummyShake(false), 180);
    setTimeout(() => {
      setDummyHits((prev) => prev.filter((h) => h.id !== hid));
    }, 850);
  };

  // Keyboard support (A/D / Arrows)
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (activeStation) return;
      if (['ArrowLeft', 'ArrowRight', 'a', 'd', 'A', 'D'].includes(e.key)) {
        keysRef.current[e.key.toLowerCase()] = true;
        pendingRef.current = null;
      }
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [activeStation]);

  // Smooth horizontal movement loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (time: number) => {
      const dt = Math.min(0.05, (time - lastTime) / 1000);
      lastTime = time;

      if (!activeStation) {
        const keys = keysRef.current;
        const moveLeft = keys['arrowleft'] || keys['a'];
        const moveRight = keys['arrowright'] || keys['d'];

        setHeroX((prevX) => {
          let nextX = prevX;
          let moving = false;

          if (moveLeft || moveRight) {
            const dir = moveRight ? 1 : -1;
            nextX = Math.max(58, Math.min(WORLD_WIDTH - 58, prevX + dir * 340 * dt));
            setFacing(dir > 0 ? 'right' : 'left');
            moving = true;
          } else if (pendingRef.current) {
            const target = pendingRef.current;
            if (Math.abs(prevX - target.x) > 8) {
              const dir = target.x > prevX ? 1 : -1;
              nextX = prevX + dir * 375 * dt;
              if ((dir > 0 && nextX >= target.x) || (dir < 0 && nextX <= target.x)) {
                nextX = target.x;
              }
              setFacing(dir > 0 ? 'right' : 'left');
              moving = true;
            } else {
              const cb = target.onArrive;
              pendingRef.current = null;
              moving = false;
              if (cb) setTimeout(cb, 0);
            }
          }

          setIsWalking(moving);
          return nextX;
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [activeStation]);

  const walkTo = (x: number, onArrive?: () => void) => {
    const clampedX = Math.max(58, Math.min(WORLD_WIDTH - 58, x));
    if (Math.abs(heroX - clampedX) < 24 && onArrive) {
      onArrive();
      return;
    }
    pendingRef.current = { x: clampedX, onArrive };
  };

  const cameraOffset = useMemo(() => {
    const maxPan = Math.max(0, WORLD_WIDTH - viewportWidth);
    const ideal = heroX - viewportWidth / 2;
    return Math.max(0, Math.min(maxPan, ideal));
  }, [heroX, viewportWidth]);

  const handleBulkSell = () => {
    const res = onSellAllLower();
    setBagMsg(
      res.count === 0
        ? 'No spare gear to sell.'
        : `Sold ${res.count} spares · +${formatCompact(res.gold)}G`
    );
    setTimeout(() => setBagMsg(null), 3000);
  };

  const handleBulkSalvage = () => {
    const res = onSalvageAllLower();
    setBagMsg(
      res.count === 0
        ? 'No spare gear to salvage.'
        : `Salvaged ${res.count} · +${res.ore} Ore${
            res.refinedOre > 0 ? ` · +${res.refinedOre} Refined` : ''
          } · +${res.shards}✦`
    );
    setTimeout(() => setBagMsg(null), 3000);
  };

  if (activeStation === 'sanctuary') {
    return (
      <SanctuaryView
        state={state}
        initialTab="prayer"
        onBackToSettlement={() => setActiveStation(null)}
        onCollectIdle={onCollectIdle}
        onRestCampfire={onRestCampfire}
        onPray={onPray}
        onSetPrayerFocus={onSetPrayerFocus}
        onExchangeSeal={onExchangeSeal}
        onUnlockSkillWithShards={onUnlockSkillWithShards}
        onUpgradeSkill={onUpgradeSkill}
        onSmeltRefinedOre={onSmeltRefinedOre}
        onBuyOre={onBuyOre}
        onEquipItem={onEquipItem}
        onSellItem={onSellItem}
        onSalvageItem={onSalvageItem}
        onAutoEquip={onAutoEquip}
        onSellAllLower={onSellAllLower}
        onSalvageAllLower={onSalvageAllLower}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Main Hub Quick-Travel Strip */}
      <div className="rounded-2xl bg-[#10141C] border-2 border-[#0B0E14] pixel-panel px-3 py-2 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => walkTo(145, () => setActiveStation('sanctuary'))}
            className="relative px-2.5 py-1.5 rounded-xl bg-[#1A202D] hover:bg-[#232B3D] border border-sky-400/40 text-sky-200 text-[11px] font-extrabold flex items-center gap-1.5 transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Sanctuary</span>
            {hasSealsReady && (
              <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" />
            )}
          </button>

          <button
            type="button"
            onClick={() => walkTo(320, () => setActiveStation('familiar'))}
            className="px-2.5 py-1.5 rounded-xl bg-[#1A202D] hover:bg-[#232B3D] border border-pink-400/40 text-pink-200 text-[11px] font-extrabold flex items-center gap-1.5 transition"
          >
            <Heart className="w-3.5 h-3.5 text-pink-300" />
            <span>Hatchery</span>
          </button>

          <button
            type="button"
            onClick={() => walkTo(535, () => setActiveStation('lodge'))}
            className="relative px-2.5 py-1.5 rounded-xl bg-[#1A202D] hover:bg-[#232B3D] border border-amber-400/35 text-amber-100 text-[11px] font-extrabold flex items-center gap-1.5 transition"
          >
            <Home className="w-3.5 h-3.5 text-amber-300" />
            <span>Guild Hall</span>
            {needsRest && (
              <span className="w-2 h-2 rounded-full bg-sky-400 inline-block" />
            )}
          </button>

          <button
            type="button"
            onClick={() => walkTo(725, () => setActiveStation('chest'))}
            className="px-2.5 py-1.5 rounded-xl bg-[#1A202D] hover:bg-[#232B3D] border border-amber-400/45 text-amber-200 text-[11px] font-extrabold flex items-center gap-1.5 transition"
          >
            <PackageOpen className="w-3.5 h-3.5 text-amber-300" />
            <span>Chest ({state.inventory.length})</span>
          </button>

          <button
            type="button"
            onClick={() => walkTo(865, () => setActiveStation('cart'))}
            className="relative px-2.5 py-1.5 rounded-xl bg-[#1A202D] hover:bg-[#232B3D] border border-[#B9D86A]/45 text-[#B9D86A] text-[11px] font-extrabold flex items-center gap-1.5 transition"
          >
            <Coins className="w-3.5 h-3.5" />
            <span>Cart</span>
            {hasCartReady && (
              <span className="w-2 h-2 rounded-full bg-[#B9D86A] inline-block" />
            )}
          </button>

          <button
            type="button"
            onClick={() => walkTo(1015, () => setActiveStation('smithy'))}
            className="px-2.5 py-1.5 rounded-xl bg-[#1A202D] hover:bg-[#232B3D] border border-slate-600 text-slate-200 text-[11px] font-extrabold flex items-center gap-1.5 transition"
          >
            <Anvil className="w-3.5 h-3.5 text-sky-300" />
            <span>Smithy</span>
          </button>
        </div>
      </div>

      {/* Main Hub Stage: Starlight Citadel Courtyard */}
      <div
        ref={viewportRef}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const clickX = e.clientX - rect.left + cameraOffset;
          walkTo(clickX);
        }}
        className="relative w-full h-[480px] sm:h-[540px] rounded-2xl border-2 border-[#0B0E14] pixel-panel overflow-hidden select-none cursor-pointer bg-[#0B1222] shadow-2xl"
      >
        {/* Multi-Stop Evening Twilight Sky */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, #091020 0%, #13223F 36%, #1D3557 68%, #182C3D 100%)',
          }}
        />

        {/* Slow Parallax Stars, Luminous Moon & Distant Citadel Peaks */}
        <div
          style={{ transform: `translateX(${-cameraOffset * 0.14}px)` }}
          className="absolute inset-0 pointer-events-none"
        >
          {[
            [50, 32, 2],
            [135, 58, 1.5],
            [210, 24, 2.2],
            [315, 64, 1.6],
            [435, 36, 2],
            [565, 22, 1.8],
            [675, 54, 2.3],
            [790, 30, 1.5],
            [915, 62, 2.1],
            [1040, 28, 1.7],
            [1160, 52, 2],
          ].map(([sx, sy, sr], idx) => (
            <div
              key={idx}
              style={{
                left: `${sx}px`,
                top: `${sy}px`,
                width: `${sr * 2}px`,
                height: `${sr * 2}px`,
              }}
              className="absolute rounded-full bg-amber-100/80 animate-pulse"
            />
          ))}

          {/* Moon Halo & Full Moon */}
          <div className="absolute top-6 left-[490px] w-44 h-44 rounded-full bg-sky-200/10 blur-2xl" />
          <div className="absolute top-10 left-[506px] w-32 h-32 rounded-full bg-gradient-to-br from-[#FFFBEB] via-[#E2E8F0] to-[#CBD5E1] shadow-[0_0_55px_rgba(226,232,240,0.42)] opacity-95">
            <div className="absolute top-6 left-7 w-7 h-7 rounded-full bg-slate-300/55" />
            <div className="absolute bottom-7 right-6 w-9 h-9 rounded-full bg-slate-300/45" />
            <div className="absolute top-14 right-8 w-4 h-4 rounded-full bg-slate-300/50" />
          </div>
        </div>

        {/* Mid-Parallax Mountain Peaks & Sea Horizon */}
        <svg
          viewBox="0 0 1500 230"
          preserveAspectRatio="none"
          style={{ transform: `translateX(${-cameraOffset * 0.3}px)` }}
          className="absolute bottom-[22%] left-0 w-[1520px] h-56 pointer-events-none"
        >
          <path
            d="M0 230 L0 120 L125 68 L260 126 L410 52 L575 130 L720 76 L880 134 L1035 58 L1190 124 L1340 72 L1500 116 L1500 230 Z"
            fill="#122138"
          />
          <path
            d="M0 230 L0 154 Q180 118 370 150 T770 136 T1140 144 T1500 132 L1500 230 Z"
            fill="#172A3E"
          />
        </svg>

        {/* Drifting Sakura Petals & Spirit Fireflies */}
        <div
          style={{ transform: `translateX(${-cameraOffset * 0.6}px)` }}
          className="absolute inset-0 pointer-events-none"
        >
          {[
            [110, 175, '#FDE047'],
            [270, 145, '#F9A8D4'],
            [355, 195, '#FBCFE8'],
            [520, 130, '#FBBF24'],
            [680, 185, '#93C5FD'],
            [860, 160, '#B9D86A'],
            [1060, 175, '#F97316'],
          ].map(([fx, fy, fc], idx) => (
            <span
              key={idx}
              style={{
                left: `${fx}px`,
                top: `${fy}px`,
                backgroundColor: fc as string,
                boxShadow: `0 0 10px ${fc as string}`,
              }}
              className="absolute w-1.5 h-1.5 rounded-full opacity-85 animate-float-slow"
            />
          ))}
        </div>

        {/* ================= FOREGROUND 1320px HUB WORLD ================= */}
        <div
          style={{
            width: `${WORLD_WIDTH}px`,
            transform: `translateX(${-cameraOffset}px)`,
          }}
          className="absolute inset-y-0 left-0 will-change-transform"
        >
          {/* Midground Bastion Parapet Wall & Cypress Trees */}
          <svg
            viewBox="0 0 1320 120"
            preserveAspectRatio="none"
            className="absolute bottom-[25%] left-0 w-full h-28 pointer-events-none"
          >
            <path
              d="M15 120 L40 42 L65 120 M52 120 L82 24 L112 120 M385 120 L414 48 L442 120 M930 120 L958 38 L986 120 M1255 120 L1282 44 L1310 120"
              fill="#12272C"
            />
            <rect x="0" y="96" width="1320" height="24" fill="#253244" />
            <rect x="0" y="92" width="1320" height="5" fill="#3C4E63" />
          </svg>

          {/* Ground Courtyard: Moonstone Sanctuary Terrace (Left) + Guild Plaza (Center/Right) */}
          <div className="absolute bottom-0 inset-x-0 h-[26%] bg-gradient-to-b from-[#2A593E] via-[#1D442F] to-[#132E1F] border-t-4 border-[#4A9460] pointer-events-none">
            {/* Left Sanctuary White-Stone Terrace (x: 0..405) */}
            <div
              className="absolute top-0 left-0 w-[405px] h-14 border-b-4 border-[#334155]"
              style={{
                background:
                  'repeating-linear-gradient(90deg, #526277 0 48px, #374558 48px 51px)',
              }}
            />
            {/* Guild Plaza Flagstone Promenade (x: 405..1320) */}
            <div
              className="absolute top-1 left-[405px] right-0 h-12 opacity-90 border-y-2 border-[#3C352D]"
              style={{
                background:
                  'repeating-linear-gradient(90deg, #675F56 0 38px, #4A443E 38px 41px)',
              }}
            />
            {/* Warm Iron Courtyard Lantern Posts */}
            {[230, 420, 680, 945, 1170].map((lx) => (
              <div
                key={lx}
                style={{ left: `${lx}px` }}
                className="absolute -top-20 flex flex-col items-center"
              >
                <div className="w-8 h-8 rounded-full bg-amber-300/20 blur-md -mb-5" />
                <div className="w-3.5 h-3.5 rounded-full bg-amber-300 shadow-[0_0_16px_#FBBF24]" />
                <div className="w-1.5 h-20 bg-[#3B261A] border-x border-[#17110C]" />
              </div>
            ))}
          </div>

          {/* 1. LEFT SIDE SANCTUARY: GODDESS PRAYER STATUE (x = 135) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              walkTo(145, () => setActiveStation('sanctuary'));
            }}
            style={{ left: '135px' }}
            className="group absolute bottom-[24%] -translate-x-1/2 w-52 h-60 flex items-end justify-center focus-visible:outline-none z-10"
            title="Sanctuary Prayer Statue · Prayers, Class Focus & Skill Essence"
          >
            <svg viewBox="0 0 210 230" className="w-52 h-60 drop-shadow-2xl">
              <defs>
                <radialGradient id="sanctuaryAura" cx="50%" cy="38%" r="48%">
                  <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.5" />
                  <stop offset="60%" stopColor="#60A5FA" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#0B1222" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx="105" cy="92" r="82" fill="url(#sanctuaryAura)" />
              <circle cx="105" cy="86" r="48" fill="none" stroke="#FDE68A" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="6 4" />

              {/* Marble Temple Archway & Brazier Pillars */}
              <path d="M36 184 L36 86 A69 69 0 0 1 174 86 L174 184" fill="none" stroke="#64748B" strokeWidth="10" />
              <rect x="24" y="80" width="18" height="114" fill="#94A3B8" stroke="#1E293B" strokeWidth="2.5" />
              <rect x="19" y="74" width="28" height="8" rx="2" fill="#CBD5E1" stroke="#1E293B" strokeWidth="2" />
              <ellipse cx="33" cy="68" rx="7" ry="6" fill="#FDE047" />
              <rect x="168" y="80" width="18" height="114" fill="#94A3B8" stroke="#1E293B" strokeWidth="2.5" />
              <rect x="163" y="74" width="28" height="8" rx="2" fill="#CBD5E1" stroke="#1E293B" strokeWidth="2" />
              <ellipse cx="177" cy="68" rx="7" ry="6" fill="#FDE047" />

              {/* Winged Goddess Sculpture */}
              <path d="M88 80 C58 56, 36 68, 34 96 C58 94, 72 102, 86 112 Z" fill="#E2E8F0" stroke="#334155" strokeWidth="2" />
              <path d="M122 80 C152 56, 174 68, 176 96 C152 94, 138 102, 124 112 Z" fill="#E2E8F0" stroke="#334155" strokeWidth="2" />
              <path d="M86 182 L92 100 C92 84, 118 84, 118 100 L124 182 Z" fill="#F8FAFC" stroke="#334155" strokeWidth="2.2" />
              <circle cx="105" cy="70" r="12" fill="#FFFBEB" stroke="#334155" strokeWidth="2" />

              {/* Sword X Staff Halo */}
              <circle cx="105" cy="34" r="15" fill="#10141C" stroke="#FDE047" strokeWidth="2.2" />
              <line x1="98" y1="41" x2="112" y2="27" stroke="#FDE047" strokeWidth="2.4" strokeLinecap="round" />
              <line x1="112" y1="41" x2="98" y2="27" stroke="#60A5FA" strokeWidth="2.4" strokeLinecap="round" />

              {/* Tiered Dais */}
              <rect x="52" y="182" width="106" height="14" rx="2" fill="#64748B" stroke="#0F172A" strokeWidth="2.5" />
              <rect x="38" y="196" width="134" height="18" rx="2" fill="#475569" stroke="#0F172A" strokeWidth="2.5" />
            </svg>
            <span className="absolute -top-1 px-2.5 py-1 rounded-xl bg-[#10141C]/95 border-2 border-amber-300 text-amber-200 text-[10px] font-extrabold shadow-lg flex items-center gap-1.5 group-hover:-translate-y-0.5 transition-transform">
              <Sparkles className="w-3 h-3 text-amber-300" />
              <span>Prayer Statue</span>
              {hasSealsReady && (
                <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] flex items-center justify-center">
                  !
                </span>
              )}
            </span>
          </button>

          {/* 2. LEFT SIDE SANCTUARY: CUTE BLOSSOM SPIRIT HATCHERY MACHINE (x = 320) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              walkTo(320, () => setActiveStation('familiar'));
            }}
            style={{ left: '320px' }}
            className="group absolute bottom-[24%] -translate-x-1/2 w-44 h-48 flex items-end justify-center focus-visible:outline-none z-10"
            title="Blossom Spirit Hatchery · Cute Familiars Unlock in Chapter 1"
          >
            <svg viewBox="0 0 175 185" className="w-44 h-48 drop-shadow-2xl">
              <defs>
                <radialGradient id="cuteGlassGlow" cx="50%" cy="42%" r="52%">
                  <stop offset="0%" stopColor="#FDF2F8" stopOpacity="0.92" />
                  <stop offset="65%" stopColor="#FBCFE8" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#93C5FD" stopOpacity="0.28" />
                </radialGradient>
              </defs>

              {/* Soft Glow Halo */}
              <circle cx="88" cy="72" r="56" fill="#F9A8D4" fillOpacity="0.16" />

              {/* Decorative Wing Finials on Left & Right of Capsule */}
              <path d="M40 72 C18 58, 12 72, 24 84 C32 88, 38 86, 42 82 Z" fill="#FFFBEB" stroke="#4C1D35" strokeWidth="2.2" />
              <path d="M136 72 C158 58, 164 72, 152 84 C144 88, 138 86, 134 82 Z" fill="#FFFBEB" stroke="#4C1D35" strokeWidth="2.2" />

              {/* Pastel Cream & Rose Capsule Pedestal */}
              <rect x="44" y="106" width="88" height="58" rx="14" fill="#F472B6" stroke="#4C1D35" strokeWidth="2.8" />
              <rect x="50" y="110" width="76" height="48" rx="10" fill="#F9A8D4" />
              {/* Cozy Cream Base Trim + Cute Sprout Leaves */}
              <rect x="34" y="156" width="108" height="16" rx="6" fill="#FFFBEB" stroke="#4C1D35" strokeWidth="2.5" />
              <ellipse cx="42" cy="156" rx="9" ry="5" fill="#4ADE80" stroke="#14532D" strokeWidth="1.5" />
              <ellipse cx="134" cy="156" rx="9" ry="5" fill="#4ADE80" stroke="#14532D" strokeWidth="1.5" />

              {/* Crystal Bell-Dome */}
              <circle cx="88" cy="72" r="42" fill="url(#cuteGlassGlow)" stroke="#FFFBEB" strokeWidth="3.2" />
              <circle cx="88" cy="72" r="42" fill="none" stroke="#4C1D35" strokeWidth="1.8" />

              {/* Cute Spirit Eggs & Sleepy Chibis Bobbing Inside Dome! */}
              <g className="animate-float-slow">
                {/* Left Cute Sky-Blue Egg Blob */}
                <ellipse cx="67" cy="82" rx="11" ry="13" fill="#7DD3FC" stroke="#0F172A" strokeWidth="1.8" />
                <circle cx="64" cy="81" r="1.5" fill="#0F172A" />
                <circle cx="70" cy="81" r="1.5" fill="#0F172A" />
                <ellipse cx="67" cy="84" rx="2" ry="1" fill="#F472B6" />

                {/* Center Cute Golden Star Spirit */}
                <ellipse cx="89" cy="68" rx="13" ry="14" fill="#FDE047" stroke="#0F172A" strokeWidth="1.8" />
                <circle cx="85" cy="67" r="1.6" fill="#0F172A" />
                <circle cx="93" cy="67" r="1.6" fill="#0F172A" />
                <path d="M87 71 Q89 73 91 71" fill="none" stroke="#0F172A" strokeWidth="1.4" strokeLinecap="round" />
                <ellipse cx="89" cy="53" rx="5" ry="3" fill="#4ADE80" stroke="#14532D" strokeWidth="1.2" />

                {/* Right Cute Blossom Pink Spirit */}
                <ellipse cx="109" cy="84" rx="10" ry="11" fill="#FBCFE8" stroke="#0F172A" strokeWidth="1.8" />
                <circle cx="106" cy="83" r="1.4" fill="#0F172A" />
                <circle cx="112" cy="83" r="1.4" fill="#0F172A" />
              </g>

              {/* Glass Shine Highlight */}
              <path d="M62 46 Q74 36 90 38" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeOpacity="0.85" />

              {/* Cute Blossom Roof Cap with Cat/Fox Ears */}
              <polygon points="56,36 66,18 76,34" fill="#F472B6" stroke="#4C1D35" strokeWidth="2.2" />
              <polygon points="120,36 110,18 100,34" fill="#F472B6" stroke="#4C1D35" strokeWidth="2.2" />
              <ellipse cx="88" cy="31" rx="28" ry="8" fill="#FFFBEB" stroke="#4C1D35" strokeWidth="2.2" />
              <circle cx="88" cy="24" r="7" fill="#FDE047" stroke="#4C1D35" strokeWidth="2" />

              {/* Front Star Crank & Velvet Capsule Tray */}
              <circle cx="88" cy="124" r="10" fill="#FFFBEB" stroke="#4C1D35" strokeWidth="2" />
              <rect x="85" y="117" width="6" height="14" rx="2" fill="#FBBF24" stroke="#4C1D35" strokeWidth="1.5" />
              <rect x="70" y="139" width="36" height="14" rx="5" fill="#4C1D35" />
              <ellipse cx="88" cy="146" rx="9" ry="4.5" fill="#FDE047" />
            </svg>

            <span className="absolute -top-1 px-2.5 py-0.5 rounded-xl bg-[#10141C]/95 border-2 border-pink-300 text-pink-200 text-[10px] font-extrabold shadow-lg flex items-center gap-1 group-hover:-translate-y-0.5 transition-transform">
              <Lock className="w-3 h-3 text-pink-300" />
              <span>Familiar Hatchery</span>
            </span>
          </button>

          {/* 3. HERO'S MAIN HUB GUILD HALL / CITADEL MANOR + PATIO (x = 545) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              walkTo(535, () => setActiveStation('lodge'));
            }}
            style={{ left: '545px' }}
            className="group absolute bottom-[24%] -translate-x-1/2 w-80 h-72 flex items-end justify-center focus-visible:outline-none z-10"
            title="Hero Guild Hall · Rest to restore full Energy & view Haven status"
          >
            <svg viewBox="0 0 320 275" className="w-80 h-72 drop-shadow-2xl">
              {/* Warm Ambient Glow Behind Windows */}
              <ellipse cx="160" cy="180" rx="120" ry="60" fill="#FBBF24" fillOpacity="0.09" />

              {/* Cherry Blossom Tree Beside Guild Hall Left Porch */}
              <rect x="30" y="142" width="16" height="114" fill="#5D3722" stroke="#1E1410" strokeWidth="2.5" />
              <circle cx="38" cy="112" r="34" fill="#F9A8D4" stroke="#4C1D35" strokeWidth="2.5" />
              <circle cx="64" cy="126" r="24" fill="#FBCFE8" stroke="#4C1D35" strokeWidth="2" />
              <circle cx="20" cy="130" r="22" fill="#F472B6" stroke="#4C1D35" strokeWidth="2" />

              {/* Stone Chimney with Gentle Smoke */}
              <rect x="234" y="28" width="26" height="74" fill="#475569" stroke="#0F172A" strokeWidth="2.5" />
              <rect x="229" y="22" width="36" height="8" rx="2" fill="#64748B" stroke="#0F172A" strokeWidth="2" />
              <circle cx="247" cy="12" r="6" fill="#CBD5E1" fillOpacity="0.35" />
              <circle cx="255" cy="4" r="4.5" fill="#CBD5E1" fillOpacity="0.24" />

              {/* Grand Slate & Crimson Pitched Gables */}
              <polygon points="56,120 170,36 286,120" fill="#334155" stroke="#0F172A" strokeWidth="3" />
              <polygon points="94,124 170,56 246,124" fill="#475569" stroke="#0F172A" strokeWidth="2.5" />
              {/* Crest Bell Tower Spire */}
              <polygon points="150,48 170,12 190,48" fill="#B91C1C" stroke="#0F172A" strokeWidth="2.5" />
              <circle cx="170" cy="60" r="9" fill="#FDE047" stroke="#0F172A" strokeWidth="2" />

              {/* Guild Hall Timber & Stone Facade */}
              <rect x="66" y="120" width="208" height="134" fill="#2A2724" stroke="#0F172A" strokeWidth="3" />
              {/* Stone Base Foundation */}
              <rect x="62" y="218" width="216" height="38" fill="#475569" stroke="#0F172A" strokeWidth="2.5" />
              {/* Vertical Timber Beams */}
              <rect x="74" y="120" width="12" height="100" fill="#6B3F24" stroke="#1E1410" strokeWidth="2" />
              <rect x="132" y="120" width="10" height="100" fill="#6B3F24" stroke="#1E1410" strokeWidth="2" />
              <rect x="198" y="120" width="10" height="100" fill="#6B3F24" stroke="#1E1410" strokeWidth="2" />
              <rect x="254" y="120" width="12" height="100" fill="#6B3F24" stroke="#1E1410" strokeWidth="2" />

              {/* Warm Glowing Stained-Glass Windows */}
              <rect x="94" y="144" width="30" height="44" rx="14" fill="#FDE047" fillOpacity="0.88" stroke="#1E1410" strokeWidth="2.5" />
              <line x1="109" y1="144" x2="109" y2="188" stroke="#5B3820" strokeWidth="2" />
              <line x1="94" y1="168" x2="124" y2="168" stroke="#5B3820" strokeWidth="2" />

              <rect x="216" y="144" width="30" height="44" rx="14" fill="#FDE047" fillOpacity="0.88" stroke="#1E1410" strokeWidth="2.5" />
              <line x1="231" y1="144" x2="231" y2="188" stroke="#5B3820" strokeWidth="2" />
              <line x1="216" y1="168" x2="246" y2="168" stroke="#5B3820" strokeWidth="2" />

              {/* Fluttering Guild Hall Banners */}
              <path d="M132 132 L144 132 L144 176 L138 168 L132 176 Z" fill="#DC2626" stroke="#0F172A" strokeWidth="1.5" />
              <path d="M196 132 L208 132 L208 176 L202 168 L196 176 Z" fill="#2563EB" stroke="#0F172A" strokeWidth="1.5" />

              {/* Arched Oak Double Entrance Doors + Stone Steps */}
              <path d="M148 242 L148 184 A22 22 0 0 1 192 184 L192 242 Z" fill="#7C4B2B" stroke="#1E1410" strokeWidth="3" />
              <line x1="170" y1="164" x2="170" y2="242" stroke="#1E1410" strokeWidth="2.5" />
              <circle cx="163" cy="208" r="2.5" fill="#FBBF24" />
              <circle cx="177" cy="208" r="2.5" fill="#FBBF24" />
              <rect x="136" y="242" width="68" height="12" rx="2" fill="#64748B" stroke="#0F172A" strokeWidth="2" />
            </svg>
            <span
              className={`absolute top-1 px-3 py-1 rounded-xl border-2 border-[#0B0E14] text-[10px] font-extrabold shadow-lg flex items-center gap-1.5 group-hover:-translate-y-0.5 transition-transform ${
                needsRest
                  ? 'bg-sky-400 text-[#0B0E14] animate-bounce'
                  : 'bg-[#10141C]/95 text-amber-200'
              }`}
            >
              <Home className="w-3 h-3" />
              <span>{needsRest ? 'Guild Hall · Rest!' : 'Hero Guild Hall'}</span>
            </span>
          </button>

          {/* 3B. SIMMERING COOKING CAULDRON ON PATIO (x = 420) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              walkTo(420, () => setActiveStation('cauldron'));
            }}
            style={{ left: '420px' }}
            className="group absolute bottom-[23%] -translate-x-1/2 w-20 h-24 flex items-end justify-center focus-visible:outline-none z-10"
            title="Hearth Cauldron · Future Cooking & Potion Brewing"
          >
            <svg viewBox="0 0 70 72" className="w-16 h-16 drop-shadow-xl">
              <line x1="12" y1="64" x2="35" y2="10" stroke="#1E293B" strokeWidth="3" />
              <line x1="58" y1="64" x2="35" y2="10" stroke="#1E293B" strokeWidth="3" />
              <ellipse cx="35" cy="62" rx="15" ry="5" fill="#F97316" fillOpacity="0.7" />
              <ellipse cx="35" cy="61" rx="8" ry="3" fill="#FEF08A" />
              <ellipse cx="35" cy="45" rx="16" ry="13" fill="#27303F" stroke="#0B0E14" strokeWidth="2.5" />
              <ellipse cx="35" cy="35" rx="15" ry="4" fill="#334155" stroke="#0B0E14" strokeWidth="2" />
              <ellipse cx="35" cy="35" rx="11" ry="2.2" fill="#4ADE80" fillOpacity="0.65" />
            </svg>
            <span className="absolute -top-1 px-2 py-0.5 rounded-lg bg-[#10141C]/95 border border-amber-500/45 text-amber-200 text-[9px] font-extrabold shadow">
              Cauldron
            </span>
          </button>

          {/* 4. TREASURE CHEST = INVENTORY VAULT (x = 725) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              walkTo(725, () => setActiveStation('chest'));
            }}
            style={{ left: '725px' }}
            className="group absolute bottom-[24%] -translate-x-1/2 w-36 h-36 flex items-end justify-center focus-visible:outline-none z-10"
            title="Armory Treasure Chest · Open Inventory & Gear"
          >
            <svg viewBox="0 0 130 115" className="w-36 h-32 drop-shadow-2xl">
              {/* Crimson & Gold Vault Pedestal */}
              <rect x="14" y="92" width="102" height="16" rx="3" fill="#475569" stroke="#0F172A" strokeWidth="2.5" />
              <rect x="26" y="88" width="78" height="6" rx="1" fill="#B91C1C" />
              {/* Ornate Treasure Chest */}
              <rect x="26" y="48" width="78" height="44" rx="5" fill="#8C362C" stroke="#1E1410" strokeWidth="2.8" />
              <path d="M28 50 Q65 24 102 50 Z" fill="#B2473B" stroke="#1E1410" strokeWidth="2.8" />
              <rect x="26" y="52" width="78" height="6" fill="#F59E0B" stroke="#1E1410" strokeWidth="1.8" />
              <rect x="36" y="40" width="8" height="52" fill="#F59E0B" stroke="#1E1410" strokeWidth="1.8" />
              <rect x="86" y="40" width="8" height="52" fill="#F59E0B" stroke="#1E1410" strokeWidth="1.8" />
              <rect x="57" y="49" width="16" height="16" rx="3" fill="#FDE047" stroke="#1E1410" strokeWidth="2" />
              <circle cx="65" cy="57" r="3" fill="#1E1410" />
            </svg>
            <span className="absolute -top-1 px-2.5 py-1 rounded-xl bg-[#10141C]/95 border-2 border-amber-400 text-amber-200 text-[10px] font-extrabold shadow-lg flex items-center gap-1.5 group-hover:-translate-y-0.5 transition-transform">
              <PackageOpen className="w-3 h-3 text-amber-300" />
              <span>Inventory ({state.inventory.length})</span>
            </span>
          </button>

          {/* 5. MERCHANT SUPPLY CART = PER-MINUTE GOLD & RESOURCES (x = 875) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              walkTo(875, () => setActiveStation('cart'));
            }}
            style={{ left: '875px' }}
            className="group absolute bottom-[24%] -translate-x-1/2 w-44 h-40 flex items-end justify-center focus-visible:outline-none z-10"
            title="Supply Cart · Collect per-minute Gold, EXP, Ore, Essence & Star Shards"
          >
            <svg viewBox="0 0 180 140" className="w-44 h-36 drop-shadow-2xl">
              <path d="M34 62 Q86 16 140 62 Z" fill="#2E6F5E" stroke="#142923" strokeWidth="2.5" />
              <path d="M52 62 Q86 24 122 62" fill="none" stroke="#B9D86A" strokeOpacity="0.45" strokeWidth="2" />
              <rect x="26" y="62" width="124" height="44" rx="4" fill="#7C4B2B" stroke="#1E1410" strokeWidth="2.8" />
              <line x1="28" y1="78" x2="148" y2="78" stroke="#4D2D19" strokeWidth="2" />
              <ellipse cx="54" cy="60" rx="14" ry="9" fill="#D97706" stroke="#1E1410" strokeWidth="2" />
              <circle cx="52" cy="56" r="4" fill="#FDE047" />
              <rect x="74" y="48" width="24" height="16" rx="2" fill="#94A3B8" stroke="#1E1410" strokeWidth="2" />
              <polygon points="80,48 86,38 93,48" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.5" />
              <ellipse cx="116" cy="59" rx="15" ry="9" fill="#B45309" stroke="#1E1410" strokeWidth="2" />
              <circle cx="154" cy="70" r="5" fill="#FDE047" />
              <circle cx="52" cy="112" r="18" fill="#5B361E" stroke="#1E1410" strokeWidth="2.8" />
              <circle cx="52" cy="112" r="10" fill="none" stroke="#9A6847" strokeWidth="2" />
              <circle cx="52" cy="112" r="4" fill="#CBD5E1" />
              <circle cx="126" cy="112" r="18" fill="#5B361E" stroke="#1E1410" strokeWidth="2.8" />
              <circle cx="126" cy="112" r="10" fill="none" stroke="#9A6847" strokeWidth="2" />
              <circle cx="126" cy="112" r="4" fill="#CBD5E1" />
            </svg>
            <span
              className={`absolute -top-1 px-2.5 py-1 rounded-xl border-2 border-[#0B0E14] text-[10px] font-extrabold font-mono-num shadow-lg flex items-center gap-1.5 group-hover:-translate-y-0.5 transition-transform ${
                hasCartReady
                  ? 'bg-[#B9D86A] text-[#0B0E14] animate-pulse'
                  : 'bg-[#10141C]/95 text-[#B9D86A]'
              }`}
            >
              <Coins className="w-3 h-3" />
              <span>{hasCartReady ? `Cart +${formatCompact(idleGold)}G` : `${goldPerMin}G/m`}</span>
            </span>
          </button>

          {/* 6. MASTER SMITHY & ORE FORGE (x = 1020) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              walkTo(1020, () => setActiveStation('smithy'));
            }}
            style={{ left: '1020px' }}
            className="group absolute bottom-[24%] -translate-x-1/2 w-36 h-40 flex items-end justify-center focus-visible:outline-none z-10"
            title="Master Smithy · Smelt Refined Ore or Buy Ore"
          >
            <svg viewBox="0 0 140 140" className="w-36 h-36 drop-shadow-2xl">
              <rect x="52" y="18" width="44" height="106" rx="3" fill="#475569" stroke="#0F172A" strokeWidth="2.5" />
              <rect x="46" y="12" width="56" height="10" rx="2" fill="#64748B" stroke="#0F172A" strokeWidth="2" />
              <path d="M58 118 L58 84 A16 16 0 0 1 90 84 L90 118 Z" fill="#1C1917" stroke="#0F172A" strokeWidth="2" />
              <ellipse cx="74" cy="108" rx="12" ry="6" fill="#F97316" />
              <ellipse cx="74" cy="107" rx="7" ry="3.5" fill="#FDE047" />
              <path d="M16 122 L42 122 L38 130 L20 130 Z" fill="#334155" stroke="#0F172A" strokeWidth="2" />
              <rect x="12" y="112" width="34" height="10" rx="2" fill="#94A3B8" stroke="#0F172A" strokeWidth="2" />
            </svg>
            <span className="absolute -top-1 px-2.5 py-0.5 rounded-lg bg-[#10141C]/95 border border-sky-400/50 text-sky-200 text-[10px] font-extrabold shadow flex items-center gap-1 group-hover:-translate-y-0.5 transition-transform">
              <Anvil className="w-3 h-3 text-sky-300" />
              <span>Smithy</span>
            </span>
          </button>

          {/* 7. INTERACTIVE SPARRING TRAINING DUMMY (x = 1125) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              walkTo(DUMMY_X - 48, triggerDummyStrike);
            }}
            style={{ left: `${DUMMY_X}px` }}
            className={`group absolute bottom-[24%] -translate-x-1/2 w-24 h-32 flex items-end justify-center focus-visible:outline-none z-10 transition-transform ${
              dummyShake ? 'rotate-6 scale-95' : ''
            }`}
            title="Training Dummy · Click to test your Hero's attacks!"
          >
            {/* Floating Damage Popups */}
            {dummyHits.map((hit) => (
              <span
                key={hit.id}
                style={{ transform: `translateX(${hit.offsetX}px)` }}
                className={`absolute -top-4 px-1.5 py-0.5 rounded font-mono-num text-xs font-extrabold pointer-events-none drop-shadow ${
                  hit.crit
                    ? 'bg-amber-400 text-[#0B0E14] text-sm animate-bounce'
                    : 'text-white bg-[#0B0E14]/80'
                }`}
              >
                {hit.crit ? `CRIT ${hit.val}!` : hit.val}
              </span>
            ))}
            <svg viewBox="0 0 80 105" className="w-20 h-28 drop-shadow-xl">
              <rect x="35" y="54" width="10" height="44" fill="#6B3F24" stroke="#1E1410" strokeWidth="2" />
              <rect x="24" y="92" width="32" height="8" rx="2" fill="#475569" stroke="#0F172A" strokeWidth="2" />
              {/* Straw body & crossbeam arms */}
              <rect x="14" y="42" width="52" height="10" rx="3" fill="#8C5A37" stroke="#1E1410" strokeWidth="2" />
              <rect x="26" y="34" width="28" height="36" rx="6" fill="#D97706" stroke="#1E1410" strokeWidth="2.2" />
              <line x1="28" y1="48" x2="52" y2="48" stroke="#92400E" strokeWidth="2" />
              <circle cx="40" cy="22" r="12" fill="#FDE68A" stroke="#1E1410" strokeWidth="2.2" />
              <path d="M35 20 L38 23 M38 20 L35 23 M42 20 L45 23 M45 20 L42 23" stroke="#1E1410" strokeWidth="1.6" />
            </svg>
            <span className="absolute -top-1 px-2 py-0.5 rounded-lg bg-[#10141C]/95 border border-rose-400/50 text-rose-200 text-[9px] font-extrabold shadow group-hover:-translate-y-0.5 transition-transform">
              Spar
            </span>
          </button>

          {/* 8. FAR RIGHT: PELAGOS CITADEL GATE (x = 1240) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              walkTo(1230, () => setActiveStation('gate'));
            }}
            style={{ left: '1240px' }}
            className="group absolute bottom-[24%] -translate-x-1/2 w-28 h-40 flex items-end justify-center focus-visible:outline-none z-10"
            title="Pelagos Gate · Depart to World Map or Battle Stage"
          >
            <svg viewBox="0 0 120 135" className="w-28 h-36 drop-shadow-2xl">
              <rect x="16" y="42" width="18" height="84" fill="#475569" stroke="#0F172A" strokeWidth="2.5" />
              <rect x="86" y="42" width="18" height="84" fill="#475569" stroke="#0F172A" strokeWidth="2.5" />
              <path d="M36 124 L36 62 A24 24 0 0 1 84 62 L84 124 Z" fill="#0EA5E9" fillOpacity="0.25" stroke="#38BDF8" strokeWidth="1.5" />
              <path d="M34 54 Q60 22 86 54" fill="none" stroke="#1E293B" strokeWidth="4" />
              <line x1="48" y1="44" x2="48" y2="124" stroke="#1E293B" strokeWidth="3" />
              <line x1="60" y1="36" x2="60" y2="124" stroke="#1E293B" strokeWidth="3" />
              <line x1="72" y1="44" x2="72" y2="124" stroke="#1E293B" strokeWidth="3" />
            </svg>
            <span className="absolute -top-1 px-2.5 py-0.5 rounded-lg bg-[#10141C]/95 border border-sky-400/60 text-sky-200 text-[10px] font-extrabold shadow flex items-center gap-1 group-hover:-translate-y-0.5 transition-transform">
              <Compass className="w-3 h-3" />
              <span>Gate</span>
            </span>
          </button>

          {/* WALKING HERO SPRITE */}
          <div
            style={{
              left: `${heroX}px`,
              bottom: '22%',
              transform: `translate(-50%, ${isWalking ? '-3px' : '0px'}) scaleX(${
                facing === 'left' ? -1 : 1
              })`,
            }}
            className="absolute z-20 pointer-events-none transition-[transform] duration-75"
          >
            <HeroSprite
              heroClass={state.heroClass}
              outfitId={state.outfitId}
              action={heroAction}
              size={82}
            />
          </div>
        </div>

        {/* ================= FLOATING HUD CORNER OVERLAYS ================= */}
        {/* Bottom-Left: Recommended Battle Stage Tracker */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onNavigate('portal');
          }}
          className="absolute bottom-3 left-3 z-30 max-w-[240px] px-3 py-2 rounded-xl bg-[#0B0E14]/90 hover:bg-[#141A26] border border-slate-700/90 hover:border-[#B9D86A] text-left shadow-lg transition group"
        >
          <div className="flex items-center gap-1.5 text-[10px] font-bold font-mono-num text-amber-300">
            <Swords className="w-3 h-3" />
            <span>Rcmd: {formatCompact(currentStageDef.recommendedCp)}</span>
            <span className="text-slate-400">· You {formatCompact(stats.combatPower)}</span>
          </div>
          <div className="flex items-center justify-between gap-2 mt-0.5">
            <span className="text-xs font-extrabold text-white truncate">
              {currentStageDef.code} · {currentStageDef.name}
            </span>
            <span className="text-xs font-bold text-[#B9D86A] group-hover:translate-x-0.5 transition-transform">
              &gt;
            </span>
          </div>
        </button>

        {/* Bottom-Right: Quick Inventory Chest Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setActiveStation('chest');
          }}
          className="absolute bottom-3 right-3 z-30 w-12 h-12 rounded-xl bg-[#10141C]/95 hover:bg-[#1B2232] border-2 border-[#B9D86A] flex items-center justify-center shadow-xl hover:scale-105 transition-transform"
          title="Open Treasure Chest Inventory"
        >
          <Backpack className="w-6 h-6 text-[#B9D86A]" />
          {state.inventory.length > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-rose-500 border-2 border-[#0B0E14] text-[10px] font-extrabold font-mono-num text-white flex items-center justify-center">
              {state.inventory.length}
            </span>
          )}
        </button>
      </div>

      {/* ================= STATION INTERACTION MODALS ================= */}
      {activeStation && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#1B202C] border-2 border-[#0B0E14] pixel-panel text-white p-4 shadow-2xl">
            {/* TREASURE CHEST = INVENTORY MODAL */}
            {activeStation === 'chest' && (
              <>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <PackageOpen className="w-5 h-5 text-amber-300" />
                    <h3 className="text-sm font-extrabold font-pixel text-white">
                      Treasure Chest · Inventory ({state.inventory.length})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStation(null)}
                    className="p-1 rounded-lg bg-[#131722] text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap mb-3">
                  <button
                    type="button"
                    onClick={onAutoEquip}
                    className="pixel-btn px-2.5 py-1.5 rounded-lg bg-[#B9D86A] border border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold"
                  >
                    Auto-Equip
                  </button>
                  <button
                    type="button"
                    onClick={handleBulkSell}
                    className="pixel-btn flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#252B3B] border border-slate-600 hover:border-amber-400 text-xs font-bold text-amber-300"
                  >
                    <Coins className="w-3.5 h-3.5" />
                    <span>Sell Spares</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleBulkSalvage}
                    className="pixel-btn flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#252B3B] border border-slate-600 hover:border-rose-400 text-xs font-bold text-slate-100"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                    <span>Salvage</span>
                  </button>
                </div>

                {bagMsg && (
                  <div className="mb-3 px-3 py-2 rounded-lg bg-emerald-950/70 border border-emerald-500/50 text-xs font-semibold text-emerald-300">
                    {bagMsg}
                  </div>
                )}

                {state.inventory.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400 flex flex-col items-center gap-1.5">
                    <Swords className="w-5 h-5 text-slate-500" />
                    <span>Treasure Chest is empty. Defeat enemies or explore locales for gear!</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2 max-h-72 overflow-y-auto pr-1">
                    {state.inventory.map((item) => {
                      const rar = RARITY_CONFIG[item.rarity];
                      const equippedSlot = state.equipped[item.slot as EquipSlot];
                      const canEquip = canEquipGear(item, state.heroClass);
                      const gs = getGearStats(item);
                      const statParts = [
                        gs.atk > 0 ? `ATK +${gs.atk}` : null,
                        gs.def > 0 ? `DEF +${gs.def}` : null,
                        gs.hp > 0 ? `HP +${gs.hp}` : null,
                        gs.spd > 0 ? `SPD +${gs.spd}` : null,
                      ].filter(Boolean);

                      return (
                        <div
                          key={item.uid}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#141822] border border-slate-700"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-xl border-2 ${rar.ring} bg-[#0B0E14] flex items-center justify-center shrink-0`}
                            >
                              <GearIcon slot={item.slot} variant={item.styleVariant} size={28} />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-white truncate">
                                  {item.name}
                                </span>
                                {!canEquip && (
                                  <span className="px-1.5 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-500/40 text-[9px] font-bold shrink-0">
                                    {item.classVariant === 'swordsman' ? 'Sword Only' : 'Staff Only'}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 font-mono-num">
                                <span className={`font-bold ${rar.text}`}>{rar.label}</span> · +
                                {item.enhanceLevel}{' '}
                                {equippedSlot
                                  ? `(vs +${equippedSlot.enhanceLevel})`
                                  : '(Slot Empty)'}
                              </div>
                              <div className="text-[10px] text-slate-300 font-mono-num">
                                {statParts.join(' · ')}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => onSellItem(item.uid)}
                              className="px-2 py-1.5 rounded-lg bg-[#252B3B] hover:bg-amber-900/60 text-amber-300 text-[11px] font-bold"
                            >
                              {rar.sellGold}G
                            </button>
                            <button
                              type="button"
                              onClick={() => onSalvageItem(item.uid)}
                              className="px-2 py-1.5 rounded-lg bg-[#252B3B] hover:bg-rose-900/60 text-slate-200 text-[11px] font-bold"
                            >
                              <Hammer className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={!canEquip}
                              onClick={() => onEquipItem(item)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#B9D86A] text-[#0B0E14] text-xs font-extrabold hover:brightness-105 disabled:opacity-30"
                            >
                              Equip
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* SUPPLY CART = PER-MINUTE GOLD & RESOURCES MODAL */}
            {activeStation === 'cart' && (
              <>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Coins className="w-5 h-5 text-[#B9D86A]" />
                    <h3 className="text-sm font-extrabold font-pixel text-white">
                      Merchant Supply Cart
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStation(null)}
                    className="p-1 rounded-lg bg-[#131722] text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-2.5 rounded-xl bg-[#131722] border border-slate-700 text-[11px] font-mono-num text-slate-300 mb-3">
                  Rate: <span className="text-amber-300 font-bold">+{goldPerMin}G/min</span> ·{' '}
                  <span className="text-[#B9D86A] font-bold">+{expPerMin} EXP/min</span> · Ore,
                  Essence &amp; Shards accumulate over time (max 8h)
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3 font-mono-num">
                  <div className="p-2.5 rounded-xl bg-[#131722] border border-amber-500/30 flex items-center gap-2">
                    <ResourceSprite kind="gold" size={22} />
                    <div>
                      <div className="text-[10px] text-slate-400">Gold</div>
                      <div className="text-xs font-extrabold text-amber-300">
                        +{formatCompact(idleGold)}
                      </div>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#131722] border border-[#B9D86A]/30 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-[#B9D86A] shrink-0" />
                    <div>
                      <div className="text-[10px] text-slate-400">Hero EXP</div>
                      <div className="text-xs font-extrabold text-[#B9D86A]">
                        +{formatCompact(idleExp)}
                      </div>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#131722] border border-amber-700/40 flex items-center gap-2">
                    <ResourceSprite kind="ore" size={22} />
                    <div>
                      <div className="text-[10px] text-slate-400">Ore</div>
                      <div className="text-xs font-extrabold text-amber-200">+{idleOre}</div>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#131722] border border-emerald-500/30 flex items-center gap-2">
                    <ResourceSprite kind="skillEssence" size={22} />
                    <div>
                      <div className="text-[10px] text-slate-400">Essence</div>
                      <div className="text-xs font-extrabold text-emerald-300">+{idleEssence}</div>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#131722] border border-orange-500/30 flex items-center gap-2 col-span-2 sm:col-span-2">
                    <ResourceSprite kind="starShards" size={22} />
                    <div>
                      <div className="text-[10px] text-slate-400">Star Shards</div>
                      <div className="text-xs font-extrabold text-orange-300">+{idleShards}</div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!hasCartReady}
                  onClick={() => {
                    onCollectIdle(idleGold, idleExp, {
                      ore: idleOre,
                      essence: idleEssence,
                      shards: idleShards,
                    });
                    setActiveStation(null);
                  }}
                  className="pixel-btn w-full py-2.5 rounded-xl bg-[#B9D86A] border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold disabled:opacity-40"
                >
                  {hasCartReady ? 'Collect Cart Resources' : 'Cart Gathering Supplies...'}
                </button>
              </>
            )}

            {/* HERO GUILD HALL MODAL */}
            {activeStation === 'lodge' && (
              <>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Home className="w-5 h-5 text-amber-300" />
                    <h3 className="text-sm font-extrabold font-pixel text-white">
                      Hero Guild Hall
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStation(null)}
                    className="p-1 rounded-lg bg-[#131722] text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-slate-300 mb-3">
                  Your bastion headquarters in Pelagos. Rest by the hall hearth to restore full
                  Energy before heading back into locales.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-3 font-mono-num">
                  <div className="p-3 rounded-xl bg-[#131722] border border-slate-700">
                    <div className="text-[10px] text-slate-400">Hero Level</div>
                    <div className="text-sm font-extrabold text-white">
                      Lv.{state.level} · {formatCompact(stats.combatPower)} CP
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#131722] border border-slate-700">
                    <div className="text-[10px] text-slate-400">Current Energy</div>
                    <div className="text-sm font-extrabold text-sky-300">
                      {state.energy} / 300
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!needsRest}
                  onClick={() => {
                    onRestCampfire();
                    setActiveStation(null);
                  }}
                  className="pixel-btn w-full py-2.5 rounded-xl bg-sky-500 border-2 border-[#0B0E14] text-white text-xs font-extrabold disabled:opacity-40"
                >
                  {needsRest ? 'Rest & Restore Energy (300/300)' : 'Energy Already Full'}
                </button>
              </>
            )}

            {/* CAULDRON HEARTH MODAL */}
            {activeStation === 'cauldron' && (
              <>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Flame className="w-5 h-5 text-amber-400" />
                    <h3 className="text-sm font-extrabold font-pixel text-white">
                      Hearth Cauldron
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStation(null)}
                    className="p-1 rounded-lg bg-[#131722] text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-4 rounded-xl bg-[#131722] border border-slate-700 text-center">
                  <div className="text-xs font-extrabold text-amber-200 mb-1">
                    Cooking &amp; Potion Brewing
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    The courtyard cauldron is reserved for the upcoming Cooking &amp; Potion Brewing
                    system.
                  </p>
                </div>
              </>
            )}

            {/* CUTE FAMILIAR HATCHERY MODAL */}
            {activeStation === 'familiar' && (
              <>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Heart className="w-5 h-5 text-pink-300" />
                    <h3 className="text-sm font-extrabold font-pixel text-pink-200">
                      Blossom Spirit Hatchery
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStation(null)}
                    className="p-1 rounded-lg bg-[#131722] text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-4 rounded-xl bg-[#131722] border border-pink-500/30 text-center flex flex-col items-center gap-2">
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Spirit Familiars hatch in <span className="text-white font-bold">Chapter 1</span>!
                    Clear the Prologue in Pelagos first before spinning the Blossom Spirit
                    Hatchery.
                  </p>
                  <span className="px-3 py-1 rounded-lg bg-[#10141C] border border-pink-400/30 text-[11px] font-bold text-pink-200">
                    Unlocks in Chapter 1 Patch
                  </span>
                </div>
              </>
            )}

            {/* SMITHY & ORE REFINERY MODAL */}
            {activeStation === 'smithy' && (
              <>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Anvil className="w-5 h-5 text-sky-300" />
                    <h3 className="text-sm font-extrabold font-pixel text-white">
                      Smithy &amp; Ore Refinery
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStation(null)}
                    className="p-1 rounded-lg bg-[#131722] text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2 mb-3 text-[11px] font-mono-num">
                  <div className="p-2.5 rounded-xl bg-[#131722] border border-amber-700/50 flex flex-col items-center text-center gap-1">
                    <OreLogo tier="ore" size={40} />
                    <div className="text-amber-200 font-bold">Ore</div>
                    <div className="text-xs font-extrabold text-white">{state.materials.ore}</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#131722] border border-sky-700/60 flex flex-col items-center text-center gap-1">
                    <OreLogo tier="refinedOre" size={40} />
                    <div className="text-sky-300 font-bold">Refined Ore</div>
                    <div className="text-xs font-extrabold text-white">
                      {state.materials.refinedOre}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#131722] border border-purple-700/60 flex flex-col items-center text-center gap-1">
                    <OreLogo tier="astralOre" size={40} />
                    <div className="text-purple-300 font-bold">Astral Ore</div>
                    <div className="text-xs font-extrabold text-white">
                      {state.materials.astralOre}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={state.materials.ore < 5 || state.gold < 60}
                    onClick={onSmeltRefinedOre}
                    className="pixel-btn py-2.5 px-3 rounded-xl bg-sky-500 border-2 border-[#0B0E14] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-40"
                  >
                    <ResourceSprite kind="refinedOre" size={16} />
                    <span>Smelt Refined Ore (5 Ore · 60G)</span>
                  </button>
                  <button
                    type="button"
                    disabled={state.gold < 100}
                    onClick={onBuyOre}
                    className="pixel-btn py-2.5 px-3 rounded-xl bg-amber-400 border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-40"
                  >
                    <ResourceSprite kind="ore" size={16} />
                    <span>Buy Ore Bundle (+4 Ore · 100G)</span>
                  </button>
                </div>
              </>
            )}

            {/* PELAGOS GATE MODAL */}
            {activeStation === 'gate' && (
              <>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Compass className="w-5 h-5 text-sky-300" />
                    <h3 className="text-sm font-extrabold font-pixel text-white">
                      Pelagos Gate
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStation(null)}
                    className="p-1 rounded-lg bg-[#131722] text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-slate-300 mb-3">
                  Depart from your main hub to explore Pelagos or enter battle.
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveStation(null);
                      onNavigate('map');
                    }}
                    className="pixel-btn py-2.5 px-3 rounded-xl bg-sky-500 border-2 border-[#0B0E14] text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
                  >
                    <Compass className="w-4 h-4" />
                    <span>World Map</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveStation(null);
                      onNavigate('portal');
                    }}
                    className="pixel-btn py-2.5 px-3 rounded-xl bg-[#B9D86A] border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold flex items-center justify-center gap-1.5"
                  >
                    <Swords className="w-4 h-4" />
                    <span>Battle Stage</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
