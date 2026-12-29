import { useMemo, type CSSProperties } from "react";
import { overlaps, toWave, type Bar } from "@/lib/wave";

type Range = [number, number];
type Props = { text: string; sources: (Range | null)[]; active: Range | null; playing: boolean };

const BARS = 72;
const SILENCE: Bar = { start: 0, end: 0, height: 0 };

/** Волна разговора. Места, из которых взяты задачи, подсвечены. */
export function Wave({ text, sources, active, playing }: Props) {
  const bars = useMemo(() => {
    const spoken = toWave(text, BARS);
    // Свободное место занимает «тишина» — ряд точек.
    return [...spoken, ...Array<Bar>(BARS - spoken.length).fill(SILENCE)];
  }, [text]);
  const found = sources.some(Boolean);
  return (
    <>
      <div className="wave" data-playing={playing ? "" : undefined} aria-hidden="true">
        {bars.map((bar, index) => {
          const isTask = sources.some((range) => range && overlaps(bar, range));
          const isActive = active !== null && overlaps(bar, active);
          return (
            <span
              key={index}
              data-task={isTask ? "" : undefined}
              data-active={isActive ? "" : undefined}
              style={{ "--h": bar.height, "--i": index } as CSSProperties}
            />
          );
        })}
      </div>
      {found && <p className="wave-note">Оранжевым отмечены места, где появились задачи.</p>}
    </>
  );
}
