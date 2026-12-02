'use client';

import { useMemo } from 'react';

const FLOW_COPY =
  'Assign every rupee to an envelope before you spend · Sync SBI, checking & credit cards in one view · Cap virtual cards per category · Instant transfers between household envelopes · Track INR, EUR & USD without guesswork · Monthly cashflow & spending heatmaps · ';

const VIEW_W = 1440;
const VIEW_H = 380;
const CURVE_D =
  'M -20 330 C 340 375, 760 365, 960 285 C 1045 250, 1025 185, 955 185 C 890 185, 875 255, 965 270 C 1110 295, 1290 185, 1460 75';

export function WisprFlowBudget() {
  const repeatedCopy = useMemo(
    () => `${FLOW_COPY}${FLOW_COPY}${FLOW_COPY}`,
    [],
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-8 z-0 block select-none sm:bottom-4 lg:bottom-0"
    >
      <svg
        className="h-36 w-full sm:h-44 lg:h-auto"
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        preserveAspectRatio="xMidYMax slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <title>BudgetCap household cashflow</title>
        <path
          id="budgetcap-flow-curve"
          fill="transparent"
          stroke="none"
          d={CURVE_D}
        />

        <text x="0" className="text-[32px] sm:text-[22px] lg:text-[15px]">
          <textPath
            href="#budgetcap-flow-curve"
            className="font-medium tracking-tight [baseline-shift:-22%]"
            style={{ fill: '#04784a', opacity: 0.72 }}
          >
            {repeatedCopy}
          </textPath>
          <animate
            attributeName="x"
            dur="48s"
            values="-2800;0"
            repeatCount="indefinite"
          />
        </text>
      </svg>
    </div>
  );
}
