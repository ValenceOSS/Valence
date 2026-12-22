import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
import { RunningApp } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/components/RunningApp/RunningApp';
import { HOME_FEATURES } from '@ValenceLanding/components/HomePage/components/HomeFeatures/HOME_FEATURES';
import './styles/main.css';

const asked = new URLSearchParams(window.location.search);
const shown = HOME_FEATURES.find((feature) => feature.id === asked.get('shown'));
const container = document.querySelector('#root');

if (shown === undefined || container === null) {
  throw new Error('There is nothing to draw a still of');
}

document.documentElement.dataset.theme = asked.get('theme') === 'light' ? 'light' : 'dark';

createRoot(container).render(
  <MotionConfig reducedMotion="always">
    <div className="h-dvh w-dvw">
      <RunningApp shown={shown} isAlone />
    </div>
  </MotionConfig>,
);
