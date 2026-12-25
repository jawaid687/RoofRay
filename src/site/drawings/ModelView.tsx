import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
import { useSiteCopy } from '../content/useSiteCopy';
import { prefersStill } from '../motion';
import type { Note, View } from './RoofModel';
import { SitePlan } from './SitePlan';

const RoofModel = lazy(() => import('./RoofModel'));

function hasWebGL(): boolean {
  try {
    const context = document.createElement('canvas').getContext('webgl2');
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
}

class PlanOnError extends Component<{ plan: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.plan : this.props.children;
  }
}

/** The neighbourhood in 3D, or its plan with the same shadows where 3D cannot run. */
export function ModelView({ view, aside, notes }: { view?: View; aside?: boolean; notes?: Note[] }) {
  const [webgl] = useState(hasWebGL);
  const label = useSiteCopy().home.modelLabel;
  const plan = <div className="model-plan"><SitePlan label={label} /></div>;
  if (!webgl) return plan;
  return (
    <PlanOnError plan={plan}>
      <Suspense fallback={plan}>
        <RoofModel still={prefersStill()} label={label} view={view} aside={aside} notes={notes} />
      </Suspense>
    </PlanOnError>
  );
}
