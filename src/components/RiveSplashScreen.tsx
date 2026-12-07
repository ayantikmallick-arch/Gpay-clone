import React from 'react';
import { Alignment, Fit, Layout, useRive } from '@rive-app/react-canvas';

export const RiveSplashScreen: React.FC = () => {
  const { RiveComponent } = useRive({
    src: './pay_splash.riv',
    stateMachines: 'Splash',
    autoplay: true,
    layout: new Layout({
      fit: Fit.Contain,
      alignment: Alignment.Center,
    }),
  });

  return (
    <div className="w-full h-full bg-white flex items-center justify-center overflow-hidden">
      <RiveComponent className="w-full h-full" />
    </div>
  );
};
