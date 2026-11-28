'use client';

import { useMemo } from 'react';

const FLOW_COPY =
  'Groceries envelope funded · Rent set aside automatically · Shared household card active · Travel reserve in EUR · Instant transfer settled · Utility cap on track · Zero financial guesswork · Calm month ahead · ';

const VIEW_W = 1048;
const VIEW_H = 594;
const CURVE_D =
  'M0.598 50.925C17.461 143.297 97.852 293.141 284.508 353.548C440.828 399.056 583.839 294.067 500.618 184.749C417.397 75.431 238.217 282.098 499.258 441.668C551.913 477.802 817.468 561.26 1046.43 565.235';

export function WisprFlowBudget() {
  const repeatedCopy = useMemo(() => `${FLOW_COPY}${FLOW_COPY}`, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative w-full select-none"
    >
      <svg
        className="h-auto w-full overflow-visible"
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <title>BudgetCap household cashflow</title>
        <path
          id="budgetcap-flow-curve"
          fill="transparent"
          stroke="rgba(4, 120, 74, 0.22)"
          strokeWidth={1.5}
          d={CURVE_D}
        />

        <text x="0" style={{ fontSize: 16 }}>
          <textPath
            href="#budgetcap-flow-curve"
            className="font-medium tracking-tight [baseline-shift:-22%]"
            style={{ fill: '#04784a', opacity: 0.72 }}
          >
            {repeatedCopy}
          </textPath>
          <animate
            attributeName="x"
            dur="38s"
            values="-2000;0"
            repeatCount="indefinite"
          />
        </text>
      </svg>
    </div>
  );
}
