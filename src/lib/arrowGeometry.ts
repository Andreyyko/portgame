import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const ARROW_LENGTH = 0.85;

function colored(geo: THREE.BufferGeometry, color: string) {
  const c = new THREE.Color(color);
  const count = geo.attributes.position.count;
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) arr.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  return geo;
}

let cached: THREE.BufferGeometry | null = null;

/** Arrow pointing down -Z with its tip at the origin. */
export function arrowGeometry() {
  if (cached) return cached;
  const head = new THREE.ConeGeometry(0.02, 0.095, 4);
  head.rotateX(-Math.PI / 2);
  head.translate(0, 0, 0.0475);

  const socket = new THREE.CylinderGeometry(0.008, 0.007, 0.03, 6);
  socket.rotateX(Math.PI / 2);
  socket.translate(0, 0, 0.105);

  const shaftLen = ARROW_LENGTH - 0.12;
  const shaft = new THREE.CylinderGeometry(0.0055, 0.0055, shaftLen, 6);
  shaft.rotateX(Math.PI / 2);
  shaft.translate(0, 0, 0.1 + shaftLen / 2);

  const nock = new THREE.CylinderGeometry(0.0075, 0.0065, 0.025, 6);
  nock.rotateX(Math.PI / 2);
  nock.translate(0, 0, ARROW_LENGTH - 0.0125);

  const parts: THREE.BufferGeometry[] = [
    colored(head, "#6c6a66"),
    colored(socket, "#b8944f"),
    colored(shaft, "#8a6a48"),
    colored(nock, "#c9a35a"),
  ];

  for (let i = 0; i < 3; i++) {
    const vane = new THREE.BoxGeometry(0.0012, 0.03, 0.13);
    const pos = vane.attributes.position as THREE.BufferAttribute;
    // Taper the vane toward the front for a swept feather shape.
    for (let v = 0; v < pos.count; v++) {
      const z = pos.getZ(v);
      const y = pos.getY(v);
      if (z < 0 && y > 0) pos.setY(v, y * 0.15);
    }
    vane.translate(0, 0.02, ARROW_LENGTH - 0.1);
    vane.rotateZ((i / 3) * Math.PI * 2);
    parts.push(colored(vane, i === 0 ? "#9c2f24" : "#e6ddc9"));
  }

  const nonIndexed = parts.map((p) => {
    const g = p.index ? p.toNonIndexed() : p;
    g.deleteAttribute("uv");
    return g;
  });
  cached = mergeGeometries(nonIndexed)!;
  cached.computeVertexNormals();
  return cached;
}
