/**
 * Adventures of Light & Dark
 * WebGL Atmosphere Effect
 *
 * Creates an immersive, animated atmosphere with:
 * - Drifting fog layers
 * - Floating dust particles catching light
 * - Subtle light rays from above
 * - A breathing pulse that responds to the narrative
 */

class AtmosphereEffect {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = null;
    this.program = null;
    this.startTime = Date.now();
    this.animationFrame = null;

    // Mood system - can be adjusted based on which act we're in
    this.mood = {
      darkness: 0.5,      // 0 = light, 1 = deep darkness
      intensity: 0.5,     // Overall effect intensity
      warmth: 0.3,        // Color temperature
      turbulence: 0.5     // How agitated the fog is
    };

    // Smooth transitions
    this.targetMood = { ...this.mood };
    this.moodTransitionSpeed = 0.02;

    this.init();
  }

  init() {
    this.gl = this.canvas.getContext('webgl') || this.canvas.getContext('experimental-webgl');

    if (!this.gl) {
      console.warn('WebGL not supported, atmosphere effects disabled');
      return;
    }

    console.log('WebGL context acquired successfully');
    this.resize();

    if (!this.createShaders()) {
      console.error('Shader creation failed, atmosphere disabled');
      return;
    }

    this.createGeometry();
    this.animate();
    console.log('Atmosphere effect initialized and animating');

    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio, 2);
    this.canvas.width = window.innerWidth * dpr;
    this.canvas.height = window.innerHeight * dpr;
    this.canvas.style.width = window.innerWidth + 'px';
    this.canvas.style.height = window.innerHeight + 'px';

    if (this.gl) {
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  // Set the mood based on narrative context
  setMood(actNumber) {
    const moods = {
      // Act 1: The Race - darkness overtaking
      1: { darkness: 0.6, intensity: 0.5, warmth: 0.2, turbulence: 0.6 },
      // Act 2: The Forcing - struggle, trying to force light
      2: { darkness: 0.5, intensity: 0.6, warmth: 0.3, turbulence: 0.7 },
      // Act 3: The Fear - deep fear, scary
      3: { darkness: 0.8, intensity: 0.7, warmth: 0.1, turbulence: 0.8 },
      // Act 4: The Realization - beginning to understand
      4: { darkness: 0.6, intensity: 0.5, warmth: 0.35, turbulence: 0.5 },
      // Act 5: The Descent - deep into darkness, but intentional
      5: { darkness: 0.85, intensity: 0.8, warmth: 0.15, turbulence: 0.6 },
      // Act 6: The Sitting - calm, stillness in darkness
      6: { darkness: 0.7, intensity: 0.4, warmth: 0.3, turbulence: 0.2 },
      // Act 7: The Growth - light beginning to emerge
      7: { darkness: 0.5, intensity: 0.5, warmth: 0.5, turbulence: 0.3 },
      // Act 8: The Balance - equilibrium
      8: { darkness: 0.45, intensity: 0.4, warmth: 0.5, turbulence: 0.25 },
      // Act 9: The Beacon - becoming light for others
      9: { darkness: 0.3, intensity: 0.5, warmth: 0.7, turbulence: 0.2 },
      // Act 10: The Practice - continued practice, subtle
      10: { darkness: 0.5, intensity: 0.35, warmth: 0.5, turbulence: 0.3 }
    };

    this.targetMood = moods[actNumber] || moods[1];
  }

  createShaders() {
    const gl = this.gl;

    // Vertex shader
    const vertexShaderSource = `
      attribute vec2 a_position;
      varying vec2 v_uv;

      void main() {
        v_uv = a_position * 0.5 + 0.5;
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;

    // Fragment shader - rich atmospheric effects
    const fragmentShaderSource = `
      precision highp float;

      varying vec2 v_uv;
      uniform float u_time;
      uniform vec2 u_resolution;
      uniform float u_darkness;
      uniform float u_intensity;
      uniform float u_warmth;
      uniform float u_turbulence;

      // Hash functions for noise
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float hash3(vec3 p) {
        return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
      }

      // Smooth noise
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);

        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));

        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      // Fractal Brownian Motion - layered noise (fixed octaves for WebGL compatibility)
      float fbm4(vec2 p) {
        float value = 0.0;
        float amplitude = 0.5;
        for (int i = 0; i < 4; i++) {
          value += amplitude * noise(p);
          p *= 2.0;
          amplitude *= 0.5;
        }
        return value;
      }

      float fbm5(vec2 p) {
        float value = 0.0;
        float amplitude = 0.5;
        for (int i = 0; i < 5; i++) {
          value += amplitude * noise(p);
          p *= 2.0;
          amplitude *= 0.5;
        }
        return value;
      }

      float fbm3(vec2 p) {
        float value = 0.0;
        float amplitude = 0.5;
        for (int i = 0; i < 3; i++) {
          value += amplitude * noise(p);
          p *= 2.0;
          amplitude *= 0.5;
        }
        return value;
      }

      // Particle/dust effect
      float particles(vec2 uv, float time) {
        float particles = 0.0;

        for (float i = 0.0; i < 3.0; i++) {
          vec2 offset = vec2(
            sin(time * 0.1 + i * 2.5) * 0.3,
            time * 0.02 * (1.0 + i * 0.5)
          );

          vec2 p = uv * (8.0 + i * 4.0) + offset;
          vec2 cell = floor(p);
          vec2 local = fract(p);

          float h = hash(cell + i * 100.0);
          if (h > 0.92) {
            vec2 center = vec2(h, hash(cell.yx + i * 100.0));
            float d = length(local - center);
            float brightness = smoothstep(0.1, 0.0, d);
            brightness *= sin(time * (1.0 + h * 2.0) + h * 6.28) * 0.5 + 0.5;
            particles += brightness * (0.5 + i * 0.2);
          }
        }

        return particles;
      }

      // Light rays from above
      float lightRays(vec2 uv, float time) {
        float rays = 0.0;

        for (float i = 0.0; i < 4.0; i++) {
          float offset = sin(time * 0.05 + i * 1.5) * 0.3;
          float x = uv.x + offset;
          float rayPos = 0.2 + i * 0.2;
          float ray = smoothstep(0.08, 0.0, abs(x - rayPos));
          ray *= smoothstep(1.0, 0.3, uv.y); // Fade from top
          ray *= noise(vec2(uv.y * 10.0 + time * 0.2, i)) * 0.5 + 0.5;
          rays += ray * 0.15;
        }

        return rays;
      }

      // Breathing pulse
      float breathe(float time) {
        float breath = sin(time * 0.3) * 0.5 + 0.5;
        breath = pow(breath, 2.0);
        return breath * 0.1 + 0.95;
      }

      void main() {
        vec2 uv = v_uv;
        float aspect = u_resolution.x / u_resolution.y;
        vec2 uvAspect = vec2(uv.x * aspect, uv.y);

        float time = u_time;
        float turbulence = u_turbulence;

        // === FOG LAYERS ===

        // Deep background fog - slow, massive movements
        float fog1Time = time * 0.02 * (0.5 + turbulence * 0.5);
        vec2 fog1Offset = vec2(fog1Time, fog1Time * 0.7);
        float fog1 = fbm4(uvAspect * 1.5 + fog1Offset);

        // Mid-layer fog - medium speed
        float fog2Time = time * 0.04 * (0.5 + turbulence);
        vec2 fog2Offset = vec2(
          fbm3(uvAspect * 2.0 + fog2Time),
          fbm3(uvAspect * 2.0 + vec2(5.0, 3.0) + fog2Time * 0.8)
        );
        float fog2 = fbm5(uvAspect * 3.0 + fog2Offset);

        // Surface fog - faster, more detailed
        float fog3Time = time * 0.06 * turbulence;
        float fog3 = fbm4(uvAspect * 6.0 + vec2(fog3Time, 0.0));
        fog3 *= smoothstep(0.0, 0.4, uv.y); // More at bottom

        // Combine fog layers
        float fogCombined = fog1 * 0.4 + fog2 * 0.4 + fog3 * 0.2;

        // === PARTICLES ===
        float dust = particles(uvAspect, time) * u_intensity;

        // === LIGHT RAYS ===
        float rays = lightRays(uv, time) * (1.0 - u_darkness) * u_intensity;

        // === COLORS ===

        // Base darkness color - deep blue-black
        vec3 colorVoid = vec3(0.02, 0.02, 0.04);

        // Shadow color - slightly blue
        vec3 colorShadow = vec3(0.05, 0.05, 0.10);

        // Mid tone - blue-gray
        vec3 colorMid = vec3(0.10, 0.10, 0.15);

        // Warm accent - ember glow
        vec3 colorWarm = vec3(0.20, 0.12, 0.08);

        // Light color - soft warm white
        vec3 colorLight = vec3(0.95, 0.90, 0.80);

        // Mix colors based on fog and mood
        vec3 fogColor = mix(colorVoid, colorShadow, fogCombined);
        fogColor = mix(fogColor, colorMid, fog2 * 0.5);
        fogColor = mix(fogColor, colorWarm, u_warmth * fogCombined * 0.3);

        // Add light rays
        fogColor += colorLight * rays;

        // Add dust particles with warm highlight
        vec3 dustColor = mix(colorLight, colorWarm, 0.3);
        fogColor += dustColor * dust * 0.5;

        // === VIGNETTE ===
        float vignette = 1.0 - length((uv - 0.5) * vec2(1.3, 1.0));
        vignette = smoothstep(0.0, 0.8, vignette);

        // === BREATHING ===
        float breath = breathe(time);

        // === FINAL COMPOSITE ===
        float alpha = fogCombined * u_intensity * 0.4;
        alpha += dust * 0.3;
        alpha += rays * 0.5;
        alpha *= vignette;
        alpha *= breath;
        alpha *= 0.6; // Overall opacity control

        // Darken edges more in darker moods
        alpha *= mix(1.0, vignette, u_darkness * 0.5);

        gl_FragColor = vec4(fogColor, alpha);
      }
    `;

    // Compile vertex shader
    const vertexShader = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vertexShader, vertexShaderSource);
    gl.compileShader(vertexShader);

    if (!gl.getShaderParameter(vertexShader, gl.COMPILE_STATUS)) {
      console.error('Vertex shader error:', gl.getShaderInfoLog(vertexShader));
      return false;
    }
    console.log('Vertex shader compiled');

    // Compile fragment shader
    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fragmentShader, fragmentShaderSource);
    gl.compileShader(fragmentShader);

    if (!gl.getShaderParameter(fragmentShader, gl.COMPILE_STATUS)) {
      console.error('Fragment shader error:', gl.getShaderInfoLog(fragmentShader));
      return false;
    }
    console.log('Fragment shader compiled');

    // Create program
    this.program = gl.createProgram();
    gl.attachShader(this.program, vertexShader);
    gl.attachShader(this.program, fragmentShader);
    gl.linkProgram(this.program);

    if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(this.program));
      return false;
    }
    console.log('Shader program linked');

    gl.useProgram(this.program);

    // Get uniform locations
    this.uniforms = {
      time: gl.getUniformLocation(this.program, 'u_time'),
      resolution: gl.getUniformLocation(this.program, 'u_resolution'),
      darkness: gl.getUniformLocation(this.program, 'u_darkness'),
      intensity: gl.getUniformLocation(this.program, 'u_intensity'),
      warmth: gl.getUniformLocation(this.program, 'u_warmth'),
      turbulence: gl.getUniformLocation(this.program, 'u_turbulence')
    };

    return true;
  }

  createGeometry() {
    const gl = this.gl;

    // Full-screen quad
    const positions = new Float32Array([
      -1, -1,
       1, -1,
      -1,  1,
       1,  1
    ]);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

    const positionLocation = gl.getAttribLocation(this.program, 'a_position');
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);
  }

  animate() {
    if (!this.gl) return;

    const gl = this.gl;
    const time = (Date.now() - this.startTime) / 1000;

    // Smooth mood transitions
    for (const key in this.mood) {
      this.mood[key] += (this.targetMood[key] - this.mood[key]) * this.moodTransitionSpeed;
    }

    // Clear with transparent
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    // Enable blending for transparency
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // Update uniforms
    gl.uniform1f(this.uniforms.time, time);
    gl.uniform2f(this.uniforms.resolution, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.uniforms.darkness, this.mood.darkness);
    gl.uniform1f(this.uniforms.intensity, this.mood.intensity);
    gl.uniform1f(this.uniforms.warmth, this.mood.warmth);
    gl.uniform1f(this.uniforms.turbulence, this.mood.turbulence);

    // Draw
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    this.animationFrame = requestAnimationFrame(() => this.animate());
  }

  destroy() {
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
    }
  }
}

// Export for use
window.AtmosphereEffect = AtmosphereEffect;
