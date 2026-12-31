import type * as THREE from 'three'

// Shift submerged vertices a fraction of a screen pixel based on apparent depth and moving ripples.
// The usual depth buffer still handles everything in front of the transparent lake surface.
export function applyWaterRefraction(shader: THREE.WebGLProgramParametersWithUniforms, time: { value: number }) {
  shader.uniforms.refractionTime = time
  shader.vertexShader = `uniform float refractionTime;\n${shader.vertexShader}`.replace('#include <project_vertex>', `
    #include <project_vertex>
    vec4 submergedPoint = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      submergedPoint = instanceMatrix * submergedPoint;
    #endif
    submergedPoint = modelMatrix * submergedPoint;
    if (submergedPoint.y < .005 && cameraPosition.y > .06 && gl_Position.w > 0.0) {
      vec2 p = submergedPoint.xz;
      vec2 waves = vec2(sin(p.x * 3.6 + p.y * 4.2 - refractionTime * 2.2 + sin(p.y)),
        cos(p.y * 4.6 - p.x * 2.7 + refractionTime * 1.8 + sin(p.x * 2.0)));
      float depth = clamp((.015 - submergedPoint.y) * .83, 0.0, 1.0);
      float distanceFade = 1.0 - smoothstep(19.0, 53.0, gl_Position.w);
      gl_Position.xy += waves * depth * distanceFade * vec2(.014, .012);
    }
  `)
}
