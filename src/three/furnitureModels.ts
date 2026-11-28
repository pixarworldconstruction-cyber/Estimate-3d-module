import * as THREE from 'three';
import { FINISH_SWATCHES } from '../data/catalog';
import { CustomFinishEntry, FurnitureItem } from '../types/furniture';
import { toMeters } from '../utils/units';
import { getContactShadowTexture, getWoodOrSurfaceTexture } from './proceduralTextures';

export interface BuildModelOptions {
  doorsOpen: boolean;
  isSelected: boolean;
  maxAnisotropy: number;
  isSoftwareGl: boolean;
  customFinishes?: CustomFinishEntry[];
}

function resolveMaterials(item: FurnitureItem, opts: BuildModelOptions) {
  const customSwatch = opts.customFinishes?.find((f) => f.id === item.finishSwatchId);
  const swatch = customSwatch || FINISH_SWATCHES.find((s) => s.id === item.finishSwatchId);
  const finishColor =
    item.finishMaterial === 'custom'
      ? item.customFinishColor || '#B89B7A'
      : swatch?.color || '#C9A882';
  const grain = item.finishMaterial === 'custom' ? 'oak' : swatch?.grain ?? 'oak';
  const roughness = item.finishMaterial === 'custom' ? 0.5 : swatch?.roughness ?? 0.5;
  const clearcoat = item.finishMaterial === 'custom' ? 0.2 : swatch?.clearcoat ?? 0.15;

  const map = getWoodOrSurfaceTexture(finishColor, grain, opts.maxAnisotropy);

  const finishMat = new THREE.MeshPhysicalMaterial({
    color: map ? 0xffffff : new THREE.Color(finishColor),
    map: map || null,
    roughness,
    metalness: 0.02,
    clearcoat,
    clearcoatRoughness: Math.max(0.08, roughness * 0.4),
  });

  // Carcass material reflects core choice subtly
  const carcassHex =
    item.coreMaterial === 'plywood'
      ? '#DDD4C3'
      : item.coreMaterial === 'mdf'
        ? '#E3DED4'
        : item.coreMaterial === 'board'
          ? '#D6D0C4'
          : '#DFD8CC';

  const carcassMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(carcassHex),
    roughness: 0.72,
    metalness: 0.0,
  });

  // Hardware metal tone reflects selected Brand or Segment
  let metalHex = '#C8CACE';
  if (item.hardwareBrand === 'hafele' || item.hardwareSegment === 'luxury') {
    metalHex = '#2A2B2E'; // anodized graphite
  } else if (item.hardwareBrand === 'blum') {
    metalHex = '#B89B62'; // champagne brass
  }

  const hardwareMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(metalHex),
    metalness: 0.88,
    roughness: 0.24,
  });

  const upholsteryHex = item.options.upholsteryColor || '#B5ADA0';
  const fabricTex = getWoodOrSurfaceTexture(upholsteryHex, 'linen', opts.maxAnisotropy);
  const fabricMat = new THREE.MeshStandardMaterial({
    color: fabricTex ? 0xffffff : new THREE.Color(upholsteryHex),
    map: fabricTex || null,
    roughness: 0.88,
    metalness: 0.0,
  });

  const mirrorMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbe6ec,
    metalness: 0.92,
    roughness: 0.06,
    clearcoat: 1.0,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff1f5,
    metalness: 0.05,
    roughness: 0.12,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });

  return { finishMat, carcassMat, hardwareMat, fabricMat, mirrorMat, glassMat };
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true,
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(Math.max(0.01, w), Math.max(0.01, h), Math.max(0.01, d));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  mesh.layers.enable(1);
  parent.add(mesh);
  return mesh;
}

export function buildFurnitureGroup(item: FurnitureItem, opts: BuildModelOptions): THREE.Group {
  const group = new THREE.Group();
  group.name = `furniture_${item.id}`;
  group.userData.itemId = item.id;
  group.userData.roomId = item.roomId;

  const w = Math.max(0.25, toMeters(item.width));
  const h = Math.max(0.25, toMeters(item.height));
  const d = Math.max(0.2, toMeters(item.depth));

  const { finishMat, carcassMat, hardwareMat, fabricMat, mirrorMat, glassMat } = resolveMaterials(item, opts);
  const t = 0.022; // 22mm board thickness

  // Soft contact shadow plane directly beneath item
  const shadowGeo = new THREE.PlaneGeometry(w * 1.18, d * 1.18);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.004;
  group.add(shadowMesh);

  switch (item.category) {
    case 'wardrobe': {
      const loftH = item.options.hasLoft ? Math.min(0.65, h * 0.25) : 0;
      const mainH = h - loftH;
      const plinthH = 0.08;
      const bodyH = mainH - plinthH;

      // Plinth base
      addBox(group, w - 0.02, plinthH, d - 0.04, 0, plinthH / 2, -0.01, carcassMat);
      // Carcass shell (left, right, top, bottom, back)
      addBox(group, t, bodyH, d - t, -w / 2 + t / 2, plinthH + bodyH / 2, -t / 2, finishMat);
      addBox(group, t, bodyH, d - t, w / 2 - t / 2, plinthH + bodyH / 2, -t / 2, finishMat);
      addBox(group, w, t, d - t, 0, plinthH + t / 2, -t / 2, carcassMat);
      addBox(group, w, t, d - t, 0, plinthH + bodyH - t / 2, -t / 2, carcassMat);
      addBox(group, w - t * 2, bodyH - t * 2, 0.014, 0, plinthH + bodyH / 2, -d / 2 + 0.01, carcassMat);

      // Internal shelves & hanging rod
      const cols = Math.max(2, Math.round(w / 0.65));
      for (let c = 1; c < cols; c++) {
        const vx = -w / 2 + (w / cols) * c;
        addBox(group, t * 0.85, bodyH - t * 2, d - t * 2.5, vx, plinthH + bodyH / 2, -t, carcassMat);
      }
      // Shelves inside first bay
      for (let s = 1; s <= 3; s++) {
        addBox(
          group,
          w / cols - t,
          0.018,
          d - t * 3,
          -w / 2 + w / (cols * 2),
          plinthH + (bodyH / 4) * s,
          -t,
          carcassMat,
        );
      }
      // Hanging rod
      const rodGeo = new THREE.CylinderGeometry(0.012, 0.012, (w / cols) * (cols - 1) - 0.04, 12);
      const rod = new THREE.Mesh(rodGeo, hardwareMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(w / (cols * 2), plinthH + bodyH * 0.78, 0);
      group.add(rod);

      // Doors (hinged or sliding)
      const doorCount = Math.max(2, Math.round(w / 0.55));
      const doorW = (w - 0.006 * (doorCount + 1)) / doorCount;
      const isSliding = item.options.doorType === 'sliding';

      for (let i = 0; i < doorCount; i++) {
        const doorX = -w / 2 + 0.006 + doorW / 2 + i * (doorW + 0.006);
        const doorPivot = new THREE.Group();
        const zOffset = isSliding ? (i % 2 === 0 ? d / 2 - t / 2 : d / 2 - t * 1.6) : d / 2 - t / 2;
        const hingeX = i % 2 === 0 ? doorX - doorW / 2 : doorX + doorW / 2;

        if (isSliding) {
          doorPivot.position.set(doorX + (opts.doorsOpen && i === 0 ? doorW * 0.72 : 0), plinthH + bodyH / 2, zOffset);
          const panel = addBox(doorPivot, doorW, bodyH - 0.01, t, 0, 0, 0, finishMat);
          // Recessed vertical grip strip
          addBox(panel, 0.02, bodyH * 0.6, 0.014, i % 2 === 0 ? -doorW / 2 + 0.03 : doorW / 2 - 0.03, 0, t / 2 + 0.006, hardwareMat);
        } else {
          doorPivot.position.set(hingeX, plinthH + bodyH / 2, zOffset);
          const localCenterX = i % 2 === 0 ? doorW / 2 : -doorW / 2;
          addBox(doorPivot, doorW, bodyH - 0.01, t, localCenterX, 0, 0, finishMat);
          const handleX = i % 2 === 0 ? doorW - 0.045 : -doorW + 0.045;
          addBox(doorPivot, 0.016, 0.24, 0.022, handleX, -0.05, t / 2 + 0.011, hardwareMat);
          if (opts.doorsOpen) {
            doorPivot.rotation.y = i % 2 === 0 ? -Math.PI * 0.42 : Math.PI * 0.42;
          }
        }
        group.add(doorPivot);
      }

      // Optional Loft
      if (item.options.hasLoft && loftH > 0.1) {
        addBox(group, w, loftH - 0.01, d - t, 0, mainH + loftH / 2, -t / 2, carcassMat);
        for (let i = 0; i < doorCount; i++) {
          const lx = -w / 2 + 0.006 + doorW / 2 + i * (doorW + 0.006);
          addBox(group, doorW, loftH - 0.015, t, lx, mainH + loftH / 2, d / 2 - t / 2, finishMat);
          addBox(group, 0.1, 0.014, 0.018, lx, mainH + 0.05, d / 2 + 0.008, hardwareMat);
        }
      }
      break;
    }

    case 'bed': {
      const boxH = Math.min(0.42, h * 0.38);
      const mattressH = 0.18;
      const headH = Math.max(h, boxH + mattressH + 0.35);

      // Bed storage box / base platform
      addBox(group, w - 0.04, boxH, d - 0.06, 0, boxH / 2, 0.02, finishMat);
      // Plinth recess shadow
      addBox(group, w - 0.12, 0.04, d - 0.14, 0, 0.02, 0.02, carcassMat);
      // Headboard wooden frame
      addBox(group, w + 0.08, headH, 0.06, 0, headH / 2, -d / 2 + 0.03, finishMat);
      // Cushioned headboard insert
      addBox(group, w - 0.08, headH - boxH - 0.08, 0.045, 0, boxH + (headH - boxH) / 2, -d / 2 + 0.068, fabricMat);
      // Mattress
      addBox(group, w - 0.08, mattressH, d - 0.14, 0, boxH + mattressH / 2, 0.03, fabricMat);
      // Blanket throw layer
      const throwMat = new THREE.MeshStandardMaterial({ color: 0xeae6df, roughness: 0.85 });
      addBox(group, w - 0.05, mattressH * 0.35, d * 0.56, 0, boxH + mattressH + 0.01, d * 0.14, throwMat);
      // Two pillows
      const pillowW = (w - 0.24) / 2;
      addBox(group, pillowW, 0.09, 0.36, -pillowW / 2 - 0.04, boxH + mattressH + 0.045, -d / 2 + 0.28, throwMat);
      addBox(group, pillowW, 0.09, 0.36, pillowW / 2 + 0.04, boxH + mattressH + 0.045, -d / 2 + 0.28, throwMat);
      // Brass accent trim on headboard
      addBox(group, w + 0.04, 0.015, 0.015, 0, headH - 0.03, -d / 2 + 0.065, hardwareMat);
      break;
    }

    case 'side_table': {
      const legH = 0.09;
      const bodyH = h - legH;
      // 4 tapered metal legs
      const legOffsetX = w / 2 - 0.04;
      const legOffsetZ = d / 2 - 0.04;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addBox(group, 0.028, legH, 0.028, sx * legOffsetX, legH / 2, sz * legOffsetZ, hardwareMat);
        }
      }
      // Main carcass
      addBox(group, w, bodyH, d - t, 0, legH + bodyH / 2, -t / 2, finishMat);
      // 2 Drawer fronts
      const drH = (bodyH - 0.03) / 2;
      addBox(group, w - 0.02, drH, t, 0, legH + drH / 2 + 0.01, d / 2 - t / 2, finishMat);
      addBox(group, w - 0.02, drH, t, 0, legH + drH * 1.5 + 0.02, d / 2 - t / 2, finishMat);
      // Handles
      addBox(group, w * 0.36, 0.014, 0.02, 0, legH + drH / 2 + 0.01, d / 2 + 0.01, hardwareMat);
      addBox(group, w * 0.36, 0.014, 0.02, 0, legH + drH * 1.5 + 0.02, d / 2 + 0.01, hardwareMat);
      break;
    }

    case 'tv_unit': {
      const consoleH = Math.min(0.45, h * 0.3);
      const floatY = 0.22;
      // Back fluted / laminated wall panel
      addBox(group, w, h, 0.03, 0, h / 2, -d / 2 + 0.015, carcassMat);
      const slats = Math.max(6, Math.round(w / 0.12));
      for (let i = 0; i < slats; i++) {
        const sx = -w / 2 + 0.05 + (i / Math.max(1, slats - 1)) * (w - 0.1);
        addBox(group, 0.025, h - 0.06, 0.018, sx, h / 2, -d / 2 + 0.038, finishMat);
      }
      // Floating lower console
      addBox(group, w, consoleH, d - 0.03, 0, floatY + consoleH / 2, 0.015, finishMat);
      const drawers = Math.max(2, Math.round(w / 0.65));
      const dw = (w - 0.03) / drawers;
      for (let i = 0; i < drawers; i++) {
        const dx = -w / 2 + dw / 2 + 0.015 + i * dw;
        addBox(group, dw - 0.01, consoleH - 0.025, 0.018, dx, floatY + consoleH / 2, d / 2 + 0.006, finishMat);
        addBox(group, dw * 0.35, 0.012, 0.016, dx, floatY + consoleH - 0.04, d / 2 + 0.02, hardwareMat);
      }
      // Top display ledge
      addBox(group, w * 0.72, 0.028, d * 0.55, 0, h - 0.14, -d / 2 + d * 0.28, finishMat);
      // Slim TV screen silhouette on wall panel
      const screenMat = new THREE.MeshPhysicalMaterial({ color: 0x16181d, roughness: 0.18, clearcoat: 0.85 });
      addBox(group, w * 0.58, h * 0.44, 0.022, 0, floatY + consoleH + h * 0.28, -d / 2 + 0.065, screenMat);
      break;
    }

    case 'dressing_unit': {
      const baseH = Math.min(0.65, h * 0.35);
      // Lower vanity cabinet
      addBox(group, w, baseH, d, 0, baseH / 2, 0, finishMat);
      addBox(group, w - 0.02, baseH * 0.4, 0.018, 0, baseH * 0.72, d / 2 + 0.008, finishMat);
      addBox(group, w * 0.35, 0.014, 0.018, 0, baseH * 0.72, d / 2 + 0.022, hardwareMat);
      // Tall back column & mirror
      const upperH = h - baseH;
      addBox(group, w, upperH, 0.04, 0, baseH + upperH / 2, -d / 2 + 0.02, finishMat);
      // Mirror panel
      addBox(group, w * 0.68, upperH - 0.12, 0.016, -w * 0.12, baseH + upperH / 2, -d / 2 + 0.048, mirrorMat);
      // Side open shelves
      for (let s = 1; s <= 3; s++) {
        addBox(group, w * 0.24, 0.02, d * 0.55, w * 0.36, baseH + (upperH / 4) * s, -d / 2 + d * 0.28, finishMat);
      }
      break;
    }

    case 'study_table': {
      const topY = h;
      const topThick = 0.036;
      const pedW = Math.min(0.45, w * 0.32);
      // Desk tabletop
      addBox(group, w, topThick, d, 0, topY - topThick / 2, 0, finishMat);
      // Left metal/wood frame leg
      addBox(group, 0.04, topY - topThick, d - 0.06, -w / 2 + 0.05, (topY - topThick) / 2, 0, hardwareMat);
      // Right pedestal drawer box
      addBox(group, pedW, topY - topThick, d - 0.04, w / 2 - pedW / 2 - 0.02, (topY - topThick) / 2, 0, finishMat);
      // 3 drawer fronts + handles
      const drH = (topY - topThick - 0.06) / 3;
      for (let i = 0; i < 3; i++) {
        const dy = 0.04 + drH / 2 + i * (drH + 0.01);
        addBox(group, pedW - 0.02, drH, 0.018, w / 2 - pedW / 2 - 0.02, dy, d / 2 - 0.01, finishMat);
        addBox(group, pedW * 0.4, 0.012, 0.016, w / 2 - pedW / 2 - 0.02, dy, d / 2 + 0.008, hardwareMat);
      }
      // Modesty back panel
      addBox(group, w - pedW - 0.1, (topY - topThick) * 0.55, 0.02, -pedW / 2, topY - (topY - topThick) * 0.32, -d / 2 + 0.04, carcassMat);
      break;
    }

    case 'chair': {
      const seatH = h * 0.52;
      // 4 legs
      const lx = w / 2 - 0.035;
      const lz = d / 2 - 0.035;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addBox(group, 0.032, seatH, 0.032, sx * lx, seatH / 2, sz * lz, finishMat);
        }
      }
      // Seat frame + cushion
      addBox(group, w, 0.035, d, 0, seatH, 0, finishMat);
      addBox(group, w - 0.03, 0.05, d - 0.03, 0, seatH + 0.035, 0.01, fabricMat);
      // Backrest uprights + curved cushion
      const backH = h - seatH;
      addBox(group, 0.032, backH, 0.032, -lx, seatH + backH / 2, -lz, finishMat);
      addBox(group, 0.032, backH, 0.032, lx, seatH + backH / 2, -lz, finishMat);
      addBox(group, w - 0.02, backH * 0.58, 0.045, 0, seatH + backH * 0.68, -lz + 0.015, fabricMat);
      break;
    }

    case 'puffy_stool': {
      const plinthH = 0.05;
      const radius = Math.min(w, d) / 2;
      const baseGeo = new THREE.CylinderGeometry(radius * 0.92, radius * 0.92, plinthH, 28);
      const base = new THREE.Mesh(baseGeo, hardwareMat);
      base.position.y = plinthH / 2;
      base.castShadow = true;
      base.receiveShadow = true;
      base.layers.enable(1);
      group.add(base);

      const cushionH = h - plinthH;
      const bodyGeo = new THREE.CylinderGeometry(radius, radius * 0.98, cushionH * 0.85, 28);
      const body = new THREE.Mesh(bodyGeo, fabricMat);
      body.position.y = plinthH + (cushionH * 0.85) / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      body.layers.enable(1);
      group.add(body);

      const topGeo = new THREE.CylinderGeometry(radius * 0.9, radius, cushionH * 0.16, 28);
      const top = new THREE.Mesh(topGeo, fabricMat);
      top.position.y = plinthH + cushionH * 0.85 + (cushionH * 0.16) / 2;
      top.castShadow = true;
      top.receiveShadow = true;
      top.layers.enable(1);
      group.add(top);
      break;
    }

    case 'kitchen_unit': {
      const counterH = Math.min(0.86, h * 0.42);
      const wallCabinetH = Math.min(0.75, h * 0.35);
      const wallCabinetY = h - wallCabinetH / 2;
      // Lower base cabinets
      addBox(group, w, counterH - 0.04, d, 0, (counterH - 0.04) / 2, 0, finishMat);
      // Stone countertop
      const stoneMat = new THREE.MeshPhysicalMaterial({ color: 0xf4f2ed, roughness: 0.2, clearcoat: 0.65 });
      addBox(group, w + 0.02, 0.038, d + 0.03, 0, counterH - 0.019, 0.01, stoneMat);
      // Backsplash
      addBox(group, w, h - counterH - wallCabinetH, 0.02, 0, counterH + (h - counterH - wallCabinetH) / 2, -d / 2 + 0.01, carcassMat);
      // Upper wall cabinets
      const upperD = d * 0.58;
      addBox(group, w, wallCabinetH, upperD, 0, wallCabinetY, -d / 2 + upperD / 2, finishMat);
      const cols = Math.max(2, Math.round(w / 0.55));
      const dw = (w - 0.02) / cols;
      for (let i = 0; i < cols; i++) {
        const dx = -w / 2 + 0.01 + dw / 2 + i * dw;
        addBox(group, dw - 0.008, counterH - 0.12, 0.018, dx, counterH / 2, d / 2 + 0.006, finishMat);
        addBox(group, dw * 0.4, 0.012, 0.016, dx, counterH - 0.1, d / 2 + 0.02, hardwareMat);
        addBox(group, dw - 0.008, wallCabinetH - 0.02, 0.018, dx, wallCabinetY, -d / 2 + upperD + 0.006, finishMat);
      }
      break;
    }

    case 'crockery_unit': {
      const lowerH = h * 0.38;
      const upperH = h - lowerH;
      // Lower closed cabinet
      addBox(group, w, lowerH, d, 0, lowerH / 2, 0, finishMat);
      addBox(group, w - 0.02, lowerH - 0.04, 0.018, 0, lowerH / 2, d / 2 + 0.006, finishMat);
      addBox(group, w * 0.3, 0.014, 0.018, 0, lowerH - 0.08, d / 2 + 0.02, hardwareMat);
      // Upper display cabinet with glass front & shelves
      const upperD = d * 0.82;
      addBox(group, t, upperH, upperD, -w / 2 + t / 2, lowerH + upperH / 2, -d / 2 + upperD / 2, finishMat);
      addBox(group, t, upperH, upperD, w / 2 - t / 2, lowerH + upperH / 2, -d / 2 + upperD / 2, finishMat);
      addBox(group, w, t, upperD, 0, h - t / 2, -d / 2 + upperD / 2, finishMat);
      addBox(group, w - t * 2, upperH - t, 0.016, 0, lowerH + upperH / 2, -d / 2 + 0.01, carcassMat);
      for (let s = 1; s <= 3; s++) {
        addBox(group, w - t * 2, 0.018, upperD - 0.03, 0, lowerH + (upperH / 4) * s, -d / 2 + upperD / 2, carcassMat);
      }
      // Glass shutters
      addBox(group, w - t * 2, upperH - t * 2, 0.012, 0, lowerH + upperH / 2, -d / 2 + upperD - 0.01, glassMat, false);
      break;
    }
  }

  // Selection bounding highlight box
  if (opts.isSelected) {
    const boxGeo = new THREE.BoxGeometry(w + 0.04, h + 0.04, d + 0.04);
    const edges = new THREE.EdgesGeometry(boxGeo);
    const lineMat = new THREE.LineBasicMaterial({ color: 0xb45309 });
    const wire = new THREE.LineSegments(edges, lineMat);
    wire.position.y = h / 2;
    group.add(wire);
  }

  return group;
}
