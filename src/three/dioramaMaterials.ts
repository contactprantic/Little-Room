import * as THREE from 'three';
import type { IllustrationStyle } from '../types/inventory';

export interface DioramaMaterialLibrary {
  floorPlankMat: THREE.MeshStandardMaterial;
  plinthWoodMat: THREE.MeshStandardMaterial;
  wallTrimMat: THREE.MeshStandardMaterial;
  baseboardMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
  steelMat: THREE.MeshStandardMaterial;
  lampShadeMat: THREE.MeshStandardMaterial;
  paperMat: THREE.MeshStandardMaterial;
  rugMat: THREE.MeshStandardMaterial;
  leafMat: THREE.MeshStandardMaterial;
  terracottaMat: THREE.MeshStandardMaterial;
  pegboardMat: THREE.MeshStandardMaterial;
  grassMat: THREE.MeshStandardMaterial;
  stoneStepMat: THREE.MeshStandardMaterial;
  riserMat: THREE.MeshStandardMaterial;
  backsplashMat: THREE.MeshStandardMaterial;
  curtainMat: THREE.MeshStandardMaterial;
  bookMats: THREE.MeshStandardMaterial[];
  tokenMats: THREE.MeshStandardMaterial[];
  getFinishMaterials: (style: IllustrationStyle) => {
    primary: THREE.MeshStandardMaterial;
    secondary: THREE.MeshStandardMaterial;
    trim: THREE.MeshStandardMaterial;
  };
  getWallMaterial: (hexColor: string) => THREE.MeshStandardMaterial;
  getFloorTintMaterial: (hexColor: string) => THREE.MeshStandardMaterial;
  dispose: () => void;
}

function createWoodPlankTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#B88358';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const rowH = 512 / rows;
  const tints = ['#BA8458', '#AD794F', '#C18B5F', '#A77349', '#B68054'];

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const splitX = ((r * 173 + 90) % 340) + 80;
    const segments = [
      { x: 0, w: splitX },
      { x: splitX, w: 512 - splitX },
    ];
    segments.forEach((seg, idx) => {
      ctx.fillStyle = tints[(r + idx * 2) % tints.length];
      ctx.fillRect(seg.x + 1, y + 1, seg.w - 2, rowH - 2);

      // Subtle wood grain lines
      ctx.strokeStyle = 'rgba(72, 42, 20, 0.14)';
      ctx.lineWidth = 1.2;
      for (let g = 0; g < 5; g++) {
        const gy = y + 8 + g * ((rowH - 14) / 5);
        ctx.beginPath();
        ctx.moveTo(seg.x + 4, gy);
        ctx.bezierCurveTo(
          seg.x + seg.w * 0.35,
          gy + ((g % 2 === 0 ? 1 : -1) * 2),
          seg.x + seg.w * 0.7,
          gy - ((g % 2 === 0 ? 1 : -1) * 2),
          seg.x + seg.w - 4,
          gy,
        );
        ctx.stroke();
      }
    });

    // Plank seam
    ctx.fillStyle = '#5D391F';
    ctx.fillRect(0, y, 512, 3);
    ctx.fillRect(splitX - 1.5, y, 3, rowH);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 1.5);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createPlasterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1600; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.018)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createDioramaMaterials(maxAnisotropy: number): DioramaMaterialLibrary {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const plankTex = track(createWoodPlankTexture(maxAnisotropy));
  const plasterTex = track(createPlasterTexture(maxAnisotropy));

  const floorPlankMat = track(
    new THREE.MeshStandardMaterial({
      map: plankTex,
      roughness: 0.72,
      metalness: 0.04,
    }),
  );

  const plinthWoodMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x6f4a34,
      roughness: 0.78,
      metalness: 0.05,
    }),
  );

  const wallTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xa4714c,
      roughness: 0.7,
      metalness: 0.05,
    }),
  );

  const baseboardMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf4eee6,
      roughness: 0.58,
      metalness: 0.02,
    }),
  );

  const brassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd9a74a,
      roughness: 0.24,
      metalness: 0.88,
    }),
  );

  const steelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb6bec8,
      roughness: 0.28,
      metalness: 0.85,
    }),
  );

  const lampShadeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b3532,
      roughness: 0.45,
      metalness: 0.25,
    }),
  );

  const paperMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfbf7ee,
      roughness: 0.85,
      metalness: 0.0,
    }),
  );

  const rugMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd8cdb8,
      roughness: 0.94,
      metalness: 0.0,
    }),
  );

  const leafMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x5c8b6d,
      roughness: 0.72,
      metalness: 0.02,
    }),
  );

  const terracottaMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc26c52,
      roughness: 0.74,
      metalness: 0.03,
    }),
  );

  const pegboardMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb57b4e,
      roughness: 0.68,
      metalness: 0.04,
    }),
  );

  const grassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x89a874,
      roughness: 0.92,
      metalness: 0.0,
    }),
  );

  const stoneStepMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd5cec2,
      roughness: 0.85,
      metalness: 0.02,
    }),
  );

  const riserMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf4ede1,
      roughness: 0.72,
      metalness: 0.02,
    }),
  );

  const backsplashMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdbe5df,
      roughness: 0.42,
      metalness: 0.04,
    }),
  );

  const curtainMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf2ebe0,
      roughness: 0.9,
      metalness: 0.0,
    }),
  );

  const bookColors = [0xc25444, 0x457d75, 0xd8a346, 0x6f548c, 0x4b6b94];
  const bookMats = bookColors.map((hex) =>
    track(
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.68,
        metalness: 0.04,
      }),
    ),
  );

  const tokenColors = [0xe89b3c, 0xd9483b, 0x4da851, 0xe8c43c, 0x4d82c9];
  const tokenMats = tokenColors.map((hex) =>
    track(
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.42,
        metalness: 0.06,
      }),
    ),
  );

  const finishPalette: Record<
    IllustrationStyle,
    { primary: number; secondary: number; trim: number }
  > = {
    'classic-oak': { primary: 0xb57b52, secondary: 0x99633e, trim: 0x6f4328 },
    'warm-walnut': { primary: 0x87583b, secondary: 0x6d432a, trim: 0x4d2c19 },
    'sage-painted': { primary: 0x8aa899, secondary: 0x6d8c7d, trim: 0x4b6759 },
    'cream-linen': { primary: 0xebe3d3, secondary: 0xd7ccb8, trim: 0x9b8f7b },
  };

  const finishCache = new Map<
    IllustrationStyle,
    {
      primary: THREE.MeshStandardMaterial;
      secondary: THREE.MeshStandardMaterial;
      trim: THREE.MeshStandardMaterial;
    }
  >();

  const getFinishMaterials = (style: IllustrationStyle) => {
    const cached = finishCache.get(style);
    if (cached) return cached;
    const p = finishPalette[style] || finishPalette['classic-oak'];
    const bundle = {
      primary: track(
        new THREE.MeshStandardMaterial({
          color: p.primary,
          roughness: 0.66,
          metalness: 0.05,
        }),
      ),
      secondary: track(
        new THREE.MeshStandardMaterial({
          color: p.secondary,
          roughness: 0.72,
          metalness: 0.04,
        }),
      ),
      trim: track(
        new THREE.MeshStandardMaterial({
          color: p.trim,
          roughness: 0.78,
          metalness: 0.06,
        }),
      ),
    };
    finishCache.set(style, bundle);
    return bundle;
  };

  const wallCache = new Map<string, THREE.MeshStandardMaterial>();
  const getWallMaterial = (hexColor: string) => {
    const key = hexColor.toLowerCase();
    const cached = wallCache.get(key);
    if (cached) return cached;
    const mat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(hexColor),
        map: plasterTex,
        roughness: 0.88,
        metalness: 0.0,
      }),
    );
    wallCache.set(key, mat);
    return mat;
  };

  const floorCache = new Map<string, THREE.MeshStandardMaterial>();
  const getFloorTintMaterial = (hexColor: string) => {
    const key = hexColor.toLowerCase();
    const cached = floorCache.get(key);
    if (cached) return cached;
    const tint = new THREE.Color(hexColor).lerp(new THREE.Color(0xffffff), 0.25);
    const mat = track(
      new THREE.MeshStandardMaterial({
        color: tint,
        map: plankTex,
        roughness: 0.72,
        metalness: 0.04,
      }),
    );
    floorCache.set(key, mat);
    return mat;
  };

  return {
    floorPlankMat,
    plinthWoodMat,
    wallTrimMat,
    baseboardMat,
    brassMat,
    steelMat,
    lampShadeMat,
    paperMat,
    rugMat,
    leafMat,
    terracottaMat,
    pegboardMat,
    grassMat,
    stoneStepMat,
    riserMat,
    backsplashMat,
    curtainMat,
    bookMats,
    tokenMats,
    getFinishMaterials,
    getWallMaterial,
    getFloorTintMaterial,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
