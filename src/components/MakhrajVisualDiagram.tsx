import React from 'react';
import {MakhrajZoneId} from '../data/nooraniQaidaData';

interface MakhrajVisualDiagramProps {
  activeZoneId: MakhrajZoneId;
  onSelectZone: (zone: MakhrajZoneId) => void;
  isReciting?: boolean;
}

const ZONES_META: {
  id: MakhrajZoneId;
  labelBn: string;
  cx: number;
  cy: number;
  r: number;
}[] = [
  {id: 'khayshum', labelBn: 'নাসিকামূল', cx: 112, cy: 96, r: 22},
  {id: 'shafatan', labelBn: 'দুই ঠোঁট', cx: 64, cy: 158, r: 22},
  {id: 'jawf', labelBn: 'মুখগহ্বর', cx: 152, cy: 125, r: 24},
  {id: 'lisan', labelBn: 'জিহ্বা', cx: 126, cy: 168, r: 27},
  {id: 'halq', labelBn: 'কণ্ঠনালী', cx: 204, cy: 215, r: 28},
];

export const MakhrajVisualDiagram: React.FC<MakhrajVisualDiagramProps> = ({
  activeZoneId,
  onSelectZone,
  isReciting = false,
}) => {
  return (
    <div className="w-full">
      <svg
        viewBox="0 0 340 280"
        role="img"
        aria-label="মুখ, নাসিকামূল, জিহ্বা, ঠোঁট ও কণ্ঠনালীর ১৭টি মাখরাজ ডায়াগ্রাম"
        className="w-full h-auto max-w-[360px] mx-auto select-none"
      >
        {/* Head & Neck Profile */}
        <path
          d="M128 24 C212 20, 286 58, 290 132 C292 184, 260 226, 232 246 L232 272 L120 272 L120 226 C88 220, 74 198, 72 178 C58 175, 52 167, 57 156 C51 149, 55 140, 66 138 L46 126 L68 96 C68 62, 88 28, 128 24 Z"
          className="fill-stone-100/90 dark:fill-[#13201B] stroke-stone-300 dark:stroke-emerald-800"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />

        {/* Nasal Cavity (Al-Khayshum) */}
        <path
          d="M68 106 C92 98, 134 90, 166 108 C176 114, 184 128, 188 144 C156 130, 118 120, 74 126 Z"
          className={
            activeZoneId === 'khayshum'
              ? 'fill-rose-200/90 dark:fill-rose-900/50 stroke-rose-600 dark:stroke-rose-400'
              : 'fill-stone-200/70 dark:fill-emerald-950/60 stroke-stone-300 dark:stroke-emerald-800/70'
          }
          strokeWidth="1.6"
        />

        {/* Oral Roof / Hard & Soft Palate + Upper Teeth */}
        <path
          d="M72 146 C100 130, 152 124, 186 148 C170 144, 118 142, 74 152 Z"
          className="fill-amber-100/75 dark:fill-amber-950/40 stroke-amber-400/70 dark:stroke-amber-800"
          strokeWidth="1.4"
        />
        {/* Upper & Lower Front Teeth */}
        <rect
          x="67"
          y="147"
          width="8"
          height="10"
          rx="2"
          className="fill-white dark:fill-stone-200 stroke-stone-400"
          strokeWidth="1"
        />
        <rect
          x="68"
          y="164"
          width="8"
          height="9"
          rx="2"
          className="fill-white dark:fill-stone-200 stroke-stone-400"
          strokeWidth="1"
        />

        {/* Al-Jawf (Oral + Pharyngeal Open Air Space) */}
        <path
          d="M84 152 C116 142, 160 142, 186 154 C202 162, 208 186, 206 238 L184 238 C184 196, 178 176, 156 164 C132 154, 102 156, 84 162 Z"
          className={
            activeZoneId === 'jawf'
              ? 'fill-amber-300/60 dark:fill-amber-700/40 stroke-amber-500'
              : 'fill-amber-50/50 dark:fill-emerald-950/30 stroke-transparent'
          }
          strokeWidth="1.5"
        />

        {/* Al-Halq (3-Part Throat Column: Adna / Wasat / Aqsa) */}
        <path
          d="M188 176 L220 176 L220 264 L188 264 Z"
          className={
            activeZoneId === 'halq'
              ? 'fill-emerald-300/65 dark:fill-emerald-700/45 stroke-emerald-600 dark:stroke-emerald-400'
              : 'fill-stone-200/50 dark:fill-emerald-950/40 stroke-stone-300/80 dark:stroke-emerald-900'
          }
          strokeWidth="1.5"
          strokeDasharray={activeZoneId === 'halq' ? undefined : '3 3'}
        />
        {activeZoneId === 'halq' && (
          <g className="text-[8.5px] font-bold fill-emerald-950 dark:fill-emerald-100">
            <text x="234" y="189">
              উপর: غ خ
            </text>
            <text x="234" y="217">
              মাঝ: ع ح
            </text>
            <text x="234" y="246">
              নিচ: ء ه
            </text>
          </g>
        )}

        {/* Tongue (Al-Lisan) */}
        <path
          d="M78 168 C94 156, 134 154, 166 166 C182 172, 188 188, 184 206 L112 204 C92 198, 78 186, 78 168 Z"
          className={
            activeZoneId === 'lisan'
              ? 'fill-sky-300/75 dark:fill-sky-800/60 stroke-sky-600 dark:stroke-sky-400'
              : 'fill-rose-200/70 dark:fill-rose-950/45 stroke-rose-300/80 dark:stroke-rose-900/70'
          }
          strokeWidth="1.8"
        />

        {/* Lips (Ash-Shafatan) */}
        <ellipse
          cx="62"
          cy="148"
          rx="8"
          ry="6"
          className={
            activeZoneId === 'shafatan'
              ? 'fill-violet-400 dark:fill-violet-600 stroke-violet-700 dark:stroke-violet-300'
              : 'fill-rose-300/80 dark:fill-rose-900/60 stroke-rose-400/70'
          }
          strokeWidth="1.5"
        />
        <ellipse
          cx="63"
          cy="168"
          rx="8"
          ry="6.5"
          className={
            activeZoneId === 'shafatan'
              ? 'fill-violet-400 dark:fill-violet-600 stroke-violet-700 dark:stroke-violet-300'
              : 'fill-rose-300/80 dark:fill-rose-900/60 stroke-rose-400/70'
          }
          strokeWidth="1.5"
        />

        {/* Interactive Highlight Nodes */}
        {ZONES_META.map((node) => {
          const selected = activeZoneId === node.id;
          return (
            <g
              key={node.id}
              onClick={() => onSelectZone(node.id)}
              className="cursor-pointer"
            >
              {selected && (
                <circle
                  cx={node.cx}
                  cy={node.cy}
                  r={node.r + 4}
                  className={`qaida-makhraj-halo fill-none ${
                    isReciting ? 'stroke-amber-500' : 'stroke-emerald-500'
                  }`}
                  strokeWidth="2.5"
                />
              )}
              <circle
                cx={node.cx}
                cy={node.cy}
                r={node.r}
                className={
                  selected
                    ? isReciting
                      ? 'fill-amber-600 stroke-amber-200'
                      : 'fill-emerald-700 stroke-emerald-200'
                    : 'fill-white/90 dark:fill-[#0F1815]/90 stroke-emerald-600/65 hover:fill-emerald-50 dark:hover:fill-emerald-900/60'
                }
                strokeWidth={selected ? 2.8 : 1.5}
              />
              <text
                x={node.cx}
                y={node.cy + 3.5}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                className={
                  selected ? 'fill-white' : 'fill-emerald-900 dark:fill-emerald-200'
                }
              >
                {node.labelBn}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
