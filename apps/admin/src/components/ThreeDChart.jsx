import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import {
  RotateCcw,
  Maximize2,
  Minimize2,
  Camera,
  Play,
  Pause,
  Table,
  Eye,
  Info
} from 'lucide-react';

/**
 * Enterprise Three.js 3D Chart Component
 * Supports: 3d-bar, 3d-column, 3d-surface, 3d-pie, 3d-donut, 3d-heatmap
 */
export default function ThreeDChart({
  type = '3d-bar',
  data = [],
  series = [{ key: 'value', name: 'Value', color: '#1d4ed8' }],
  title = '',
  subtitle = '',
  height = 360,
  xAxisLabel = '',
  yAxisLabel = '',
  valuePrefix = '',
  valueSuffix = '',
  onItemClick = null,
  showTableToggle = true,
  tableColumns = null
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [showDataTable, setShowDataTable] = useState(false);
  const [tooltip, setTooltip] = useState({ visible: false, x: 0, y: 0, title: '', series: '', value: '' });

  // Internal references for Three.js state
  const stateRef = useRef({
    scene: null,
    camera: null,
    renderer: null,
    meshGroup: null,
    interactiveMeshes: [],
    animationId: null,
    isDragging: false,
    isPanning: false,
    dragDistance: 0,
    prevMousePos: { x: 0, y: 0 },
    rotation: { x: 0.45, y: -0.65 },
    panOffset: { x: 0, y: 4, z: 0 },
    zoom: 48,
    hoveredMesh: null,
    hoveredOriginalColor: null
  });

  // Safe color utility
  const palette = ['#1d4ed8', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316', '#64748b'];

  // Normalize data
  const normalizedData = useMemo(() => {
    if (!Array.isArray(data) || data.length === 0) return [];
    return data.slice(0, 30); // Max 30 items for smooth 60fps WebGL rendering
  }, [data]);

  // Compute maximum value for scaling
  const maxValue = useMemo(() => {
    if (normalizedData.length === 0) return 100;
    let max = 0;
    normalizedData.forEach(d => {
      series.forEach(s => {
        const val = Number(d[s.key]) || 0;
        if (val > max) max = val;
      });
    });
    return max > 0 ? max : 100;
  }, [normalizedData, series]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 600;
    const currentHeight = isFullScreen ? window.innerHeight - 120 : height;

    // 1. Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf8fafc); // Slate-50 background

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(45, width / currentHeight, 0.1, 1000);
    const updateCameraPos = () => {
      const dist = stateRef.current.zoom;
      const rotX = stateRef.current.rotation.x;
      const rotY = stateRef.current.rotation.y;
      const pan = stateRef.current.panOffset || { x: 0, y: 4, z: 0 };
      camera.position.x = pan.x + dist * Math.cos(rotX) * Math.sin(rotY);
      camera.position.y = pan.y + dist * Math.sin(rotX);
      camera.position.z = pan.z + dist * Math.cos(rotX) * Math.cos(rotY);
      camera.lookAt(pan.x, pan.y, pan.z);
    };
    updateCameraPos();

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true // Required for canvas export to PDF/PNG
    });
    renderer.setSize(width, currentHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // 4. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight1.position.set(25, 45, 30);
    dirLight1.castShadow = true;
    dirLight1.shadow.mapSize.width = 1024;
    dirLight1.shadow.mapSize.height = 1024;
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x93c5fd, 0.4); // Subtle blue fill light
    dirLight2.position.set(-25, 20, -20);
    scene.add(dirLight2);

    // 5. 3D Grid & Base Platform
    const gridHelper = new THREE.GridHelper(36, 18, 0xcbd5e1, 0xe2e8f0);
    gridHelper.position.y = 0;
    scene.add(gridHelper);

    // Platform Base Plane
    const planeGeo = new THREE.PlaneGeometry(36, 36);
    const planeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.1
    });
    const plane = new THREE.Mesh(planeGeo, planeMat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = -0.05;
    plane.receiveShadow = true;
    scene.add(plane);

    // Group for chart meshes
    const meshGroup = new THREE.Group();
    scene.add(meshGroup);

    const interactiveMeshes = [];

    // 6. Build 3D Geometries based on chart type
    if (normalizedData.length > 0) {
      const maxH = 16; // Maximum 3D column height in world units
      const count = normalizedData.length;

      if (type === '3d-bar' || type === '3d-column') {
        const barWidth = Math.max(0.6, Math.min(2.0, 24 / (count * series.length + 1)));
        const depth = barWidth * 0.9;
        const totalSpan = 26;
        const step = totalSpan / count;
        const startX = -totalSpan / 2 + step / 2;

        normalizedData.forEach((item, itemIdx) => {
          const posX = startX + itemIdx * step;

          series.forEach((s, sIdx) => {
            const rawVal = Number(item[s.key]) || 0;
            const barH = Math.max(0.3, (rawVal / maxValue) * maxH);
            const seriesOffset = (sIdx - (series.length - 1) / 2) * (barWidth + 0.3);

            // 3D Box Geometry with chamfer effect
            const geo = new THREE.BoxGeometry(barWidth, barH, depth);
            const colorHex = s.color || palette[sIdx % palette.length];
            const mat = new THREE.MeshStandardMaterial({
              color: new THREE.Color(colorHex),
              roughness: 0.35,
              metalness: 0.25
            });

            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.set(posX + seriesOffset, barH / 2, 0);
            mesh.castShadow = true;
            mesh.receiveShadow = true;

            // Custom metadata for raycast hover/click
            mesh.userData = {
              item,
              seriesName: s.name,
              value: rawVal,
              label: item.label || item.date || item.city || item.area || item.name || `Item ${itemIdx + 1}`,
              originalColor: colorHex
            };

            meshGroup.add(mesh);
            interactiveMeshes.push(mesh);

            // Cap topper (metallic accent)
            const capGeo = new THREE.BoxGeometry(barWidth * 1.04, 0.15, depth * 1.04);
            const capMat = new THREE.MeshStandardMaterial({
              color: 0xffffff,
              roughness: 0.1,
              metalness: 0.8
            });
            const capMesh = new THREE.Mesh(capGeo, capMat);
            capMesh.position.set(posX + seriesOffset, barH + 0.075, 0);
            meshGroup.add(capMesh);
          });
        });
      } else if (type === '3d-pie' || type === '3d-donut') {
        // 3D Extruded Pie Slices
        const totalSum = normalizedData.reduce((acc, curr) => acc + (Number(curr[series[0]?.key || 'value']) || 0), 0) || 1;
        let currentAngle = 0;
        const outerRadius = 8;
        const innerRadius = type === '3d-donut' ? 4 : 0;
        const extrudeH = 3;

        normalizedData.forEach((item, itemIdx) => {
          const rawVal = Number(item[series[0]?.key || 'value']) || 0;
          const sliceAngle = (rawVal / totalSum) * Math.PI * 2;
          if (sliceAngle <= 0.001) return;

          const shape = new THREE.Shape();
          const startA = currentAngle;
          const endA = currentAngle + sliceAngle;

          if (innerRadius > 0) {
            shape.absarc(0, 0, outerRadius, startA, endA, false);
            shape.absarc(0, 0, innerRadius, endA, startA, true);
          } else {
            shape.moveTo(0, 0);
            shape.arc(0, 0, outerRadius, startA, endA, false);
            shape.lineTo(0, 0);
          }

          const extrudeSettings = {
            depth: extrudeH,
            bevelEnabled: true,
            bevelSegments: 3,
            steps: 1,
            bevelSize: 0.15,
            bevelThickness: 0.15
          };

          const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
          const colorHex = item.color || palette[itemIdx % palette.length];
          const mat = new THREE.MeshStandardMaterial({
            color: new THREE.Color(colorHex),
            roughness: 0.35,
            metalness: 0.2
          });

          const mesh = new THREE.Mesh(geo, mat);
          mesh.rotation.x = -Math.PI / 2;
          mesh.position.y = 1;
          mesh.castShadow = true;
          mesh.receiveShadow = true;

          mesh.userData = {
            item,
            seriesName: series[0]?.name || 'Share',
            value: rawVal,
            percentage: ((rawVal / totalSum) * 100).toFixed(1),
            label: item.label || item.name || item.city || item.area || `Category ${itemIdx + 1}`,
            originalColor: colorHex
          };

          meshGroup.add(mesh);
          interactiveMeshes.push(mesh);

          currentAngle += sliceAngle;
        });
      } else if (type === '3d-surface') {
        // Continuous 3D Ribbon / Surface Terrain
        const segCount = normalizedData.length;
        const surfaceWidth = 24;
        const surfaceDepth = 6;
        const stepX = surfaceWidth / (segCount - 1 || 1);

        const geo = new THREE.PlaneGeometry(surfaceWidth, surfaceDepth, segCount - 1, 8);
        const posAttr = geo.attributes.position;

        for (let i = 0; i < posAttr.count; i++) {
          const xIdx = Math.floor(i / 9);
          const dataItem = normalizedData[Math.min(xIdx, segCount - 1)];
          const rawVal = Number(dataItem?.[series[0]?.key || 'value']) || 0;
          const heightVal = (rawVal / maxValue) * maxH;
          // Z offset creates wave depth
          posAttr.setZ(i, heightVal);
        }
        geo.computeVertexNormals();

        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(series[0]?.color || '#1d4ed8'),
          roughness: 0.3,
          metalness: 0.3,
          side: THREE.DoubleSide,
          wireframe: false
        });

        const mesh = new THREE.Mesh(geo, mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(0, 0, 0);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        meshGroup.add(mesh);

        // Add 3D Data Spheres along the curve
        normalizedData.forEach((item, idx) => {
          const rawVal = Number(item[series[0]?.key || 'value']) || 0;
          const h = Math.max(0.2, (rawVal / maxValue) * maxH);
          const sphereGeo = new THREE.SphereGeometry(0.5, 16, 16);
          const sphereMat = new THREE.MeshStandardMaterial({
            color: new THREE.Color(0xf59e0b),
            roughness: 0.2,
            metalness: 0.8
          });
          const sphere = new THREE.Mesh(sphereGeo, sphereMat);
          sphere.position.set(-surfaceWidth / 2 + idx * stepX, h, 0);
          sphere.castShadow = true;

          sphere.userData = {
            item,
            seriesName: series[0]?.name || 'Value',
            value: rawVal,
            label: item.label || item.date || item.hour || `Point ${idx + 1}`,
            originalColor: '#f59e0b'
          };

          meshGroup.add(sphere);
          interactiveMeshes.push(sphere);
        });
      } else if (type === '3d-line') {
        // 3D Multi-Series Tubular Line Chart with Glowing Data Nodes
        const totalWidth = 24;
        const countPts = normalizedData.length;
        const stepX = totalWidth / (countPts - 1 || 1);

        series.forEach((s, sIdx) => {
          const zOffset = (sIdx - (series.length - 1) / 2) * 3.5;
          const colorHex = s.color || palette[sIdx % palette.length];
          const curvePoints = [];

          normalizedData.forEach((item, idx) => {
            const rawVal = Number(item[s.key]) || 0;
            const h = Math.max(0.4, (rawVal / maxValue) * maxH);
            const px = countPts === 1 ? 0 : -totalWidth / 2 + idx * stepX;
            curvePoints.push(new THREE.Vector3(px, h, zOffset));

            // Glowing Node Sphere
            const sphereGeo = new THREE.SphereGeometry(0.55, 18, 18);
            const sphereMat = new THREE.MeshStandardMaterial({
              color: new THREE.Color(colorHex),
              roughness: 0.25,
              metalness: 0.4
            });
            const sphere = new THREE.Mesh(sphereGeo, sphereMat);
            sphere.position.set(px, h, zOffset);
            sphere.castShadow = true;
            sphere.userData = {
              item,
              seriesName: s.name,
              value: rawVal,
              label: item.label || item.date || item.name || `Point ${idx + 1}`,
              originalColor: colorHex
            };
            meshGroup.add(sphere);
            interactiveMeshes.push(sphere);

            // Subtle vertical drop pin to grid
            const pinGeo = new THREE.CylinderGeometry(0.06, 0.06, h, 8);
            const pinMat = new THREE.MeshStandardMaterial({
              color: 0xcbd5e1,
              roughness: 0.6
            });
            const pin = new THREE.Mesh(pinGeo, pinMat);
            pin.position.set(px, h / 2, zOffset);
            meshGroup.add(pin);
          });

          if (curvePoints.length >= 2) {
            const curve = new THREE.CatmullRomCurve3(curvePoints);
            const tubeGeo = new THREE.TubeGeometry(curve, Math.max(20, curvePoints.length * 8), 0.24, 12, false);
            const tubeMat = new THREE.MeshStandardMaterial({
              color: new THREE.Color(colorHex),
              roughness: 0.3,
              metalness: 0.35
            });
            const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
            tubeMesh.castShadow = true;
            meshGroup.add(tubeMesh);
          }
        });
      } else if (type === '3d-heatmap') {
        // 3D Matrix Heatmap Blocks
        const cols = 8;
        const rows = Math.ceil(count / cols);
        const blockSize = 2.4;
        const gap = 0.4;
        const startX = -((cols * (blockSize + gap)) / 2) + blockSize / 2;
        const startZ = -((rows * (blockSize + gap)) / 2) + blockSize / 2;

        normalizedData.forEach((item, idx) => {
          const c = idx % cols;
          const r = Math.floor(idx / cols);
          const rawVal = Number(item[series[0]?.key || 'value']) || 0;
          const ratio = Math.min(1, Math.max(0.05, rawVal / maxValue));
          const blockH = Math.max(0.4, ratio * maxH);

          // Thermal gradient color (Deep Blue -> Emerald -> Amber -> Ruby)
          const heatColor = new THREE.Color();
          if (ratio < 0.3) heatColor.setHSL(0.6, 0.8, 0.5); // Blue
          else if (ratio < 0.6) heatColor.setHSL(0.35, 0.8, 0.45); // Emerald
          else if (ratio < 0.85) heatColor.setHSL(0.12, 0.9, 0.5); // Amber
          else heatColor.setHSL(0.0, 0.9, 0.5); // Crimson Red

          const geo = new THREE.BoxGeometry(blockSize, blockH, blockSize);
          const mat = new THREE.MeshStandardMaterial({
            color: heatColor,
            roughness: 0.4,
            metalness: 0.2
          });

          const mesh = new THREE.Mesh(geo, mat);
          mesh.position.set(startX + c * (blockSize + gap), blockH / 2, startZ + r * (blockSize + gap));
          mesh.castShadow = true;
          mesh.receiveShadow = true;

          mesh.userData = {
            item,
            seriesName: series[0]?.name || 'Intensity',
            value: rawVal,
            label: item.label || item.hour || `Cell ${idx + 1}`,
            originalColor: `#${heatColor.getHexString()}`
          };

          meshGroup.add(mesh);
          interactiveMeshes.push(mesh);
        });
      }
    }

    stateRef.current = {
      ...stateRef.current,
      scene,
      camera,
      renderer,
      meshGroup,
      interactiveMeshes
    };

    // 7. Raycaster for Interactive Hover Tooltips
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handlePointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      mouse.x = x;
      mouse.y = y;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(interactiveMeshes);

      if (intersects.length > 0) {
        const topIntersect = intersects[0];
        const mesh = topIntersect.object;

        if (stateRef.current.hoveredMesh !== mesh) {
          // Reset previous
          if (stateRef.current.hoveredMesh) {
            stateRef.current.hoveredMesh.material.color.set(stateRef.current.hoveredOriginalColor);
            stateRef.current.hoveredMesh.material.emissive?.setHex(0x000000);
          }
          // Highlight new
          stateRef.current.hoveredMesh = mesh;
          stateRef.current.hoveredOriginalColor = mesh.userData.originalColor;
          mesh.material.emissive?.setHex(0x334155);
        }

        const formattedVal = `${valuePrefix}${mesh.userData.value.toLocaleString('en-IN')}${valueSuffix}${
          mesh.userData.percentage ? ` (${mesh.userData.percentage}%)` : ''
        }`;

        setTooltip({
          visible: true,
          x: e.clientX - rect.left + 14,
          y: e.clientY - rect.top - 18,
          title: mesh.userData.label,
          series: mesh.userData.seriesName,
          value: formattedVal
        });
        container.style.cursor = 'pointer';
      } else {
        if (stateRef.current.hoveredMesh) {
          stateRef.current.hoveredMesh.material.color.set(stateRef.current.hoveredOriginalColor);
          stateRef.current.hoveredMesh.material.emissive?.setHex(0x000000);
          stateRef.current.hoveredMesh = null;
        }
        setTooltip((prev) => (prev.visible ? { ...prev, visible: false } : prev));
        container.style.cursor = 'grab';
      }
    };

    const handlePointerDown = (e) => {
      stateRef.current.dragDistance = 0;
      stateRef.current.prevMousePos = { x: e.clientX, y: e.clientY };
      if (e.button === 2 || e.shiftKey) {
        stateRef.current.isPanning = true;
        container.style.cursor = 'move';
      } else if (e.button === 0) {
        stateRef.current.isDragging = true;
        container.style.cursor = 'grabbing';
      }
    };

    const handleContextMenu = (e) => {
      e.preventDefault();
    };

    const handlePointerUp = (e) => {
      const wasClick = stateRef.current.dragDistance < 6 && !stateRef.current.isPanning;
      stateRef.current.isDragging = false;
      stateRef.current.isPanning = false;
      container.style.cursor = 'grab';

      if (!wasClick) return;

      // Check click selection
      const rect = container.getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        mouse.x = x;
        mouse.y = y;
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(interactiveMeshes);
        if (intersects.length > 0 && onItemClick) {
          onItemClick(intersects[0].object.userData.item);
        }
      }
    };

    const handlePointerDrag = (e) => {
      if (!stateRef.current.isDragging && !stateRef.current.isPanning) return;
      const deltaX = e.clientX - stateRef.current.prevMousePos.x;
      const deltaY = e.clientY - stateRef.current.prevMousePos.y;
      stateRef.current.dragDistance += Math.abs(deltaX) + Math.abs(deltaY);

      if (stateRef.current.isPanning) {
        stateRef.current.panOffset.x = Math.max(-18, Math.min(18, stateRef.current.panOffset.x - deltaX * 0.04));
        stateRef.current.panOffset.y = Math.max(-4, Math.min(16, stateRef.current.panOffset.y + deltaY * 0.04));
      } else {
        stateRef.current.rotation.y += deltaX * 0.008;
        stateRef.current.rotation.x = Math.max(0.1, Math.min(1.4, stateRef.current.rotation.x + deltaY * 0.008));
      }

      stateRef.current.prevMousePos = { x: e.clientX, y: e.clientY };
      updateCameraPos();
    };

    const handleWheel = (e) => {
      e.preventDefault();
      stateRef.current.zoom = Math.max(18, Math.min(90, stateRef.current.zoom + e.deltaY * 0.05));
      updateCameraPos();
    };

    container.addEventListener('mousemove', handlePointerMove);
    container.addEventListener('mousedown', handlePointerDown);
    container.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('mouseup', handlePointerUp);
    window.addEventListener('mousemove', handlePointerDrag);
    container.addEventListener('wheel', handleWheel, { passive: false });

    // 8. Animation Render Loop
    let animId;
    const animate = () => {
      animId = requestAnimationFrame(animate);

      if (autoRotate) {
        stateRef.current.rotation.y += 0.005;
        updateCameraPos();
      }

      renderer.render(scene, camera);
    };
    animate();

    // 9. Resize Observer
    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const w = entry.contentRect.width;
        const h = isFullScreen ? window.innerHeight - 120 : height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    // Cleanup
    return () => {
      cancelAnimationFrame(animId);
      container.removeEventListener('mousemove', handlePointerMove);
      container.removeEventListener('mousedown', handlePointerDown);
      container.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('mouseup', handlePointerUp);
      window.removeEventListener('mousemove', handlePointerDrag);
      container.removeEventListener('wheel', handleWheel);
      resizeObserver.disconnect();
      renderer.dispose();
    };
  }, [type, normalizedData, series, height, isFullScreen, autoRotate, maxValue, valuePrefix, valueSuffix, onItemClick]);

  // Reset Camera View
  const handleResetCamera = () => {
    stateRef.current.rotation = { x: 0.45, y: -0.65 };
    stateRef.current.panOffset = { x: 0, y: 4, z: 0 };
    stateRef.current.zoom = 48;
    const { camera } = stateRef.current;
    if (camera) {
      const dist = 48;
      const rotX = 0.45;
      const rotY = -0.65;
      camera.position.x = dist * Math.cos(rotX) * Math.sin(rotY);
      camera.position.y = 4 + dist * Math.sin(rotX);
      camera.position.z = dist * Math.cos(rotX) * Math.cos(rotY);
      camera.lookAt(0, 4, 0);
    }
  };

  // Download 3D Snapshot PNG
  const handleDownloadSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title || '3d_analytics_chart').toLowerCase().replace(/\s+/g, '_')}.png`;
    a.click();
  };

  return (
    <div
      className={`relative bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-5 transition-all duration-300 ${
        isFullScreen ? 'fixed inset-4 z-50 overflow-y-auto bg-white/98 backdrop-blur-md border-2 border-[#C94C5A]' : ''
      }`}
    >
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3 mb-3">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-[#FCE8E8] text-[#8F2638] border border-[#E8A0A8]">
              3D WebGL
            </span>
            <h3 className="font-sans font-bold text-slate-900 text-sm sm:text-base tracking-tight">{title}</h3>
          </div>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>

        {/* 3D Action Controls */}
        <div className="flex items-center space-x-1.5 self-end sm:self-auto">
          {/* Legend indicator */}
          <div className="hidden md:flex items-center space-x-3 mr-3 text-xs font-semibold text-slate-600">
            {series.map((s, idx) => (
              <div key={s.key} className="flex items-center space-x-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: s.color || palette[idx % palette.length] }}
                />
                <span>{s.name}</span>
              </div>
            ))}
          </div>

          {/* Toggle Auto-rotate */}
          <button
            type="button"
            onClick={() => setAutoRotate(!autoRotate)}
            className={`p-1.5 rounded-lg border text-xs transition ${
              autoRotate ? 'bg-[#FCE8E8] border-[#E8A0A8] text-[#8F2638]' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
            title={autoRotate ? 'Pause 3D rotation' : 'Auto-rotate 3D view'}
          >
            {autoRotate ? <Pause size={14} /> : <Play size={14} />}
          </button>

          {/* Reset Camera */}
          <button
            type="button"
            onClick={handleResetCamera}
            className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 text-xs transition"
            title="Reset 3D camera angle"
          >
            <RotateCcw size={14} />
          </button>

          {/* Snapshot PNG */}
          <button
            type="button"
            onClick={handleDownloadSnapshot}
            className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 text-xs transition"
            title="Export 3D chart image (.png)"
          >
            <Camera size={14} />
          </button>

          {/* Table Toggle */}
          {showTableToggle && (
            <button
              type="button"
              onClick={() => setShowDataTable(!showDataTable)}
              className={`p-1.5 rounded-lg border text-xs transition ${
                showDataTable ? 'bg-[#FCE8E8] border-[#E8A0A8] text-[#8F2638]' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
              title="Show numerical data table"
            >
              <Table size={14} />
            </button>
          )}

          {/* Full Screen Toggle */}
          <button
            type="button"
            onClick={() => setIsFullScreen(!isFullScreen)}
            className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 text-xs transition"
            title={isFullScreen ? 'Exit full screen' : 'View full screen'}
          >
            {isFullScreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </div>

      {/* 3D WebGL Canvas Container */}
      <div
        ref={containerRef}
        className="relative w-full rounded-xl overflow-hidden bg-slate-50/70 border border-slate-100 select-none"
        style={{ height: isFullScreen ? window.innerHeight - 180 : height }}
      >
        <canvas ref={canvasRef} className="w-full h-full block" />

        {/* 3D Manipulation Instructions Overlay */}
        <div className="absolute bottom-2 left-3 text-[10px] text-slate-400 font-medium pointer-events-none flex items-center space-x-1.5 bg-white/75 backdrop-blur-xs px-2 py-0.5 rounded-md border border-slate-200/50">
          <Info size={11} className="text-slate-400" />
          <span>Drag to rotate • Shift/Right-drag to pan • Scroll to zoom • Click element to inspect</span>
        </div>

        {/* Floating Glass Tooltip */}
        {tooltip.visible && (
          <div
            className="absolute z-20 pointer-events-none bg-slate-900/90 text-white backdrop-blur-md px-3 py-2 rounded-xl text-xs shadow-xl border border-white/10 space-y-0.5 animate-in fade-in duration-150"
            style={{
              left: tooltip.x,
              top: tooltip.y,
              transform: 'translate(-50%, -100%)'
            }}
          >
            <div className="font-bold text-amber-300 text-[11px]">{tooltip.title}</div>
            <div className="text-[10px] text-slate-300">
              {tooltip.series}: <span className="font-mono font-bold text-white text-xs">{tooltip.value}</span>
            </div>
          </div>
        )}

        {/* Empty state overlay if zero data */}
        {normalizedData.length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 text-xs space-y-1">
            <Eye size={24} className="text-slate-300" />
            <span>No data available in selected date range.</span>
          </div>
        )}
      </div>

      {/* Numerical Data Table (Section 2 Requirement) */}
      {showDataTable && normalizedData.length > 0 && (
        <div className="mt-4 border-t border-slate-100 pt-3 animate-in fade-in duration-200">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Numerical Audit Breakdown
            </h4>
            <span className="text-[10px] text-slate-400 font-mono">{normalizedData.length} records</span>
          </div>
          <div className="overflow-x-auto max-h-52 overflow-y-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-100/80 sticky top-0 text-slate-600 font-bold">
                <tr>
                  <th className="py-2 px-3 border-b border-slate-200">Label / Dimension</th>
                  {series.map((s) => (
                    <th key={s.key} className="py-2 px-3 border-b border-slate-200 text-right">
                      {s.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {normalizedData.map((d, i) => (
                  <tr key={i} className="hover:bg-slate-50 font-sans">
                    <td className="py-2 px-3 font-medium text-slate-900">
                      {d.label || d.date || d.city || d.area || d.name || `Row ${i + 1}`}
                    </td>
                    {series.map((s) => {
                      const val = Number(d[s.key]) || 0;
                      return (
                        <td key={s.key} className="py-2 px-3 text-right font-mono font-bold text-slate-800">
                          {valuePrefix}
                          {val.toLocaleString('en-IN')}
                          {valueSuffix}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
