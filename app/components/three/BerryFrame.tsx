import type * as THREE from 'three';
import {useThreeStage} from './useThreeStage';
import {berryEnvironment, makeBerry, type BerryParts} from './belladonnaModels';

type Cluster = {group: THREE.Group; corner: Corner; phase: number};
type Corner = {sel: number; fx: number | 'mid'; fy: number};

const CALYX = ['#6b4a5c', '#7a8a52', '#5e4a52', '#6f7e4c'];

/**
 * Belladonna berries framing the hero's oval cut-outs. The layer reads the
 * ovals' positions from the page (any element with `.oval` in the same
 * section) and places a small cluster of berries at their corners, with an
 * orthographic camera so 1 unit = 1 CSS pixel. The clusters sway gently.
 * Decorative; paused off-screen, still frame for reduced motion.
 */
export function BerryFrame({className = ''}: {className?: string}) {
  const mountRef = useThreeStage((T, mount) => {
    const section = mount.parentElement;
    if (!section) return null;

    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, -2000, 2000);
    camera.position.z = 1000;

    const renderer = new T.WebGLRenderer({alpha: true, antialias: true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    mount.appendChild(renderer.domElement);

    const env = berryEnvironment(T);
    scene.add(new T.AmbientLight(0xffffff, 0.8));
    const key = new T.DirectionalLight(0xffffff, 2.4);
    key.position.set(300, 500, 900);
    const rim = new T.DirectionalLight(0xe9dcff, 1.1);
    rim.position.set(-500, 200, -400);
    scene.add(key, rim);

    const parts: BerryParts[] = [];
    const clusters: Cluster[] = [];

    /** A cluster of 2–3 berries pointing in toward the oval. */
    const makeCluster = (seed: number) => {
      const g = new T.Group();
      const count = 2 + (seed % 2);
      for (let i = 0; i < count; i++) {
        const b = makeBerry(T, CALYX[(seed + i) % CALYX.length], env);
        parts.push(b);
        const a = (i / count) * Math.PI * 0.9 + seed;
        b.group.position.set(Math.cos(a) * 0.28, Math.sin(a) * 0.22, i * 0.05);
        b.group.rotation.set(0.9 + Math.random() * 0.5, Math.random() * Math.PI, Math.random() * 0.6 - 0.3);
        b.group.scale.setScalar(0.9 + Math.random() * 0.25);
        g.add(b.group);
      }
      scene.add(g);
      return g;
    };

    let size = {w: 1, h: 1};
    /** Cluster anchors as fractions of an oval's box (may sit just outside it). */
    const corners = (two: boolean): Corner[] =>
      two
        ? [
            {sel: 0, fx: 0.05, fy: 0.07},
            {sel: 1, fx: 0.95, fy: 0.07},
            {sel: 0, fx: 'mid', fy: 0.03},
            {sel: 0, fx: -0.04, fy: 0.68},
            {sel: 1, fx: 1.04, fy: 0.68},
          ]
        : [
            // Phone: clear of the curved title (top arc and bottom arc).
            {sel: 0, fx: -0.02, fy: 0.3},
            {sel: 0, fx: 1.02, fy: 0.3},
            {sel: 0, fx: 0.06, fy: 0.86},
            {sel: 0, fx: 0.94, fy: 0.86},
          ];

    const layout = () => {
      const ovals = [...section.querySelectorAll<HTMLElement>('.oval')].filter((o) => o.offsetParent !== null);
      if (!ovals.length) return;
      const base = mount.getBoundingClientRect();
      const rects = ovals.map((o) => o.getBoundingClientRect());
      const want = corners(rects.length >= 2);
      while (clusters.length < want.length) {
        const i = clusters.length;
        clusters.push({group: makeCluster(i * 1.7), corner: want[i], phase: Math.random() * Math.PI * 2});
      }
      clusters.forEach((c, i) => {
        c.group.visible = i < want.length;
        if (i >= want.length) return;
        c.corner = want[i];
        const r = rects[c.corner.sel] ?? rects[0];
        const x =
          c.corner.fx === 'mid' && rects[1]
            ? (r.right + rects[1].left) / 2 - base.left
            : r.left - base.left + r.width * (typeof c.corner.fx === 'number' ? c.corner.fx : 0.5);
        const y = r.top - base.top + r.height * c.corner.fy;
        // Pixel space → orthographic world (origin at centre, y up).
        c.group.position.set(x - size.w / 2, size.h / 2 - y, 0);
        c.group.scale.setScalar(Math.max(70, r.width * 0.3));
      });
    };

    return {
      frame(elapsed) {
        layout();
        for (const c of clusters) {
          c.group.rotation.z = Math.sin(elapsed * 0.35 + c.phase) * 0.06;
          c.group.rotation.y = Math.sin(elapsed * 0.22 + c.phase) * 0.12;
        }
        renderer.render(scene, camera);
      },
      resize(w, h) {
        if (!w || !h) return;
        size = {w, h};
        camera.left = -w / 2;
        camera.right = w / 2;
        camera.top = h / 2;
        camera.bottom = -h / 2;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      },
      dispose() {
        parts.forEach((p) => p.dispose());
        env?.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      },
    };
  });

  return <div ref={mountRef} className={`three-layer berry-frame ${className}`} aria-hidden="true" />;
}
