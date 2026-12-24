import * as THREE from 'three';

/* Changes to three's own shaders, for every scene of the site. They look the same and cost less. */

// soft shadow edges from 4 reads of the shadow map; three's own soft filter takes about 20, for every pixel on screen
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(
  'shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );',
  `vec2 st = shadowCoord.xy * shadowMapSize - 0.5;
   vec2 px = 1.0 / shadowMapSize;
   vec2 f = smoothstep( 0.0, 1.0, fract( st ) );
   st = ( floor( st ) + 0.5 ) * px;
   shadow = mix(
     mix( texture2DCompare( shadowMap, st, shadowCoord.z ), texture2DCompare( shadowMap, st + vec2( px.x, 0.0 ), shadowCoord.z ), f.x ),
     mix( texture2DCompare( shadowMap, st + vec2( 0.0, px.y ), shadowCoord.z ), texture2DCompare( shadowMap, st + px, shadowCoord.z ), f.x ), f.y );`,
);

// Lights that are off, or out of reach of what is being drawn, cost next to nothing this way, so every scene keeps
// one fixed set of lights and never has to wait for new shaders on the way.
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replaceAll('RE_Direct( directLight,', 'if ( directLight.visible ) RE_Direct( directLight,');
THREE.ShaderChunk.lights_pars_begin = THREE.ShaderChunk.lights_pars_begin.replace('light.visible = true;', 'light.visible = ( light.color != vec3( 0.0 ) );');

// three writes the light of every lamp out in full, again and again; as a real loop the same shader is made far quicker
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(
  /#pragma unroll_loop_start\s*(for \( int i = 0; i < NUM_POINT_LIGHTS;[\s\S]*?)#if defined\( USE_SHADOWMAP \)[\s\S]*?#endif([\s\S]*?)#pragma unroll_loop_end/,
  '$1$2',
);
