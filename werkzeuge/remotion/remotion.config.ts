import { Config } from "@remotion/cli/config";
// WebGL ohne GPU (Cloud): Software-Rendering über SwiftShader/ANGLE
Config.setChromiumOpenGlRenderer("swangle");
Config.setVideoImageFormat("jpeg");
