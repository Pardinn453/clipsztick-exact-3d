import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { ClipsztickExactStage } from "./three/ClipsztickExactStage";
import { Subtitles } from "./components/Subtitles";

export const ClipsztickExact: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#f3e5d2" }}>
      <ClipsztickExactStage />
      <Subtitles />

      {/* Synced masculine PT-BR 2nd-person narration */}
      <Audio src={staticFile("audio/narration.mp3")} volume={1.0} />

      {/* Punctual diegetic SFX locked to exact animation events */}
      <Sequence from={0} durationInFrames={135}>
        <Audio src={staticFile("audio/sfx_footsteps.wav")} volume={0.42} />
      </Sequence>
      <Sequence from={202} durationInFrames={36}>
        <Audio src={staticFile("audio/sfx_locker_slam.wav")} volume={0.92} />
      </Sequence>
      <Sequence from={515} durationInFrames={42}>
        <Audio src={staticFile("audio/sfx_fist_clench.wav")} volume={0.78} />
      </Sequence>
      <Sequence from={620} durationInFrames={20}>
        <Audio src={staticFile("audio/sfx_phone_glint.wav")} volume={0.68} />
      </Sequence>
      <Sequence from={692} durationInFrames={18}>
        <Audio src={staticFile("audio/sfx_paper_stomp.wav")} volume={0.85} />
      </Sequence>
      <Sequence from={784} durationInFrames={72}>
        <Audio src={staticFile("audio/sfx_water_splash.wav")} volume={0.55} />
      </Sequence>
      <Sequence from={862} durationInFrames={28}>
        <Audio src={staticFile("audio/sfx_door_creak.wav")} volume={0.72} />
      </Sequence>
      <Sequence from={1068} durationInFrames={78}>
        <Audio src={staticFile("audio/sfx_metal_crush.wav")} volume={0.92} />
      </Sequence>
      <Sequence from={1188} durationInFrames={48}>
        <Audio src={staticFile("audio/sfx_metal_straight.wav")} volume={0.78} />
      </Sequence>
      <Sequence from={1442} durationInFrames={50}>
        <Audio src={staticFile("audio/sfx_door_crack.wav")} volume={0.95} />
      </Sequence>
    </AbsoluteFill>
  );
};
