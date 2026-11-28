import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Camera, ChevronDown, ChevronUp, DoorOpen, Layers, Maximize2, RotateCcw } from 'lucide-react';
import { CustomFinishEntry, FurnitureItem, RoomConfig } from '../types/furniture';
import { feetToMeters, metersToFeet, toMeters } from '../utils/units';
import { buildFurnitureGroup } from '../three/furnitureModels';
import { getFloorTileTexture } from '../three/proceduralTextures';

export type CameraPreset = 'iso' | 'top' | 'front' | 'full_flat';

export interface Viewport3DHandle {
  captureSnapshot: () => string | null;
}

interface Viewport3DProps {
  rooms: RoomConfig[];
  activeRoomId: string;
  items: FurnitureItem[];
  selectedItemId: string | null;
  customFinishes?: CustomFinishEntry[];
  onSelectItem: (itemId: string | null) => void;
  onSelectRoom: (roomId: string) => void;
  onMoveItem: (itemId: string, xFt: number, zFt: number) => void;
}

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh || (child as THREE.LineSegments).isLineSegments) {
      const mesh = child as THREE.Mesh;
      mesh.geometry?.dispose();
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else if (mesh.material) {
        mesh.material.dispose();
      }
    }
  });
}

export const Viewport3D = forwardRef<Viewport3DHandle, Viewport3DProps>(function Viewport3D(
  { rooms, activeRoomId, items, selectedItemId, customFinishes, onSelectItem, onSelectRoom, onMoveItem },
  ref,
) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [viewMode, setViewMode] = useState<'room' | 'full_flat'>('room');
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [activePreset, setActivePreset] = useState<CameraPreset>('iso');
  const [webglError, setWebglError] = useState(false);

  // Refs for stable access inside WebGL loop & handlers
  const callbacksRef = useRef({ onSelectItem, onSelectRoom, onMoveItem });
  callbacksRef.current = { onSelectItem, onSelectRoom, onMoveItem };

  const stateRef = useRef({
    rooms,
    activeRoomId,
    items,
    selectedItemId,
    viewMode,
    doorsOpen,
  });
  stateRef.current = { rooms, activeRoomId, items, selectedItemId, viewMode, doorsOpen };

  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    worldGroup: THREE.Group;
    requestRender: () => void;
    setCameraGoal: (preset: CameraPreset) => void;
    isSoftwareGl: boolean;
  } | null>(null);

  useImperativeHandle(ref, () => ({
    captureSnapshot: () => {
      const eng = engineRef.current;
      if (!eng) return null;
      eng.renderer.render(eng.scene, eng.camera);
      try {
        return eng.renderer.domElement.toDataURL('image/png');
      } catch {
        return null;
      }
    },
  }));

  // Initialize Three.js once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 600);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#F2F0EA');
    scene.fog = new THREE.Fog('#F2F0EA', 18, 48);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 800) / (container.clientHeight || 600),
      0.1,
      100,
    );
    camera.position.set(5.2, 4.4, 6.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 1.8;
    controls.maxDistance = 32;

    // 3-Point Studio & Architectural Daylight Rig
    const hemiLight = new THREE.HemisphereLight(0xf6f8fc, 0xd8cfc2, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e4, 1.55);
    keyLight.position.set(7, 11, 8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 35;
    const d = 10;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.55);
    rimLight.position.set(-8, 6, -7);
    scene.add(rimLight);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let camTransition: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const dt = Math.min(0.1, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        let animating = false;
        if (camTransition) {
          const lambda = 9;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, camTransition.pos.x, lambda, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, camTransition.pos.y, lambda, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, camTransition.pos.z, lambda, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, camTransition.target.x, lambda, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, camTransition.target.y, lambda, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, camTransition.target.z, lambda, dt);

          if (
            camera.position.distanceTo(camTransition.pos) < 0.03 &&
            controls.target.distanceTo(camTransition.target) < 0.03
          ) {
            camera.position.copy(camTransition.pos);
            controls.target.copy(camTransition.target);
            camTransition = null;
          } else {
            animating = true;
          }
        }

        const controlsChanged = controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || animating || controlsChanged) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    function setCameraGoal(preset: CameraPreset) {
      const { rooms: currentRooms, activeRoomId: curRoomId, viewMode: curMode } = stateRef.current;
      const activeRoom = currentRooms.find((r) => r.id === curRoomId) || currentRooms[0];
      if (!activeRoom) return;

      if (curMode === 'full_flat' || preset === 'full_flat') {
        let minX = Infinity;
        let maxX = -Infinity;
        let minZ = Infinity;
        let maxZ = -Infinity;
        for (const rm of currentRooms) {
          const ox = feetToMeters(rm.floorPlanOffset.x);
          const oz = feetToMeters(rm.floorPlanOffset.z);
          const rw = feetToMeters(rm.widthFt) / 2;
          const rd = feetToMeters(rm.depthFt) / 2;
          minX = Math.min(minX, ox - rw);
          maxX = Math.max(maxX, ox + rw);
          minZ = Math.min(minZ, oz - rd);
          maxZ = Math.max(maxZ, oz + rd);
        }
        const cx = (minX + maxX) / 2;
        const cz = (minZ + maxZ) / 2;
        const span = Math.max(maxX - minX, maxZ - minZ, 8);
        camTransition = {
          pos: new THREE.Vector3(cx + span * 0.72, span * 0.85, cz + span * 0.88),
          target: new THREE.Vector3(cx, 0.5, cz),
        };
      } else {
        const rw = feetToMeters(activeRoom.widthFt);
        const rd = feetToMeters(activeRoom.depthFt);
        const rh = feetToMeters(activeRoom.heightFt);
        const span = Math.max(rw, rd, 4);

        if (preset === 'top') {
          camTransition = {
            pos: new THREE.Vector3(0, span * 1.45, 0.01),
            target: new THREE.Vector3(0, 0, 0),
          };
        } else if (preset === 'front') {
          camTransition = {
            pos: new THREE.Vector3(0, rh * 0.58, rd * 0.95 + 2.4),
            target: new THREE.Vector3(0, rh * 0.42, 0),
          };
        } else {
          camTransition = {
            pos: new THREE.Vector3(rw * 0.75 + 1.8, rh * 1.15 + 1.1, rd * 0.85 + 2.2),
            target: new THREE.Vector3(0, rh * 0.35, 0),
          };
        }
      }
      requestRender();
    }

    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', () => {
      camTransition = null;
    });

    // Raycasting for Click-to-Select & Floor-Plane Dragging
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPoint = new THREE.Vector3();

    let draggingItemId: string | null = null;
    let dragOffset = new THREE.Vector3();
    let pointerDownPos = { x: 0, y: 0 };
    let hasMovedDrag = false;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const findFurnitureAncestor = (obj: THREE.Object3D | null): THREE.Object3D | null => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (cur.userData?.itemId) return cur;
        cur = cur.parent;
      }
      return null;
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (ev.button !== 0) return;
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
      hasMovedDrag = false;
      updatePointer(ev);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(worldGroup.children, true);

      if (hits.length > 0) {
        const hitGroup = findFurnitureAncestor(hits[0].object);
        if (hitGroup) {
          const itemId = String(hitGroup.userData.itemId);
          const roomId = String(hitGroup.userData.roomId);
          callbacksRef.current.onSelectItem(itemId);
          if (stateRef.current.viewMode === 'room' && roomId === stateRef.current.activeRoomId) {
            draggingItemId = itemId;
            controls.enabled = false;
            if (raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
              dragOffset.copy(hitGroup.position).sub(hitPoint);
            }
          }
          return;
        }
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (!draggingItemId) return;
      const dist = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      if (dist > 3) hasMovedDrag = true;

      updatePointer(ev);
      raycaster.setFromCamera(pointerNdc, camera);
      if (raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
        const item = stateRef.current.items.find((i) => i.id === draggingItemId);
        const room = stateRef.current.rooms.find((r) => r.id === stateRef.current.activeRoomId);
        if (!item || !room) return;

        const targetX = hitPoint.x + dragOffset.x;
        const targetZ = hitPoint.z + dragOffset.z;

        const maxHalfW = feetToMeters(room.widthFt) / 2 - 0.25;
        const maxHalfD = feetToMeters(room.depthFt) / 2 - 0.25;

        const clampedX = THREE.MathUtils.clamp(targetX, -maxHalfW, maxHalfW);
        const clampedZ = THREE.MathUtils.clamp(targetZ, -maxHalfD, maxHalfD);

        const group = worldGroup.getObjectByName(`furniture_${draggingItemId}`);
        if (group) {
          group.position.x = clampedX;
          group.position.z = clampedZ;
          requestRender();
        }
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (draggingItemId) {
        const group = worldGroup.getObjectByName(`furniture_${draggingItemId}`);
        if (group && hasMovedDrag) {
          const xFt = Number(metersToFeet(group.position.x).toFixed(2));
          const zFt = Number(metersToFeet(group.position.z).toFixed(2));
          callbacksRef.current.onMoveItem(draggingItemId, xFt, zFt);
        }
        draggingItemId = null;
        controls.enabled = true;
      } else {
        // Click on empty floor or room in full_flat mode
        const dist = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
        if (dist < 4) {
          updatePointer(ev);
          raycaster.setFromCamera(pointerNdc, camera);
          const hits = raycaster.intersectObjects(worldGroup.children, true);
          if (hits.length > 0) {
            const furn = findFurnitureAncestor(hits[0].object);
            if (!furn && hits[0].object.userData?.floorRoomId) {
              callbacksRef.current.onSelectRoom(String(hits[0].object.userData.floorRoomId));
              callbacksRef.current.onSelectItem(null);
            }
          } else {
            callbacksRef.current.onSelectItem(null);
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 600;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    engineRef.current = {
      renderer,
      scene,
      camera,
      controls,
      worldGroup,
      requestRender,
      setCameraGoal,
      isSoftwareGl,
    };

    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      disposeObject3D(worldGroup);
      scene.environment?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      engineRef.current = null;
    };
  }, []);

  // Rebuild room shell & modular furniture whenever rooms/items/selection/viewMode change
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;

    const { worldGroup, renderer, isSoftwareGl, requestRender } = eng;
    while (worldGroup.children.length > 0) {
      const child = worldGroup.children[0];
      worldGroup.remove(child);
      disposeObject3D(child);
    }

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const floorTexBase = getFloorTileTexture(maxAniso);

    const roomsToRender =
      viewMode === 'full_flat'
        ? rooms
        : rooms.filter((r) => r.id === activeRoomId);

    for (const room of roomsToRender) {
      const roomGroup = new THREE.Group();
      const rw = feetToMeters(room.widthFt);
      const rd = feetToMeters(room.depthFt);
      const rh = feetToMeters(room.heightFt);

      if (viewMode === 'full_flat') {
        roomGroup.position.set(
          feetToMeters(room.floorPlanOffset.x),
          0,
          feetToMeters(room.floorPlanOffset.z),
        );
      }

      // Floor slab with tile repeat scaled to meters
      const floorTex = floorTexBase.clone();
      floorTex.repeat.set(Math.max(1, rw / 1.2), Math.max(1, rd / 1.2));
      floorTex.needsUpdate = true;

      const isActiveRoom = room.id === activeRoomId;
      const floorMat = new THREE.MeshStandardMaterial({
        map: floorTex,
        color: isActiveRoom || viewMode === 'room' ? 0xffffff : 0xdedad0,
        roughness: 0.78,
        metalness: 0.02,
      });

      const floorGeo = new THREE.BoxGeometry(rw, 0.08, rd);
      const floorMesh = new THREE.Mesh(floorGeo, floorMat);
      floorMesh.position.y = -0.04;
      floorMesh.receiveShadow = true;
      floorMesh.layers.enable(1);
      floorMesh.userData.floorRoomId = room.id;
      roomGroup.add(floorMesh);

      // Subtle architectural grid helper at y = 0.002
      const gridMat = new THREE.LineBasicMaterial({
        color: isActiveRoom ? 0x18181b : 0x71717a,
        transparent: true,
        opacity: 0.08,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const gridPts: THREE.Vector3[] = [];
      const step = feetToMeters(1); // 1-ft architectural snap grid
      for (let x = -rw / 2; x <= rw / 2 + 0.001; x += step) {
        gridPts.push(new THREE.Vector3(x, 0.002, -rd / 2), new THREE.Vector3(x, 0.002, rd / 2));
      }
      for (let z = -rd / 2; z <= rd / 2 + 0.001; z += step) {
        gridPts.push(new THREE.Vector3(-rw / 2, 0.002, z), new THREE.Vector3(rw / 2, 0.002, z));
      }
      const gridGeo = new THREE.BufferGeometry().setFromPoints(gridPts);
      roomGroup.add(new THREE.LineSegments(gridGeo, gridMat));

      // Architectural walls (cutaway height in full_flat, full height in single room)
      const wallH = viewMode === 'full_flat' ? Math.min(rh, 1.35) : rh;
      const wallT = 0.12;
      const wallMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(room.wallTint || '#ECE9E1'),
        roughness: 0.88,
      });
      const baseboardMat = new THREE.MeshStandardMaterial({
        color: isActiveRoom && viewMode === 'full_flat' ? 0xb45309 : 0xd4cfc4,
        roughness: 0.65,
      });

      // Back wall
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(rw + wallT * 2, wallH, wallT), wallMat);
      backWall.position.set(0, wallH / 2, -rd / 2 - wallT / 2);
      backWall.receiveShadow = true;
      roomGroup.add(backWall);

      const backBase = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.09, 0.018), baseboardMat);
      backBase.position.set(0, 0.045, -rd / 2 + 0.009);
      roomGroup.add(backBase);

      // Left wall
      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, rd), wallMat);
      leftWall.position.set(-rw / 2 - wallT / 2, wallH / 2, 0);
      leftWall.receiveShadow = true;
      roomGroup.add(leftWall);

      const leftBase = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.09, rd), baseboardMat);
      leftBase.position.set(-rw / 2 + 0.009, 0.045, 0);
      roomGroup.add(leftBase);

      // Right wall (half-height or full in room mode? Keep subtle low cutaway on right so sightline is airy)
      const rightH = viewMode === 'room' ? wallH * 0.42 : wallH;
      const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, rightH, rd), wallMat);
      rightWall.position.set(rw / 2 + wallT / 2, rightH / 2, 0);
      rightWall.receiveShadow = true;
      roomGroup.add(rightWall);

      // Place furniture items belonging to this room
      const roomItems = items.filter((it) => it.roomId === room.id);
      for (const item of roomItems) {
        const model = buildFurnitureGroup(item, {
          doorsOpen,
          isSelected: item.id === selectedItemId,
          maxAnisotropy: maxAniso,
          isSoftwareGl,
          customFinishes,
        });

        // Position centered inside room (clamp subtly if out of bounds)
        const itemW = toMeters(item.width);
        const itemD = toMeters(item.depth);
        const maxX = Math.max(0.2, rw / 2 - Math.min(itemW, itemD) * 0.25);
        const maxZ = Math.max(0.2, rd / 2 - Math.min(itemW, itemD) * 0.25);
        model.position.set(
          THREE.MathUtils.clamp(feetToMeters(item.position.x), -maxX, maxX),
          0,
          THREE.MathUtils.clamp(feetToMeters(item.position.z), -maxZ, maxZ),
        );
        model.rotation.y = THREE.MathUtils.degToRad(item.rotationDeg || 0);
        roomGroup.add(model);
      }

      worldGroup.add(roomGroup);
    }

    requestRender();
  }, [rooms, activeRoomId, items, selectedItemId, viewMode, doorsOpen, customFinishes]);

  // Recenter camera when room or viewMode changes
  useEffect(() => {
    engineRef.current?.setCameraGoal(viewMode === 'full_flat' ? 'full_flat' : activePreset);
  }, [activeRoomId, viewMode]);

  // Keyboard shortcut 'H' to toggle HUD dock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const activeRoom = rooms.find((r) => r.id === activeRoomId) || rooms[0];
  const selectedItem = items.find((i) => i.id === selectedItemId);

  const handlePreset = (preset: CameraPreset) => {
    if (preset === 'full_flat') {
      setViewMode('full_flat');
      setActivePreset('full_flat');
      engineRef.current?.setCameraGoal('full_flat');
    } else {
      setViewMode('room');
      setActivePreset(preset);
      engineRef.current?.setCameraGoal(preset);
    }
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#F2F0EA]">
      {/* Dedicated empty Three.js WebGL container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {webglError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#F2F0EA] text-zinc-700 p-6 text-center">
          <p className="font-display text-lg font-semibold text-zinc-900">3D Viewport Unavailable</p>
          <p className="text-sm text-zinc-600 mt-1 max-w-md">
            WebGL graphics context could not be initialized in this browser environment. Your room configuration and live estimate continue to calculate normally.
          </p>
        </div>
      )}

      {/* Top-Left Minimal Room Spec Readout */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex flex-col gap-1">
        <div className="bg-white/95 border border-zinc-200 rounded-lg px-3.5 py-2 shadow-sm">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <span className="font-medium text-zinc-900">{viewMode === 'full_flat' ? 'Full Floor Plan Cutaway' : activeRoom?.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {viewMode === 'full_flat'
                ? `${rooms.length} Rooms`
                : `${activeRoom?.widthFt} ft × ${activeRoom?.depthFt} ft × ${activeRoom?.heightFt} ft`}
            </span>
          </div>
          {selectedItem ? (
            <div className="text-[11px] text-amber-800 mt-0.5 font-medium">
              Selected: {selectedItem.name} — Drag on floor to move or adjust specs on left
            </div>
          ) : (
            <div className="text-[11px] text-zinc-500 mt-0.5">
              Click furniture to select &amp; drag · Orbit with mouse
            </div>
          )}
        </div>
      </div>

      {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center max-w-[94vw]">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white/95 border border-zinc-200 text-xs font-medium text-zinc-700 hover:text-zinc-950 shadow-sm transition-colors whitespace-nowrap shrink-0"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Show Viewport Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="flex flex-wrap items-center justify-center gap-2 bg-white/95 border border-zinc-200 rounded-xl px-3 py-2 shadow-md">
            {/* Camera Presets */}
            <div className="flex items-center gap-1 bg-zinc-100 p-0.5 rounded-lg">
              {(
                [
                  { id: 'iso', label: '3D Iso' },
                  { id: 'top', label: 'Top Plan' },
                  { id: 'front', label: 'Elevation' },
                  { id: 'full_flat', label: 'Full Flat' },
                ] as const
              ).map((p) => {
                const isActive =
                  (p.id === 'full_flat' && viewMode === 'full_flat') ||
                  (p.id !== 'full_flat' && viewMode === 'room' && activePreset === p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handlePreset(p.id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <div className="h-5 w-px bg-zinc-200 hidden sm:block" />

            {/* Doors Open Toggle */}
            <button
              type="button"
              onClick={() => setDoorsOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                doorsOpen
                  ? 'bg-amber-700 text-white border-amber-700'
                  : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
              }`}
            >
              <DoorOpen className="w-3.5 h-3.5" />
              <span>{doorsOpen ? 'Close Doors' : 'Open Doors'}</span>
            </button>

            {/* View Toggle */}
            <button
              type="button"
              onClick={() => handlePreset(viewMode === 'room' ? 'full_flat' : 'iso')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0"
            >
              {viewMode === 'room' ? <Layers className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>{viewMode === 'room' ? 'All Rooms 3D' : 'Active Room'}</span>
            </button>

            {/* Reset Camera */}
            <button
              type="button"
              onClick={() => engineRef.current?.setCameraGoal(viewMode === 'full_flat' ? 'full_flat' : activePreset)}
              title="Reset Camera"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset View</span>
            </button>

            {/* Quick Snapshot */}
            <button
              type="button"
              onClick={() => {
                const eng = engineRef.current;
                if (!eng) return;
                eng.renderer.render(eng.scene, eng.camera);
                const url = eng.renderer.domElement.toDataURL('image/png');
                const a = document.createElement('a');
                a.href = url;
                a.download = `${activeRoom?.name || 'room'}-3d-view.png`;
                a.click();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Save Image</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
});
