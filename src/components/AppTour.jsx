'use client';

import { useEffect, useState } from 'react';
import { ACTIONS, EVENTS, Joyride, STATUS } from 'react-joyride';
import { dismissTour } from '../lib/workspaceState';

const tourSteps = [
  {
    target: '#tour-app-brand',
    title: 'Rectify Workspace',
    content:
      'This is the main application identity. From here, users know they are inside the Rectify AI product workspace.',
    disableBeacon: true,
    placement: 'bottom',
  },
  {
    target: '#tour-project-button',
    title: 'Project workspace',
    content:
      'Use the Project button to open the current workspace summary, generated requirement details, and recent project context.',
    placement: 'bottom',
  },
  {
    target: '#tour-navigation',
    title: 'Navigation panel',
    content:
      'This left panel is your main route map. Move between Overview, Requirements, Wireframes, Test Cases, and Test Data from here.',
    placement: 'right',
  },
  {
    target: '#tour-profile-button',
    title: 'Profile and settings',
    content:
      'This profile icon opens workspace settings like language, theme, help, and logout for the current user.',
    placement: 'top',
  },
  {
    target: '#tour-demo',
    title: 'Product walkthrough',
    content:
      'This video walkthrough gives a quick visual introduction to how the application moves from raw input to delivery-ready outputs.',
    placement: 'right',
  },
  {
    target: '#tour-lineage-graph',
    title: 'Lineage Graph',
    placement: 'right',
  },
  {
    target: '#tour-actions',
    title: 'Quick actions',
    content:
      'Use these quick actions to jump directly into requirements or wireframes when you want to start working immediately.',
    placement: 'left',
  },
];

function TourTooltip({
  backProps,
  closeProps,
  index,
  isLastStep,
  primaryProps,
  skipProps,
  step,
  tooltipProps,
  size,
}) {
  return (
    <div
      {...tooltipProps}
      className="w-[360px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-[1.2rem] border border-white/40 bg-white/95 text-slate-950 shadow-[0_24px_60px_rgba(15,23,42,0.12)] backdrop-blur-[14px]"
      style={{ color: '#020617', backgroundColor: 'rgba(255, 255, 255, 0.96)' }}
    >
      <div className="px-5 pb-2 pt-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p
              className="text-[10px] font-semibold uppercase tracking-[0.28em]"
              style={{ color: '#475569' }}
            >
              Overview Tour
            </p>
            <h3
              className="mt-2 text-[1.25rem] font-semibold tracking-tight"
              style={{ color: '#020617' }}
            >
              {step.title}
            </h3>
          </div>
          <button
            type="button"
            {...closeProps}
            className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition hover:bg-white/70 hover:text-slate-700"
          >
            <span className="text-xl leading-none">&times;</span>
          </button>
        </div>
      </div>

      <div className="px-5 pb-5">
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[0.8rem]" style={{ color: '#64748b' }}>
              {index + 1} of {size}
          </p>

          <div className="flex items-center justify-end gap-2">
            {!isLastStep && (
              <button
                type="button"
                {...skipProps}
                className="rounded-lg px-3 py-2 text-[0.85rem] font-medium text-slate-500 transition hover:bg-white/70 hover:text-slate-800"
              >
                Skip
              </button>
            )}
            <button
              type="button"
              {...primaryProps}
              className="rounded-lg bg-[#2563eb] px-4 py-2 text-[0.9rem] font-semibold text-white transition hover:bg-[#1d4ed8]"
            >
              {isLastStep ? 'Finish Tour' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AppTour({ onClose, tourVersion = 'home-tour-v3' }) {
  const [isMounted, setIsMounted] = useState(false);
  const [run, setRun] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    setIsMounted(true);
    setStepIndex(0);
    setRun(true);
  }, []);

  const handleClose = () => {
    setRun(false);
    dismissTour(tourVersion);
    onClose?.();
  };

  const handleCallback = (data) => {
    const { action, index, status, type } = data;

    if (status === STATUS.FINISHED || status === STATUS.SKIPPED) {
      handleClose();
      return;
    }

    if (type === EVENTS.TARGET_NOT_FOUND) {
      const nextStepIndex = action === ACTIONS.PREV ? Math.max(index - 1, 0) : index + 1;

      if (nextStepIndex >= tourSteps.length) {
        handleClose();
        return;
      }

      setStepIndex(nextStepIndex);
      return;
    }

    if (type === EVENTS.STEP_AFTER) {
      const nextStepIndex = action === ACTIONS.PREV ? index - 1 : index + 1;
      setStepIndex(nextStepIndex);
    }
  };

  if (!isMounted) {
    return null;
  }

  return (
    <Joyride
      steps={tourSteps}
      run={run}
      stepIndex={stepIndex}
      onEvent={handleCallback}
      tooltipComponent={TourTooltip}
      continuous
      buttons={['back', 'skip', 'primary']}
      showProgress
      skipBeacon
      dismissKeyAction="close"
      overlayClickAction={false}
      scrollToFirstStep
      spotlightPadding={10}
        options={{
          zIndex: 95,
          primaryColor: '#2563eb',
          arrowColor: 'rgba(255, 255, 255, 0.82)',
          backgroundColor: 'rgba(255, 255, 255, 0.82)',
          overlayColor: 'rgba(15, 23, 42, 0.34)',
          textColor: '#1f2937',
          width: 360,
        }}
      styles={{
        tooltip: {
          borderRadius: 24,
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          color: '#020617',
          backdropFilter: 'blur(14px)',
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.12)',
          border: '1px solid rgba(255, 255, 255, 0.4)',
        },
        floater: {
          filter: 'drop-shadow(0 16px 34px rgba(15, 23, 42, 0.08))',
        },
      }}
      locale={{
        back: 'Back',
        close: 'Close',
        last: 'Finish',
        next: 'Next',
        nextWithProgress: 'Next ({current} of {total})',
        skip: 'Skip',
      }}
    />
  );
}
