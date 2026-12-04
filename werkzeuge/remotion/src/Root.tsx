import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { BallonpostShort, BALLONPOST_FRAMES } from "./videos/ballonpost/Ballonpost";
import { TunguskaShort, TUNGUSKA_FRAMES } from "./videos/tunguska/Tunguska";

// Jedes Video bekommt hier eine eigene Composition (1080x1920, 30 fps; finaler Export mit --scale 1.3333 = 1440x2560).
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BallonpostShort" component={BallonpostShort} durationInFrames={BALLONPOST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TunguskaShort" component={TunguskaShort} durationInFrames={TUNGUSKA_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
