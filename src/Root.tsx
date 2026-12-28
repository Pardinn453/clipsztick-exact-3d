import React from "react";
import { Composition } from "remotion";
import { ClipsztickExact } from "./ClipsztickExact";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="ClipsztickExact"
      component={ClipsztickExact}
      durationInFrames={1560}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};
