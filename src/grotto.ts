import { fade, glow, nightLight, rayCount } from './nightLight'
import { timeLeft } from './missions'
import type { Flight } from './game'
import { entrance, hazards } from './quake'
import * as T from 'three'
import { gallery, ridge } from './cave'

// The limestone gallery is split by a chasm. A tunnel without one is a crystal passage.
export function grotto(route: number[][], chasm?: { left: number; right: number }) {
  const end = route[route.length - 1][0]
  // The camera looks down to about y -43 over the shaft's ledge. The rock reaches past that,
  // so the alpine backdrop never shows inside the mountain.
  const bedrock = -60
  const group = new T.Group()
  function slab(points: number[][], color: number, z: number) {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
    const mesh = new T.Mesh(new T.ShapeGeometry(shape), new T.MeshBasicMaterial({ color }))
    mesh.position.z = z
    group.add(mesh)
  }
  if (chasm) {
    // Make the near wall of the lower gallery legible in the landing light.
    for (let i = 0; i < 8; i++) {
      const x = 29 + i * 3
      slab(
        [
          [x, -20],
          [x + 0.6, -11 + (i % 3)],
          [x + 2, -5 - ((i * 7) % 5)],
          [x + 4, -20],
        ],
        i % 2 ? 0x344256 : 0x263244,
        -7,
      )
    }
  }
  // The dark recess starts behind the lip of the mountain.
  slab(
    [
      [14, 2],
      [15, 8.5],
      [18, 12.5],
      [22, 14],
      [26, 14],
      [30, 24],
      [110, 24],
      [110, bedrock],
      [14, bedrock],
    ],
    0x183e53,
    -8,
  )
  for (let i = 0; i < 57; i++) {
    const x = 17 + i * 1.6
    const height = 3 + Math.sin(i * 3) * 2
    slab(
      [
        [x, -4],
        [x + 1, height],
        [x + 4, height + 2],
        [x + 6, -4],
      ],
      0x205065,
      -7,
    )
    if (x > 26)
      slab(
        [
          [x, 22],
          [x + 1, 12 + height],
          [x + 2, 9 + height],
          [x + 4, 22],
        ],
        0x133348,
        -7,
      )
  }
  slab(
    [
      [-100, -9],
      [-100, 0],
      [5, 0],
      [5, -9],
    ],
    0x172b3d,
    -3,
  )
  if (chasm) {
    // Splintered planks hang from the two severed ends of the footbridge.
    for (const [lip, y, side] of [
      [chasm.left, 1.3, 1],
      [chasm.right, 1.4, -1],
    ]) {
      const deck = new T.Group()
      deck.position.set(lip, y, -1.1)
      deck.scale.x = side
      const wood = new T.MeshBasicMaterial({ color: 0xc58750 })
      const rope = new T.MeshBasicMaterial({ color: 0xe6bf82 })
      const cube = new T.BoxGeometry()
      function beam(x: number, h: number, w: number, d: number, angle: number, material = wood) {
        const mesh = new T.Mesh(cube, material)
        mesh.position.set(x, h, 0)
        mesh.scale.set(w, d, 0.1)
        mesh.rotation.z = angle
        deck.add(mesh)
      }
      beam(-0.28, 0.45, 0.17, 1.1, 0)
      beam(0.48, 0.54, 1.75, 0.065, -0.46, rope)
      beam(1.63, -0.69, 1.9, 0.065, -1.2, rope)
      beam(1.96, -1.94, 0.76, 0.065, -1.65, rope)
      for (let i = 0; i < 5; i++) {
        const t = i * 0.33
        beam(1.62 * Math.sin(t), 1.62 * (Math.cos(t) - 1) - 0.08, 0.46, 0.17, -t)
      }
      group.add(deck)
    }
  }

  for (const edge of [1, 2]) {
    const sign = edge === 1 ? -1 : 1
    const line = route.filter(p => edge === 1 || p[0] >= 15).map(p => [p[0], p[edge]])
    if (edge === 1) slab([...line, [end, bedrock], [5, bedrock]], 0x0b1a2e, -2)
    else slab([...line, [end, 26], ...ridge.slice(1).reverse()], 0x14283c, -2)
    for (let i = 1; i < line.length; i++) {
      const [x, y] = line[i - 1],
        [u, v] = line[i]
      const tip = [(x + u) / 2, (y + v) / 2 + sign * (3 + (i % 3))]
      if (edge === 2 && x < 22) continue
      if (chasm && edge === 1 && x >= chasm.left && x < chasm.right) {
        // Keep the broken edges vertical so facets cannot bridge the chasm.
        slab(
          [
            [x, y],
            [u, v],
            [u, bedrock],
            [x, bedrock],
          ],
          0x241d35,
          -1.6,
        )
        slab(
          [
            [x, y],
            [u, v],
            [u, v - 0.18],
            [x, y - 0.18],
          ],
          0x9e7569,
          -1.4,
        )
        continue
      }
      slab([[x, y], [u, v], tip], i % 2 ? 0x30526a : 0x274159, -1.7)
      slab([[x, y], tip, [x, y + sign * 5]], 0x192f48, -1.6)
      slab(
        [
          [x, y],
          [u, v],
          [u, v + sign * 0.1],
          [x, y + sign * 0.1],
        ],
        chasm ? 0xe5b78d : 0x74e2db,
        -1.4,
      )
      if (!chasm && i % 2 === 0) {
        const glow = new T.Mesh(
          new T.OctahedronGeometry(0.21),
          new T.MeshBasicMaterial({ color: 0xffcd52 }),
        )
        glow.position.set(x, y + sign * 0.48, -1)
        group.add(glow)
      }
    }
  }
  slab(
    [
      [15, 8.5],
      [17, 13],
      [19, 14.4],
      [18, 12.5],
    ],
    0x6a8292,
    -1,
  )
  slab(
    [
      [18, 12.5],
      [19, 14.4],
      [21, 18],
      [22, 14],
    ],
    0x455b70,
    -1,
  )
  slab(
    [
      [21, 18],
      [23, 19],
      [28, 26],
      [22, 14],
    ],
    0x839caf,
    -1,
  )
  slab(
    [
      [19, 14.4],
      [21, 18],
      [23, 19],
      [22, 17],
      [21.5, 17.4],
      [20.7, 16],
    ],
    0xd3e7ed,
    -0.9,
  )
  slab(
    [
      [15, 8.5],
      [18, 12.5],
      [22, 14],
      [18, 12.15],
    ],
    0x75d4cc,
    -0.8,
  )
  slab(
    [
      [end, bedrock],
      [end, 26],
      [end + 100, 26],
      [end + 100, bedrock],
    ],
    0x0b1a2e,
    -1,
  )
  return group
}

export function rockfalls(world: T.Scene) {
  const rubble = new T.Group()
  world.add(rubble)
  const stone = new T.DodecahedronGeometry(1)
  const basalt = new T.MeshStandardMaterial({ color: 0x64778b, flatShading: true })
  for (let i = 0; i < 18; i++) {
    const block = new T.Mesh(stone, basalt)
    block.position.set(entrance + (i % 3) * 0.65, 2.1 + Math.floor(i / 3) * 1.3, 1)
    block.rotation.z = i * 2.7
    block.scale.set(0.9, 1.3, 0.85)
    rubble.add(block)
  }

  const zones = hazards().map(({ x }) => {
    const group = new T.Group()
    const boulder = new T.Mesh(stone, basalt)
    boulder.scale.setScalar(0.52)
    group.position.set(x, 0, 1.4)
    group.add(boulder)
    world.add(group)
    return { group, boulder }
  })
  return (f: Flight) => {
    rubble.visible = f.sealed
    zones.forEach(({ group, boulder }, i) => {
      const b = f.rocks[i]
      group.visible = !!b && !f.sealed && (b.warning > 0 || b.falling)
      if (!group.visible) return
      boulder.position.y = b.y
      boulder.rotation.z = b.y * 1.7
      boulder.position.x = b.warning ? 0.09 * Math.sin(b.warning) : 0
    })
  }
}

// A world-space veil keeps the spill of daylight anchored to the entrance as the camera moves.
export function lastLight(world: T.Scene) {
  const uniforms = {
    day: { value: 1 },
    power: { value: 0 },
    lamp: { value: new T.Vector2() },
    facing: { value: 0 },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
   varying vec2 point;
   void main(){
    vec4 pos=modelMatrix*vec4(position,1.);
    point=pos.xy;
    gl_Position=projectionMatrix*viewMatrix*pos;
   }`,
    fragmentShader: `
   varying vec2 point;
   uniform float day;
   uniform float power;
   uniform vec2 lamp;
   uniform float facing;
   void main(){
    float depth=smoothstep(12.,56.,point.x);
    float abyss=1.-smoothstep(-5.,1.,point.y);
    float fade=mix(.48,.08,day)+depth*mix(.34,.42,day);
    vec2 delta=point-lamp;
    vec2 axis=normalize(vec2(facing,-.95+.56*abs(facing)));
    float reach=dot(delta,axis);
    float across=abs(dot(delta,vec2(-axis.y,axis.x)));
    float cone=smoothstep(0.,1.,reach)*(1.-smoothstep(.45,1.,reach/max(.1,power)))
      *(1.-smoothstep(.15,.38+power*.018,across/max(1.,reach)));
    float pool=1.-smoothstep(.1,1.,length(delta+vec2(facing,0.))/max(.1,power*.46));
    float light=power>0.?max(cone,.75*pool):0.;
    fade=min(.85,fade+.10*abyss)*(1.-.94*light);
    float beamY=6.-.15*(point.x-15.);
    float shaft=smoothstep(12.,16.,point.x)*(1.-smoothstep(16.,46.,point.x))
      *(1.-smoothstep(.2,3.1,abs(point.y-beamY)));
    float glow=day*shaft*(.42+.08*sin(4.*point.y+.6*point.x));
    gl_FragColor=vec4(mix(vec3(.026,.032,.10),vec3(1.,.72,.35),glow/max(.01,fade+glow)),fade+glow);
   }`,
  })
  const veil = new T.Mesh(new T.PlaneGeometry(300, 100), material)
  veil.position.z = -0.65
  veil.renderOrder = -1
  world.add(veil)
  return (f: Flight) => {
    veil.visible = f.mission.lighting === 'dusk'
    if (!veil.visible) return
    uniforms.day.value = timeLeft(f)
    uniforms.lamp.value.set(f.x + 1.5 * f.facing, f.y + 0.7)
    uniforms.facing.value = f.facing
    uniforms.power.value = f.armor ? f.specs.lightRange : 0
  }
}

// In the night gallery the mask sits in front of the scenery and behind the aircraft.
export function nightGallery(world: T.Scene) {
  const trace = nightLight()
  const roofTrace = nightLight(true)
  // Match the snow-covered face above the mouth, where the sky remains visible.
  const lip = gallery.filter(([x]) => x >= entrance && x < ridge[ridge.length - 1][0])
  const uniforms = {
    origin: { value: new T.Vector2() },
    axis: { value: new T.Vector2() },
    spread: { value: 0 },
    range: { value: 0 },
    night: { value: 0 },
    edge: { value: 0 },
    lip: { value: lip.map(([x, , roof]) => new T.Vector2(x, roof)) },
    topLamp: { value: new T.Vector3() },
    topAxis: { value: new T.Vector2(0, 1) },
    topLimits: { value: new Float32Array(rayCount) },
    limits: { value: new Float32Array(rayCount) },
    hits: { value: new Float32Array(24) },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
   varying vec2 point;
   void main(){
    vec4 pos=modelMatrix*vec4(position,1.);
    point=pos.xy;
    gl_Position=projectionMatrix*viewMatrix*pos;
   }`,
    fragmentShader: `
   varying vec2 point;
   uniform vec2 origin,axis;
   uniform float spread,range,night,edge;
   uniform vec3 topLamp;
   uniform vec2 topAxis;
   uniform float topLimits[${rayCount}];
   uniform float limits[${rayCount}];
   uniform vec4 hits[6];
   uniform vec2 lip[${lip.length}];
   float moonlight(vec2 pos){
    float roof=lip[0].y;
    for(int k=1;k<${lip.length};k++){
     float t=clamp((pos.x-lip[k-1].x)/(lip[k].x-lip[k-1].x),0.,1.);
     roof=mix(roof,lip[k].y,t);
    }
    float face=smoothstep(roof-.35,roof+.1,pos.y)*(1.-smoothstep(22.,28.,pos.x));
    float spill=1.-smoothstep(lip[0].x,25.,pos.x);
    return .66*max(face,spill);
   }
   void main(){
    vec2 p=point-origin;
    float dist=length(p);
    float forward=dot(p,axis);
    float crosswise=dot(p,vec2(-axis.y,axis.x));
    float angle=atan(crosswise,max(.0001,forward))/spread;
    float index=clamp(angle*.5+.5,0.,1.)*${rayCount - 1}.;
    int i=int(index);
    float stop=mix(limits[i],limits[min(i+1,${rayCount - 1})],fract(index));
    float direct=step(0.,forward)*(1.-smoothstep(.38,1.,abs(angle)))
      *(1.-smoothstep(stop-.04,stop+.18,dist))
      *(1.-smoothstep(.48,1.,dist/max(range,.001)));
    if(topLamp.z>0.){
      vec2 roof=point-topLamp.xy;
      float ahead=dot(roof,topAxis);
      float a=atan(dot(roof,vec2(-topAxis.y,topAxis.x)),max(.0001,ahead))/.62;
      float pos=clamp(a*.5+.5,0.,1.)*${rayCount - 1}.;
      int k=int(pos);
      float limit=mix(topLimits[k],topLimits[min(k+1,${rayCount - 1})],fract(pos));
      float light=step(0.,ahead)*(1.-smoothstep(.42,1.,abs(a)))
        *(1.-smoothstep(limit-.12,limit+.25,length(roof)))
        *(1.-smoothstep(8.,topLamp.z,length(roof)));
      direct=max(direct,light);
    }
    float indirect=0.;
    for(int j=0;j<6;j++){
     vec2 offset=point-hits[j].xy;
     float r=length(offset);
     vec2 normal=hits[j].zw;
     float diffuse=max(0.,dot(normal,offset)/max(r,.01));
     float local=length(normal)*(1.-smoothstep(0.,4.5,r));
     float attenuation=1.-smoothstep(0.,17.+range*.6,r);
     indirect+=(.62*local+.43*diffuse)*attenuation;
    }
    float fill=max(moonlight(point),.82*(1.-exp(-indirect)));
    float opacity=(1.-fill)*(1.-direct);
    float entry=min(${1 - glow.floor},1.-${glow.spill}*exp(-max(0.,point.x-edge)/${glow.reach}.));
    float shade=max(night,smoothstep(edge-${fade}.,edge+${fade}.,point.x)*entry);
    vec3 dark=vec3(.006,.009,.019);
    // Scattered light in the air makes the beam readable even over the void.
    float haze=direct*(.07+.44*exp(-dist*.65));
    gl_FragColor=vec4(mix(dark,vec3(.83,.88,.76),haze/max(.001,opacity+haze)),min(1.,shade*(opacity+haze)));
   }`,
  })
  const mask = new T.Mesh(new T.PlaneGeometry(300, 100), material)
  mask.position.z = 3
  mask.renderOrder = 5
  world.add(mask)
  return (f: Flight) => {
    const { dark, lighting } = f.mission
    mask.visible = dark !== undefined
    if (dark === undefined) return
    const beam = trace(f)
    const upper = f.specs.roof ? roofTrace(f) : undefined
    uniforms.topLamp.value.set(upper?.x ?? 0, upper?.y ?? 0, upper?.range ?? 0)
    if (upper) {
      uniforms.topLimits.value = upper.distances
      uniforms.topAxis.value.set(Math.cos(upper.angle), Math.sin(upper.angle))
    }
    uniforms.night.value = lighting === 'night' ? 1 : 0
    uniforms.edge.value = dark
    uniforms.origin.value.set(beam.x, beam.y)
    uniforms.axis.value.set(Math.cos(beam.angle), Math.sin(beam.angle))
    uniforms.range.value = beam.range
    uniforms.spread.value = beam.spread
    uniforms.limits.value = beam.distances
    uniforms.hits.value = beam.bounce
    return upper ? [beam, upper] : [beam]
  }
}
