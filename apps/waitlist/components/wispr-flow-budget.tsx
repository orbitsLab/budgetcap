'use client';

import { useMemo } from 'react';

const FLOW_COPY =
  'Groceries envelope funded · Rent set aside automatically · Shared household card active · Travel reserve in EUR · Instant transfer settled · Utility cap on track · Zero financial guesswork · Calm month ahead · ';

const VIEW_W = 1440;
const VIEW_H = 600;
const CURVE_D =
  'M -20 515 C 320 580, 680 575, 860 470 C 955 415, 935 305, 855 305 C 780 305, 765 415, 865 430 C 1030 455, 1260 280, 1460 110';

export function WisprFlowBudget() {
  const repeatedCopy = useMemo(
    () => `${FLOW_COPY}${FLOW_COPY}${FLOW_COPY}`,
    [],
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-0 hidden select-none lg:block"
    >
      <svg
        className="h-auto w-full"
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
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

        <text x="0" style={{ fontSize: 15 }}>
          <textPath
            href="#budgetcap-flow-curve"
            className="font-medium tracking-tight [baseline-shift:-22%]"
            style={{ fill: '#04784a', opacity: 0.72 }}
          >
            {repeatedCopy}
          </textPath>
          <animate
            attributeName="x"
            dur="42s"
            values="-2200;0"
            repeatCount="indefinite"
          />
        </text>
      </svg>
    </div>
  );
}
