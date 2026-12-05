import { Crown, Eye, Flame, Hammer, Lock, Wind, X } from "lucide-react";
import {
  getTalentUpgradeCost,
  isTalentUnlocked,
  TALENT_TREE,
  type TalentId,
} from "../game/types";

interface TalentTreeModalProps {
  open: boolean;
  soulfire: number;
  waveActive: boolean;
  talents: Record<TalentId, number>;
  onUpgrade: (id: TalentId) => void;
  onClose: () => void;
}

const TALENT_ICONS: Record<TalentId, typeof Hammer> = {
  hardened_brass: Hammer,
  ghost_sight: Eye,
  swift_talismans: Wind,
  ember_brazier: Flame,
  chenghuang_edict: Crown,
};

export function TalentTreeModal({
  open,
  soulfire,
  waveActive,
  talents,
  onUpgrade,
  onClose,
}: TalentTreeModalProps) {
  if (!open) return null;

  const renderNode = (id: TalentId) => {
    const def = TALENT_TREE[id];
    const rank = talents[id];
    const unlocked = isTalentUnlocked(def, talents);
    const isMax = rank >= def.maxRank;
    const cost = getTalentUpgradeCost(def, rank);
    const canAfford = soulfire >= cost;
    const canUpgrade = !waveActive && unlocked && !isMax && canAfford;
    const Icon = TALENT_ICONS[id];

    return (
      <div
        key={id}
        className={`ink-surface flex flex-col justify-between rounded p-4 transition-colors ${
          rank > 0
            ? "border-[#ffe07d]/80"
            : unlocked
              ? "border-[#d4af37]/40"
              : "border-[#3c4743] opacity-70"
        }`}
      >
        <div>
          <div className="mb-2 flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded border ${
                  rank > 0
                    ? "border-[#ffe07d] bg-[#3b2c0a] text-[#ffe07d]"
                    : unlocked
                      ? "border-[#d4af37]/40 bg-[#141d1b] text-[#d4af37]"
                      : "border-[#3c4743] bg-[#0d1211] text-[#6d7873]"
                }`}
              >
                {unlocked ? <Icon className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              </div>
              <div>
                <h3 className="text-sm font-bold tracking-wider text-[#ffe07d]">{def.name}</h3>
                <div className="text-[11px] text-[#9aa39d]">{def.enName}</div>
              </div>
            </div>

            <span className="font-num text-xs font-bold text-[#43f0b6] whitespace-nowrap">
              Lv.{rank} / {def.maxRank}
            </span>
          </div>

          <p className="mb-2 text-xs leading-relaxed text-[#cfd8d3]">{def.summary}</p>
          <div className="mb-3 text-[11px] font-medium text-[#ffe07d]/90">{def.effectPerRank}</div>

          {/* 等級進度格 */}
          <div className="mb-3 flex gap-1.5">
            {Array.from({ length: def.maxRank }).map((_, idx) => (
              <div
                key={idx}
                className={`h-1.5 flex-1 rounded-xs ${
                  idx < rank ? "bg-[#ffe07d]" : "bg-[#222d2a]"
                }`}
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          disabled={!canUpgrade}
          onClick={() => onUpgrade(id)}
          className={`min-h-[40px] w-full cursor-pointer rounded border px-3 py-2 text-xs font-bold tracking-wider transition-colors whitespace-nowrap ${
            isMax
              ? "cursor-default border-[#d4af37]/40 bg-[#251f0d] text-[#ffe07d]"
              : !unlocked
                ? "cursor-not-allowed border-[#3c4743] bg-[#101615] text-[#6d7873]"
                : waveActive
                  ? "cursor-not-allowed border-[#5c4832] bg-[#1b1611] text-[#b39570]"
                  : canAfford
                    ? "ink-seal cursor-pointer text-[#fff2cc] hover:brightness-110"
                    : "cursor-not-allowed border-[#523030] bg-[#1e1010] text-[#b37373]"
          }`}
        >
          {isMax ? (
            "秘法圓滿"
          ) : !unlocked ? (
            "需解鎖前置天賦"
          ) : waveActive ? (
            `波次間隙可修煉 (${cost} 魂火)`
          ) : (
            <span className="font-num">修煉升級 · {cost} 魂火</span>
          )}
        </button>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="talent-tree-title"
    >
      <div className="ink-surface flex max-h-[90vh] w-full max-w-[780px] flex-col overflow-hidden rounded-md border-2 border-[#d4af37]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d4af37]/25 px-5 py-4">
          <div>
            <h2 id="talent-tree-title" className="text-lg font-black tracking-widest text-[#ffe07d]">
              陰司天賦樹 · 道法修煉
            </h2>
            <p className="mt-0.5 text-xs text-[#9aa39d]">
              {waveActive
                ? "百鬼夜行進行中：天賦修煉暫時鎖定，請於波次間隙消耗魂火升級。"
                : "波次間隙修煉中：可消耗累積魂火永久強化傀儡戰力與城隍神威。"}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="font-num flex items-center gap-1.5 rounded border border-[#43f0b6]/40 bg-[#0b1714] px-3 py-1.5 text-sm font-bold text-[#43f0b6]">
              <Flame className="h-4 w-4" />
              <span>{soulfire} 魂火</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="關閉天賦樹"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded border border-[#d4af37]/40 bg-[#141d1b] text-[#eae2cf] hover:border-[#ffe07d]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Hierarchical Tree Body */}
        <div className="overflow-y-auto p-5">
          {/* Tier 1 */}
          <div className="mb-2 text-xs font-bold tracking-widest text-[#d4af37]">
            初階根基 · Tier 1
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {renderNode("hardened_brass")}
            {renderNode("ghost_sight")}
          </div>

          {/* Connectors Tier 1 -> Tier 2 */}
          <div className="my-2 hidden grid-cols-2 px-16 sm:grid" aria-hidden="true">
            <div className="mx-auto h-5 w-px bg-[#d4af37]/45" />
            <div className="mx-auto h-5 w-px bg-[#d4af37]/45" />
          </div>

          {/* Tier 2 */}
          <div className="mb-2 mt-2 text-xs font-bold tracking-widest text-[#d4af37] sm:mt-0">
            進階秘法 · Tier 2
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {renderNode("swift_talismans")}
            {renderNode("ember_brazier")}
          </div>

          {/* Connectors Tier 2 -> Tier 3 */}
          <div className="my-2 hidden flex-col items-center sm:flex" aria-hidden="true">
            <div className="flex w-1/2 justify-between">
              <div className="h-3 w-px bg-[#d4af37]/45" />
              <div className="h-3 w-px bg-[#d4af37]/45" />
            </div>
            <div className="h-px w-1/2 bg-[#d4af37]/45" />
            <div className="h-3 w-px bg-[#d4af37]/45" />
          </div>

          {/* Tier 3 Capstone */}
          <div className="mb-2 mt-2 text-xs font-bold tracking-widest text-[#ffe07d] sm:mt-0">
            城隍神格 · Tier 3
          </div>
          <div className="mx-auto max-w-md">{renderNode("chenghuang_edict")}</div>
        </div>
      </div>
    </div>
  );
}
