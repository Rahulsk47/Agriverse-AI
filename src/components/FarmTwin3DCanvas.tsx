import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Field } from '../types/agriverse';
import { useAgriVerse } from '../context/AgriVerseContext';
import {
  Eye,
  Layers,
  Sun,
  Droplets,
  Activity,
  Compass,
  ChevronDown,
  ChevronUp,
  Map,
  Box,
  CheckCircle2,
  AlertTriangle,
  Play,
  Square,
} from 'lucide-react';

export type ShaderLayerMode = 'standard' | 'ndvi' | 'thermal' | 'moisture-xray';
export type CameraPreset =
  | 'overview'
  | 'zone-a'
  | 'zone-b'
  | 'greenhouse'
  | 'equipment'
  | 'drone-pov'
  | 'xray';

interface FarmTwin3DCanvasProps {
  fields: Field[];
  selectedFieldId: string;
  onSelectField: (fieldId: string) => void;
  onWaterField?: () => void;
  compactMode?: boolean;
  heightClass?: string;
}

// Pre-allocated math helpers at module scope to prevent GC inside rAF
const _camTargetPos = new THREE.Vector3(0, 32, 42);
const _camLookAtTarget = new THREE.Vector3(0, 0, 0);
const _currentLookAt = new THREE.Vector3(0, 0, 0);
const _dummyObj = new THREE.Object3D();
const _scratchColor = new THREE.Color();

export const FarmTwin3DCanvas: React.FC<FarmTwin3DCanvasProps> = ({
  fields,
  selectedFieldId,
  onSelectField,
  compactMode = false,
  heightClass = 'h-[540px]',
}) => {
  const {
    experienceMode,
    selectedFarm,
    devices,
    triggerIrrigationCommand,
  } = useAgriVerse();

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const [layerMode, setLayerMode] = useState<ShaderLayerMode>('standard');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [solarHour, setSolarHour] = useState<number>(10.5); // 0 to 24h
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [hoveredField, setHoveredField] = useState<Field | null>(null);
  const [webglFallback, setWebglFallback] = useState<boolean>(false);
  const [use2DMapMode, setUse2DMapMode] = useState<boolean>(false);

  // Refs for mutable sync between React UI and Three.js rAF loop
  const fieldsRef = useRef<Field[]>(fields);
  const selectedFieldIdRef = useRef<string>(selectedFieldId);
  const layerModeRef = useRef<ShaderLayerMode>(layerMode);
  const solarHourRef = useRef<number>(solarHour);
  const onSelectFieldRef = useRef(onSelectField);
  const activeCameraTransitionRef = useRef<boolean>(false);

  useEffect(() => {
    fieldsRef.current = fields;
  }, [fields]);

  useEffect(() => {
    selectedFieldIdRef.current = selectedFieldId;
  }, [selectedFieldId]);

  useEffect(() => {
    layerModeRef.current = layerMode;
  }, [layerMode]);

  useEffect(() => {
    solarHourRef.current = solarHour;
  }, [solarHour]);

  useEffect(() => {
    onSelectFieldRef.current = onSelectField;
  }, [onSelectField]);

  // Update camera target vectors when preset changes
  const applyCameraPreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    activeCameraTransitionRef.current = true;
    switch (preset) {
      case 'overview':
        _camTargetPos.set(0, 34, 44);
        _camLookAtTarget.set(0, 0, 2);
        break;
      case 'zone-a':
        _camTargetPos.set(-22, 14, 8);
        _camLookAtTarget.set(-15, 1, -6);
        break;
      case 'zone-b':
        _camTargetPos.set(24, 14, 8);
        _camLookAtTarget.set(14, 1, -6);
        break;
      case 'greenhouse':
        _camTargetPos.set(-22, 11, 24);
        _camLookAtTarget.set(-14, 2, 12);
        break;
      case 'equipment':
        _camTargetPos.set(0, 14, -4);
        _camLookAtTarget.set(0, 1, -18);
        break;
      case 'drone-pov':
        _camTargetPos.set(0, 24, 0);
        _camLookAtTarget.set(-8, 0, -4);
        break;
      case 'xray':
        setLayerMode('moisture-xray');
        _camTargetPos.set(0, 16, 38);
        _camLookAtTarget.set(0, -2, 2);
        break;
    }
  };

  useEffect(() => {
    if (use2DMapMode) return;
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    // Detect software WebGL (SwiftShader / llvmpipe) per threejs skill
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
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
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglFallback(true);
      return;
    }

    const width = mountEl.clientWidth || 960;
    const height = mountEl.clientHeight || 520;
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    mountEl.innerHTML = '';
    mountEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const skyColorDay = new THREE.Color(0xdbeafe);
    const skyColorNight = new THREE.Color(0x0b1324);
    scene.background = skyColorDay.clone();
    scene.fog = new THREE.FogExp2(0xdbeafe, 0.0085);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 250);
    camera.position.set(0, 34, 44);
    camera.lookAt(0, 0, 2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 10;
    controls.maxDistance = 85;
    controls.addEventListener('start', () => {
      activeCameraTransitionRef.current = false;
    });

    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x3f6212, 0.75);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 2.1);
    sunLight.position.set(28, 42, 22);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 110;
    const d = 38;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.55);
    rimLight.position.set(-30, 20, -25);
    scene.add(rimLight);

    const createSoilTexture = () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#4d3b2c';
        ctx.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 1200; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#5c4736' : '#3d2e22';
          ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(14, 14);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return tex;
    };

    const soilTex = createSoilTexture();

    const terrainGroup = new THREE.Group();
    const groundGeo = new THREE.BoxGeometry(76, 2.2, 56);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xd6d3c4,
      roughness: 0.88,
      metalness: 0.05,
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.position.y = -1.1;
    groundMesh.receiveShadow = true;
    terrainGroup.add(groundMesh);

    const aquiferGeo = new THREE.BoxGeometry(72, 2.6, 52);
    const aquiferMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.2,
      metalness: 0.1,
      transparent: true,
      opacity: 0.65,
    });
    const aquiferMesh = new THREE.Mesh(aquiferGeo, aquiferMat);
    aquiferMesh.position.y = -3.6;
    terrainGroup.add(aquiferMesh);
    scene.add(terrainGroup);

    // Central Irrigation Canal with Animated Water Shader
    const canalWaterUniforms = {
      uTime: { value: 0 },
      uDeepColor: { value: new THREE.Color(0x0369a1) },
      uShallowColor: { value: new THREE.Color(0x38bdf8) },
    };
    const canalGeo = new THREE.PlaneGeometry(4.2, 54, 8, 32);
    const canalMat = new THREE.ShaderMaterial({
      uniforms: canalWaterUniforms,
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 pos = position;
          pos.z += sin(pos.y * 1.5 + uTime * 3.0) * 0.06;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        varying vec2 vUv;
        void main() {
          float wave = sin(vUv.y * 30.0 - uTime * 4.0) * 0.5 + 0.5;
          vec3 col = mix(uDeepColor, uShallowColor, wave * 0.45);
          gl_FragColor = vec4(col, 0.92);
        }
      `,
      transparent: true,
    });
    const canalMesh = new THREE.Mesh(canalGeo, canalMat);
    canalMesh.rotation.x = -Math.PI / 2;
    canalMesh.position.set(0, 0.04, 0);
    scene.add(canalMesh);

    // Build Modular Field Zones & Interactive Raycast Proxies
    const interactables: THREE.Object3D[] = [];
    const fieldMeshesMap = new globalThis.Map<
      string,
      {
        bedMat: THREE.MeshStandardMaterial;
        wireframe: THREE.LineSegments;
        sprinklerParticles: THREE.Points;
      }
    >();

    const currentFields = fieldsRef.current.slice(0, 4);
    const zonePositions: [number, number, number][] = [
      [-15, 0, -8], // Zone A
      [15, 0, -8], // Zone B
      [-15, 0, 11], // Greenhouse Alpha
      [15, 0, 11], // Zone C Orchard
    ];

    currentFields.forEach((field, idx) => {
      const [fx, , fz] = zonePositions[idx] || field.coordinates3D;
      const zoneGroup = new THREE.Group();
      zoneGroup.position.set(fx, 0, fz);

      const bedGeo = new THREE.BoxGeometry(20, 0.45, 13);
      const bedMat = new THREE.MeshStandardMaterial({
        map: soilTex,
        color: 0xffffff,
        roughness: 0.9,
        metalness: 0.05,
      });
      const bedMesh = new THREE.Mesh(bedGeo, bedMat);
      bedMesh.position.y = 0.225;
      bedMesh.receiveShadow = true;
      bedMesh.castShadow = !isSoftwareGl;
      bedMesh.userData = { fieldId: field.id };
      zoneGroup.add(bedMesh);
      interactables.push(bedMesh);

      const edgesGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(20.4, 0.8, 13.4));
      const wireMat = new THREE.LineBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: field.id === selectedFieldIdRef.current ? 0.95 : 0.2,
      });
      const wireframe = new THREE.LineSegments(edgesGeo, wireMat);
      wireframe.position.y = 0.42;
      zoneGroup.add(wireframe);

      const pipeMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.4,
        metalness: 0.6,
      });
      for (let r = -5; r <= 5; r += 2.5) {
        const pipeGeo = new THREE.CylinderGeometry(0.06, 0.06, 19.2, 8);
        const pipe = new THREE.Mesh(pipeGeo, pipeMat);
        pipe.rotation.z = Math.PI / 2;
        pipe.position.set(0, 0.48, r);
        zoneGroup.add(pipe);
      }

      const particleCount = 120;
      const pPositions = new Float32Array(particleCount * 3);
      for (let p = 0; p < particleCount; p++) {
        pPositions[p * 3] = (Math.random() - 0.5) * 18;
        pPositions[p * 3 + 1] = 0.6 + Math.random() * 2.8;
        pPositions[p * 3 + 2] = (Math.random() - 0.5) * 11;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
      const pMat = new THREE.PointsMaterial({
        color: 0x38bdf8,
        size: 0.28,
        transparent: true,
        opacity: 0.85,
      });
      const sprinklerParticles = new THREE.Points(pGeo, pMat);
      sprinklerParticles.visible = field.pumpActive;
      zoneGroup.add(sprinklerParticles);

      fieldMeshesMap.set(field.id, {
        bedMat,
        wireframe,
        sprinklerParticles,
      });

      scene.add(zoneGroup);
    });

    // InstancedMesh for Crop Plants across Zone A & Zone B
    const cropInstancesCount = 140;
    const stemGeo = new THREE.CylinderGeometry(0.12, 0.22, 1.1, 7);
    const stemMat = new THREE.MeshStandardMaterial({
      color: 0x15803d,
      roughness: 0.65,
      metalness: 0.05,
    });
    const cropInstanced = new THREE.InstancedMesh(stemGeo, stemMat, cropInstancesCount);
    cropInstanced.castShadow = !isSoftwareGl;

    let instanceIdx = 0;
    [-15, 15].forEach((zoneX, zIdx) => {
      for (let rx = -8; rx <= 8; rx += 2.3) {
        for (let rz = -4.5; rz <= 4.5; rz += 2.2) {
          if (instanceIdx >= cropInstancesCount) break;
          const scaleVar = 0.85 + Math.random() * 0.3;
          _dummyObj.position.set(zoneX + rx, 0.45 + 0.55 * scaleVar, -8 + rz);
          _dummyObj.scale.set(scaleVar, scaleVar, scaleVar);
          _dummyObj.rotation.y = Math.random() * Math.PI;
          _dummyObj.updateMatrix();
          cropInstanced.setMatrixAt(instanceIdx, _dummyObj.matrix);

          _scratchColor.setHex(zIdx === 0 ? 0x16a34a : 0x22c55e);
          cropInstanced.setColorAt(instanceIdx, _scratchColor);
          instanceIdx++;
        }
      }
    });
    cropInstanced.instanceMatrix.needsUpdate = true;
    if (cropInstanced.instanceColor) cropInstanced.instanceColor.needsUpdate = true;
    cropInstanced.computeBoundingSphere();
    scene.add(cropInstanced);

    // Composite 7-Part Hydroponic Greenhouse Alpha on [-15, 0, 11]
    const buildGreenhouseGroup = () => {
      const gh = new THREE.Group();
      gh.position.set(-15, 0.45, 11);

      const curb = new THREE.Mesh(
        new THREE.BoxGeometry(18.5, 0.5, 11.5),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8, metalness: 0.1 })
      );
      curb.position.y = 0.25;
      gh.add(curb);

      const frameMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.25,
        metalness: 0.85,
      });
      for (let gx = -8.5; gx <= 8.5; gx += 4.25) {
        const postL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 0.22), frameMat);
        postL.position.set(gx, 1.8, -5.4);
        gh.add(postL);

        const postR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 0.22), frameMat);
        postR.position.set(gx, 1.8, 5.4);
        gh.add(postR);
      }

      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: isSoftwareGl ? 0.38 : 0.55,
        roughness: 0.15,
        metalness: 0.1,
        depthWrite: false,
      });
      const glassShell = new THREE.Mesh(new THREE.BoxGeometry(18.2, 3.0, 11.0), glassMat);
      glassShell.position.y = 1.9;
      glassShell.renderOrder = 2;
      gh.add(glassShell);

      const roofGeo = new THREE.CylinderGeometry(3.2, 3.2, 18.2, 3);
      const roofMesh = new THREE.Mesh(roofGeo, glassMat);
      roofMesh.rotation.z = Math.PI / 2;
      roofMesh.rotation.x = Math.PI;
      roofMesh.scale.set(1, 1, 1.75);
      roofMesh.position.y = 4.1;
      roofMesh.renderOrder = 3;
      gh.add(roofMesh);

      const channelMat = new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        roughness: 0.5,
        metalness: 0.1,
      });
      for (let cz = -3.6; cz <= 3.6; cz += 2.4) {
        const trough = new THREE.Mesh(new THREE.BoxGeometry(16, 0.65, 1.1), channelMat);
        trough.position.set(0, 0.85, cz);
        gh.add(trough);
      }

      const ridge = new THREE.Mesh(new THREE.BoxGeometry(18.4, 0.3, 0.9), frameMat);
      ridge.position.set(0, 4.9, 0);
      gh.add(ridge);

      return gh;
    };
    scene.add(buildGreenhouseGroup());

    // Composite Orchard Trees in Zone C [15, 0, 11]
    const buildOrchardZone = () => {
      const orchard = new THREE.Group();
      orchard.position.set(15, 0.45, 11);
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.85 });
      const canopyMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 });
      const fruitMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });

      for (let tx = -7; tx <= 7; tx += 4.6) {
        for (let tz = -3.5; tz <= 3.5; tz += 3.5) {
          const tree = new THREE.Group();
          tree.position.set(tx, 0, tz);

          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.35, 1.6, 8), trunkMat);
          trunk.position.y = 0.8;
          tree.add(trunk);

          const mainCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 1), canopyMat);
          mainCrown.position.y = 2.2;
          tree.add(mainCrown);

          const topCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 1), canopyMat);
          topCrown.position.set(0.3, 3.0, 0.2);
          tree.add(topCrown);

          const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), fruitMat);
          fruit.position.set(0.95, 2.0, 0.65);
          tree.add(fruit);

          orchard.add(tree);
        }
      }
      return orchard;
    };
    scene.add(buildOrchardZone());

    // Composite 6-Part Solar Microgrid & Rainwater Reservoir Station [0, 0, -21]
    const buildSolarAndReservoir = () => {
      const station = new THREE.Group();
      station.position.set(0, 0, -21);

      const tankWall = new THREE.Mesh(
        new THREE.CylinderGeometry(6.2, 6.5, 2.2, 24),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.7, metalness: 0.2 })
      );
      tankWall.position.set(-10, 1.1, 0);
      station.add(tankWall);

      const tankWater = new THREE.Mesh(
        new THREE.CylinderGeometry(5.8, 5.8, 1.9, 24),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.15, metalness: 0.1 })
      );
      tankWater.position.set(-10, 1.15, 0);
      station.add(tankWater);

      const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.3 });
      const pvMat = new THREE.MeshStandardMaterial({
        color: 0x1e3a8a,
        metalness: 0.75,
        roughness: 0.18,
      });

      for (let sx = 4; sx <= 18; sx += 4.5) {
        const mount = new THREE.Group();
        mount.position.set(sx, 0, 0);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.2, 8), poleMat);
        post.position.y = 1.1;
        mount.add(post);

        const panel = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 2.6), pvMat);
        panel.position.y = 2.2;
        panel.rotation.x = 0.38;
        mount.add(panel);
        station.add(mount);
      }

      return station;
    };
    scene.add(buildSolarAndReservoir());

    // Composite 8-Part Autonomous Electric Tractor
    const buildAutonomousTractor = () => {
      const tractor = new THREE.Group();
      tractor.position.set(3.5, 0, -8);

      const shadowDisc = new THREE.Mesh(
        new THREE.CircleGeometry(1.9, 16),
        new THREE.MeshBasicMaterial({
          color: 0x000000,
          transparent: true,
          opacity: 0.35,
          depthWrite: false,
        })
      );
      shadowDisc.rotation.x = -Math.PI / 2;
      shadowDisc.position.y = 0.03;
      tractor.add(shadowDisc);

      const chassis = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.9, 2.8),
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.4, metalness: 0.35 })
      );
      chassis.position.y = 0.85;
      tractor.add(chassis);

      const cab = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 0.95, 1.3),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.8 })
      );
      cab.position.set(0, 1.75, -0.35);
      tractor.add(cab);

      const rtkDome = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.32, 0.22, 12),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.2 })
      );
      rtkDome.position.set(0, 2.32, -0.35);
      tractor.add(rtkDome);

      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.85 });
      const wheelPositions: [number, number, number, number][] = [
        [-0.95, 0.65, -0.85, 0.65],
        [0.95, 0.65, -0.85, 0.65],
        [-0.9, 0.48, 0.95, 0.48],
        [0.9, 0.48, 0.95, 0.48],
      ];
      wheelPositions.forEach(([wx, wy, wz, rad]) => {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.42, 12), wheelMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, wy, wz);
        tractor.add(wheel);
      });

      return tractor;
    };
    const tractorGroup = buildAutonomousTractor();
    scene.add(tractorGroup);

    // Composite 7-Part Autonomous Quadcopter Drone
    const buildAutonomousDrone = () => {
      const drone = new THREE.Group();
      drone.position.set(-10, 11, -5);

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.35, 1.6),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.7 })
      );
      drone.add(body);

      const gimbal = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 12, 12),
        new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.2, metalness: 0.8 })
      );
      gimbal.position.y = -0.28;
      drone.add(gimbal);

      const armOffsets: [number, number][] = [
        [-1.1, -1.1],
        [1.1, -1.1],
        [-1.1, 1.1],
        [1.1, 1.1],
      ];
      const rotorMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.55,
      });
      armOffsets.forEach(([ax, az]) => {
        const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.05, 12), rotorMat);
        rotor.position.set(ax, 0.15, az);
        drone.add(rotor);
      });

      const scanCone = new THREE.Mesh(
        new THREE.ConeGeometry(4.2, 10.5, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x10b981,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      scanCone.position.y = -5.4;
      drone.add(scanCone);

      return drone;
    };
    const droneGroup = buildAutonomousDrone();
    scene.add(droneGroup);

    // Raycasting for 3D Field Zone Selection & Hover
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let lastRaycastTime = 0;

    const handlePointerMove = (e: MouseEvent) => {
      const now = performance.now();
      if (now - lastRaycastTime < 60) return;
      lastRaycastTime = now;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactables, false);
      if (hits.length > 0) {
        const fid = hits[0].object.userData?.fieldId;
        const found = fieldsRef.current.find((f) => f.id === fid) || null;
        setHoveredField(found);
        renderer.domElement.style.cursor = 'pointer';
      } else {
        setHoveredField(null);
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const handlePointerClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactables, false);
      if (hits.length > 0) {
        const fid = hits[0].object.userData?.fieldId;
        if (fid) {
          onSelectFieldRef.current(fid);
        }
      }
    };

    renderer.domElement.addEventListener('mousemove', handlePointerMove);
    renderer.domElement.addEventListener('click', handlePointerClick);

    const handleResize = () => {
      if (!mountEl) return;
      const w = mountEl.clientWidth || 960;
      const h = mountEl.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let isDisposed = false;
    const startTimeMs = performance.now();
    let lastTimeMs = startTimeMs;

    function afterDraw(cb: () => void) {
      if (isDisposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (isDisposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 10);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 85);
          }
        };
        frameId = window.setTimeout(poll, 10);
      } else {
        frameId = window.setTimeout(cb, 90);
      }
    }

    function tick() {
      if (isDisposed) return;
      const nowMs = performance.now();
      const dt = Math.min((nowMs - lastTimeMs) / 1000, 0.1);
      lastTimeMs = nowMs;
      const elapsed = (nowMs - startTimeMs) / 1000;

      canalWaterUniforms.uTime.value = elapsed;

      droneGroup.position.x = Math.sin(elapsed * 0.45) * 18;
      droneGroup.position.z = Math.cos(elapsed * 0.9) * 11;
      droneGroup.rotation.y = Math.atan2(
        Math.cos(elapsed * 0.45) * 18 * 0.45,
        -Math.sin(elapsed * 0.9) * 11 * 0.9
      );

      tractorGroup.position.z = Math.sin(elapsed * 0.35) * 15;
      tractorGroup.rotation.y = Math.cos(elapsed * 0.35) >= 0 ? 0 : Math.PI;

      const hr = solarHourRef.current;
      const isNight = hr < 6 || hr > 18.5;
      const mode = layerModeRef.current;

      if (mode === 'thermal' || isNight) {
        scene.background = skyColorNight;
        if (scene.fog instanceof THREE.FogExp2) scene.fog.color.copy(skyColorNight);
        sunLight.intensity = 0.35;
        hemiLight.intensity = 0.3;
      } else {
        scene.background = skyColorDay;
        if (scene.fog instanceof THREE.FogExp2) scene.fog.color.copy(skyColorDay);
        const sunAngle = ((hr - 6) / 12) * Math.PI;
        sunLight.position.set(Math.cos(sunAngle) * 38, Math.max(8, Math.sin(sunAngle) * 42), 20);
        sunLight.intensity = 2.0;
        hemiLight.intensity = 0.75;
      }

      groundMesh.material.transparent = mode === 'moisture-xray';
      groundMesh.material.opacity = mode === 'moisture-xray' ? 0.32 : 1.0;

      fieldsRef.current.slice(0, 4).forEach((f) => {
        const entry = fieldMeshesMap.get(f.id);
        if (!entry) return;

        entry.sprinklerParticles.visible = f.pumpActive;
        if (f.pumpActive) {
          entry.sprinklerParticles.position.y = (elapsed * 1.8) % 0.8;
        }

        const isSelected = f.id === selectedFieldIdRef.current;
        (entry.wireframe.material as THREE.LineBasicMaterial).opacity = isSelected ? 1.0 : 0.22;
        (entry.wireframe.material as THREE.LineBasicMaterial).color.setHex(
          isSelected ? 0x10b981 : 0x94a3b8
        );

        if (mode === 'ndvi') {
          if (f.ndviScore < 0.68) {
            entry.bedMat.color.setHex(0xef4444);
          } else if (f.ndviScore < 0.8) {
            entry.bedMat.color.setHex(0xeab308);
          } else {
            entry.bedMat.color.setHex(0x10b981);
          }
        } else if (mode === 'moisture-xray') {
          if (f.soilMoistureVwcPct < f.moistureThresholdLowPct) {
            entry.bedMat.color.setHex(0xf97316);
          } else {
            entry.bedMat.color.setHex(0x0ea5e9);
          }
        } else if (mode === 'thermal') {
          entry.bedMat.color.setHex(f.ambientTempC > 29.5 ? 0xf43f5e : 0x6366f1);
        } else {
          entry.bedMat.color.setHex(f.pumpActive ? 0x9ca3af : 0xffffff);
        }
      });

      if (activeCameraTransitionRef.current) {
        const dampFactor = 1 - Math.exp(-4.5 * dt);
        camera.position.lerp(_camTargetPos, dampFactor);
        _currentLookAt.lerp(_camLookAtTarget, dampFactor);
        controls.target.copy(_currentLookAt);
        if (camera.position.distanceTo(_camTargetPos) < 0.25) {
          activeCameraTransitionRef.current = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('mousemove', handlePointerMove);
      renderer.domElement.removeEventListener('click', handlePointerClick);
      controls.dispose();
      renderer.dispose();
    };
  }, [use2DMapMode]);

  const activeField = hoveredField || fields.find((f) => f.id === selectedFieldId) || fields[0];
  const isLowWater = activeField.soilMoistureVwcPct < activeField.moistureThresholdLowPct;
  const isHealthyCrop = activeField.ndviScore >= 0.7;
  const fieldOfflineDevice = devices.find(
    (d) => d.fieldId === activeField.id && (d.status === 'offline' || d.status === 'fault')
  );

  // Simple 2D Farm Map Fallback (Section 7 & Section 14)
  if (webglFallback || use2DMapMode) {
    return (
      <div
        className="w-full bg-white text-stone-900 rounded-xl p-5 border border-stone-200 space-y-4"
        data-testid="farmtwin-2d-map"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold text-emerald-800 uppercase">
              Simple 2D Farm Map (Mobile & Low-Power Friendly)
            </span>
            <h3 className="text-lg font-bold text-stone-900 mt-0.5">
              Tap a field below to see its details
            </h3>
          </div>
          {!webglFallback && (
            <button
              type="button"
              onClick={() => setUse2DMapMode(false)}
              className="px-3.5 py-2 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Box className="w-4 h-4" />
              <span>Switch to 3D Farm View</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {fields.map((f) => {
            const needsWater = f.soilMoistureVwcPct < f.moistureThresholdLowPct;
            const isSel = f.id === selectedFieldId;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onSelectField(f.id)}
                className={`p-4 rounded-xl text-left border-2 transition-all ${
                  isSel
                    ? 'bg-emerald-50 border-emerald-700 shadow-sm'
                    : 'bg-[#FAF9F5] border-stone-200 hover:border-stone-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-stone-900">{f.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      needsWater
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-emerald-100 text-emerald-900'
                    }`}
                  >
                    {needsWater ? 'Needs Water' : 'Water Good'}
                  </span>
                </div>
                <div className="text-xs text-stone-600 mt-1">
                  Crop: <strong>{f.cropType}</strong> · {f.sizeAcres} Acres
                </div>
                <div className="mt-3 pt-2 border-t border-stone-200 flex items-center justify-between text-xs font-semibold">
                  <span>Soil Water: {f.soilMoistureVwcPct}%</span>
                  <span>
                    Pump: {f.pumpActive ? 'Watering Now (ON)' : 'Switched Off'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Field Simple Details Panel */}
        <div className="p-4 rounded-xl bg-[#FAF9F5] border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 text-xs sm:text-sm">
            <div className="font-bold text-stone-900">
              Selected: {activeField.name} ({activeField.cropType})
            </div>
            <div className="text-stone-700">
              Stage: {activeField.growthStage} · Water Tank: {selectedFarm.reservoirLevelPct}% full
            </div>
            <div className="font-semibold text-emerald-900">
              Recommended Next Action:{' '}
              {isLowWater
                ? 'Start watering for 25–30 minutes today.'
                : 'Soil has enough water. No watering needed right now.'}
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              triggerIrrigationCommand({
                fieldId: activeField.id,
                action: activeField.pumpActive ? 'STOP_PUMP' : 'START_PUMP',
                durationMinutes: 30,
                actor: '2D Farm Map Action (Simulated)',
              })
            }
            className={`px-4 py-2.5 rounded-xl text-xs font-bold text-white shrink-0 ${
              activeField.pumpActive
                ? 'bg-amber-700 hover:bg-amber-800'
                : 'bg-emerald-900 hover:bg-emerald-800'
            }`}
          >
            {activeField.pumpActive ? 'Stop Watering' : 'Start Watering'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Simple Top Instruction Bar + 3D / 2D Map Switch */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-stone-700">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-950 font-bold">
            Tap a field to see its details.
          </span>
          <span className="text-stone-500 hidden md:inline">
            (Simulated 3D Farm Map — synced with your fields and water pumps)
          </span>
        </div>

        <button
          type="button"
          onClick={() => setUse2DMapMode(true)}
          className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-300 text-xs font-bold flex items-center gap-1.5"
        >
          <Map className="w-3.5 h-3.5 text-emerald-800" />
          <span>Switch to Simple 2D Map</span>
        </button>
      </div>

      <div
        className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-stone-200 bg-stone-900 select-none`}
        data-testid="farmtwin-3d-viewport"
      >
        {/* Isolated WebGL Canvas Mount Container */}
        <div ref={canvasMountRef} className="w-full h-full" />

        {/* Top-Left Farmer-Friendly Selected Field Information Panel (Section 7) */}
        <div className="absolute top-3 left-3 z-10 pointer-events-none flex flex-col gap-2 max-w-[300px]">
          <div className="bg-stone-950/92 text-stone-100 p-3.5 rounded-xl border border-stone-800 shadow-md pointer-events-auto space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-emerald-400">
              <span>SELECTED FIELD DETAILS</span>
              <span>Tank: {selectedFarm.reservoirLevelPct}%</span>
            </div>

            <div className="text-sm font-bold text-white truncate">
              {activeField.name}
            </div>

            <div className="text-xs text-stone-300">
              <div>
                <strong>Crop:</strong> {activeField.cropType}
              </div>
              <div>
                <strong>Stage:</strong> {activeField.growthStage}
              </div>
            </div>

            <div className="pt-1.5 border-t border-stone-800 grid grid-cols-2 gap-1.5 text-xs">
              <div>
                <span className="text-stone-400 block text-[10px]">Water Condition</span>
                <span
                  className={`font-bold flex items-center gap-1 ${
                    isLowWater ? 'text-amber-400' : 'text-emerald-400'
                  }`}
                >
                  {isLowWater ? (
                    <AlertTriangle className="w-3 h-3 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                  )}
                  <span>
                    {isLowWater ? 'Needs Water' : 'Good'} ({activeField.soilMoistureVwcPct}%)
                  </span>
                </span>
              </div>

              <div>
                <span className="text-stone-400 block text-[10px]">Crop Health</span>
                <span
                  className={`font-bold ${
                    isHealthyCrop ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {isHealthyCrop ? 'Healthy' : 'Needs Attention'}
                </span>
              </div>
            </div>

            <div className="pt-1.5 border-t border-stone-800 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-stone-400">Watering Status:</span>
                <span className="font-bold text-white">
                  {fieldOfflineDevice
                    ? 'Device Not Connected'
                    : activeField.pumpActive
                    ? 'Watering Now (ON)'
                    : 'Switched Off'}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-emerald-300">
                <strong>Next Action:</strong>{' '}
                {fieldOfflineDevice
                  ? 'Reconnect field sensor first.'
                  : isLowWater
                  ? 'Water this field for 25–30 mins.'
                  : 'Enough water in soil today.'}
              </div>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() =>
                  triggerIrrigationCommand({
                    fieldId: activeField.id,
                    action: activeField.pumpActive ? 'STOP_PUMP' : 'START_PUMP',
                    durationMinutes: 30,
                    actor: '3D Farm Map Action (Simulated)',
                  })
                }
                className={`w-full py-1.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  activeField.pumpActive
                    ? 'bg-amber-600 hover:bg-amber-700 text-white'
                    : 'bg-emerald-700 hover:bg-emerald-600 text-white'
                }`}
              >
                {activeField.pumpActive ? (
                  <>
                    <Square className="w-3 h-3" />
                    <span>Stop Watering</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3" />
                    <span>Start Watering (Simulated)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Interactive 3D Field Selector Buttons (Top-Right) */}
        {!compactMode && (
          <div className="hidden sm:flex absolute top-3 right-3 z-10 flex-wrap justify-end gap-1.5 max-w-[360px]">
            {fields.slice(0, 4).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  onSelectField(f.id);
                  if (f.zoneCode === 'Zone A') applyCameraPreset('zone-a');
                  else if (f.zoneCode === 'Zone B') applyCameraPreset('zone-b');
                  else if (f.zoneCode.includes('Greenhouse')) applyCameraPreset('greenhouse');
                  else applyCameraPreset('overview');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 border ${
                  f.id === selectedFieldId
                    ? 'bg-emerald-700 text-white border-emerald-500'
                    : 'bg-stone-950/90 text-stone-200 border-stone-800 hover:bg-stone-800'
                }`}
              >
                {f.zoneCode} {f.pumpActive ? '· Watering' : ''}
              </button>
            ))}
          </div>
        )}

        {/* Unified Collapsible Bottom Control Dock with Farmer-Friendly Camera & Map Layer Controls */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 w-[94%] max-w-[880px] flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((prev) => !prev)}
            className="px-3 py-1 bg-stone-950/90 text-stone-300 hover:text-white text-xs font-semibold rounded-t-lg border border-b-0 border-stone-800 flex items-center gap-1.5"
            aria-label={dockCollapsed ? 'Show Camera & Map Controls' : 'Hide Camera & Map Controls'}
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{dockCollapsed ? 'Show Camera & Map Controls' : 'Hide Controls'}</span>
          </button>

          {!dockCollapsed && (
            <div className="w-full bg-stone-950/95 text-stone-200 px-4 py-2.5 rounded-xl border border-stone-800 shadow-lg flex flex-wrap items-center justify-between gap-3">
              {/* Simple Camera Controls Required by Section 7: Entire Farm, My Fields, Greenhouse, Irrigation, Equipment */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold text-stone-400 flex items-center gap-1 mr-1">
                  <Compass className="w-3.5 h-3.5 text-emerald-400" /> Camera:
                </span>
                {(
                  [
                    { id: 'overview', label: 'Entire Farm' },
                    { id: 'zone-a', label: 'My Fields' },
                    { id: 'greenhouse', label: 'Greenhouse' },
                    { id: 'zone-b', label: 'Irrigation' },
                    { id: 'equipment', label: 'Equipment & Tank' },
                  ] as { id: CameraPreset; label: string }[]
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyCameraPreset(preset.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      cameraPreset === preset.id
                        ? 'bg-emerald-700 text-white'
                        : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {/* Map Color Layers (Farmer-Friendly labels in Farmer Mode, Technical in Advanced Mode) */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold text-stone-400 flex items-center gap-1 mr-1">
                  <Layers className="w-3.5 h-3.5 text-emerald-400" /> Map View:
                </span>
                {(
                  [
                    {
                      id: 'standard',
                      label: experienceMode === 'farmer' ? 'Normal View' : 'Photorealistic',
                      icon: Eye,
                    },
                    {
                      id: 'ndvi',
                      label: experienceMode === 'farmer' ? 'Crop Health Map' : 'NDVI Spectral',
                      icon: Activity,
                    },
                    {
                      id: 'moisture-xray',
                      label: experienceMode === 'farmer' ? 'Soil Water Map' : 'Moisture X-Ray',
                      icon: Droplets,
                    },
                    {
                      id: 'thermal',
                      label: experienceMode === 'farmer' ? 'Night View' : 'Night / Thermal',
                      icon: Sun,
                    },
                  ] as { id: ShaderLayerMode; label: string; icon: React.ElementType }[]
                ).map((layer) => (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() => setLayerMode(layer.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      layerMode === layer.id
                        ? 'bg-amber-600 text-white'
                        : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
                    }`}
                  >
                    {layer.label}
                  </button>
                ))}
              </div>

              {/* Time of Day Slider */}
              <div className="flex items-center gap-2">
                <label
                  htmlFor="solar-time-slider"
                  className="text-[11px] font-semibold text-stone-400 whitespace-nowrap"
                >
                  Time {Math.floor(solarHour).toString().padStart(2, '0')}:00
                </label>
                <input
                  id="solar-time-slider"
                  type="range"
                  min={0}
                  max={23.5}
                  step={0.5}
                  value={solarHour}
                  onChange={(e) => setSolarHour(parseFloat(e.target.value))}
                  className="w-20 accent-emerald-500 cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
