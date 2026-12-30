import {
  ACESFilmicToneMapping, CatmullRomCurve3, DirectionalLight, Group, HemisphereLight,
  MathUtils, OrthographicCamera, Scene, Vector3, WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const drift = new CatmullRomCurve3([
  new Vector3(-.026, 0, -.018),
  new Vector3(.016, .040, .018),
  new Vector3(.031, .013, .027),
  new Vector3(-.018, -.032, -.010),
], true);

export async function createSpudnikView(button, onLost) {
  const canvas = document.createElement('canvas');
  canvas.className = 'hero-3d';
  canvas.setAttribute('aria-hidden', 'true');

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setClearColor(0, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    observer.disconnect();
    canvas.remove();
    onLost();
  }, { once: true });

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 20);
  camera.position.set(.04, .99, 5.5);
  camera.lookAt(0, .135, 0);

  const world = new Group();
  const mascot = new Group();
  world.add(mascot);
  scene.add(world);
  scene.add(new HemisphereLight('#fff1dd', '#864347', 1.13));
  function light(color, power, x, y, z) {
    const lamp = new DirectionalLight(color, power);
    lamp.position.set(x, y, z);
    scene.add(lamp);
  }
  light('#fff1dc', 2.1, -3.5, 5.7, 4.3);
  light('#b69dff', .95, 3.7, 1, 2.1);
  light('#a160ff', 2.1, 1.5, 3.2, -3.8);

  function resize() {
    const width = Math.max(1, button.clientWidth);
    const height = Math.max(1, button.clientHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, width < 240 ? 1.45 : 1.65));
    renderer.setSize(width, height, false);
    camera.top = 1.385;
    camera.bottom = -camera.top;
    camera.right = camera.top * width / height;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);

  let rig;
  try {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    ({ scene: rig } = await loader.loadAsync(import.meta.env.BASE_URL + 'spudnik.glb'));
  } catch (error) {
    renderer.dispose();
    throw error;
  }
  mascot.add(rig);
  const eyes = ['Left_eye', 'Right_eye'].map((name) => rig.getObjectByName(name)).filter(Boolean);
  const irises = ['Left_gaze', 'Right_gaze'].map((name) => rig.getObjectByName(name)).filter(Boolean);
  const mouth = rig.getObjectByName('Surprised_open_mouth');
  const antenna = new Group();
  antenna.position.set(.13, .93, .20);
  mascot.add(antenna);
  mascot.updateMatrixWorld(true);
  for (const name of ['Antenna', 'Antenna_signal', 'Antenna_reflection']) {
    const piece = rig.getObjectByName(name);
    if (piece) antenna.attach(piece);
  }
  const baseIrises = irises.map((iris) => iris.position.clone());
  const baseMouth = mouth?.scale.clone();
  const idle = new Vector3();
  const blend = MathUtils.lerp;
  let lastTime = 0;

  resize();
  button.append(canvas);
  observer.observe(button);

  return function render({ now, lookX = 0, lookY = 0, blink = 0, surprise = false, dragX = 0, pushX = 0, still = false }) {
    const elapsed = lastTime ? MathUtils.clamp(now - lastTime, 0, 90) : 33;
    lastTime = now;
    const easing = still ? 1 : 1 - Math.exp(-elapsed / 108);
    const phase = (now % 7100) / 7100;
    if (still) world.position.set(0, 0, 0);
    else {
      drift.getPoint(phase, idle);
      world.position.copy(idle);
    }

    const yaw = still ? -.10 : lookX * .28 + MathUtils.clamp(dragX / 225 + pushX * .014, -.55, .55);
    const pitch = still ? -.02 : lookY * .13 + Math.sin(now / 1500) * .025;
    mascot.rotation.y = blend(mascot.rotation.y, yaw, easing);
    mascot.rotation.x = blend(mascot.rotation.x, pitch, easing);
    mascot.rotation.z = blend(mascot.rotation.z, still ? 0 : pushX * -.013, easing);
    const sway = Math.sin(now / 246 + dragX / 96) * (surprise ? .092 : .036) - pushX * .012;
    antenna.rotation.z = blend(antenna.rotation.z, still ? 0 : sway, easing);

    const stretch = surprise ? 1.048 : 1;
    mascot.scale.y = blend(mascot.scale.y, stretch, easing);
    mascot.scale.x = blend(mascot.scale.x, surprise ? .965 : 1, easing);
    for (const eye of eyes) eye.scale.y = still ? 1 : Math.max(.075, 1 - blink * .935);
    irises.forEach((iris, i) => {
      iris.position.x = baseIrises[i].x + (still ? 0 : lookX * .050);
      iris.position.y = baseIrises[i].y - (still ? 0 : lookY * .041);
    });
    if (mouth && baseMouth) {
      mouth.scale.y = blend(mouth.scale.y, baseMouth.y * (surprise ? 1.22 : 1), easing);
      mouth.scale.x = blend(mouth.scale.x, baseMouth.x * (surprise ? 1.11 : 1), easing);
    }
    renderer.render(scene, camera);
  };
}
