import React, { useEffect, useState } from 'react';
import {
  Backpack,
  Coins,
  Flame,
  Hammer,
  Lock,
  Pickaxe,
  Sparkles,
  Swords,
  Trash2,
} from 'lucide-react';
import {
  EquipSlot,
  GameState,
  GearItem,
  HeroClassId,
  SkillElement,
} from '../types/game';
import {
  HERO_CLASSES,
  RARITY_CONFIG,
  SKILLS,
  canEquipGear,
  getGearStats,
  getSkillUpgradeEssenceCost,
} from '../data/gameData';
import { formatCompact } from '../utils/format';
import { GearIcon } from './GameArt';
import { SkillEmblem } from './SkillEmblem';
import { OreLogo, ResourceSprite } from './ResourceArt';

export interface PrayerRewardItem {
  skillId: string;
  name: string;
  element: SkillElement;
  shardsGained: number;
  essenceGained: number;
  unlockedNow: boolean;
  isFeatured: boolean;
}

export type SanctuaryTab = 'prayer' | 'familiar' | 'camp';

interface SanctuaryViewProps {
  state: GameState;
  initialTab?: SanctuaryTab;
  onBackToSettlement?: () => void;
  onCollectIdle: (
    gold: number,
    exp: number,
    extras?: { ore?: number; essence?: number; shards?: number }
  ) => void;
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
  onSalvageAllLower: () => { count: number; ore: number; refinedOre: number; shards: number };
}

type PrayerSubTab = 'altar' | 'exchange';

export const SanctuaryView: React.FC<SanctuaryViewProps> = ({
  state,
  initialTab = 'prayer',
  onBackToSettlement,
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
}) => {
  const [activeTab, setActiveTab] = useState<SanctuaryTab>(initialTab);
  const [prayerSubTab, setPrayerSubTab] = useState<PrayerSubTab>('altar');
  const [now, setNow] = useState(Date.now());
  const [prayerResults, setPrayerResults] = useState<PrayerRewardItem[] | null>(null);
  const [bagMsg, setBagMsg] = useState<string | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 2000);
    return () => clearInterval(id);
  }, []);

  const elapsedSec = Math.max(
    0,
    Math.min(8 * 3600, Math.floor((now - state.lastIdleCollectAt) / 1000))
  );
  const goldPerMin = 18 + state.highestStage * 12;
  const expPerMin = 14 + state.highestStage * 10;
  const idleGold = Math.floor((elapsedSec / 60) * goldPerMin);
  const idleExp = Math.floor((elapsedSec / 60) * expPerMin);

  const focusClass = state.prayerFocusClass ?? state.heroClass;
  const focusLabel = HERO_CLASSES[focusClass].name;
  const pityRemaining = Math.max(1, 50 - state.prayerPity);

  const focusSkills = SKILLS.filter(
    (s) => s.classType === focusClass && s.origin === 'Light'
  );

  const handlePrayClick = (count: 1 | 10) => {
    const pulled = onPray(count);
    if (pulled) {
      setPrayerResults(pulled);
    }
  };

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

  return (
    <div className="flex flex-col gap-3">
      {/* Sanctuary Header + Resource Bar */}
      <div className="rounded-2xl bg-[#10141C] border-2 border-[#0B0E14] pixel-panel text-white p-3.5 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2.5">
          {onBackToSettlement && (
            <button
              type="button"
              onClick={onBackToSettlement}
              className="px-2.5 py-1.5 rounded-lg bg-[#1A202D] border border-slate-700 hover:border-[#B9D86A] text-xs font-extrabold text-slate-200 hover:text-white transition"
            >
              ← Settlement
            </button>
          )}
          <div>
            <h2 className="text-sm sm:text-base font-extrabold font-pixel text-amber-200">
              Sanctuary
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Prayers grant Skills, Shards & Essence · Gear drops from combat
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold font-mono-num flex-wrap">
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#1A202D] border border-slate-700 text-sky-300">
            <ResourceSprite kind="prayerSeals" size={15} />
            <span>{state.prayerSeals} Seals</span>
          </div>
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#1A202D] border border-slate-700 text-emerald-300">
            <ResourceSprite kind="skillEssence" size={15} />
            <span>{formatCompact(state.skillEssence)} Ess</span>
          </div>
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#1A202D] border border-slate-700 text-orange-300">
            <ResourceSprite kind="starShards" size={15} />
            <span>{formatCompact(state.starShards)}</span>
          </div>
        </div>
      </div>

      {/* Primary Sanctuary Tabs */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('prayer')}
          className={`pixel-btn py-2 px-2 rounded-xl border-2 text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
            activeTab === 'prayer'
              ? 'bg-[#B9D86A] border-[#0B0E14] text-[#0B0E14]'
              : 'bg-[#1B202C] border-[#0B0E14] text-slate-300 hover:text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>Prayer</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('familiar')}
          className={`pixel-btn py-2 px-2 rounded-xl border-2 text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
            activeTab === 'familiar'
              ? 'bg-emerald-400 border-[#0B0E14] text-[#0B0E14]'
              : 'bg-[#1B202C] border-[#0B0E14] text-slate-300 hover:text-white'
          }`}
        >
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>Familiars</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('camp')}
          className={`pixel-btn py-2 px-2 rounded-xl border-2 text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
            activeTab === 'camp'
              ? 'bg-amber-400 border-[#0B0E14] text-[#0B0E14]'
              : 'bg-[#1B202C] border-[#0B0E14] text-slate-300 hover:text-white'
          }`}
        >
          <Flame className="w-3.5 h-3.5 shrink-0" />
          <span>Camp & Bag</span>
        </button>
      </div>

      {/* TAB 1: PRAYER ALTAR */}
      {activeTab === 'prayer' && (
        <div className="flex flex-col gap-3">
          {/* Goddess Altar Visual Stage */}
          <div className="relative rounded-2xl border-2 border-[#0B0E14] pixel-panel overflow-hidden bg-gradient-to-b from-[#17233E] via-[#27385C] to-[#1A1F2E]">
            <div className="relative z-10 flex items-center justify-between px-3.5 pt-3 gap-2 flex-wrap">
              <div className="flex items-center gap-2 bg-[#0B0E14]/80 border border-slate-700 rounded-xl px-2.5 py-1.5">
                <div className="w-6 h-6 rounded-lg bg-amber-500/20 border border-amber-400/60 flex items-center justify-center text-amber-300 text-xs font-extrabold">
                  ✦
                </div>
                <div className="leading-tight">
                  <div className="text-[10px] font-bold text-slate-300 font-mono-num">
                    {state.prayerPity}/50
                  </div>
                  <div className="text-[9px] text-amber-300">Light Chest</div>
                </div>
              </div>

              <div className="flex items-center p-0.5 rounded-xl bg-[#0B0E14]/85 border border-slate-700">
                {(['swordsman', 'mage'] as HeroClassId[]).map((clsId) => {
                  const active = focusClass === clsId;
                  return (
                    <button
                      key={clsId}
                      type="button"
                      onClick={() => onSetPrayerFocus(clsId)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition ${
                        active
                          ? 'bg-[#B9D86A] text-[#0B0E14]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {HERO_CLASSES[clsId].name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="relative flex flex-col items-center justify-center pt-2 pb-3 px-4">
              <svg
                viewBox="0 0 280 175"
                className="w-full max-w-[320px] h-[168px] drop-shadow-md select-none"
              >
                <defs>
                  <radialGradient id="altarGlow" cx="50%" cy="40%" r="50%">
                    <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.6" />
                    <stop offset="55%" stopColor="#60A5FA" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="#17233E" stopOpacity="0" />
                  </radialGradient>
                </defs>

                <circle cx="140" cy="68" r="76" fill="url(#altarGlow)" />
                <circle
                  cx="140"
                  cy="62"
                  r="42"
                  fill="none"
                  stroke="#FDE68A"
                  strokeWidth="1.5"
                  strokeOpacity="0.45"
                />

                <rect x="26" y="34" width="16" height="126" fill="#CBD5E1" fillOpacity="0.22" />
                <rect x="22" y="30" width="24" height="6" fill="#E2E8F0" fillOpacity="0.3" />
                <rect x="238" y="34" width="16" height="126" fill="#CBD5E1" fillOpacity="0.22" />
                <rect x="234" y="30" width="24" height="6" fill="#E2E8F0" fillOpacity="0.3" />

                <circle cx="140" cy="24" r="14" fill="#F59E0B" fillOpacity="0.22" stroke="#FDE047" strokeWidth="1.6" />
                <line x1="133" y1="31" x2="147" y2="17" stroke="#FEF08A" strokeWidth="2.4" strokeLinecap="round" />
                <line x1="147" y1="31" x2="133" y2="17" stroke="#93C5FD" strokeWidth="2.4" strokeLinecap="round" />

                <path
                  d="M124 72 C95 54, 72 62, 66 86 C86 84, 102 90, 120 98 Z"
                  fill="#F8FAFC"
                  stroke="#94A3B8"
                  strokeWidth="1.4"
                />
                <path
                  d="M156 72 C185 54, 208 62, 214 86 C194 84, 178 90, 160 98 Z"
                  fill="#F8FAFC"
                  stroke="#94A3B8"
                  strokeWidth="1.4"
                />

                <path
                  d="M122 154 L127 94 C127 78, 153 78, 153 94 L158 154 Z"
                  fill="#F1F5F9"
                  stroke="#94A3B8"
                  strokeWidth="1.5"
                />
                <path
                  d="M127 92 L114 114 L132 110 Z"
                  fill="#E2E8F0"
                  stroke="#94A3B8"
                  strokeWidth="1.2"
                />
                <path
                  d="M153 92 L166 114 L148 110 Z"
                  fill="#E2E8F0"
                  stroke="#94A3B8"
                  strokeWidth="1.2"
                />
                <path
                  d="M126 78 C126 52, 154 52, 154 78 L156 96 L124 96 Z"
                  fill="#F8FAFC"
                  stroke="#94A3B8"
                  strokeWidth="1.4"
                />
                <circle cx="140" cy="70" r="10" fill="#FEF3C7" stroke="#CBD5E1" strokeWidth="1" />
                <rect x="96" y="152" width="88" height="10" rx="2" fill="#475569" stroke="#0F172A" strokeWidth="1.5" />
                <rect x="108" y="144" width="64" height="8" rx="1" fill="#64748B" />
              </svg>

              <div className="text-center mt-1">
                <div className="text-[11px] font-mono-num text-slate-300">
                  Prayers Today: <span className="text-white font-bold">{state.prayersToday}</span>
                </div>
                <div className="text-xs font-semibold text-amber-200 mt-0.5">
                  {pityRemaining} away from guaranteed <span className="font-bold text-white">{focusLabel}</span> Skill Unlock
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 w-full mt-3">
                <button
                  type="button"
                  disabled={state.prayerSeals < 1}
                  onClick={() => handlePrayClick(1)}
                  className="pixel-btn py-2.5 px-3 rounded-xl bg-slate-100 border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <span>Pray ×1</span>
                  <span className="inline-flex items-center gap-1 font-mono-num px-1.5 py-0.5 rounded bg-[#0B0E14] text-sky-300 text-[10px]">
                    <ResourceSprite kind="prayerSeals" size={12} />
                    <span>1</span>
                  </span>
                </button>

                <button
                  type="button"
                  disabled={state.prayerSeals < 10}
                  onClick={() => handlePrayClick(10)}
                  className="pixel-btn py-2.5 px-3 rounded-xl bg-[#B9D86A] border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <span>Pray ×10</span>
                  <span className="inline-flex items-center gap-1 font-mono-num px-1.5 py-0.5 rounded bg-[#0B0E14] text-[#B9D86A] text-[10px]">
                    <ResourceSprite kind="prayerSeals" size={12} />
                    <span>10</span>
                  </span>
                </button>
              </div>

              <div className="mt-2.5 flex items-center justify-between w-full px-3 py-2 rounded-xl bg-[#0B0E14]/70 border border-slate-700/80 text-xs">
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <ResourceSprite kind="starShards" size={14} />
                  <span>Convert Star Shards</span>
                </span>
                <button
                  type="button"
                  disabled={state.starShards < 100}
                  onClick={onExchangeSeal}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-sky-500 text-white font-extrabold font-mono-num disabled:opacity-40"
                >
                  <span>100</span>
                  <ResourceSprite kind="starShards" size={12} />
                  <span>→ 1</span>
                  <ResourceSprite kind="prayerSeals" size={12} />
                </button>
              </div>
            </div>
          </div>

          {/* Prayer Result Drawer */}
          {prayerResults && (
            <div className="rounded-2xl bg-[#131722] border-2 border-amber-400/70 p-3.5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold font-pixel text-amber-300">
                  Blessing Received ({prayerResults.length})
                </span>
                <button
                  type="button"
                  onClick={() => setPrayerResults(null)}
                  className="text-xs font-bold text-slate-400 hover:text-white"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {prayerResults.map((res, idx) => {
                  const sk = SKILLS.find((s) => s.id === res.skillId);
                  return (
                    <div
                      key={`${res.skillId}_${idx}`}
                      className={`flex items-center justify-between gap-2 p-2 rounded-xl border ${
                        res.unlockedNow || res.isFeatured
                          ? 'bg-amber-950/40 border-amber-400/70'
                          : 'bg-[#1B202C] border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {sk && <SkillEmblem skill={sk} size={36} unlocked />}
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{res.name}</div>
                          <div className="text-[10px] font-mono-num text-slate-300">
                            {res.element}
                            {res.unlockedNow ? ' · Unlocked!' : ''}
                          </div>
                        </div>
                      </div>
                      <div className="text-right font-mono-num shrink-0 leading-tight">
                        {res.shardsGained > 0 && (
                          <div className="text-[11px] font-extrabold text-amber-300">
                            +{res.shardsGained} Shard{res.shardsGained > 1 ? 's' : ''}
                          </div>
                        )}
                        <div className="text-[10px] font-bold text-emerald-300">
                          +{res.essenceGained} Essence
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Prayer Sub-Tabs: Altar Info | Skill Upgrade & Unlock */}
          <div className="rounded-2xl bg-[#1B202C] border-2 border-[#0B0E14] pixel-panel p-3.5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPrayerSubTab('altar')}
                  className={`px-3 py-1 rounded-lg text-xs font-extrabold ${
                    prayerSubTab === 'altar'
                      ? 'bg-sky-500 text-white'
                      : 'bg-[#131722] text-slate-400 hover:text-white'
                  }`}
                >
                  Altar Info
                </button>
                <button
                  type="button"
                  onClick={() => setPrayerSubTab('exchange')}
                  className={`px-3 py-1 rounded-lg text-xs font-extrabold ${
                    prayerSubTab === 'exchange'
                      ? 'bg-[#B9D86A] text-[#0B0E14]'
                      : 'bg-[#131722] text-slate-400 hover:text-white'
                  }`}
                >
                  Skills & Essence
                </button>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-num font-bold text-emerald-300">
                <ResourceSprite kind="skillEssence" size={14} />
                <span>{formatCompact(state.skillEssence)} Essence</span>
              </span>
            </div>

            {prayerSubTab === 'altar' ? (
              <div className="text-xs text-slate-300 leading-relaxed bg-[#131722] rounded-xl p-3 border border-slate-800">
                Prayer grants <span className="text-amber-300 font-bold">{focusLabel}</span> Skill
                Shards (to unlock skills) and <span className="text-emerald-300 font-bold">Skill Essence</span> (used
                exclusively to upgrade unlocked skills). Weapons & armor drop from combat and ore crafting.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2">
                {focusSkills.map((sk) => {
                  const unlocked = state.unlockedSkills.includes(sk.id);
                  const shards = state.skillShards[sk.id] ?? 0;
                  const unlockCost = sk.unlockCostShards || 5;
                  const lv = state.skillLevels[sk.id] ?? 1;
                  const essenceCost = getSkillUpgradeEssenceCost(lv);

                  return (
                    <div
                      key={sk.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#131722] border border-slate-700"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <SkillEmblem skill={sk} size={40} level={lv} unlocked={unlocked} />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {sk.name}{' '}
                            {unlocked && (
                              <span className="text-amber-300 font-mono-num">Lv.{lv}</span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono-num text-slate-400">
                            {sk.element}
                            {!unlocked
                              ? ` · Shards: ${shards}/${unlockCost}`
                              : ` · Upgrade: ${essenceCost} Essence`}
                          </div>
                        </div>
                      </div>

                      {unlocked ? (
                        <button
                          type="button"
                          disabled={state.skillEssence < essenceCost}
                          onClick={() => onUpgradeSkill(sk.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-400 text-[#0B0E14] text-xs font-extrabold disabled:opacity-40 shrink-0"
                        >
                          Lv+1 ({essenceCost} Ess)
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={shards < unlockCost}
                          onClick={() => onUnlockSkillWithShards(sk.id)}
                          className="px-3 py-1.5 rounded-lg bg-sky-500 text-white text-xs font-extrabold disabled:opacity-40 shrink-0"
                        >
                          Unlock ({unlockCost} Shd)
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: FAMILIARS (LOCKED UNTIL CHAPTER 1) */}
      {activeTab === 'familiar' && (
        <div className="rounded-2xl bg-[#1B202C] border-2 border-[#0B0E14] pixel-panel p-6 text-center flex flex-col items-center gap-3">
          <div className="w-16 h-16 rounded-2xl bg-[#131722] border-2 border-slate-700 flex items-center justify-center text-slate-400">
            <Lock className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold font-pixel text-emerald-300">
              Familiar Grove · Sealed
            </h3>
            <p className="text-xs text-slate-300 mt-1.5 max-w-sm">
              Familiars awaken in <span className="text-white font-bold">Chapter 1</span>. Clear the
              Prologue in Pelagos first before bonding with spirit companions.
            </p>
          </div>
          <span className="px-3 py-1 rounded-lg bg-[#10141C] border border-slate-700 text-[11px] font-bold text-slate-400">
            Coming in Chapter 1 Patch
          </span>
        </div>
      )}

      {/* TAB 3: CAMPFIRE & ARMORY BAG */}
      {activeTab === 'camp' && (
        <div className="flex flex-col gap-3">
          {/* Campfire Rest & Idle Chest */}
          <div className="rounded-2xl bg-[#1B202C] border-2 border-[#0B0E14] pixel-panel p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-950/80 border-2 border-amber-500/60 flex items-center justify-center text-amber-400 shrink-0">
                  <Flame className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-extrabold font-pixel text-white">Campfire Hearth</div>
                  <div className="text-xs text-slate-400 font-mono-num mt-0.5">
                    +{goldPerMin}G/m · +{expPerMin} EXP/m · Energy {state.energy}/300
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={state.energy >= 300}
                  onClick={onRestCampfire}
                  className="pixel-btn px-3 py-2 rounded-xl bg-sky-500 border-2 border-[#0B0E14] text-white text-xs font-extrabold disabled:opacity-40 whitespace-nowrap"
                >
                  Rest (+Energy)
                </button>
                <button
                  type="button"
                  disabled={idleGold < 2 && idleExp < 2}
                  onClick={() => onCollectIdle(idleGold, idleExp)}
                  className="pixel-btn px-3 py-2 rounded-xl bg-[#B9D86A] border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold disabled:opacity-40 whitespace-nowrap"
                >
                  Collect ({formatCompact(idleGold)}G)
                </button>
              </div>
            </div>
          </div>

          {/* Field Forge & Ore Refinement */}
          <div className="rounded-2xl bg-[#1B202C] border-2 border-[#0B0E14] pixel-panel p-4">
            <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
              <div className="flex items-center gap-2">
                <Pickaxe className="w-4 h-4 text-sky-300" />
                <h3 className="text-xs font-extrabold font-pixel text-white">
                  Smithy & Ore Refinery
                </h3>
              </div>
              <span className="text-[10px] text-slate-400">
                Refined Ore unlocks every 5 gear levels
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-3 text-[11px] font-mono-num">
              <div className="p-2.5 rounded-xl bg-[#131722] border border-amber-700/50 flex flex-col items-center text-center gap-1">
                <OreLogo tier="ore" size={42} />
                <div className="text-amber-200 font-bold leading-tight">Ore</div>
                <div className="text-xs font-extrabold text-white">{state.materials.ore}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#131722] border border-sky-700/60 flex flex-col items-center text-center gap-1">
                <OreLogo tier="refinedOre" size={42} />
                <div className="text-sky-300 font-bold leading-tight">Refined Ore</div>
                <div className="text-xs font-extrabold text-white">{state.materials.refinedOre}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#131722] border border-purple-700/60 flex flex-col items-center text-center gap-1">
                <OreLogo tier="astralOre" size={42} />
                <div className="text-purple-300 font-bold leading-tight">Astral Ore</div>
                <div className="text-xs font-extrabold text-white">{state.materials.astralOre}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={state.materials.ore < 5 || state.gold < 60}
                onClick={onSmeltRefinedOre}
                className="pixel-btn py-2 px-3 rounded-xl bg-sky-500 border-2 border-[#0B0E14] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-40"
              >
                <ResourceSprite kind="refinedOre" size={16} />
                <span>Smelt Refined Ore (5 Ore · 60G)</span>
              </button>
              <button
                type="button"
                disabled={state.gold < 100}
                onClick={onBuyOre}
                className="pixel-btn py-2 px-3 rounded-xl bg-amber-400 border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-40"
              >
                <ResourceSprite kind="ore" size={16} />
                <span>Buy Ore Bundle (+4 Ore · 100G)</span>
              </button>
            </div>
          </div>

          {/* Armory Bag */}
          <div className="rounded-2xl bg-[#1B202C] border-2 border-[#0B0E14] pixel-panel p-4">
            <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
              <div className="flex items-center gap-2">
                <Backpack className="w-4 h-4 text-amber-300" />
                <h3 className="text-xs font-extrabold font-pixel text-white">
                  Armory Bag ({state.inventory.length})
                </h3>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={onAutoEquip}
                  className="pixel-btn px-2.5 py-1.5 rounded-lg bg-[#B9D86A] border border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold whitespace-nowrap"
                >
                  Auto-Equip
                </button>
                <button
                  type="button"
                  onClick={handleBulkSell}
                  className="pixel-btn flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#252B3B] border border-slate-600 hover:border-amber-400 text-xs font-bold text-amber-300 whitespace-nowrap"
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>Sell Spares</span>
                </button>
                <button
                  type="button"
                  onClick={handleBulkSalvage}
                  className="pixel-btn flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#252B3B] border border-slate-600 hover:border-rose-400 text-xs font-bold text-slate-100 whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                  <span>Salvage</span>
                </button>
              </div>
            </div>

            {bagMsg && (
              <div className="mb-3 px-3 py-2 rounded-lg bg-emerald-950/70 border border-emerald-500/50 text-xs font-semibold text-emerald-300">
                {bagMsg}
              </div>
            )}

            {state.inventory.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400 flex flex-col items-center gap-1.5">
                <Swords className="w-5 h-5 text-slate-500" />
                <span>Bag is empty. Defeat enemies or explore locales for gear!</span>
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
                            <span className="text-xs font-bold text-white truncate">{item.name}</span>
                            {!canEquip && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-500/40 text-[9px] font-bold shrink-0">
                                {item.classVariant === 'swordsman' ? 'Sword Only' : 'Staff Only'}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono-num">
                            <span className={`font-bold ${rar.text}`}>{rar.label}</span> · +{item.enhanceLevel}{' '}
                            {equippedSlot ? `(vs +${equippedSlot.enhanceLevel})` : '(Slot Empty)'}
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
                          title={`Sell for ${rar.sellGold}G`}
                        >
                          {rar.sellGold}G
                        </button>
                        <button
                          type="button"
                          onClick={() => onSalvageItem(item.uid)}
                          className="px-2 py-1.5 rounded-lg bg-[#252B3B] hover:bg-rose-900/60 text-slate-200 text-[11px] font-bold"
                          title={`Salvage for ${rar.salvageOre} Ore${
                            rar.salvageRefinedOre ? ` + ${rar.salvageRefinedOre} Refined` : ''
                          } + ${rar.salvageShards}✦`}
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
          </div>
        </div>
      )}
    </div>
  );
};
