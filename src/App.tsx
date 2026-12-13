/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { gamePause } from './pauseControl';
import { useCallback, useEffect, useRef, useState } from "react";
import { FolkSoundManager } from "./audio/folkSoundManager";
import { GameHud } from "./components/GameHud";
import { AbandonedLandEngine } from "./game/AbandonedLandEngine";
import {
  INITIAL_TALENTS,
  type HudSnapshot,
  type ToastItem,
  type TowerType,
} from "./game/types";

const INITIAL_HUD: HudSnapshot = {
  hp: 20,
  maxHp: 20,
  soulfire: 200,
  wave: 1,
  maxWaves: 10,
  endless: false,
  gameOver: false,
  victory: false,
  speedMult: 1,
  buildType: null,
  ultCooldown: 0,
  ultMaxCooldown: 24,
  waveActive: false,
  wavePrepTimer: 5.5,
  selectedTower: null,
  talents: { ...INITIAL_TALENTS },
  weather: "clear",
  weatherRemaining: 0,
  weatherDuration: 0,
  nextWeatherIn: 18,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AbandonedLandEngine | null>(null);
  const soundRef = useRef<FolkSoundManager | null>(null);
  const toastIdRef = useRef(0);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [webglError, setWebglError] = useState<string | null>(null);

  const pushToast = useCallback((message: string, isAlert = false) => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev.slice(-3), { id, message, isAlert }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 2650);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const sound = new FolkSoundManager();
    soundRef.current = sound;

    try {
      const engine = new AbandonedLandEngine(container, sound, {
        onHudChange: (snapshot) => setHud(snapshot),
        onToast: pushToast,
        onWebglError: (reason) => setWebglError(reason),
      });
      engineRef.current = engine;
    } catch (err) {
      setWebglError(err instanceof Error ? err.message : "無法啟動 WebGL 3D 場景");
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;
      if (e.code === "Space") {
        e.preventDefault();
        engine.castJudgeUltimate();
      } else if (e.key === "1" || e.key === "2" || e.key === "3" || e.key === "4") {
        const types: TowerType[] = ["paperboy", "whitefox", "wuchang", "bagua"];
        engine.selectBuildType(types[Number(e.key) - 1]);
      } else if (e.key === "Escape") {
        engine.deselectAll();
      }
    };

    window.addEventListener("keydown", onKeyDown);

    // 暫停鈕、P 鍵、切換分頁自動暫停（Esc 已用來取消選取，所以只用 P）
    const unmountPause = gamePause.mount({
      keys: ["p", "P"],
      canPause: () => !!engineRef.current && !engineRef.current.isFinished(),
    });

    return () => {
      unmountPause();
      window.removeEventListener("keydown", onKeyDown);
      engineRef.current?.dispose();
      engineRef.current = null;
      soundRef.current?.dispose();
      soundRef.current = null;
    };
  }, [pushToast]);

  const handleToggleAudio = useCallback(() => {
    const sound = soundRef.current;
    if (!sound) return;
    const enabled = sound.toggle();
    setAudioEnabled(enabled);
    if (enabled) {
      sound.playWoodenFish();
    }
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#060b0a]">
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {webglError && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060b0a]/95 p-6">
          <div className="ink-surface max-w-md rounded p-6 text-center">
            <h1 className="mb-2 text-xl font-bold text-[#ffe07d]">3D 幽冥場景暫時無法顯示</h1>
            <p className="text-sm text-[#c7d1cc]">{webglError}</p>
          </div>
        </div>
      )}

      <GameHud
        hud={hud}
        toasts={toasts}
        audioEnabled={audioEnabled}
        onToggleAudio={handleToggleAudio}
        onSelectBuildType={(type) => engineRef.current?.selectBuildType(type)}
        onSellTower={() => engineRef.current?.sellSelectedTower()}
        onDeselect={() => engineRef.current?.deselectAll()}
        onCastUltimate={() => engineRef.current?.castJudgeUltimate()}
        onToggleSpeed={() => engineRef.current?.toggleSpeed()}
        onTriggerNextWave={() => engineRef.current?.triggerNextWave()}
        onUpgradeTalent={(id) => engineRef.current?.upgradeTalent(id)}
        onRestart={() => engineRef.current?.restartGame()}
        onStartEndless={() => engineRef.current?.startEndlessMode()}
      />
    </main>
  );
}
