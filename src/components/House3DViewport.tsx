import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Home } from 'lucide-react';
import { createDioramaMaterials, type DioramaMaterialLibrary } from '../three/dioramaMaterials';
import { buildHouse3DScene, type BuiltHouseScene } from '../three/dioramaModels';
import type { FurnitureDoc, InventoryItemDoc, RoomDoc } from '../types/inventory';

const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();
const _dayBgColor = new THREE.Color('#7B7BB5');
const _nightBgColor = new THREE.Color('#161B2E');

export interface CameraRequest {
  mode: 'house' | 'room';
  roomId?: string | null;
  nonce: number;
}

interface House3DViewportProps {
  rooms: RoomDoc[];
  furniture: FurnitureDoc[];
  items: InventoryItemDoc[];
  selectedRoomId: string | null;
  selectedFurnitureId: string | null;
  openCompartmentId: string | null;
  highlightedRoomId?: string | null;
  highlightedFurnitureId?: string | null;
  highlightedCompartmentId?: string | null;
  isNight: boolean;
  showRoof: boolean;
  cameraRequest: CameraRequest;
  onSelectRoom: (roomId: string) => void;
  onSelectFurnitureInRoom: (roomId: string, furnitureId: string) => void;
  onSelectCompartmentInRoom: (roomId: string, furnitureId: string, compartmentId: string) => void;
  onBackgroundTap?: () => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const House3DViewport: React.FC<House3DViewportProps> = ({
  rooms,
  furniture,
  items,
  selectedRoomId,
  selectedFurnitureId,
  openCompartmentId,
  highlightedRoomId,
  highlightedFurnitureId,
  highlightedCompartmentId,
  isNight,
  showRoof,
  cameraRequest,
  onSelectRoom,
  onSelectFurnitureInRoom,
  onSelectCompartmentInRoom,
  onBackgroundTap,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const callbacksRef = useRef({
    onSelectRoom,
    onSelectFurnitureInRoom,
    onSelectCompartmentInRoom,
    onBackgroundTap,
  });
  callbacksRef.current = {
    onSelectRoom,
    onSelectFurnitureInRoom,
    onSelectCompartmentInRoom,
    onBackgroundTap,
  };

  const visualStateRef = useRef({
    selectedRoomId,
    selectedFurnitureId,
    openCompartmentId,
    highlightedRoomId,
    highlightedFurnitureId,
    highlightedCompartmentId,
    isNight,
    showRoof,
    cameraMode: cameraRequest.mode,
  });
  visualStateRef.current = {
    selectedRoomId,
    selectedFurnitureId,
    openCompartmentId,
    highlightedRoomId,
    highlightedFurnitureId,
    highlightedCompartmentId,
    isNight,
    showRoof,
    cameraMode: cameraRequest.mode,
  };

  const sceneApiRef = useRef<{
    rebuildHouse: (r: RoomDoc[], f: FurnitureDoc[], i: InventoryItemDoc[]) => void;
    focusWholeHouse: () => void;
    focusRoom: (roomId: string | null) => void;
    requestRender: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.outline = 'none';

    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = (visualStateRef.current.isNight ? _nightBgColor : _dayBgColor).clone();
    scene.fog = new THREE.FogExp2(
      visualStateRef.current.isNight ? '#161B2E' : '#7B7BB5',
      0.016,
    );

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 480;
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.2, 120);
    camera.position.set(11.0, 9.5, 11.8);
    renderer.setSize(width, height, false);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.2;
    controls.maxDistance = 30;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.target.set(0, 1.0, 0);

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x8b6b4d, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.55);
    keyLight.position.set(9, 14, 10);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 36;
    const d = 11;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc7d2fe, 0.48);
    rimLight.position.set(-10, 8, -9);
    scene.add(rimLight);

    const mats: DioramaMaterialLibrary = createDioramaMaterials(
      renderer.capabilities.getMaxAnisotropy(),
    );

    let builtHouse: BuiltHouseScene | null = null;
    let cameraAnimating = false;
    const clock = new THREE.Clock();

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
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

    function computeWholeHouseFraming() {
      if (!builtHouse || builtHouse.roomCenters.size === 0) {
        _camGoalTarget.set(0, 0.9, 0);
        _camGoalPos.set(9.8, 8.2, 10.8);
        return;
      }
      const box = new THREE.Box3().setFromObject(builtHouse.root);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const isPortrait = camera.aspect < 0.85;
      const maxDim = Math.max(size.x, size.y, size.z, 5);
      const distMult = isPortrait ? 1.25 : 0.94;
      // Offset target slightly down so the 3D house rests comfortably above the bottom dock
      _camGoalTarget.copy(center).add(new THREE.Vector3(0, -0.35, 0));
      _camGoalPos.set(
        center.x + maxDim * 0.86 * distMult,
        center.y + maxDim * 0.66 * distMult,
        center.z + maxDim * 1.02 * distMult,
      );
    }

    function computeRoomFraming(roomId: string | null) {
      if (!builtHouse || !roomId) {
        computeWholeHouseFraming();
        return;
      }
      const center = builtHouse.roomCenters.get(roomId);
      if (!center) {
        computeWholeHouseFraming();
        return;
      }
      const isPortrait = camera.aspect < 0.85;
      const scale = isPortrait ? 1.24 : 1.0;
      _camGoalTarget.copy(center).add(new THREE.Vector3(0, -0.3, 0));
      _camGoalPos.set(
        center.x + 5.1 * scale,
        center.y + 4.0 * scale,
        center.z + 5.9 * scale,
      );
    }

    function stepScene(delta: number): boolean {
      let needsAnotherFrame = false;
      const dt = Math.min(delta, 0.08);
      const st = visualStateRef.current;

      const targetBg = st.isNight ? _nightBgColor : _dayBgColor;
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(targetBg, 1 - Math.exp(-6 * dt));
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.copy(scene.background);
        }
        const bgDiff =
          Math.abs(scene.background.r - targetBg.r) +
          Math.abs(scene.background.g - targetBg.g) +
          Math.abs(scene.background.b - targetBg.b);
        if (bgDiff > 0.005) {
          needsAnotherFrame = true;
        }
      }

      const targetKeyInt = st.isNight ? 0.35 : 1.55;
      const targetHemiInt = st.isNight ? 0.25 : 0.72;
      keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, targetKeyInt, 6, dt);
      hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, targetHemiInt, 6, dt);
      if (Math.abs(keyLight.intensity - targetKeyInt) > 0.01) {
        needsAnotherFrame = true;
      }

      if (builtHouse) {
        builtHouse.roofGroup.visible = st.showRoof;

        for (const lamp of builtHouse.lamps) {
          const targetLight = st.isNight ? (lamp.lampOn ? 3.4 : 0.0) : lamp.lampOn ? 0.65 : 0.0;
          lamp.pointLight.intensity = THREE.MathUtils.damp(
            lamp.pointLight.intensity,
            targetLight,
            7,
            dt,
          );
          const targetEmissive = st.isNight
            ? lamp.lampOn
              ? 1.8
              : 0.05
            : lamp.lampOn
              ? 0.55
              : 0.05;
          lamp.bulbMat.emissiveIntensity = targetEmissive;
          for (const db of lamp.deskBulbMats) {
            db.emissiveIntensity = targetEmissive;
          }
        }

        for (const winMat of builtHouse.windowGlassMats) {
          winMat.color.setHex(st.isNight ? 0xffe4a0 : 0xdbeafe);
          winMat.emissive.setHex(st.isNight ? 0xffb347 : 0x93c5fd);
          winMat.emissiveIntensity = st.isNight ? 1.0 : 0.22;
        }

        for (const doorHandle of builtHouse.doors) {
          const targetAngle = doorHandle.isOpen ? 0.92 : 0.0;
          doorHandle.currentAngle = THREE.MathUtils.damp(
            doorHandle.currentAngle,
            targetAngle,
            8,
            dt,
          );
          doorHandle.hingeGroup.rotation.y = doorHandle.currentAngle;
          if (Math.abs(doorHandle.currentAngle - targetAngle) > 0.004) {
            needsAnotherFrame = true;
          }
        }

        for (const ring of builtHouse.roomRings) {
          const isH = st.highlightedRoomId === ring.roomId;
          const isS = st.selectedRoomId === ring.roomId;
          const targetOpacity = isH ? 0.65 : isS ? 0.32 : 0.0;
          ring.mat.color.setHex(isH ? 0xf59e0b : 0x2e6b5e);
          ring.mat.opacity = THREE.MathUtils.damp(ring.mat.opacity, targetOpacity, 8, dt);
          if (Math.abs(ring.mat.opacity - targetOpacity) > 0.01) {
            needsAnotherFrame = true;
          }
        }

        for (const dHandle of builtHouse.drawers) {
          const shouldOpen = st.openCompartmentId === dHandle.compartmentId;
          const targetOffset = shouldOpen ? 0.42 : 0.0;
          dHandle.currentOffset = THREE.MathUtils.damp(
            dHandle.currentOffset,
            targetOffset,
            10,
            dt,
          );
          dHandle.group.position.z = dHandle.baseZ + dHandle.currentOffset;

          const isHighlighted =
            st.highlightedCompartmentId === dHandle.compartmentId ||
            st.highlightedFurnitureId === dHandle.furnitureId;
          for (const mesh of dHandle.highlightMeshes) {
            if (mesh.material instanceof THREE.MeshStandardMaterial) {
              mesh.material.emissive.setHex(
                isHighlighted ? 0xd97706 : shouldOpen ? 0x2e6b5e : 0x000000,
              );
              mesh.material.emissiveIntensity = isHighlighted ? 0.35 : shouldOpen ? 0.16 : 0;
            }
          }

          if (Math.abs(dHandle.currentOffset - targetOffset) > 0.002) {
            needsAnotherFrame = true;
          }
        }
      }

      if (cameraAnimating) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 5.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 5.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 5.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, 5.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, 5.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, 5.5, dt);

        const distPos = camera.position.distanceTo(_camGoalPos);
        const distTgt = controls.target.distanceTo(_camGoalTarget);
        if (distPos < 0.04 && distTgt < 0.04) {
          cameraAnimating = false;
        } else {
          needsAnotherFrame = true;
        }
      }

      return needsAnotherFrame;
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const delta = clock.getDelta();
        const keepGoing = stepScene(delta);
        const dampingActive = controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || keepGoing || dampingActive) {
            requestRender();
          }
        };
        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    const onControlsStart = () => {
      cameraAnimating = false;
    };
    const onControlsChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('change', onControlsChange);

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    let pointerDownPos = { x: 0, y: 0 };
    let lastMoveTime = 0;

    const updateMouseNDC = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _rayMouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _rayMouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveTime < 60 || !builtHouse) return;
      lastMoveTime = now;
      updateMouseNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(_rayMouse, camera);
      const hits = raycaster.intersectObjects(builtHouse.clickables, true);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6 || !builtHouse) return;

      updateMouseNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(_rayMouse, camera);
      const hits = raycaster.intersectObjects(builtHouse.clickables, true);
      if (hits.length === 0) {
        callbacksRef.current.onBackgroundTap?.();
        return;
      }

      const compartmentHit = hits.find((h) => h.object.userData?.kind === 'compartment');
      if (compartmentHit) {
        const { roomId, furnitureId, compartmentId } = compartmentHit.object.userData;
        callbacksRef.current.onSelectCompartmentInRoom(roomId, furnitureId, compartmentId);
        return;
      }

      const doorHit = hits.find((h) => h.object.userData?.kind === 'door');
      if (doorHit) {
        const { roomId } = doorHit.object.userData;
        const doorObj = builtHouse.doors.find((d) => d.roomId === roomId);
        if (doorObj) {
          doorObj.isOpen = !doorObj.isOpen;
          requestRender();
        }
        callbacksRef.current.onSelectRoom(roomId);
        return;
      }

      const furnitureHit = hits.find((h) => h.object.userData?.kind === 'furniture');
      if (furnitureHit) {
        const { roomId, furnitureId } = furnitureHit.object.userData;
        callbacksRef.current.onSelectFurnitureInRoom(roomId, furnitureId);
        return;
      }

      const roomHit = hits.find((h) => h.object.userData?.kind === 'room');
      if (roomHit) {
        const { roomId } = roomHit.object.userData;
        callbacksRef.current.onSelectRoom(roomId);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      requestRender();
    });
    resizeObserver.observe(container);

    sceneApiRef.current = {
      rebuildHouse: (nextRooms, nextFurn, nextItems) => {
        if (builtHouse) {
          scene.remove(builtHouse.root);
          builtHouse.dispose();
        }
        builtHouse = buildHouse3DScene(nextRooms, nextFurn, nextItems, mats);
        scene.add(builtHouse.root);
        if (!isSoftwareGl) {
          renderer.compile(scene, camera);
        }
        if (visualStateRef.current.cameraMode === 'room') {
          computeRoomFraming(visualStateRef.current.selectedRoomId);
        } else {
          computeWholeHouseFraming();
        }
        camera.position.copy(_camGoalPos);
        controls.target.copy(_camGoalTarget);
        requestRender();
      },
      focusWholeHouse: () => {
        computeWholeHouseFraming();
        cameraAnimating = true;
        requestRender();
      },
      focusRoom: (roomId) => {
        computeRoomFraming(roomId);
        cameraAnimating = true;
        requestRender();
      },
      requestRender,
    };

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('change', onControlsChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      if (builtHouse) {
        scene.remove(builtHouse.root);
        builtHouse.dispose();
      }
      mats.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneApiRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneApiRef.current?.rebuildHouse(rooms, furniture, items);
  }, [rooms, furniture, items]);

  useEffect(() => {
    sceneApiRef.current?.requestRender();
  }, [
    isNight,
    openCompartmentId,
    selectedRoomId,
    selectedFurnitureId,
    highlightedRoomId,
    highlightedFurnitureId,
    highlightedCompartmentId,
    showRoof,
  ]);

  useEffect(() => {
    if (cameraRequest.nonce === 0) return;
    if (cameraRequest.mode === 'room') {
      sceneApiRef.current?.focusRoom(cameraRequest.roomId || null);
    } else {
      sceneApiRef.current?.focusWholeHouse();
    }
  }, [cameraRequest]);

  return (
    <div
      className={`relative w-full h-full overflow-hidden transition-colors ${
        isNight ? 'bg-[#161B2E]' : 'bg-[#7B7BB5]'
      }`}
    >
      <div ref={mountRef} className="w-full h-full" />

      {(webglUnavailable || contextLost) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#F4EFE4] dark:bg-[#161B2E]">
          <Home className="w-10 h-10 mb-3 text-[#2E6B5E] dark:text-amber-300" />
          <p className="font-display text-lg font-semibold mb-1">
            {contextLost ? '3D view paused' : '3D view unavailable on this browser'}
          </p>
          <p className="text-xs text-[#6B6257] dark:text-[#A5AEC2] max-w-xs">
            Use the bottom tray to inspect and manage all rooms and items.
          </p>
        </div>
      )}
    </div>
  );
};
