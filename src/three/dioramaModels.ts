import * as THREE from 'three';
import type { FurnitureDoc, InventoryItemDoc, RoomDoc } from '../types/inventory';
import type { DioramaMaterialLibrary } from './dioramaMaterials';

export const ROOM_WIDTH = 4.6;
export const ROOM_DEPTH = 4.4;
export const ROOM_HEIGHT = 2.95;
export const WALL_THICKNESS = 0.2;
export const PLINTH_HEIGHT = 0.34;

export interface AnimatedDrawerHandle {
  group: THREE.Group;
  baseZ: number;
  currentOffset: number;
  compartmentId: string;
  furnitureId: string;
  roomId: string;
  highlightMeshes: THREE.Mesh[];
}

export interface AnimatedDoorHandle {
  hingeGroup: THREE.Group;
  roomId: string;
  isOpen: boolean;
  currentAngle: number;
}

export interface RoomLampHandle {
  roomId: string;
  pointLight: THREE.PointLight;
  bulbMat: THREE.MeshStandardMaterial;
  deskBulbMats: THREE.MeshStandardMaterial[];
  lampOn: boolean;
}

export interface RoomSelectionRing {
  roomId: string;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
}

export interface BuiltHouseScene {
  root: THREE.Group;
  roofGroup: THREE.Group;
  drawers: AnimatedDrawerHandle[];
  doors: AnimatedDoorHandle[];
  lamps: RoomLampHandle[];
  windowGlassMats: THREE.MeshStandardMaterial[];
  roomRings: RoomSelectionRing[];
  roomCenters: Map<string, THREE.Vector3>;
  clickables: THREE.Object3D[];
  dispose: () => void;
}

function tagInteractive(
  obj: THREE.Object3D,
  userData: Record<string, string>,
  clickables: THREE.Object3D[],
) {
  obj.userData = { ...obj.userData, ...userData };
  obj.layers.enable(1);
  obj.traverse((child) => {
    child.userData = { ...child.userData, ...userData };
    child.layers.enable(1);
  });
  clickables.push(obj);
}

/**
 * Builds a single framed miniature wall artwork.
 */
function buildWallFrame(
  w: number,
  h: number,
  mats: DioramaMaterialLibrary,
  artColor: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  const frameMat = mats.getFinishMaterials('classic-oak').primary;
  const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, 0.05)), frameMat);
  frame.castShadow = true;
  g.add(frame);

  const canvas = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(w - 0.08, h - 0.08, 0.02)),
    mats.paperMat,
  );
  canvas.position.z = 0.025;
  g.add(canvas);

  const artMat = trackMat(
    new THREE.MeshStandardMaterial({ color: artColor, roughness: 0.7, metalness: 0.02 }),
  );
  const motif = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(w * 0.45, h * 0.45, 0.015)),
    artMat,
  );
  motif.position.z = 0.036;
  g.add(motif);

  return g;
}

/**
 * Builds a 3D paneled wooden room door with casing, recessed panels, threshold, and brass doorknob.
 */
function buildRoomDoor(
  roomId: string,
  mats: DioramaMaterialLibrary,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  doorsOut: AnimatedDoorHandle[],
  clickables: THREE.Object3D[],
): THREE.Group {
  const doorRoot = new THREE.Group();
  const frameMat = mats.getFinishMaterials('warm-walnut').primary;
  const leafMat = mats.getFinishMaterials('classic-oak').primary;
  const panelMat = mats.getFinishMaterials('classic-oak').secondary;

  const doorW = 0.88;
  const doorH = 1.98;
  const jambT = 0.08;

  // Threshold sill
  const sill = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.14, 0.04, doorW + jambT * 2)),
    mats.plinthWoodMat,
  );
  sill.position.set(0.03, 0.02, 0);
  doorRoot.add(sill);

  // Left & Right Jambs + Top Header
  const leftJamb = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.1, doorH, jambT)),
    frameMat,
  );
  leftJamb.position.set(0.02, doorH / 2, -doorW / 2 - jambT / 2);
  leftJamb.castShadow = true;
  doorRoot.add(leftJamb);

  const rightJamb = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.1, doorH, jambT)),
    frameMat,
  );
  rightJamb.position.set(0.02, doorH / 2, doorW / 2 + jambT / 2);
  rightJamb.castShadow = true;
  doorRoot.add(rightJamb);

  const topHeader = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.11, jambT, doorW + jambT * 2 + 0.04)),
    frameMat,
  );
  topHeader.position.set(0.02, doorH + jambT / 2, 0);
  topHeader.castShadow = true;
  doorRoot.add(topHeader);

  // Hinged Door Leaf (pivots along the back jamb edge at z = -doorW / 2)
  const hingeGroup = new THREE.Group();
  hingeGroup.position.set(0.03, 0.02, -doorW / 2);

  const leaf = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.06, doorH - 0.02, doorW)),
    leafMat,
  );
  leaf.position.set(0, (doorH - 0.02) / 2, doorW / 2);
  leaf.castShadow = true;
  leaf.receiveShadow = true;
  hingeGroup.add(leaf);

  // Upper & lower recessed molded panels
  const upperPanel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.075, 0.68, doorW * 0.68)),
    panelMat,
  );
  upperPanel.position.set(0, 1.42, doorW / 2);
  hingeGroup.add(upperPanel);

  const lowerPanel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.075, 0.64, doorW * 0.68)),
    panelMat,
  );
  lowerPanel.position.set(0, 0.56, doorW / 2);
  hingeGroup.add(lowerPanel);

  // Brass doorknob & plate on interior side
  const knobPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.14, 0.06)),
    mats.brassMat,
  );
  knobPlate.position.set(0.01, 0.96, doorW - 0.12);
  hingeGroup.add(knobPlate);

  const knob = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.042, 12, 12)),
    mats.brassMat,
  );
  knob.position.set(0.065, 0.96, doorW - 0.12);
  hingeGroup.add(knob);

  doorRoot.add(hingeGroup);

  tagInteractive(
    doorRoot,
    { kind: 'door', roomId },
    clickables,
  );

  doorsOut.push({
    hingeGroup,
    roomId,
    isOpen: false,
    currentAngle: 0,
  });

  return doorRoot;
}

/**
 * Builds the colorful pegboard / token grid seen on the right study wall in the reference diorama.
 */
function buildWallOrganizerGrid(
  mats: DioramaMaterialLibrary,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Group {
  const group = new THREE.Group();
  const cols = 6;
  const rows = 4;
  const cell = 0.2;
  const totalW = cols * cell;
  const totalH = rows * cell;

  const back = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(totalW + 0.08, totalH + 0.08, 0.03)),
    mats.paperMat,
  );
  group.add(back);

  const railGeoH = trackGeo(new THREE.BoxGeometry(totalW + 0.1, 0.04, 0.05));
  const railGeoV = trackGeo(new THREE.BoxGeometry(0.04, totalH + 0.1, 0.05));
  for (let r = 0; r <= rows; r++) {
    const bar = new THREE.Mesh(railGeoH, mats.pegboardMat);
    bar.position.set(0, -totalH / 2 + r * cell, 0.02);
    group.add(bar);
  }
  for (let c = 0; c <= cols; c++) {
    const bar = new THREE.Mesh(railGeoV, mats.pegboardMat);
    bar.position.set(-totalW / 2 + c * cell, 0, 0.02);
    group.add(bar);
  }

  const tokenGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.035, 18));
  tokenGeo.rotateX(Math.PI / 2);
  const placements: Array<[number, number, number]> = [
    [1, 3, 0], [2, 3, 4],
    [0, 2, 3], [1, 2, 1], [2, 2, 1], [3, 2, 0],
    [1, 1, 2], [2, 1, 2], [3, 1, 2], [4, 1, 3], [5, 1, 1],
  ];
  for (const [col, row, matIdx] of placements) {
    const token = new THREE.Mesh(tokenGeo, mats.tokenMats[matIdx % mats.tokenMats.length]);
    token.position.set(
      -totalW / 2 + (col + 0.5) * cell,
      -totalH / 2 + (row + 0.5) * cell,
      0.03,
    );
    token.castShadow = true;
    group.add(token);
  }

  return group;
}

/**
 * Builds recognizable miniature 3D props inside a drawer tray for stored items.
 */
function populateDrawerItems(
  drawerGroup: THREE.Group,
  compItems: InventoryItemDoc[],
  drawerIdx: number,
  mats: DioramaMaterialLibrary,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
) {
  compItems.slice(0, 5).forEach((item, itemIdx) => {
    const lower = `${item.name} ${item.keywords}`.toLowerCase();
    const slotX = -0.17 + (itemIdx % 3) * 0.14;
    const slotZ = -0.13 - Math.floor(itemIdx / 3) * 0.11;

    if (lower.includes('pen drive') || lower.includes('usb') || lower.includes('flash') || lower.includes('sd card')) {
      const usbGroup = new THREE.Group();
      const body = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.06, 0.025, 0.12)),
        mats.tokenMats[4],
      );
      const tip = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.042, 0.016, 0.045)),
        mats.steelMat,
      );
      tip.position.z = 0.075;
      usbGroup.add(body, tip);
      usbGroup.position.set(slotX, 0.015, slotZ);
      usbGroup.rotation.y = 0.35;
      drawerGroup.add(usbGroup);
    } else if (lower.includes('key') || lower.includes('padlock')) {
      const keyGroup = new THREE.Group();
      const ring = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.032, 0.008, 8, 14)),
        mats.brassMat,
      );
      ring.rotation.x = Math.PI / 2;
      const blade = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.016, 0.01, 0.09)),
        mats.steelMat,
      );
      blade.position.z = 0.055;
      keyGroup.add(ring, blade);
      keyGroup.position.set(slotX, 0.016, slotZ);
      keyGroup.rotation.y = -0.3;
      drawerGroup.add(keyGroup);
    } else if (lower.includes('battery') || lower.includes('charger') || lower.includes('cable') || lower.includes('power')) {
      const cyl = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.09, 12)),
        mats.tokenMats[0],
      );
      cyl.rotation.z = Math.PI / 2;
      cyl.position.set(slotX, 0.022, slotZ);
      drawerGroup.add(cyl);
    } else if (lower.includes('band') || lower.includes('med') || lower.includes('first aid') || lower.includes('vitamin') || lower.includes('thermometer')) {
      const medBox = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.11, 0.045, 0.09)),
        mats.paperMat,
      );
      medBox.position.set(slotX, 0.024, slotZ);
      const cross = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.05, 0.01, 0.02)),
        mats.tokenMats[1],
      );
      cross.position.set(slotX, 0.048, slotZ);
      drawerGroup.add(medBox, cross);
    } else if (lower.includes('screw') || lower.includes('hammer') || lower.includes('tool') || lower.includes('wrench') || lower.includes('torch') || lower.includes('flashlight')) {
      const handle = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.11, 10)),
        mats.tokenMats[1],
      );
      handle.rotation.x = Math.PI / 2;
      handle.position.set(slotX, 0.022, slotZ);
      drawerGroup.add(handle);
    } else if (lower.includes('clean') || lower.includes('spray') || lower.includes('cloth')) {
      const bottle = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.036, 0.04, 0.085, 12)),
        mats.tokenMats[2],
      );
      bottle.position.set(slotX, 0.034, slotZ);
      const cloth = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.1, 0.02, 0.09)),
        mats.tokenMats[3],
      );
      cloth.position.set(slotX + 0.075, 0.012, slotZ + 0.02);
      drawerGroup.add(bottle, cloth);
    } else if (lower.includes('book') || lower.includes('paper') || lower.includes('binder') || lower.includes('passport') || lower.includes('document')) {
      const miniBook = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.13, 0.03, 0.15)),
        mats.bookMats[(drawerIdx + itemIdx) % mats.bookMats.length],
      );
      miniBook.position.set(slotX, 0.018, slotZ);
      drawerGroup.add(miniBook);
    } else {
      const boxProp = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.095, 0.06, 0.095)),
        mats.tokenMats[(drawerIdx + itemIdx) % mats.tokenMats.length],
      );
      boxProp.position.set(slotX, 0.028, slotZ);
      boxProp.castShadow = true;
      drawerGroup.add(boxProp);
    }
  });
}

/**
 * Builds a composite 3D furniture piece with physically sliding drawers/compartments.
 */
function buildFurniturePiece(
  furn: FurnitureDoc,
  itemsInFurn: InventoryItemDoc[],
  mats: DioramaMaterialLibrary,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  drawersOut: AnimatedDrawerHandle[],
  deskBulbMatsOut: THREE.MeshStandardMaterial[],
  clickables: THREE.Object3D[],
): THREE.Group {
  const root = new THREE.Group();
  const finish = mats.getFinishMaterials(furn.illustrationStyle);
  const comps = furn.compartments;
  const isDesk = furn.category === 'desk';
  const isShelf = furn.category === 'shelf' || furn.category === 'pantry';
  const isChest = furn.category === 'chest';

  if (isDesk) {
    const deskW = 1.68;
    const deskD = 0.78;
    const deskH = 0.82;
    const legH = 0.1;

    const top = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(deskW, 0.08, deskD)),
      finish.primary,
    );
    top.position.set(0, deskH - 0.04, 0);
    top.castShadow = true;
    top.receiveShadow = true;
    root.add(top);

    const leftLeg = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, deskH - 0.08, deskD - 0.08)),
      finish.secondary,
    );
    leftLeg.position.set(-deskW / 2 + 0.12, (deskH - 0.08) / 2, 0);
    leftLeg.castShadow = true;
    leftLeg.receiveShadow = true;
    root.add(leftLeg);

    const pedW = 0.64;
    const pedH = deskH - 0.08 - legH;
    const pedBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(pedW, pedH, deskD - 0.08)),
      finish.secondary,
    );
    pedBody.position.set(deskW / 2 - pedW / 2 - 0.06, legH + pedH / 2, -0.02);
    pedBody.castShadow = true;
    pedBody.receiveShadow = true;
    root.add(pedBody);

    for (const dx of [-pedW / 2 + 0.08, pedW / 2 - 0.08]) {
      const foot = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.08, legH, deskD - 0.14)),
        finish.trim,
      );
      foot.position.set(deskW / 2 - pedW / 2 - 0.06 + dx, legH / 2, -0.02);
      foot.castShadow = true;
      root.add(foot);
    }

    const drawerCount = Math.min(comps.length, 6);
    const slotH = (pedH - 0.08) / drawerCount;
    const baseZ = (deskD - 0.08) / 2 - 0.02;

    comps.slice(0, 6).forEach((comp, idx) => {
      const drawerGroup = new THREE.Group();
      const yPos = legH + pedH - 0.04 - (idx + 0.5) * slotH;
      drawerGroup.position.set(deskW / 2 - pedW / 2 - 0.06, yPos, baseZ);

      const tray = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(pedW - 0.1, slotH - 0.05, 0.5)),
        finish.trim,
      );
      tray.position.z = -0.25;
      tray.castShadow = true;
      drawerGroup.add(tray);

      const frontMat = finish.primary.clone();
      trackMat(frontMat);
      const front = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(pedW - 0.06, slotH - 0.03, 0.045)),
        frontMat,
      );
      front.castShadow = true;
      front.receiveShadow = true;
      drawerGroup.add(front);

      const handle = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.16, 0.032, 0.045)),
        mats.brassMat,
      );
      handle.position.set(0, 0, 0.036);
      handle.castShadow = true;
      drawerGroup.add(handle);

      const compItems = itemsInFurn.filter((i) => i.compartmentId === comp.id);
      populateDrawerItems(drawerGroup, compItems, idx, mats, trackGeo);

      tagInteractive(
        drawerGroup,
        {
          kind: 'compartment',
          roomId: furn.roomId,
          furnitureId: furn.id,
          compartmentId: comp.id,
        },
        clickables,
      );

      drawersOut.push({
        group: drawerGroup,
        baseZ,
        currentOffset: 0,
        compartmentId: comp.id,
        furnitureId: furn.id,
        roomId: furn.roomId,
        highlightMeshes: [front],
      });

      root.add(drawerGroup);
    });

    // Desk lamp + notepad + books
    const lampGroup = new THREE.Group();
    lampGroup.position.set(0.46, deskH, -0.14);
    const lampBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 0.03, 16)),
      mats.lampShadeMat,
    );
    lampBase.position.y = 0.015;
    lampGroup.add(lampBase);
    const lampStem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 10)),
      mats.lampShadeMat,
    );
    lampStem.position.set(0.02, 0.15, 0);
    lampStem.rotation.z = 0.22;
    lampGroup.add(lampStem);
    const lampShade = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.11, 0.13, 16)),
      mats.lampShadeMat,
    );
    lampShade.position.set(-0.04, 0.28, 0.03);
    lampShade.rotation.z = -0.45;
    lampGroup.add(lampShade);
    const bulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff0c2,
        emissive: 0xffb84d,
        emissiveIntensity: 0.7,
        roughness: 0.2,
      }),
    );
    deskBulbMatsOut.push(bulbMat);
    const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 12, 12)), bulbMat);
    bulb.position.set(-0.07, 0.23, 0.04);
    lampGroup.add(bulb);
    root.add(lampGroup);

    const notepad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.28, 0.015, 0.22)),
      mats.paperMat,
    );
    notepad.position.set(-0.05, deskH + 0.008, 0.08);
    notepad.rotation.y = 0.12;
    root.add(notepad);

    for (let b = 0; b < 3; b++) {
      const book = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.24 - b * 0.02, 0.045, 0.18)),
        mats.bookMats[b % mats.bookMats.length],
      );
      book.position.set(-0.52, deskH + 0.022 + b * 0.046, -0.1);
      book.rotation.y = (b - 1) * 0.14;
      book.castShadow = true;
      root.add(book);
    }

    const chair = new THREE.Group();
    chair.position.set(-0.18, 0, 0.62);
    chair.rotation.y = Math.PI + 0.25;
    const seat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.42, 0.06, 0.4)),
      finish.primary,
    );
    seat.position.y = 0.4;
    seat.castShadow = true;
    chair.add(seat);
    const backRest = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.4, 0.42, 0.06)),
      finish.primary,
    );
    backRest.position.set(0, 0.64, -0.17);
    backRest.castShadow = true;
    chair.add(backRest);
    for (const lx of [-0.16, 0.16]) {
      for (const lz of [-0.15, 0.15]) {
        const cLeg = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.03, 0.025, 0.4, 10)),
          finish.trim,
        );
        cLeg.position.set(lx, 0.2, lz);
        cLeg.castShadow = true;
        chair.add(cLeg);
      }
    }
    root.add(chair);
  } else if (isShelf) {
    const shelfW = 1.24;
    const shelfD = 0.52;
    const shelfH = 1.78;

    const frame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(shelfW, shelfH, shelfD)),
      finish.secondary,
    );
    frame.position.y = shelfH / 2;
    frame.castShadow = true;
    frame.receiveShadow = true;
    root.add(frame);

    const bayCount = Math.min(comps.length, 5);
    const bayH = (shelfH - 0.18) / bayCount;
    const baseZ = shelfD / 2 - 0.01;

    comps.slice(0, 5).forEach((comp, idx) => {
      const bayGroup = new THREE.Group();
      const yPos = shelfH - 0.12 - (idx + 0.5) * bayH;
      bayGroup.position.set(0, yPos, baseZ);

      const plankMat = finish.primary.clone();
      trackMat(plankMat);
      const plank = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(shelfW - 0.08, 0.05, shelfD - 0.04)),
        plankMat,
      );
      plank.position.set(0, -bayH / 2 + 0.03, -shelfD / 2 + 0.04);
      plank.castShadow = true;
      bayGroup.add(plank);

      for (let b = 0; b < 4; b++) {
        const bw = 0.09;
        const bh = Math.min(bayH * 0.68, 0.22 + ((b + idx) % 3) * 0.04);
        const book = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(bw, bh, 0.24)),
          mats.bookMats[(b + idx) % mats.bookMats.length],
        );
        book.position.set(-0.36 + b * 0.11, -bayH / 2 + 0.05 + bh / 2, -0.14);
        book.castShadow = true;
        bayGroup.add(book);
      }

      const lip = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(shelfW - 0.1, bayH - 0.04, 0.04)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: finish.primary.color,
            transparent: true,
            opacity: 0.16,
            roughness: 0.5,
          }),
        ),
      );
      lip.position.set(0, 0, 0.02);
      bayGroup.add(lip);

      tagInteractive(
        bayGroup,
        {
          kind: 'compartment',
          roomId: furn.roomId,
          furnitureId: furn.id,
          compartmentId: comp.id,
        },
        clickables,
      );

      drawersOut.push({
        group: bayGroup,
        baseZ,
        currentOffset: 0,
        compartmentId: comp.id,
        furnitureId: furn.id,
        roomId: furn.roomId,
        highlightMeshes: [plank],
      });

      root.add(bayGroup);
    });
  } else {
    const w = isChest ? 1.05 : furn.category === 'nightstand' ? 0.8 : 1.15;
    const d = isChest ? 0.65 : 0.62;
    const h =
      furn.category === 'nightstand'
        ? 0.72
        : isChest
          ? 0.52
          : furn.category === 'wardrobe'
            ? 1.75
            : 1.18;
    const legH = 0.09;

    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, h - legH, d)),
      finish.secondary,
    );
    body.position.y = legH + (h - legH) / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    root.add(body);

    const topCap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.06, 0.06, d + 0.06)),
      finish.primary,
    );
    topCap.position.y = h + 0.01;
    topCap.castShadow = true;
    root.add(topCap);

    for (const fx of [-w / 2 + 0.08, w / 2 - 0.08]) {
      for (const fz of [-d / 2 + 0.08, d / 2 - 0.08]) {
        const foot = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.07, legH, 0.07)),
          finish.trim,
        );
        foot.position.set(fx, legH / 2, fz);
        root.add(foot);
      }
    }

    const slotCount = Math.min(comps.length, 5);
    const slotH = (h - legH - 0.08) / slotCount;
    const baseZ = d / 2;

    comps.slice(0, 5).forEach((comp, idx) => {
      const drawerGroup = new THREE.Group();
      const yPos = h - 0.05 - (idx + 0.5) * slotH;
      drawerGroup.position.set(0, yPos, baseZ);

      const tray = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w - 0.12, slotH - 0.05, d * 0.75)),
        finish.trim,
      );
      tray.position.z = -d * 0.37;
      drawerGroup.add(tray);

      const frontMat = finish.primary.clone();
      trackMat(frontMat);
      const front = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w - 0.08, slotH - 0.035, 0.045)),
        frontMat,
      );
      front.castShadow = true;
      drawerGroup.add(front);

      const handle = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.18, 0.032, 0.045)),
        mats.brassMat,
      );
      handle.position.set(0, 0, 0.036);
      drawerGroup.add(handle);

      const compItems = itemsInFurn.filter((i) => i.compartmentId === comp.id);
      populateDrawerItems(drawerGroup, compItems, idx, mats, trackGeo);

      tagInteractive(
        drawerGroup,
        {
          kind: 'compartment',
          roomId: furn.roomId,
          furnitureId: furn.id,
          compartmentId: comp.id,
        },
        clickables,
      );

      drawersOut.push({
        group: drawerGroup,
        baseZ,
        currentOffset: 0,
        compartmentId: comp.id,
        furnitureId: furn.id,
        roomId: furn.roomId,
        highlightMeshes: [front],
      });

      root.add(drawerGroup);
    });
  }

  tagInteractive(
    root,
    { kind: 'furniture', roomId: furn.roomId, furnitureId: furn.id },
    clickables,
  );
  return root;
}

function buildPottedPlant(
  scale: number,
  mats: DioramaMaterialLibrary,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Group {
  const plant = new THREE.Group();
  const pot = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.16 * scale, 0.12 * scale, 0.24 * scale, 16)),
    mats.terracottaMat,
  );
  pot.position.y = 0.12 * scale;
  pot.castShadow = true;
  plant.add(pot);

  const soil = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14 * scale, 0.14 * scale, 0.03 * scale, 14)),
    mats.plinthWoodMat,
  );
  soil.position.y = 0.23 * scale;
  plant.add(soil);

  const offsets: Array<[number, number, number, number]> = [
    [0, 0.42, 0, 0.2],
    [-0.1, 0.34, 0.06, 0.13],
    [0.11, 0.36, -0.05, 0.14],
    [0.03, 0.54, 0.03, 0.12],
  ];
  for (const [lx, ly, lz, r] of offsets) {
    const leaf = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(r * scale, 12, 12)),
      mats.leafMat,
    );
    leaf.position.set(lx * scale, ly * scale, lz * scale);
    leaf.castShadow = true;
    plant.add(leaf);
  }
  return plant;
}

function buildCottageWindow(
  w: number,
  h: number,
  withCurtains: boolean,
  mats: DioramaMaterialLibrary,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  windowGlassMatsOut: THREE.MeshStandardMaterial[],
): THREE.Group {
  const win = new THREE.Group();
  const frameMat = mats.getFinishMaterials('cream-linen').primary;
  const trimMat = mats.getFinishMaterials('classic-oak').primary;

  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      emissive: 0x93c5fd,
      emissiveIntensity: 0.25,
      roughness: 0.18,
      metalness: 0.08,
    }),
  );
  windowGlassMatsOut.push(glassMat);

  const pane = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(w - 0.08, h - 0.08, 0.03)),
    glassMat,
  );
  pane.position.z = 0.015;
  win.add(pane);

  // Outer frame + center mullions
  const barT = 0.055;
  const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, barT, 0.06)), frameMat);
  topBar.position.set(0, h / 2 - barT / 2, 0.03);
  const botBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.1, 0.065, 0.11)), trimMat);
  botBar.position.set(0, -h / 2 + 0.02, 0.05);
  const leftBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(barT, h, 0.06)), frameMat);
  leftBar.position.set(-w / 2 + barT / 2, 0, 0.03);
  const rightBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(barT, h, 0.06)), frameMat);
  rightBar.position.set(w / 2 - barT / 2, 0, 0.03);
  const vMull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, h - 0.06, 0.045)), frameMat);
  vMull.position.z = 0.032;
  const hMull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.06, 0.032, 0.045)), frameMat);
  hMull.position.z = 0.032;
  win.add(topBar, botBar, leftBar, rightBar, vMull, hMull);

  // Tiny flower box on windowsill
  const planter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(w * 0.56, 0.09, 0.09)),
    mats.terracottaMat,
  );
  planter.position.set(0, -h / 2 + 0.09, 0.08);
  win.add(planter);
  for (let i = -1; i <= 1; i++) {
    const bud = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.042, 10, 10)),
      i === 0 ? mats.tokenMats[1] : mats.leafMat,
    );
    bud.position.set(i * 0.1, -h / 2 + 0.15, 0.085);
    win.add(bud);
  }

  if (withCurtains) {
    for (const side of [-1, 1]) {
      const curtain = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.15, h + 0.06, 0.055)),
        mats.curtainMat,
      );
      curtain.position.set(side * (w / 2 + 0.04), 0, 0.045);
      win.add(curtain);
    }
  }

  return win;
}

function buildRoomDecor(
  room: RoomDoc,
  mats: DioramaMaterialLibrary,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  windowGlassMatsOut: THREE.MeshStandardMaterial[],
) {
  const decor = new THREE.Group();

  // Warm doormat inside the left-wall doorway
  const doorMat = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.42, 0.02, 0.72)),
    mats.getFinishMaterials('warm-walnut').primary,
  );
  doorMat.position.set(-ROOM_WIDTH / 2 + WALL_THICKNESS + 0.28, 0.025, 1.38);
  doorMat.receiveShadow = true;
  decor.add(doorMat);

  if (room.type === 'study') {
    const rug = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.35, 0.026, 1.85)),
      mats.rugMat,
    );
    rug.position.set(0.45, 0.026, -0.35);
    rug.receiveShadow = true;
    decor.add(rug);

    // Cottage window on left wall (behind the doorway)
    const leftWin = buildCottageWindow(0.95, 1.0, false, mats, trackGeo, trackMat, windowGlassMatsOut);
    leftWin.rotation.y = Math.PI / 2;
    leftWin.position.set(-ROOM_WIDTH / 2 + WALL_THICKNESS + 0.01, 1.72, -0.68);
    decor.add(leftWin);

    const f1 = buildWallFrame(0.42, 0.48, mats, 0xd9a74a, trackGeo, trackMat);
    f1.position.set(-1.35, 2.15, -ROOM_DEPTH / 2 + WALL_THICKNESS + 0.03);
    decor.add(f1);

    const f2 = buildWallFrame(0.42, 0.48, mats, 0x5c8b6d, trackGeo, trackMat);
    f2.position.set(-0.75, 2.25, -ROOM_DEPTH / 2 + WALL_THICKNESS + 0.03);
    decor.add(f2);

    const grid = buildWallOrganizerGrid(mats, trackGeo);
    grid.position.set(0.75, 1.95, -ROOM_DEPTH / 2 + WALL_THICKNESS + 0.03);
    decor.add(grid);

    const plant = buildPottedPlant(0.95, mats, trackGeo);
    plant.position.set(1.85, 0.02, -1.62);
    decor.add(plant);

    const crate = new THREE.Group();
    crate.position.set(1.55, 0, 1.25);
    crate.rotation.y = -0.25;
    const crateBox = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.62, 0.34, 0.46)),
      mats.getFinishMaterials('warm-walnut').primary,
    );
    crateBox.position.y = 0.17;
    crateBox.castShadow = true;
    crate.add(crateBox);
    const blockA = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.16, 0.16, 0.16)),
      mats.tokenMats[3],
    );
    blockA.position.set(-0.1, 0.36, 0);
    crate.add(blockA);
    const blockB = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.14, 0.14)),
      mats.tokenMats[0],
    );
    blockB.position.set(0.12, 0.35, 0.04);
    crate.add(blockB);
    decor.add(crate);
  } else if (room.type === 'bedroom') {
    const rug = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.45, 0.028, 1.95)),
      mats.rugMat,
    );
    rug.position.set(0.32, 0.025, 0.35);
    rug.receiveShadow = true;
    decor.add(rug);

    const bed = new THREE.Group();
    bed.position.set(-1.05, 0, -0.82);
    const bedFinish = mats.getFinishMaterials('classic-oak');
    const bedFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.42, 0.26, 2.0)),
      bedFinish.secondary,
    );
    bedFrame.position.y = 0.18;
    bedFrame.castShadow = true;
    bed.add(bedFrame);
    const headBoard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.46, 0.78, 0.12)),
      bedFinish.primary,
    );
    headBoard.position.set(0, 0.44, -0.95);
    headBoard.castShadow = true;
    bed.add(headBoard);
    const mattress = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.3, 0.18, 1.84)),
      mats.paperMat,
    );
    mattress.position.set(0, 0.35, 0.02);
    mattress.castShadow = true;
    bed.add(mattress);
    const blanket = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.34, 0.2, 1.18)),
      mats.getFinishMaterials('sage-painted').primary,
    );
    blanket.position.set(0, 0.36, 0.34);
    blanket.castShadow = true;
    bed.add(blanket);
    const throwRunner = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.36, 0.05, 0.38)),
      mats.terracottaMat,
    );
    throwRunner.position.set(0, 0.45, 0.65);
    bed.add(throwRunner);
    for (const px of [-0.32, 0.32]) {
      const pillow = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.54, 0.12, 0.34)),
        mats.paperMat,
      );
      pillow.position.set(px, 0.49, -0.66);
      pillow.castShadow = true;
      bed.add(pillow);
    }
    decor.add(bed);

    const win = buildCottageWindow(0.95, 1.02, true, mats, trackGeo, trackMat, windowGlassMatsOut);
    win.position.set(0.32, 1.8, -ROOM_DEPTH / 2 + WALL_THICKNESS + 0.02);
    decor.add(win);

    const art = buildWallFrame(0.55, 0.45, mats, 0x739183, trackGeo, trackMat);
    art.position.set(-1.15, 1.95, -ROOM_DEPTH / 2 + WALL_THICKNESS + 0.03);
    decor.add(art);

    // Tall corner plant + standing mirror
    const plant = buildPottedPlant(1.05, mats, trackGeo);
    plant.position.set(1.78, 0.02, 1.48);
    decor.add(plant);

    const mirrorGroup = new THREE.Group();
    mirrorGroup.position.set(1.88, 0.02, -0.65);
    mirrorGroup.rotation.y = -0.38;
    const mirrorFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.46, 1.28, 0.06)),
      mats.getFinishMaterials('classic-oak').primary,
    );
    mirrorFrame.position.y = 0.72;
    mirrorFrame.castShadow = true;
    mirrorGroup.add(mirrorFrame);
    const mirrorGlass = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.36, 1.16, 0.02)),
      mats.steelMat,
    );
    mirrorGlass.position.set(0, 0.72, 0.03);
    mirrorGroup.add(mirrorGlass);
    decor.add(mirrorGroup);
  } else if (room.type === 'kitchen') {
    const runner = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.25, 0.025, 2.0)),
      mats.rugMat,
    );
    runner.position.set(-0.22, 0.025, -0.15);
    runner.receiveShadow = true;
    decor.add(runner);

    // Detailed Kitchenette Counter + Sink + Stove + Backsplash
    const counter = new THREE.Group();
    counter.position.set(-1.38, 0, -0.68);
    const base = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.02, 0.86, 2.04)),
      mats.getFinishMaterials('cream-linen').primary,
    );
    base.position.y = 0.43;
    base.castShadow = true;
    base.receiveShadow = true;
    counter.add(base);
    const top = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.08, 0.07, 2.1)),
      mats.getFinishMaterials('classic-oak').primary,
    );
    top.position.y = 0.89;
    top.castShadow = true;
    counter.add(top);

    // Ceramic tile backsplash along the left wall behind the counter
    const backsplash = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.05, 0.65, 2.05)),
      mats.backsplashMat,
    );
    backsplash.position.set(-0.52, 1.24, 0);
    counter.add(backsplash);

    // Stainless sink basin + brass faucet
    const sink = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.46, 0.04, 0.56)),
      mats.steelMat,
    );
    sink.position.set(0.05, 0.925, 0.48);
    counter.add(sink);
    const faucetStem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.18, 10)),
      mats.brassMat,
    );
    faucetStem.position.set(-0.22, 1.01, 0.48);
    counter.add(faucetStem);
    const faucetSpout = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.025, 0.025)),
      mats.brassMat,
    );
    faucetSpout.position.set(-0.16, 1.09, 0.48);
    counter.add(faucetSpout);

    // 2-burner cooktop + copper pot & terracotta kettle
    const stove = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.56, 0.025, 0.68)),
      mats.lampShadeMat,
    );
    stove.position.set(0.05, 0.935, -0.45);
    counter.add(stove);

    const kettle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.2, 16)),
      mats.terracottaMat,
    );
    kettle.position.set(0.08, 1.04, -0.32);
    kettle.castShadow = true;
    counter.add(kettle);
    decor.add(counter);

    // Floating oak spice & dish shelf on the left wall
    const spiceShelf = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.28, 0.05, 1.45)),
      mats.getFinishMaterials('classic-oak').primary,
    );
    spiceShelf.position.set(-ROOM_WIDTH / 2 + WALL_THICKNESS + 0.16, 1.88, -0.68);
    spiceShelf.castShadow = true;
    decor.add(spiceShelf);
    for (let j = 0; j < 4; j++) {
      const jar = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 12)),
        mats.tokenMats[j % mats.tokenMats.length],
      );
      jar.position.set(-ROOM_WIDTH / 2 + WALL_THICKNESS + 0.16, 1.97, -1.1 + j * 0.28);
      jar.castShadow = true;
      decor.add(jar);
    }

    // Sunny back-wall cottage window + framed print
    const kitchenWin = buildCottageWindow(1.05, 1.0, false, mats, trackGeo, trackMat, windowGlassMatsOut);
    kitchenWin.position.set(-0.25, 1.82, -ROOM_DEPTH / 2 + WALL_THICKNESS + 0.02);
    decor.add(kitchenWin);

    const art = buildWallFrame(0.46, 0.42, mats, 0xc26c52, trackGeo, trackMat);
    art.position.set(-1.35, 1.95, -ROOM_DEPTH / 2 + WALL_THICKNESS + 0.03);
    decor.add(art);

    // Round Oak Bistro Table + 2 Wooden Stools in front-right area
    const bistro = new THREE.Group();
    bistro.position.set(1.18, 0, 1.05);
    const tableTop = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.52, 0.52, 0.06, 24)),
      mats.getFinishMaterials('classic-oak').primary,
    );
    tableTop.position.y = 0.72;
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    bistro.add(tableTop);
    const tablePillar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 0.7, 14)),
      mats.getFinishMaterials('classic-oak').trim,
    );
    tablePillar.position.y = 0.35;
    tablePillar.castShadow = true;
    bistro.add(tablePillar);
    const tableBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.28, 0.32, 0.05, 18)),
      mats.getFinishMaterials('classic-oak').trim,
    );
    tableBase.position.y = 0.025;
    bistro.add(tableBase);

    // Bowl & warm mug on table
    const fruitBowl = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.16, 0.1, 0.08, 16)),
      mats.paperMat,
    );
    fruitBowl.position.set(-0.08, 0.79, -0.04);
    bistro.add(fruitBowl);
    const orange = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.06, 12, 12)),
      mats.tokenMats[0],
    );
    orange.position.set(-0.06, 0.84, -0.02);
    bistro.add(orange);

    for (const [sx, sz] of [[-0.64, 0.15], [0.58, -0.22]]) {
      const stool = new THREE.Group();
      stool.position.set(sx, 0, sz);
      const seat = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 16)),
        mats.getFinishMaterials('sage-painted').primary,
      );
      seat.position.y = 0.46;
      seat.castShadow = true;
      stool.add(seat);
      const leg = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.045, 0.07, 0.45, 12)),
        mats.getFinishMaterials('classic-oak').trim,
      );
      leg.position.y = 0.225;
      leg.castShadow = true;
      stool.add(leg);
      bistro.add(stool);
    }
    decor.add(bistro);

    const plant = buildPottedPlant(0.88, mats, trackGeo);
    plant.position.set(1.85, 0.02, -1.62);
    decor.add(plant);
  } else {
    const rug = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.25, 0.03, 1.8)),
      mats.rugMat,
    );
    rug.position.set(0.25, 0.025, 0.25);
    rug.receiveShadow = true;
    decor.add(rug);

    const win = buildCottageWindow(0.95, 1.0, false, mats, trackGeo, trackMat, windowGlassMatsOut);
    win.position.set(0.4, 1.8, -ROOM_DEPTH / 2 + WALL_THICKNESS + 0.02);
    decor.add(win);

    const art = buildWallFrame(0.55, 0.45, mats, 0xd9a74a, trackGeo, trackMat);
    art.position.set(-1.05, 1.9, -ROOM_DEPTH / 2 + WALL_THICKNESS + 0.03);
    decor.add(art);

    const plant = buildPottedPlant(1.0, mats, trackGeo);
    plant.position.set(1.68, 0.02, 1.38);
    decor.add(plant);
  }

  return decor;
}

/**
 * Builds the garden base, wooden deck, porch steps, structural support columns,
 * upper connecting walkway, and wooden stairs connecting Floor 0 and Floor 1.
 */
function buildHouseArchitecture(
  placedRooms: Array<{ room: RoomDoc; cx: number; cy: number; cz: number }>,
  mats: DioramaMaterialLibrary,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Group {
  const arch = new THREE.Group();
  if (placedRooms.length === 0) return arch;

  const groundPlaced = placedRooms.filter((p) => p.cy < 0.5);
  const upperPlaced = placedRooms.filter((p) => p.cy >= 0.5);
  const hasTwoFloors = groundPlaced.length > 0 && upperPlaced.length > 0;

  const groundMinX =
    groundPlaced.length > 0
      ? Math.min(...groundPlaced.map((p) => p.cx)) - ROOM_WIDTH / 2
      : Math.min(...placedRooms.map((p) => p.cx)) - ROOM_WIDTH / 2;
  const groundMaxX =
    groundPlaced.length > 0
      ? Math.max(...groundPlaced.map((p) => p.cx)) + ROOM_WIDTH / 2
      : Math.max(...placedRooms.map((p) => p.cx)) + ROOM_WIDTH / 2;

  const upperMinX =
    upperPlaced.length > 0
      ? Math.min(...upperPlaced.map((p) => p.cx)) - ROOM_WIDTH / 2
      : groundMinX;
  const upperMaxX =
    upperPlaced.length > 0
      ? Math.max(...upperPlaced.map((p) => p.cx)) + ROOM_WIDTH / 2
      : groundMaxX;
  const upperY = upperPlaced.length > 0 ? upperPlaced[0].cy : 0;

  const oakMat = mats.getFinishMaterials('classic-oak').primary;
  const beamMat = mats.getFinishMaterials('warm-walnut').primary;
  const railMat = mats.getFinishMaterials('cream-linen').primary;

  const isLStairLayout = hasTwoFloors && upperMaxX > groundMaxX + 1.1;
  const stairRightReach = hasTwoFloors
    ? isLStairLayout
      ? upperMaxX + 1.05
      : Math.max(groundMaxX, upperMaxX) + 1.15
    : groundMaxX;

  const minFootX = Math.min(groundMinX, upperMinX) - 0.55;
  const maxFootX = Math.max(groundMaxX, upperMaxX, stairRightReach) + 0.55;
  const footSpanX = maxFootX - minFootX;
  const footCenterX = (minFootX + maxFootX) / 2;
  const footDepthZ = ROOM_DEPTH + 1.15;

  // Wooden Terrace Deck beneath Ground Floor
  const deck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(footSpanX, 0.14, footDepthZ)),
    mats.plinthWoodMat,
  );
  deck.position.set(footCenterX, -PLINTH_HEIGHT - 0.07, 0.12);
  deck.receiveShadow = true;
  deck.castShadow = true;
  arch.add(deck);

  // Sage Garden Lawn Base underneath the deck
  const lawn = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(footSpanX + 1.25, 0.18, footDepthZ + 1.25)),
    mats.grassMat,
  );
  lawn.position.set(footCenterX, -PLINTH_HEIGHT - 0.23, 0.18);
  lawn.receiveShadow = true;
  arch.add(lawn);

  // Front Porch Stone Steps centered in front of the ground floor
  const porchCenterX = (groundMinX + groundMaxX) / 2;
  const step1 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.7, 0.15, 0.55)),
    mats.stoneStepMat,
  );
  step1.position.set(porchCenterX, -PLINTH_HEIGHT - 0.07, ROOM_DEPTH / 2 + 0.88);
  step1.castShadow = true;
  step1.receiveShadow = true;
  arch.add(step1);

  const step2 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.9, 0.12, 0.45)),
    mats.stoneStepMat,
  );
  step2.position.set(porchCenterX, -PLINTH_HEIGHT + 0.03, ROOM_DEPTH / 2 + 0.52);
  step2.castShadow = true;
  step2.receiveShadow = true;
  arch.add(step2);

  // Garden Potted Shrubs flanking the front porch
  for (const sx of [porchCenterX - 1.32, porchCenterX + 1.32]) {
    const shrub = buildPottedPlant(0.9, mats, trackGeo);
    shrub.position.set(sx, -PLINTH_HEIGHT, ROOM_DEPTH / 2 + 0.42);
    arch.add(shrub);
  }

  if (!hasTwoFloors) {
    return arch;
  }

  // Structural Timber Support Posts & Beams under overhanging upper rooms
  const colHeight = upperY - PLINTH_HEIGHT + PLINTH_HEIGHT;
  const colY = -PLINTH_HEIGHT + colHeight / 2;
  const beamY = upperY - PLINTH_HEIGHT - 0.09;

  if (upperMinX < groundMinX - 0.4) {
    const postXs = [upperMinX + 0.22, groundMinX - 0.22];
    for (const px of postXs) {
      for (const pz of [-ROOM_DEPTH / 2 + 0.24, ROOM_DEPTH / 2 - 0.24]) {
        const post = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.18, colHeight, 0.18)),
          beamMat,
        );
        post.position.set(px, colY, pz);
        post.castShadow = true;
        post.receiveShadow = true;
        arch.add(post);
      }
    }
    const leftBeamW = groundMinX - upperMinX + 0.2;
    for (const pz of [-ROOM_DEPTH / 2 + 0.24, ROOM_DEPTH / 2 - 0.24]) {
      const beam = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(leftBeamW, 0.18, 0.22)),
        beamMat,
      );
      beam.position.set((upperMinX + groundMinX) / 2, beamY, pz);
      beam.castShadow = true;
      arch.add(beam);
    }
  }

  if (upperMaxX > groundMaxX + 0.4) {
    const px = upperMaxX - 0.22;
    for (const pz of [-ROOM_DEPTH / 2 + 0.24, ROOM_DEPTH / 2 - 0.24]) {
      const post = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.18, colHeight, 0.18)),
        beamMat,
      );
      post.position.set(px, colY, pz);
      post.castShadow = true;
      post.receiveShadow = true;
      arch.add(post);
    }
    const rightBeamW = upperMaxX - groundMaxX + 0.2;
    for (const pz of [-ROOM_DEPTH / 2 + 0.24, ROOM_DEPTH / 2 - 0.24]) {
      const beam = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(rightBeamW, 0.18, 0.22)),
        beamMat,
      );
      beam.position.set((groundMaxX + upperMaxX) / 2, beamY, pz);
      beam.castShadow = true;
      arch.add(beam);
    }
  }

  // Upper Floor Connecting Hallway Bridge between adjacent upper rooms
  if (upperPlaced.length > 1) {
    for (let i = 0; i < upperPlaced.length - 1; i++) {
      const leftR = upperPlaced[i];
      const rightR = upperPlaced[i + 1];
      const gapStart = leftR.cx + ROOM_WIDTH / 2;
      const gapEnd = rightR.cx - ROOM_WIDTH / 2;
      const gapW = gapEnd - gapStart;
      if (gapW > 0.05) {
        const bridgeDeck = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(gapW + 0.08, PLINTH_HEIGHT, ROOM_DEPTH - 0.4)),
          mats.plinthWoodMat,
        );
        bridgeDeck.position.set((gapStart + gapEnd) / 2, upperY - PLINTH_HEIGHT / 2, 0);
        bridgeDeck.castShadow = true;
        bridgeDeck.receiveShadow = true;
        arch.add(bridgeDeck);

        const bridgeTop = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(gapW + 0.06, 0.04, ROOM_DEPTH - 0.46)),
          oakMat,
        );
        bridgeTop.position.set((gapStart + gapEnd) / 2, upperY + 0.01, 0);
        bridgeTop.receiveShadow = true;
        arch.add(bridgeTop);

        const bridgeRail = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(gapW + 0.06, 0.72, 0.08)),
          railMat,
        );
        bridgeRail.position.set((gapStart + gapEnd) / 2, upperY + 0.36, -ROOM_DEPTH / 2 + 0.26);
        bridgeRail.castShadow = true;
        arch.add(bridgeRail);
      }
    }
  }

  // Helper to build a straight flight of wooden steps + stringer + handrail
  const addStairFlight = (
    startX: number,
    startY: number,
    startZ: number,
    endX: number,
    endY: number,
    endZ: number,
    steps: number,
    width: number,
  ) => {
    const dx = endX - startX;
    const dy = endY - startY;
    const dz = endZ - startZ;
    const runTotal = Math.hypot(dx, dz);
    const angleY = Math.atan2(dx, dz);

    const flight = new THREE.Group();
    flight.position.set(startX, startY, startZ);
    flight.rotation.y = angleY;

    const stepRun = runTotal / steps;
    const stepRise = dy / steps;

    for (let s = 0; s < steps; s++) {
      const sy = (s + 0.5) * stepRise;
      const sz = (s + 0.5) * stepRun;

      const riser = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width - 0.06, stepRise, stepRun * 0.92)),
        mats.riserMat,
      );
      riser.position.set(0, sy - 0.02, sz);
      riser.castShadow = true;
      riser.receiveShadow = true;
      flight.add(riser);

      const tread = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width, 0.055, stepRun + 0.05)),
        oakMat,
      );
      tread.position.set(0, (s + 1) * stepRise - 0.02, sz + 0.015);
      tread.castShadow = true;
      tread.receiveShadow = true;
      flight.add(tread);
    }

    // Left & Right Handrails + Balusters
    const slopeLen = Math.hypot(runTotal, dy);
    const slopePitch = Math.atan2(dy, runTotal);
    const railHeight = 0.72;

    for (const side of [-1, 1]) {
      const rx = side * (width / 2 - 0.04);
      const railBar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.065, 0.065, slopeLen + 0.08)),
        beamMat,
      );
      railBar.position.set(rx, dy / 2 + railHeight, runTotal / 2);
      railBar.rotation.x = -slopePitch;
      railBar.castShadow = true;
      flight.add(railBar);

      for (let b = 0; b <= steps; b += 2) {
        const frac = b / steps;
        const post = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.05, railHeight, 0.05)),
          railMat,
        );
        post.position.set(rx, frac * dy + railHeight / 2, frac * runTotal);
        post.castShadow = true;
        flight.add(post);
      }
    }

    arch.add(flight);
  };

  if (isLStairLayout) {
    // Cozy wooden garden bench under the covered left patio (beneath Study)
    if (upperMinX < groundMinX - 1.0) {
      const bench = new THREE.Group();
      bench.position.set((upperMinX + groundMinX) / 2, -PLINTH_HEIGHT, 0.25);
      const bSeat = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.35, 0.08, 0.48)),
        oakMat,
      );
      bSeat.position.y = 0.42;
      bSeat.castShadow = true;
      bench.add(bSeat);
      const bBack = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.35, 0.44, 0.07)),
        oakMat,
      );
      bBack.position.set(0, 0.68, -0.2);
      bBack.castShadow = true;
      bench.add(bBack);
      for (const lx of [-0.56, 0.56]) {
        const bLeg = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.09, 0.42, 0.44)),
          beamMat,
        );
        bLeg.position.set(lx, 0.21, 0);
        bLeg.castShadow = true;
        bench.add(bLeg);
      }
      arch.add(bench);
    }

    // 2-Flight L-Shaped Wooden Staircase:
    // Flight 1 climbs +X beside Kitchen to an outer Mid-Landing;
    // Flight 2 turns 90 deg (-Z) outside Bedroom up to the Upper Veranda Landing.
    const f1StartX = groundMaxX + 0.56;
    const f1EndX = upperMaxX + 0.08;
    const stairZ = 1.44;
    const midY = upperY * 0.5;

    // Ground stair entry pad sitting on deck so Step 1 aligns with ground floor y = 0
    const entryPad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.62, PLINTH_HEIGHT, 0.94)),
      mats.plinthWoodMat,
    );
    entryPad.position.set(f1StartX - 0.28, -PLINTH_HEIGHT / 2, stairZ);
    entryPad.castShadow = true;
    entryPad.receiveShadow = true;
    arch.add(entryPad);

    addStairFlight(f1StartX, 0, stairZ, f1EndX, midY, stairZ, 6, 0.84);

    // Mid-Landing Platform (completely outside Bedroom's right edge)
    const midW = 0.98;
    const midD = 0.96;
    const midCenterX = f1EndX + midW / 2;
    const midCenterZ = stairZ;
    const midDeck = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(midW, 0.16, midD)),
      mats.plinthWoodMat,
    );
    midDeck.position.set(midCenterX, midY - 0.08, midCenterZ);
    midDeck.castShadow = true;
    midDeck.receiveShadow = true;
    arch.add(midDeck);

    const midTop = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(midW - 0.04, 0.04, midD - 0.04)),
      oakMat,
    );
    midTop.position.set(midCenterX, midY + 0.01, midCenterZ);
    midTop.receiveShadow = true;
    arch.add(midTop);

    // Posts supporting Mid-Landing down to ground deck
    const midPostH = midY + PLINTH_HEIGHT - 0.12;
    for (const px of [midCenterX - midW / 2 + 0.09, midCenterX + midW / 2 - 0.09]) {
      for (const pz of [midCenterZ - midD / 2 + 0.09, midCenterZ + midD / 2 - 0.09]) {
        const p = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.12, midPostH, 0.12)),
          beamMat,
        );
        p.position.set(px, -PLINTH_HEIGHT + midPostH / 2, pz);
        p.castShadow = true;
        arch.add(p);
      }
    }

    // Mid-Landing Guardrails (outer right + front edges)
    const midRightRail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.06, 0.72, midD)),
      railMat,
    );
    midRightRail.position.set(midCenterX + midW / 2 - 0.04, midY + 0.36, midCenterZ);
    arch.add(midRightRail);
    const midFrontRail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(midW, 0.72, 0.06)),
      railMat,
    );
    midFrontRail.position.set(midCenterX, midY + 0.36, midCenterZ + midD / 2 - 0.04);
    arch.add(midFrontRail);

    // Flight 2 turning 90 deg (-Z) outside Bedroom up to Upper Veranda Landing
    const f2StartZ = midCenterZ - midD / 2;
    const f2EndZ = -0.92;
    addStairFlight(midCenterX, midY, f2StartZ, midCenterX, upperY, f2EndZ, 6, 0.84);

    // Upper Veranda Landing flush with Bedroom's right edge at y = upperY
    const topW = 1.06;
    const topD = 1.24;
    const topCenterX = upperMaxX + topW / 2 - 0.02;
    const topCenterZ = f2EndZ - topD / 2;
    const topLanding = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(topW, PLINTH_HEIGHT, topD)),
      mats.plinthWoodMat,
    );
    topLanding.position.set(topCenterX, upperY - PLINTH_HEIGHT / 2, topCenterZ);
    topLanding.castShadow = true;
    topLanding.receiveShadow = true;
    arch.add(topLanding);

    const topLandingFloor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(topW - 0.06, 0.04, topD - 0.06)),
      oakMat,
    );
    topLandingFloor.position.set(topCenterX, upperY + 0.01, topCenterZ);
    topLandingFloor.receiveShadow = true;
    arch.add(topLandingFloor);

    // Support columns under Upper Veranda
    const topPostH = upperY;
    for (const pz of [topCenterZ - topD / 2 + 0.12, topCenterZ + topD / 2 - 0.12]) {
      const p = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.14, topPostH, 0.14)),
        beamMat,
      );
      p.position.set(topCenterX + topW / 2 - 0.12, -PLINTH_HEIGHT + topPostH / 2, pz);
      p.castShadow = true;
      arch.add(p);
    }

    // Upper Veranda Guardrail (outer right & back edges) + Potted Plant
    const outerBalconyRail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.06, 0.72, topD)),
      railMat,
    );
    outerBalconyRail.position.set(topCenterX + topW / 2 - 0.05, upperY + 0.36, topCenterZ);
    arch.add(outerBalconyRail);

    const backBalconyRail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(topW, 0.72, 0.06)),
      railMat,
    );
    backBalconyRail.position.set(topCenterX, upperY + 0.36, topCenterZ - topD / 2 + 0.05);
    arch.add(backBalconyRail);

    const balconyPlant = buildPottedPlant(0.75, mats, trackGeo);
    balconyPlant.position.set(topCenterX + 0.18, upperY + 0.03, topCenterZ - 0.25);
    arch.add(balconyPlant);
  } else {
    // Straight Side Exterior Staircase when ground floor is as wide as or wider than upper floor
    const stairX = Math.max(groundMaxX, upperMaxX) + 0.62;
    const entryPad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.96, PLINTH_HEIGHT, 0.65)),
      mats.plinthWoodMat,
    );
    entryPad.position.set(stairX, -PLINTH_HEIGHT / 2, 1.95);
    arch.add(entryPad);

    addStairFlight(stairX, 0, 1.65, stairX, upperY, -1.15, 10, 0.86);

    const bridgeW = stairX + 0.45 - upperMaxX;
    const topLanding = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bridgeW + 0.1, PLINTH_HEIGHT, 1.1)),
      mats.plinthWoodMat,
    );
    topLanding.position.set(upperMaxX + bridgeW / 2, upperY - PLINTH_HEIGHT / 2, -1.68);
    topLanding.castShadow = true;
    arch.add(topLanding);

    const topFloor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bridgeW + 0.04, 0.04, 1.04)),
      oakMat,
    );
    topFloor.position.set(upperMaxX + bridgeW / 2, upperY + 0.01, -1.68);
    arch.add(topFloor);

    const sidePost = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, upperY, 0.14)),
      beamMat,
    );
    sidePost.position.set(stairX + 0.35, -PLINTH_HEIGHT + upperY / 2, -2.1);
    sidePost.castShadow = true;
    arch.add(sidePost);
  }

  return arch;
}

export function buildHouse3DScene(
  rooms: RoomDoc[],
  furniture: FurnitureDoc[],
  items: InventoryItemDoc[],
  mats: DioramaMaterialLibrary,
): BuiltHouseScene {
  const disposables: Array<{ dispose: () => void }> = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const root = new THREE.Group();
  const roofGroup = new THREE.Group();
  const drawers: AnimatedDrawerHandle[] = [];
  const doors: AnimatedDoorHandle[] = [];
  const lamps: RoomLampHandle[] = [];
  const windowGlassMats: THREE.MeshStandardMaterial[] = [];
  const roomRings: RoomSelectionRing[] = [];
  const roomCenters = new Map<string, THREE.Vector3>();
  const clickables: THREE.Object3D[] = [];

  const sortedRooms = [...rooms].sort((a, b) => {
    if (a.floor !== b.floor) return a.floor - b.floor;
    return a.gridSlot - b.gridSlot;
  });

  const groundRooms = sortedRooms.filter((r) => r.floor === 0);
  const upperRooms = sortedRooms.filter((r) => r.floor >= 1);

  const spacingX = ROOM_WIDTH + 0.55;
  const floorHeightY = ROOM_HEIGHT + PLINTH_HEIGHT + 0.22;

  const placedRooms: Array<{ room: RoomDoc; cx: number; cy: number; cz: number }> = [];

  const placeRow = (rowRooms: RoomDoc[], levelIndex: number) => {
    const count = rowRooms.length;
    rowRooms.forEach((room, idx) => {
      const cx = (idx - (count - 1) / 2) * spacingX;
      const cy = levelIndex * floorHeightY;
      const cz = 0;
      placedRooms.push({ room, cx, cy, cz });
    });
  };

  if (groundRooms.length > 0 && upperRooms.length > 0) {
    placeRow(groundRooms, 0);
    placeRow(upperRooms, 1);
  } else if (upperRooms.length > 0) {
    placeRow(upperRooms, 0);
  } else {
    placeRow(groundRooms, 0);
  }

  for (const { room, cx, cy, cz } of placedRooms) {
    const roomGroup = new THREE.Group();
    roomGroup.position.set(cx, cy, cz);
    roomCenters.set(room.id, new THREE.Vector3(cx, cy + 1.2, cz));

    // Plinth & Floor
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(ROOM_WIDTH, PLINTH_HEIGHT, ROOM_DEPTH)),
      mats.plinthWoodMat,
    );
    plinth.position.y = -PLINTH_HEIGHT / 2;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    roomGroup.add(plinth);

    const floorSlab = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(ROOM_WIDTH - 0.14, 0.03, ROOM_DEPTH - 0.14)),
      mats.getFloorTintMaterial(room.floorColor),
    );
    floorSlab.position.y = 0.005;
    floorSlab.receiveShadow = true;
    roomGroup.add(floorSlab);

    // Cutaway Walls
    const wallMat = mats.getWallMaterial(room.wallColor);

    const backWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(ROOM_WIDTH, ROOM_HEIGHT, WALL_THICKNESS)),
      wallMat,
    );
    backWall.position.set(0, ROOM_HEIGHT / 2, -ROOM_DEPTH / 2 + WALL_THICKNESS / 2);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    roomGroup.add(backWall);

    const leftWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(WALL_THICKNESS, ROOM_HEIGHT, ROOM_DEPTH)),
      wallMat,
    );
    leftWall.position.set(-ROOM_WIDTH / 2 + WALL_THICKNESS / 2, ROOM_HEIGHT / 2, 0);
    leftWall.castShadow = true;
    leftWall.receiveShadow = true;
    roomGroup.add(leftWall);

    const capBack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(ROOM_WIDTH + 0.04, 0.09, WALL_THICKNESS + 0.04)),
      mats.wallTrimMat,
    );
    capBack.position.set(0, ROOM_HEIGHT + 0.045, -ROOM_DEPTH / 2 + WALL_THICKNESS / 2);
    roomGroup.add(capBack);

    const capLeft = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(WALL_THICKNESS + 0.04, 0.09, ROOM_DEPTH + 0.04)),
      mats.wallTrimMat,
    );
    capLeft.position.set(-ROOM_WIDTH / 2 + WALL_THICKNESS / 2, ROOM_HEIGHT + 0.045, 0);
    roomGroup.add(capLeft);

    const baseBack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(ROOM_WIDTH - WALL_THICKNESS, 0.14, 0.04)),
      mats.baseboardMat,
    );
    baseBack.position.set(WALL_THICKNESS / 2, 0.08, -ROOM_DEPTH / 2 + WALL_THICKNESS + 0.02);
    roomGroup.add(baseBack);

    const baseLeft = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.04, 0.14, ROOM_DEPTH - WALL_THICKNESS)),
      mats.baseboardMat,
    );
    baseLeft.position.set(-ROOM_WIDTH / 2 + WALL_THICKNESS + 0.02, 0.08, WALL_THICKNESS / 2);
    roomGroup.add(baseLeft);

    // Interactive 3D Wooden Door on the Left Wall (clear of furniture in front-left!)
    const door = buildRoomDoor(room.id, mats, trackGeo, doors, clickables);
    door.position.set(-ROOM_WIDTH / 2 + WALL_THICKNESS, 0.02, 1.38);
    roomGroup.add(door);

    // Corner Pendant Edison Lamp
    const bulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff3d1,
        emissive: 0xffb84d,
        emissiveIntensity: room.lampOn ? 1.1 : 0.05,
        roughness: 0.15,
      }),
    );
    const cornerMount = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.1, 16)),
      mats.brassMat,
    );
    cornerMount.position.set(
      -ROOM_WIDTH / 2 + 0.42,
      ROOM_HEIGHT - 0.15,
      -ROOM_DEPTH / 2 + 0.42,
    );
    roomGroup.add(cornerMount);

    const bulbMesh = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.16, 18, 18)),
      bulbMat,
    );
    bulbMesh.position.set(
      -ROOM_WIDTH / 2 + 0.42,
      ROOM_HEIGHT - 0.34,
      -ROOM_DEPTH / 2 + 0.42,
    );
    roomGroup.add(bulbMesh);

    const roomPointLight = new THREE.PointLight(0xffb85c, room.lampOn ? 2.2 : 0, 7.5, 1.8);
    roomPointLight.position.set(
      -ROOM_WIDTH / 2 + 0.65,
      ROOM_HEIGHT - 0.45,
      -ROOM_DEPTH / 2 + 0.65,
    );
    roomGroup.add(roomPointLight);

    // Selection Halo Ring
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
      }),
    );
    const ringMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(ROOM_WIDTH + 0.28, ROOM_DEPTH + 0.28)),
      ringMat,
    );
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = -PLINTH_HEIGHT - 0.01;
    roomGroup.add(ringMesh);
    roomRings.push({ roomId: room.id, mesh: ringMesh, mat: ringMat });

    tagInteractive(plinth, { kind: 'room', roomId: room.id }, clickables);
    tagInteractive(floorSlab, { kind: 'room', roomId: room.id }, clickables);
    tagInteractive(backWall, { kind: 'room', roomId: room.id }, clickables);
    tagInteractive(leftWall, { kind: 'room', roomId: room.id }, clickables);

    const decor = buildRoomDecor(room, mats, trackGeo, trackMat, windowGlassMats);
    roomGroup.add(decor);

    // Furniture inside room (positioned cleanly away from the left-front doorway!)
    const roomFurn = furniture.filter((f) => f.roomId === room.id);
    const deskBulbMats: THREE.MeshStandardMaterial[] = [];

    const defaultSlots: Array<[number, number, number]> = [
      [0.65, -0.78, 0],
      [-1.18, -1.18, Math.PI / 2],
      [1.15, 0.95, -Math.PI / 4],
      [0.15, 1.15, 0],
    ];

    roomFurn.forEach((furn, fIdx) => {
      const furnItems = items.filter((i) => i.furnitureId === furn.id);
      const furnGroup = buildFurniturePiece(
        furn,
        furnItems,
        mats,
        trackGeo,
        trackMat,
        drawers,
        deskBulbMats,
        clickables,
      );

      if (fIdx < defaultSlots.length) {
        const [fx, fz, rotY] = defaultSlots[fIdx];
        if (room.type === 'bedroom' && fIdx === 0) {
          furnGroup.position.set(1.05, 0.02, -1.25);
          furnGroup.rotation.y = 0;
        } else if (room.type === 'kitchen') {
          const kitchenSlots: Array<[number, number, number]> = [
            [0.85, -1.25, 0],
            [1.62, -0.35, -Math.PI / 2],
            [-0.15, 1.25, 0],
            [-0.35, -1.25, 0],
          ];
          const [kx, kz, kRot] = kitchenSlots[fIdx];
          furnGroup.position.set(kx, 0.02, kz);
          furnGroup.rotation.y = kRot;
        } else {
          furnGroup.position.set(fx, 0.02, fz);
          furnGroup.rotation.y = rotY;
        }
      } else {
        const mappedX = ((furn.x / 100) - 0.5) * (ROOM_WIDTH - 1.8) + 0.35;
        const mappedZ = ((furn.y / 100) - 0.5) * (ROOM_DEPTH - 1.8);
        furnGroup.position.set(mappedX, 0.02, mappedZ);
      }

      roomGroup.add(furnGroup);
    });

    lamps.push({
      roomId: room.id,
      pointLight: roomPointLight,
      bulbMat,
      deskBulbMats,
      lampOn: room.lampOn,
    });

    root.add(roomGroup);
  }

  const archGroup = buildHouseArchitecture(placedRooms, mats, trackGeo);
  root.add(archGroup);

  if (placedRooms.length > 0) {
    const maxY = Math.max(...placedRooms.map((p) => p.cy)) + ROOM_HEIGHT + 0.14;
    const minX = Math.min(...placedRooms.map((p) => p.cx)) - ROOM_WIDTH / 2 - 0.25;
    const maxX = Math.max(...placedRooms.map((p) => p.cx)) + ROOM_WIDTH / 2 + 0.25;
    const spanW = maxX - minX;
    const midX = (minX + maxX) / 2;

    const roofShape = new THREE.Shape();
    const halfD = ROOM_DEPTH / 2 + 0.35;
    roofShape.moveTo(-halfD, 0);
    roofShape.lineTo(0, 1.45);
    roofShape.lineTo(halfD, 0);
    roofShape.closePath();

    const roofGeo = trackGeo(
      new THREE.ExtrudeGeometry(roofShape, {
        depth: spanW,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.05,
        bevelSegments: 2,
      }),
    );
    roofGeo.rotateY(Math.PI / 2);
    roofGeo.translate(-spanW / 2, 0, 0);

    const roofMesh = new THREE.Mesh(roofGeo, mats.terracottaMat);
    roofMesh.position.set(midX, maxY, 0);
    roofMesh.castShadow = true;
    roofMesh.receiveShadow = true;
    roofGroup.add(roofMesh);

    const chimney = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.55, 0.95, 0.55)),
      mats.wallTrimMat,
    );
    chimney.position.set(midX + spanW * 0.24, maxY + 1.05, -0.5);
    chimney.castShadow = true;
    roofGroup.add(chimney);

    roofGroup.visible = false;
    root.add(roofGroup);
  }

  return {
    root,
    roofGroup,
    drawers,
    doors,
    lamps,
    windowGlassMats,
    roomRings,
    roomCenters,
    clickables,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
