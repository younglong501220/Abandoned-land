import {
  ChevronDown,
  ChevronUp,
  CloudFog,
  Coins,
  FastForward,
  Flame,
  HelpCircle,
  Moon,
  Shield,
  Sparkles,
  TreePine,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { useState } from "react";
import {
  TOWER_CONFIG,
  TOWER_ORDER,
  WEATHER_CONFIG,
  type HudSnapshot,
  type TalentId,
  type ToastItem,
  type TowerType,
} from "../game/types";
import { TalentTreeModal } from "./TalentTreeModal";

interface GameHudProps {
  hud: HudSnapshot;
  toasts: ToastItem[];
  audioEnabled: boolean;
  onToggleAudio: () => void;
  onSelectBuildType: (type: TowerType) => void;
  onSellTower: () => void;
  onDeselect: () => void;
  onCastUltimate: () => void;
  onToggleSpeed: () => void;
  onTriggerNextWave: () => void;
  onUpgradeTalent: (id: TalentId) => void;
  onRestart: () => void;
  onStartEndless: () => void;
}

export function GameHud({
  hud,
  toasts,
  audioEnabled,
  onToggleAudio,
  onSelectBuildType,
  onSellTower,
  onDeselect,
  onCastUltimate,
  onToggleSpeed,
  onTriggerNextWave,
  onUpgradeTalent,
  onRestart,
  onStartEndless,
}: GameHudProps) {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showTalents, setShowTalents] = useState(false);

  const ultPct =
    hud.ultCooldown <= 0
      ? 100
      : Math.max(0, ((hud.ultMaxCooldown - hud.ultCooldown) / hud.ultMaxCooldown) * 100);

  const weatherDef = WEATHER_CONFIG[hud.weather];
  const totalTalentRanks = Object.values(hud.talents).reduce((sum, v) => sum + v, 0);

  return (
    <>
      {/* 頂部狀態列 */}
      <header className="pointer-events-none fixed inset-x-4 top-3.5 z-20 flex flex-wrap items-center justify-between gap-3">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2.5">
          <div className="ink-seal hidden rounded px-3.5 py-2 text-sm font-black tracking-widest text-[#fbecc3] lg:block whitespace-nowrap shrink-0">
            遺棄之地 TD · 還魂之地
          </div>

          <div className="ink-surface flex items-center gap-4 rounded px-3.5 py-2">
            <div>
              <div className="text-[11px] tracking-wider text-[#9aa39d]">城隍祭壇</div>
              <div className="font-num text-base font-bold text-[#ff6b6b]">
                {Math.max(0, hud.hp)} / {hud.maxHp}
              </div>
            </div>
            <div className="h-7 w-px bg-[#d4af37]/25" aria-hidden="true" />
            <div>
              <div className="text-[11px] tracking-wider text-[#9aa39d]">百鬼夜行</div>
              <div className="font-num text-base font-bold text-[#ffe07d]">
                {hud.endless ? `無盡第 ${hud.wave} 波` : `第 ${hud.wave} / ${hud.maxWaves} 波`}
              </div>
            </div>
            <div className="h-7 w-px bg-[#d4af37]/25" aria-hidden="true" />
            <div>
              <div className="text-[11px] tracking-wider text-[#9aa39d]">可用魂火</div>
              <div className="font-num flex items-center gap-1 text-base font-bold text-[#43f0b6]">
                <Flame className="h-4 w-4 shrink-0" />
                <span>{hud.soulfire}</span>
              </div>
            </div>
          </div>

          {/* 即時天象 / 天氣狀態條 */}
          <div
            className={`ink-surface flex items-center gap-2.5 rounded px-3 py-2 ${
              hud.weather === "blood_moon"
                ? "border-[#e03c3c] bg-[#24090b]/95"
                : hud.weather === "thick_mist"
                  ? "border-[#7ec4ba] bg-[#101e1c]/95"
                  : ""
            }`}
          >
            {hud.weather === "thick_mist" ? (
              <CloudFog className="h-4 w-4 shrink-0 text-[#8ae0d4]" />
            ) : hud.weather === "blood_moon" ? (
              <Moon className="h-4 w-4 shrink-0 text-[#ff5c6a]" />
            ) : (
              <Moon className="h-4 w-4 shrink-0 text-[#9aa39d]" />
            )}
            <div className="leading-tight">
              <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider">
                <span
                  className={
                    hud.weather === "blood_moon"
                      ? "text-[#ff707c]"
                      : hud.weather === "thick_mist"
                        ? "text-[#9bf0e4]"
                        : "text-[#eae2cf]"
                  }
                >
                  {weatherDef.name}
                </span>
                {hud.weather !== "clear" && (
                  <span className="font-num text-[11px] text-[#ffe07d]">
                    {Math.ceil(hud.weatherRemaining)}s
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[#b7c2bc] whitespace-nowrap">
                {hud.weather === "clear"
                  ? hud.waveActive
                    ? `下次天象 ${Math.ceil(hud.nextWeatherIn)}s`
                    : weatherDef.effectText
                  : weatherDef.effectText}
              </div>
            </div>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {!hud.waveActive && !hud.gameOver && !hud.victory && (
            <button
              type="button"
              onClick={onTriggerNextWave}
              className="ink-seal cursor-pointer rounded px-4 py-2 text-xs font-bold tracking-wider text-[#ffd7d7] transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-[#ffe07d] whitespace-nowrap shrink-0 min-h-[40px]"
            >
              立即引魂 ({Math.ceil(hud.wavePrepTimer)}s)
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowTalents(true)}
            className={`ink-surface flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded px-3.5 py-2 text-xs font-bold tracking-wider transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#ffe07d] whitespace-nowrap shrink-0 ${
              !hud.waveActive
                ? "border-[#ffe07d] text-[#ffe07d] hover:bg-[#ffe07d]/10"
                : "text-[#cfd8d3] hover:border-[#d4af37]"
            }`}
          >
            <TreePine className="h-4 w-4 text-[#43f0b6]" />
            <span>陰司天賦</span>
            {totalTalentRanks > 0 && (
              <span className="font-num text-[11px] text-[#43f0b6]">({totalTalentRanks})</span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            className={`ink-surface flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded px-3.5 py-2 text-xs font-bold tracking-wider transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#ffe07d] whitespace-nowrap shrink-0 ${
              audioEnabled
                ? "text-[#ffe07d] hover:border-[#ffe07d]"
                : "border-[#55605c] text-[#8b9691]"
            }`}
          >
            {audioEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            <span>{audioEnabled ? "民俗音效：開啟" : "民俗音效：靜音"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGuide((prev) => !prev)}
            aria-expanded={showGuide}
            className="ink-surface flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded px-3 py-2 text-xs font-bold tracking-wider text-[#eae2cf] transition-colors duration-150 hover:border-[#ffe07d] focus-visible:outline-2 focus-visible:outline-[#ffe07d] whitespace-nowrap shrink-0"
          >
            <HelpCircle className="h-4 w-4 text-[#d4af37]" />
            <span>指南</span>
          </button>
        </div>
      </header>

      {/* 可收合操演指南氣泡 */}
      {showGuide && (
        <aside className="ink-surface fixed right-4 top-16 z-25 w-80 max-w-[calc(100vw-2rem)] rounded p-4 text-xs leading-relaxed text-[#cfd8d3]">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-bold tracking-wider text-[#ffe07d]">操演指南</span>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="cursor-pointer text-[#9aa39d] hover:text-[#eae2cf]"
            >
              關閉
            </button>
          </div>
          <ul className="space-y-1.5">
            <li>• 拖曳旋轉視角，滾輪縮放觀察傀儡與城隍神像細節。</li>
            <li>• 選取下方傀儡卡片（快捷鍵 1–4），點擊青石板古道旁空地佈陣。</li>
            <li>
              • <strong className="text-[#ffe07d]">融合升星</strong>：點擊場上傀儡後，再點擊亮起
              <strong className="text-[#43f0b6]">金色太極光圈</strong>
              的同星同類傀儡，即可進化為「銀甲護法」與「金甲神將」。
            </li>
            <li>
              • <strong className="text-[#ffe07d]">陰司天賦</strong>：於波次間隙點擊「陰司天賦」，消耗魂火永久升級傷害、射程與法術冷卻。
            </li>
            <li>• 戰鬥期間將週期性觸發「濃霧瀰漫 (-20% 射程)」與「血月當空 (+30% 殭屍移速)」。</li>
          </ul>
        </aside>
      )}

      {/* 中央飄浮提示 */}
      <div className="pointer-events-none fixed left-1/2 top-20 z-25 flex -translate-x-1/2 flex-col items-center gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`toast-anim rounded px-5 py-2 text-sm font-bold tracking-widest shadow-xl whitespace-nowrap ${
              t.isAlert
                ? "border border-[#e03c3c] bg-[#2a0707]/95 text-[#ffb8b8]"
                : "border border-[#d4af37] bg-[#080c0b]/95 text-[#ffe07d]"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>

      {/* 底部選中資訊與可收合控制列 */}
      <div className="pointer-events-none fixed inset-x-3 bottom-3 z-20 flex flex-col items-center gap-2">
        {hud.selectedTower && (
          <div className="ink-surface pointer-events-auto flex w-full max-w-[820px] flex-wrap items-center justify-between gap-3 rounded border-[#ffe07d]/70 px-4 py-2.5">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm font-bold tracking-wider text-[#ffe07d]">
                <Shield className="h-4 w-4 shrink-0" />
                <span className="truncate">
                  {hud.selectedTower.name} · {hud.selectedTower.starTitle}
                </span>
              </div>
              <div className="font-num mt-0.5 text-xs text-[#cfd8d3]">
                {hud.selectedTower.type === "bagua"
                  ? `每 ${hud.selectedTower.cooldown.toFixed(1)}s 產出 +${hud.selectedTower.income} 魂火 | 靈光射程 ${hud.selectedTower.range}`
                  : `攻擊 ${hud.selectedTower.damage} | 射程 ${hud.selectedTower.range} | 攻速 ${hud.selectedTower.cooldown.toFixed(2)}s`}
                {hud.weather === "thick_mist" && " (濃霧 -20%)"}
              </div>
              <div
                className={`mt-1 text-xs ${
                  hud.selectedTower.star >= 3
                    ? "text-[#ffe07d]"
                    : hud.selectedTower.mergeCount > 0
                      ? "text-[#43f0b6]"
                      : "text-[#9aa39d]"
                }`}
              >
                {hud.selectedTower.star >= 3
                  ? "已達最高神格【金甲神將】，攻擊附帶金色範圍爆發！"
                  : hud.selectedTower.mergeCount > 0
                    ? `發現 ${hud.selectedTower.mergeCount} 座同星同類傀儡！點擊場上金色太極光圈融合升星為【${
                        hud.selectedTower.star === 1 ? "銀甲護法" : "金甲神將"
                      }】`
                    : `場上尚無其他 ${hud.selectedTower.star} 星${hud.selectedTower.name}，再佈置一座即可兩兩融合升星。`}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onSellTower}
                className="min-h-[40px] cursor-pointer rounded border border-[#c94a4a] bg-[#2a1212]/90 px-3.5 py-2 text-xs font-bold text-[#ff9c9c] transition-colors hover:bg-[#c94a4a]/25 whitespace-nowrap"
              >
                超渡拆解 (+{hud.selectedTower.refund})
              </button>
              <button
                type="button"
                onClick={onDeselect}
                className="min-h-[40px] cursor-pointer rounded border border-[#d4af37]/50 bg-[#181e1c]/90 px-3.5 py-2 text-xs font-bold text-[#eae2cf] transition-colors hover:bg-[#d4af37]/20 whitespace-nowrap"
              >
                取消選取
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setDockCollapsed((prev) => !prev)}
          className="ink-surface pointer-events-auto flex min-h-[32px] cursor-pointer items-center gap-1 rounded px-3.5 py-1 text-[11px] font-bold tracking-wider text-[#d4af37] transition-colors hover:text-[#ffe07d]"
        >
          {dockCollapsed ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
          <span>{dockCollapsed ? "展開佈陣面板" : "收起面板"}</span>
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto flex max-w-[940px] flex-wrap items-stretch justify-center gap-2.5">
            {TOWER_ORDER.map((type) => {
              const cfg = TOWER_CONFIG[type];
              const isSelected = hud.buildType === type;
              const canAfford = hud.soulfire >= cfg.cost;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => onSelectBuildType(type)}
                  className={`ink-surface flex w-[148px] cursor-pointer flex-col justify-between rounded p-2.5 text-left transition-transform duration-150 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-[#43f0b6] ${
                    isSelected
                      ? "-translate-y-1 border-[#43f0b6] ring-1 ring-[#43f0b6]/60"
                      : "hover:border-[#ffe07d]"
                  } ${!canAfford ? "opacity-50" : ""}`}
                >
                  <div>
                    <div className="mb-1 flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-bold text-[#ffe07d]">{cfg.name}</span>
                      <span className="font-num rounded border border-white/25 px-1.5 py-0.5 text-[10px] text-[#9aa39d]">
                        {cfg.hotkey}
                      </span>
                    </div>
                    <p className="mb-2 text-[11px] leading-snug text-[#b7c2bc]">{cfg.desc}</p>
                  </div>
                  <div className="font-num flex items-center justify-between text-xs font-bold text-[#43f0b6]">
                    <span className="flex items-center gap-1">
                      <Coins className="h-3.5 w-3.5" />
                      {cfg.cost}
                    </span>
                    <span className="text-[11px] text-[#d4af37]">{cfg.role}</span>
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              disabled={hud.ultCooldown > 0 || hud.gameOver || hud.victory}
              onClick={onCastUltimate}
              className="ink-seal relative flex min-w-[152px] cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded px-4 py-2.5 text-[#ffe8a3] transition-transform duration-150 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-[#ffe07d]"
            >
              <span className="flex items-center gap-1.5 text-sm font-bold whitespace-nowrap">
                <Zap className="h-4 w-4 text-[#ffd166]" />
                生死簿 · 陰司審判
              </span>
              <span className="font-num text-[11px] opacity-85 whitespace-nowrap">
                {hud.ultCooldown <= 0 ? "就緒 [空白鍵]" : `冷卻 ${Math.ceil(hud.ultCooldown)}s`}
              </span>
              <div
                className="absolute bottom-0 left-0 h-1 bg-[#ffe07d] transition-all duration-200"
                style={{ width: `${ultPct}%` }}
              />
            </button>

            <button
              type="button"
              onClick={onToggleSpeed}
              className={`ink-surface flex min-w-[92px] cursor-pointer flex-col items-center justify-center gap-1 rounded px-3.5 py-2.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#43f0b6] ${
                hud.speedMult === 2
                  ? "border-[#43f0b6] text-[#43f0b6]"
                  : "border-[#d4af37]/60 text-[#ffe07d]"
              }`}
            >
              <span className="font-num flex items-center gap-1 text-sm font-bold whitespace-nowrap">
                <FastForward className="h-4 w-4" />
                {hud.speedMult}x
              </span>
              <span className="text-[11px] opacity-80 whitespace-nowrap">行軍速度</span>
            </button>
          </div>
        )}
      </div>

      {/* 陰司天賦樹彈窗 */}
      <TalentTreeModal
        open={showTalents}
        soulfire={hud.soulfire}
        waveActive={hud.waveActive}
        talents={hud.talents}
        onUpgrade={onUpgradeTalent}
        onClose={() => setShowTalents(false)}
      />

      {/* 勝負結算視窗 */}
      {(hud.gameOver || hud.victory) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="ink-surface w-full max-w-[420px] rounded-md border-2 border-[#d4af37] p-7 text-center">
            <div className="mb-3 inline-block border-2 border-[#e03c3c] px-3 py-1 text-xs font-bold tracking-[0.25em] text-[#ff9c9c]">
              {hud.victory ? "陰司功德圓滿" : "祭壇失守"}
            </div>
            <h2 className="mb-2.5 text-3xl font-black tracking-widest text-[#ffe07d]">
              {hud.victory ? "百鬼退散 · 還魂安寧" : "魂飛魄散"}
            </h2>
            <p className="mb-6 text-sm leading-relaxed text-[#c7d1cc]">
              {hud.victory
                ? "恭喜道長！您憑藉城隍七爺八爺與金甲神將，成功守護了城隍鎮魂祭壇！"
                : `清朝殭屍群衝破了荒村古道，城隍鎮魂祭壇在第 ${hud.wave} 波淪陷。請重整傀儡陣容，再戰幽冥！`}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onRestart}
                className="ink-seal min-h-[44px] cursor-pointer rounded px-7 py-2.5 text-sm font-bold tracking-widest text-[#fff2cc] hover:brightness-110 whitespace-nowrap"
              >
                重新鎮魂
              </button>
              {hud.victory && (
                <button
                  type="button"
                  onClick={onStartEndless}
                  className="ink-surface flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded border-[#43f0b6] px-6 py-2.5 text-sm font-bold tracking-widest text-[#43f0b6] hover:bg-[#43f0b6]/10 whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4" />
                  無盡夜行
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
