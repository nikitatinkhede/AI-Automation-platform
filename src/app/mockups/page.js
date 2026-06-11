'use client';

import { useEffect, useRef, useState } from 'react';
import DashboardLayout, { DashboardFullWidth } from '../../components/DashboardLayout';
import SourcePicker from '../../components/SourcePicker';
import { generateMockups } from '../../lib/api';
import { saveMockupsDraft } from '../../lib/workspaceState';

const defaultProjectName = '';
const CANVAS_BASE_WIDTH = 640;
const CANVAS_BASE_HEIGHT = 390;
const generationOptions = ['Wireframe', 'Mockup'];
const colorPlateGroups = [
  {
    label: 'Theme',
    colors: ['#2563eb', '#0284c7', '#7c3aed', '#db2777', '#dc2626', '#ea580c', '#ca8a04', '#16a34a'],
  },
  {
    label: 'Standard',
    colors: ['#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#22c55e', '#14b8a6', '#06b6d4'],
  },
  {
    label: 'More',
    colors: ['#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#ec4899', '#f43f5e', '#64748b', '#0f172a'],
  },
  {
    label: 'Neutral',
    colors: ['#ffffff', '#f8fafc', '#e2e8f0', '#cbd5e1', '#94a3b8', '#475569', '#1e293b', '#020617'],
  },
];
const defaultInspectorValues = {
  width: 0,
  height: 0,
  x: 0,
  y: 0,
  opacity: 100,
  fillOpacity: 100,
  fill: '#ffffff',
  stroke: '#94a3b8',
  strokeWidth: 1,
  fixed: false,
};
const mockupToolGroups = [
  {
    label: 'Basic',
    tools: [
      { id: 'rectangle', label: 'Rectangle', icon: 'RECT' },
      { id: 'text', label: 'Text', icon: 'T' },
      { id: 'line', label: 'Line', icon: '-' },
      { id: 'button', label: 'Button', icon: 'BTN' },
      { id: 'icon', label: 'Icon', icon: '*' },
      { id: 'input', label: 'Input', icon: 'IN' },
      { id: 'checkbox', label: 'Checkbox', icon: 'CK' },
      { id: 'radio', label: 'Radio', icon: 'RD' },
      { id: 'dropdown', label: 'Dropdown', icon: 'DD' },
      { id: 'textarea', label: 'Textarea', icon: 'TA' },
      { id: 'label', label: 'Label', icon: 'Aa' },
    ],
  },
  {
    label: 'Layout',
    tools: [
      { id: 'container', label: 'Container', icon: 'BOX' },
      { id: 'grid', label: 'Grid', icon: 'GRID' },
      { id: 'columns', label: 'Columns', icon: 'COL' },
      { id: 'card', label: 'Card', icon: 'CARD' },
      { id: 'divider', label: 'Divider', icon: 'DIV' },
      { id: 'section', label: 'Section', icon: 'SEC' },
    ],
  },
  {
    label: 'Navigation',
    tools: [
      { id: 'tabs', label: 'Tabs', icon: 'TAB' },
      { id: 'navbar', label: 'Nav Bar', icon: 'NAV' },
      { id: 'breadcrumb', label: 'Breadcrumb', icon: 'BC' },
      { id: 'sidebar', label: 'Sidebar', icon: 'SIDE' },
    ],
  },
];

function buildSourceContext(selectedSources = []) {
  if (!selectedSources.length) {
    return '';
  }

  const sourceSummaries = selectedSources.map((source, index) => {
    const sourceName = source.path || source.name || `Source ${index + 1}`;
    const metadata = [
      source.type,
      source.mimeType,
      source.size,
    ].filter(Boolean).join(', ');
    const content = source.content
      ? `\nContent excerpt:\n${source.content}`
      : '';

    return `Source ${index + 1}: ${sourceName}${metadata ? ` (${metadata})` : ''}${content}`;
  });

  return [
    'Selected input files/folders to use when generating the wireframe or mockup:',
    ...sourceSummaries,
  ].join('\n\n');
}

export default function MockupsPage() {
  const defaultPrompt =
    '';
  const [generationMode, setGenerationMode] = useState('Wireframe');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [activeScreenId, setActiveScreenId] = useState(null);
  const [prompt, setPrompt] = useState(defaultPrompt);
  const [projectName, setProjectName] = useState(defaultProjectName);
  const [selectedSources, setSelectedSources] = useState([]);
  const [selectedObjectLabel, setSelectedObjectLabel] = useState('');
  const [selectedObjectProperties, setSelectedObjectProperties] = useState(defaultInspectorValues);
  const [isCanvasReady, setIsCanvasReady] = useState(false);
  const [activeTool, setActiveTool] = useState('select');
  const [selectedColor, setSelectedColor] = useState('#2563eb');
  const [isColorPlateOpen, setIsColorPlateOpen] = useState(false);
  const [toolSearch, setToolSearch] = useState('');
  const [expandedToolGroups, setExpandedToolGroups] = useState({
    Basic: true,
    Layout: true,
    Navigation: true,
  });
  const [zoomLevel, setZoomLevel] = useState(1);
  const [isGenerateMenuOpen, setIsGenerateMenuOpen] = useState(false);
  const [screenThumbnails, setScreenThumbnails] = useState({});
  const canvasElementRef = useRef(null);
  const canvasViewportRef = useRef(null);
  const imageInputRef = useRef(null);
  const fabricCanvasRef = useRef(null);
  const fabricModuleRef = useRef(null);
  const isRestoringCanvasRef = useRef(false);
  const activeScreenIdRef = useRef(null);
  const canvasSnapshotsRef = useRef({});

  const loadMode = async (mode = generationMode) => {
    const normalizedMode = mode === 'Mockup' ? 'Mockup' : 'Wireframe';
    const sourceContext = buildSourceContext(selectedSources);
    const generationPrompt = sourceContext
      ? `${prompt}\n\n${sourceContext}`
      : prompt;

    setLoading(true);
    setError('');
    setNotice('');
    setGenerationMode(normalizedMode);
    try {
      const result = await generateMockups({
        projectName,
        frdSummary: generationPrompt,
        userStories: [],
        selectedSources,
        mode: normalizedMode,
      });
      const renderedData = hasRenderableScreens(result)
        ? result
        : buildLocalMockupResult(normalizedMode, generationPrompt, selectedSources);

      setData(renderedData);
      setActiveScreenId(renderedData.screens[0]?.id || null);
      canvasSnapshotsRef.current = {};
      setScreenThumbnails({});
    } catch (requestError) {
      const renderedData = buildLocalMockupResult(normalizedMode, generationPrompt, selectedSources);

      setData(renderedData);
      setActiveScreenId(renderedData.screens[0]?.id || null);
      setScreenThumbnails({});
      setError(formatErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  const activeScreen = data?.screens.find((item) => item.id === activeScreenId) || data?.screens[0];
  const filteredToolGroups = mockupToolGroups
    .map((group) => ({
      ...group,
      tools: group.tools.filter((tool) =>
        `${group.label} ${tool.label}`.toLowerCase().includes(toolSearch.trim().toLowerCase())
      ),
    }))
    .filter((group) => group.tools.length);

  const toggleToolGroup = (groupLabel) => {
    setExpandedToolGroups((current) => ({
      ...current,
      [groupLabel]: !current[groupLabel],
    }));
  };

  const readHexColor = (value, fallback) => (
    typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback
  );

  const getInspectorValues = (object) => {
    if (!object) {
      return defaultInspectorValues;
    }

    return {
      width: Math.round(object.getScaledWidth?.() || object.width || 0),
      height: Math.round(object.getScaledHeight?.() || object.height || 0),
      x: Math.round(object.left || 0),
      y: Math.round(object.top || 0),
      opacity: Math.round((object.opacity ?? 1) * 100),
      fillOpacity: Math.round((object.opacity ?? 1) * 100),
      fill: readHexColor(object.fill, selectedColor),
      stroke: readHexColor(object.stroke, '#94a3b8'),
      strokeWidth: Number(object.strokeWidth ?? 1),
      fixed: Boolean(object.lockMovementX && object.lockMovementY),
    };
  };

  const syncSelectedObjectState = (object) => {
    setSelectedObjectLabel(object?.label || object?.type || '');
    setSelectedObjectProperties(getInspectorValues(object));
  };

  useEffect(() => {
    activeScreenIdRef.current = activeScreenId;
  }, [activeScreenId]);

  const fitCanvasToViewport = (canvas = fabricCanvasRef.current) => {
    const viewport = canvasViewportRef.current;

    if (!canvas || !viewport) {
      return;
    }

    const availableWidth = Math.max(280, viewport.clientWidth - 56);
    const fitZoom = Math.min(1.35, availableWidth / CANVAS_BASE_WIDTH);

    canvas.setDimensions({
      width: Math.round(CANVAS_BASE_WIDTH * fitZoom),
      height: Math.round(CANVAS_BASE_HEIGHT * fitZoom),
    });
    canvas.setViewportTransform([fitZoom, 0, 0, fitZoom, 0, 0]);
    setZoomLevel(fitZoom);
    canvas.renderAll();
    viewport.scrollLeft = 0;
    viewport.scrollTop = 0;
  };

  useEffect(() => {
    let isMounted = true;

    async function setupCanvas() {
      if (!canvasElementRef.current || fabricCanvasRef.current) {
        return;
      }

      const fabric = await import('fabric');
      if (!isMounted || !canvasElementRef.current) {
        return;
      }

      fabricModuleRef.current = fabric;
      const canvas = new fabric.Canvas(canvasElementRef.current, {
        backgroundColor: '#f8fafc',
        preserveObjectStacking: true,
        selection: true,
      });

      canvas.setDimensions({ width: CANVAS_BASE_WIDTH, height: CANVAS_BASE_HEIGHT });
      canvas.on('selection:created', (event) => {
        syncSelectedObjectState(event.selected?.[0]);
      });
      canvas.on('selection:updated', (event) => {
        syncSelectedObjectState(event.selected?.[0]);
      });
      canvas.on('selection:cleared', () => syncSelectedObjectState(null));
      canvas.on('object:moving', (event) => syncSelectedObjectState(event.target));
      canvas.on('object:scaling', (event) => syncSelectedObjectState(event.target));
      canvas.on('object:modified', (event) => {
        syncSelectedObjectState(event.target);
        persistActiveCanvas();
      });
      canvas.on('object:added', persistActiveCanvas);
      canvas.on('object:removed', persistActiveCanvas);

      fabricCanvasRef.current = canvas;
      fitCanvasToViewport(canvas);
      setIsCanvasReady(true);
    }

    setupCanvas();

    return () => {
      isMounted = false;
    };
  }, [data]);

  useEffect(() => {
    if (!data) {
      return undefined;
    }

    const handleResize = () => fitCanvasToViewport();

    handleResize();
    window.addEventListener('resize', handleResize);

    return () => window.removeEventListener('resize', handleResize);
  }, [data]);

  useEffect(() => {
    return () => {
      fabricCanvasRef.current?.dispose();
      fabricCanvasRef.current = null;
    };
  }, []);

  useEffect(() => {
    const canvas = fabricCanvasRef.current;
    const fabric = fabricModuleRef.current;

    if (!canvas || !fabric || !activeScreen) {
      return;
    }

    isRestoringCanvasRef.current = true;
    canvas.clear();
    canvas.backgroundColor = '#f8fafc';

    const snapshot = canvasSnapshotsRef.current[activeScreen.id];
    if (snapshot) {
      canvas.loadFromJSON(snapshot).then(() => {
        fitCanvasToViewport(canvas);
        canvas.renderAll();
        updateScreenThumbnail(activeScreen.id, canvas);
        isRestoringCanvasRef.current = false;
      });
      return;
    }

    buildGeneratedLayout(fabric, canvas, activeScreen, data, generationMode);
    fitCanvasToViewport(canvas);
    canvas.renderAll();
    updateScreenThumbnail(activeScreen.id, canvas);
    isRestoringCanvasRef.current = false;
  }, [activeScreen?.id, data, generationMode, isCanvasReady]);

  useEffect(() => {
    const fabric = fabricModuleRef.current;

    if (!fabric || !data?.screens?.length) {
      return;
    }

    const nextThumbnails = {};

    data.screens.forEach((screen) => {
      const thumbnailCanvasElement = document.createElement('canvas');
      const thumbnailCanvas = new fabric.StaticCanvas(thumbnailCanvasElement, {
        backgroundColor: '#f8fafc',
      });

      thumbnailCanvas.setDimensions({ width: CANVAS_BASE_WIDTH, height: CANVAS_BASE_HEIGHT });
      buildGeneratedLayout(fabric, thumbnailCanvas, screen, data, generationMode);
      thumbnailCanvas.renderAll();
      nextThumbnails[screen.id] = createCanvasThumbnail(thumbnailCanvas);
      thumbnailCanvas.dispose();
    });

    setScreenThumbnails(nextThumbnails);
  }, [data, generationMode, isCanvasReady]);

  function createCanvasThumbnail(canvas) {
    const originalZoom = canvas.getZoom();
    const originalViewportTransform = canvas.viewportTransform
      ? [...canvas.viewportTransform]
      : null;

    canvas.setZoom(1);
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    canvas.renderAll();

    const dataUrl = canvas.toDataURL({
      format: 'png',
      multiplier: 0.36,
    });

    canvas.setZoom(originalZoom);
    if (originalViewportTransform) {
      canvas.setViewportTransform(originalViewportTransform);
    }
    canvas.renderAll();

    return dataUrl;
  }

  function updateScreenThumbnail(screenId, canvas = fabricCanvasRef.current) {
    if (!screenId || !canvas) {
      return;
    }

    const nextThumbnail = createCanvasThumbnail(canvas);
    setScreenThumbnails((current) => ({
      ...current,
      [screenId]: nextThumbnail,
    }));
  }

  function persistActiveCanvas() {
    const canvas = fabricCanvasRef.current;
    const screenId = activeScreenIdRef.current;

    if (!canvas || !screenId || isRestoringCanvasRef.current) {
      return;
    }

    const nextSnapshots = {
      ...canvasSnapshotsRef.current,
      [screenId]: canvas.toJSON(['label', 'componentId']),
    };

    canvasSnapshotsRef.current = nextSnapshots;
    updateScreenThumbnail(screenId, canvas);
  }

  const selectScreen = (screenId) => {
    persistActiveCanvas();
    setActiveScreenId(screenId);
  };

  const addComponentToCanvas = (component) => {
    const canvas = fabricCanvasRef.current;
    const fabric = fabricModuleRef.current;

    if (!canvas || !fabric) {
      return;
    }

    addComponentObject(fabric, canvas, component, {
      left: 180 + (canvas.getObjects().length % 4) * 34,
      top: 145 + (canvas.getObjects().length % 5) * 28,
    });
    canvas.renderAll();
    persistActiveCanvas();
  };

  const addTextToCanvas = () => {
    const canvas = fabricCanvasRef.current;
    const fabric = fabricModuleRef.current;

    if (!canvas || !fabric) {
      return;
    }

    const textbox = new fabric.Textbox('Edit text', {
      left: 330,
      top: 220,
      width: 180,
      fontSize: 24,
      fill: selectedColor,
      fontFamily: 'Arial',
      label: 'Text',
    });
    canvas.add(textbox);
    canvas.setActiveObject(textbox);
    canvas.renderAll();
  };

  const addShapeToCanvas = () => {
    const canvas = fabricCanvasRef.current;
    const fabric = fabricModuleRef.current;

    if (!canvas || !fabric) {
      return;
    }

    const rect = new fabric.Rect({
      left: 360,
      top: 250,
      width: 170,
      height: 82,
      rx: 14,
      ry: 14,
      fill: selectedColor,
      stroke: selectedColor === '#ffffff' ? '#94a3b8' : selectedColor,
      strokeWidth: 1,
      label: 'Shape',
    });
    canvas.add(rect);
    canvas.setActiveObject(rect);
    canvas.renderAll();
  };

  const addCircleToCanvas = () => {
    const canvas = fabricCanvasRef.current;
    const fabric = fabricModuleRef.current;

    if (!canvas || !fabric) {
      return;
    }

    const circle = new fabric.Circle({
      left: 330,
      top: 210,
      radius: 42,
      fill: '#ffffff',
      stroke: selectedColor,
      strokeWidth: 2,
      label: 'Circle',
    });
    canvas.add(circle);
    canvas.setActiveObject(circle);
    canvas.renderAll();
  };

  const addLineToCanvas = () => {
    const canvas = fabricCanvasRef.current;
    const fabric = fabricModuleRef.current;

    if (!canvas || !fabric) {
      return;
    }

    const line = new fabric.Line([240, 260, 430, 260], {
      stroke: selectedColor,
      strokeWidth: 3,
      label: 'Line',
    });
    canvas.add(line);
    canvas.setActiveObject(line);
    canvas.renderAll();
  };

  const getInsertPosition = () => {
    const canvas = fabricCanvasRef.current;
    const objectCount = canvas?.getObjects().length || 0;

    return {
      left: 130 + (objectCount % 6) * 24,
      top: 96 + (objectCount % 5) * 22,
    };
  };

  const addCanvasObject = (object) => {
    const canvas = fabricCanvasRef.current;

    if (!canvas || !object) {
      return;
    }

    canvas.add(object);
    canvas.setActiveObject(object);
    canvas.renderAll();
    persistActiveCanvas();
  };

  const addCanvasGroup = (fabric, objects, label, position = getInsertPosition()) => {
    const group = new fabric.Group(objects, {
      left: position.left,
      top: position.top,
      label,
    });

    addCanvasObject(group);
  };

  const addToolToCanvas = (toolId) => {
    const canvas = fabricCanvasRef.current;
    const fabric = fabricModuleRef.current;
    const position = getInsertPosition();

    if (toolId === 'image') {
      imageInputRef.current?.click();
      return;
    }

    if (!canvas || !fabric) {
      return;
    }

    if (toolId === 'text') {
      addTextToCanvas();
      return;
    }

    if (toolId === 'rectangle') {
      addShapeToCanvas();
      return;
    }

    if (toolId === 'line') {
      addLineToCanvas();
      return;
    }

    if (toolId === 'label') {
      addCanvasObject(
        new fabric.Textbox('Label', {
          left: position.left,
          top: position.top,
          width: 130,
          fontSize: 13,
          fontWeight: 700,
          fill: selectedColor,
          fontFamily: 'Arial',
          label: 'Label',
        })
      );
      return;
    }

    if (toolId === 'divider') {
      addCanvasObject(
        new fabric.Line([position.left, position.top, position.left + 260, position.top], {
          stroke: selectedColor,
          strokeWidth: 2,
          label: 'Divider',
        })
      );
      return;
    }

    const textFill = '#0f172a';
    const borderColor = selectedColor === '#ffffff' ? '#94a3b8' : selectedColor;
    const softFill = selectedColor === '#ffffff' ? '#ffffff' : '#f8fafc';

    const groupFactories = {
      button: () => [
        new fabric.Rect({ left: 0, top: 0, width: 150, height: 42, rx: 9, ry: 9, fill: selectedColor, stroke: borderColor, strokeWidth: 1 }),
        new fabric.Textbox('Button', { left: 16, top: 12, width: 118, fontSize: 13, fontWeight: 700, textAlign: 'center', fill: '#ffffff', fontFamily: 'Arial' }),
      ],
      icon: () => [
        new fabric.Circle({ left: 0, top: 0, radius: 24, fill: '#ffffff', stroke: borderColor, strokeWidth: 2 }),
        new fabric.Textbox('*', { left: 14, top: 8, width: 20, fontSize: 26, textAlign: 'center', fill: selectedColor, fontFamily: 'Arial' }),
      ],
      input: () => [
        new fabric.Rect({ left: 0, top: 0, width: 180, height: 42, rx: 7, ry: 7, fill: '#ffffff', stroke: '#94a3b8', strokeWidth: 1 }),
        new fabric.Textbox('Input', { left: 12, top: 13, width: 150, fontSize: 12, fill: '#64748b', fontFamily: 'Arial' }),
      ],
      checkbox: () => [
        new fabric.Rect({ left: 0, top: 2, width: 18, height: 18, rx: 3, ry: 3, fill: '#ffffff', stroke: borderColor, strokeWidth: 2 }),
        new fabric.Textbox('Checkbox', { left: 28, top: 1, width: 110, fontSize: 13, fill: textFill, fontFamily: 'Arial' }),
      ],
      radio: () => [
        new fabric.Circle({ left: 0, top: 2, radius: 9, fill: '#ffffff', stroke: borderColor, strokeWidth: 2 }),
        new fabric.Textbox('Radio', { left: 28, top: 1, width: 90, fontSize: 13, fill: textFill, fontFamily: 'Arial' }),
      ],
      dropdown: () => [
        new fabric.Rect({ left: 0, top: 0, width: 190, height: 42, rx: 7, ry: 7, fill: '#ffffff', stroke: '#94a3b8', strokeWidth: 1 }),
        new fabric.Textbox('Dropdown', { left: 12, top: 13, width: 130, fontSize: 12, fill: '#475569', fontFamily: 'Arial' }),
        new fabric.Textbox('v', { left: 166, top: 12, width: 14, fontSize: 13, fill: '#475569', fontFamily: 'Arial' }),
      ],
      textarea: () => [
        new fabric.Rect({ left: 0, top: 0, width: 210, height: 92, rx: 8, ry: 8, fill: '#ffffff', stroke: '#94a3b8', strokeWidth: 1 }),
        new fabric.Textbox('Textarea', { left: 12, top: 12, width: 180, fontSize: 12, fill: '#64748b', fontFamily: 'Arial' }),
        new fabric.Rect({ left: 12, top: 40, width: 170, height: 4, rx: 2, ry: 2, fill: '#e2e8f0', strokeWidth: 0 }),
        new fabric.Rect({ left: 12, top: 55, width: 140, height: 4, rx: 2, ry: 2, fill: '#e2e8f0', strokeWidth: 0 }),
      ],
      container: () => [
        new fabric.Rect({ left: 0, top: 0, width: 250, height: 150, rx: 10, ry: 10, fill: softFill, stroke: '#94a3b8', strokeDashArray: [6, 4], strokeWidth: 1 }),
        new fabric.Textbox('Container', { left: 14, top: 12, width: 120, fontSize: 12, fontWeight: 700, fill: '#475569', fontFamily: 'Arial' }),
      ],
      grid: () => [
        new fabric.Rect({ left: 0, top: 0, width: 220, height: 132, rx: 8, ry: 8, fill: '#ffffff', stroke: '#94a3b8', strokeWidth: 1 }),
        new fabric.Line([73, 0, 73, 132], { stroke: '#cbd5e1', strokeWidth: 1 }),
        new fabric.Line([146, 0, 146, 132], { stroke: '#cbd5e1', strokeWidth: 1 }),
        new fabric.Line([0, 66, 220, 66], { stroke: '#cbd5e1', strokeWidth: 1 }),
      ],
      columns: () => [
        new fabric.Rect({ left: 0, top: 0, width: 230, height: 126, rx: 8, ry: 8, fill: '#ffffff', stroke: '#94a3b8', strokeWidth: 1 }),
        new fabric.Rect({ left: 12, top: 12, width: 96, height: 102, rx: 6, ry: 6, fill: '#f1f5f9', strokeWidth: 0 }),
        new fabric.Rect({ left: 122, top: 12, width: 96, height: 102, rx: 6, ry: 6, fill: '#f1f5f9', strokeWidth: 0 }),
      ],
      card: () => [
        new fabric.Rect({ left: 0, top: 0, width: 210, height: 120, rx: 10, ry: 10, fill: '#ffffff', stroke: '#cbd5e1', strokeWidth: 1 }),
        new fabric.Rect({ left: 14, top: 16, width: 76, height: 8, rx: 4, ry: 4, fill: selectedColor, opacity: 0.35, strokeWidth: 0 }),
        new fabric.Rect({ left: 14, top: 44, width: 160, height: 5, rx: 3, ry: 3, fill: '#e2e8f0', strokeWidth: 0 }),
        new fabric.Rect({ left: 14, top: 60, width: 130, height: 5, rx: 3, ry: 3, fill: '#e2e8f0', strokeWidth: 0 }),
      ],
      section: () => [
        new fabric.Rect({ left: 0, top: 0, width: 280, height: 110, rx: 8, ry: 8, fill: '#ffffff', stroke: '#cbd5e1', strokeWidth: 1 }),
        new fabric.Textbox('Section', { left: 16, top: 14, width: 120, fontSize: 15, fontWeight: 700, fill: textFill, fontFamily: 'Arial' }),
        new fabric.Rect({ left: 16, top: 48, width: 210, height: 6, rx: 3, ry: 3, fill: '#e2e8f0', strokeWidth: 0 }),
      ],
      tabs: () => [
        new fabric.Rect({ left: 0, top: 0, width: 210, height: 40, rx: 8, ry: 8, fill: '#f8fafc', stroke: '#cbd5e1', strokeWidth: 1 }),
        new fabric.Rect({ left: 4, top: 4, width: 64, height: 32, rx: 7, ry: 7, fill: selectedColor, strokeWidth: 0 }),
        new fabric.Textbox('Tab 1', { left: 16, top: 13, width: 42, fontSize: 10, fill: '#ffffff', fontFamily: 'Arial' }),
        new fabric.Textbox('Tab 2', { left: 86, top: 13, width: 42, fontSize: 10, fill: '#475569', fontFamily: 'Arial' }),
        new fabric.Textbox('Tab 3', { left: 146, top: 13, width: 42, fontSize: 10, fill: '#475569', fontFamily: 'Arial' }),
      ],
      navbar: () => [
        new fabric.Rect({ left: 0, top: 0, width: 300, height: 54, rx: 8, ry: 8, fill: '#0f172a', strokeWidth: 0 }),
        new fabric.Textbox('Brand', { left: 16, top: 18, width: 70, fontSize: 13, fontWeight: 700, fill: '#ffffff', fontFamily: 'Arial' }),
        new fabric.Textbox('Home', { left: 142, top: 20, width: 42, fontSize: 10, fill: '#cbd5e1', fontFamily: 'Arial' }),
        new fabric.Textbox('Pages', { left: 198, top: 20, width: 42, fontSize: 10, fill: '#cbd5e1', fontFamily: 'Arial' }),
      ],
      breadcrumb: () => [
        new fabric.Textbox('Home / Section / Page', { left: 0, top: 0, width: 220, fontSize: 12, fill: '#475569', fontFamily: 'Arial' }),
      ],
      sidebar: () => [
        new fabric.Rect({ left: 0, top: 0, width: 120, height: 190, rx: 8, ry: 8, fill: '#0f172a', strokeWidth: 0 }),
        new fabric.Rect({ left: 14, top: 18, width: 62, height: 8, rx: 4, ry: 4, fill: '#ffffff', opacity: 0.85, strokeWidth: 0 }),
        new fabric.Rect({ left: 14, top: 52, width: 88, height: 22, rx: 6, ry: 6, fill: selectedColor, strokeWidth: 0 }),
        new fabric.Rect({ left: 14, top: 88, width: 72, height: 6, rx: 3, ry: 3, fill: '#94a3b8', strokeWidth: 0 }),
        new fabric.Rect({ left: 14, top: 116, width: 78, height: 6, rx: 3, ry: 3, fill: '#94a3b8', strokeWidth: 0 }),
      ],
    };

    const factory = groupFactories[toolId];
    if (factory) {
      addCanvasGroup(fabric, factory(), mockupToolGroups.flatMap((group) => group.tools).find((tool) => tool.id === toolId)?.label || 'Tool', position);
    }
  };

  const handleImageUpload = (event) => {
    const file = event.target.files?.[0];
    const canvas = fabricCanvasRef.current;
    const fabric = fabricModuleRef.current;

    if (!file || !canvas || !fabric) {
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const image = await fabric.Image.fromURL(reader.result);
      const position = getInsertPosition();

      image.set({
        left: position.left,
        top: position.top,
        label: 'Image',
      });
      image.scaleToWidth(190);
      addCanvasObject(image);
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const updateSelectedObjectProperty = (property, value) => {
    const canvas = fabricCanvasRef.current;
    const activeObject = canvas?.getActiveObject();

    if (!canvas || !activeObject) {
      return;
    }

    const numericValue = Number(value);
    const updateObject = (object) => {
      if (property === 'width' && numericValue > 0 && object.width) {
        object.set('scaleX', numericValue / object.width);
      } else if (property === 'height' && numericValue > 0 && object.height) {
        object.set('scaleY', numericValue / object.height);
      } else if (property === 'x') {
        object.set('left', numericValue);
      } else if (property === 'y') {
        object.set('top', numericValue);
      } else if (property === 'opacity') {
        object.set('opacity', Math.min(1, Math.max(0, numericValue / 100)));
      } else if (property === 'fillOpacity') {
        object.set('opacity', Math.min(1, Math.max(0, numericValue / 100)));
      } else if (property === 'strokeWidth') {
        object.set('strokeWidth', Math.max(0, numericValue));
      } else if (property === 'fixed') {
        object.set({
          lockMovementX: value,
          lockMovementY: value,
          lockScalingX: value,
          lockScalingY: value,
          lockRotation: value,
        });
      }
    };

    const updateColorObject = (object) => {
      if (object.type === 'group' && object.getObjects) {
        object.getObjects().forEach(updateColorObject);
        return;
      }

      if (property === 'fill') {
        object.set('fill', value);
      } else if (property === 'stroke') {
        object.set('stroke', value);
      }
    };

    if (property === 'fill' || property === 'stroke') {
      updateColorObject(activeObject);
      if (property === 'fill') {
        setSelectedColor(value);
      }
    } else {
      updateObject(activeObject);
    }

    activeObject.setCoords();
    canvas.renderAll();
    syncSelectedObjectState(activeObject);
    persistActiveCanvas();
  };

  const applySelectedColor = (color) => {
    const canvas = fabricCanvasRef.current;
    const activeObject = canvas?.getActiveObject();

    setSelectedColor(color);
    if (canvas?.freeDrawingBrush) {
      canvas.freeDrawingBrush.color = color;
    }

    if (!canvas || !activeObject) {
      return;
    }

    const colorObject = (object) => {
      if (object.type === 'group' && object.getObjects) {
        object.getObjects().forEach(colorObject);
        return;
      }

      if (object.type === 'line') {
        object.set('stroke', color);
      } else if (object.type?.includes('text')) {
        object.set('fill', color);
      } else {
        object.set({
          fill: color,
          stroke: color === '#ffffff' ? '#94a3b8' : color,
        });
      }
    };

    if (activeObject.type === 'activeSelection') {
      activeObject.getObjects().forEach(colorObject);
    } else {
      colorObject(activeObject);
    }

    canvas.renderAll();
    persistActiveCanvas();
  };

  const duplicateSelectedObject = async () => {
    const canvas = fabricCanvasRef.current;
    const activeObject = canvas?.getActiveObject();

    if (!canvas || !activeObject) {
      return;
    }

    const clone = await activeObject.clone(['label', 'componentId']);
    clone.set({
      left: (clone.left || 0) + 22,
      top: (clone.top || 0) + 22,
    });
    canvas.add(clone);
    canvas.setActiveObject(clone);
    canvas.renderAll();
    persistActiveCanvas();
  };

  const resetActiveScreenCanvas = () => {
    const canvas = fabricCanvasRef.current;
    const fabric = fabricModuleRef.current;

    if (!canvas || !fabric || !activeScreen) {
      return;
    }

    delete canvasSnapshotsRef.current[activeScreen.id];
    isRestoringCanvasRef.current = true;
    canvas.clear();
    canvas.backgroundColor = '#f8fafc';
    buildGeneratedLayout(fabric, canvas, activeScreen, data, generationMode);
    fitCanvasToViewport(canvas);
    canvas.renderAll();
    isRestoringCanvasRef.current = false;
    persistActiveCanvas();
  };

  const toggleDrawMode = () => {
    const canvas = fabricCanvasRef.current;
    const fabric = fabricModuleRef.current;

    if (!canvas || !fabric) {
      return;
    }

    const nextDrawingMode = !canvas.isDrawingMode;
    canvas.isDrawingMode = nextDrawingMode;

    if (nextDrawingMode) {
      canvas.freeDrawingBrush = canvas.freeDrawingBrush || new fabric.PencilBrush(canvas);
      canvas.freeDrawingBrush.color = selectedColor;
      canvas.freeDrawingBrush.width = 3;
    }

    setActiveTool(nextDrawingMode ? 'draw' : 'select');
  };

  const setSelectMode = () => {
    const canvas = fabricCanvasRef.current;

    if (canvas) {
      canvas.isDrawingMode = false;
    }
    setActiveTool('select');
  };

  const updateZoom = (nextZoom) => {
    const canvas = fabricCanvasRef.current;
    const viewport = canvasViewportRef.current;
    const clampedZoom = Math.min(2, Math.max(0.5, nextZoom));

    if (!canvas || !viewport) {
      return;
    }

    canvas.setDimensions({
      width: Math.round(CANVAS_BASE_WIDTH * clampedZoom),
      height: Math.round(CANVAS_BASE_HEIGHT * clampedZoom),
    });
    canvas.setViewportTransform([clampedZoom, 0, 0, clampedZoom, 0, 0]);
    setZoomLevel(clampedZoom);
    canvas.renderAll();
    viewport.scrollLeft = 0;
    viewport.scrollTop = 0;
  };

  const exportCanvasPNG = () => {
    const canvas = fabricCanvasRef.current;

    if (!canvas || !activeScreen) {
      return;
    }

    const dataUrl = canvas.toDataURL({
      format: 'png',
      multiplier: 2,
    });
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${activeScreen.id || 'screen'}-${generationMode.toLowerCase()}.png`;
    link.click();
  };

  const deleteSelectedObject = () => {
    const canvas = fabricCanvasRef.current;
    const selectedObjects = canvas?.getActiveObjects() || [];

    selectedObjects.forEach((object) => canvas.remove(object));
    canvas?.discardActiveObject();
    canvas?.renderAll();
    persistActiveCanvas();
  };

  const moveSelectedObject = (direction) => {
    const canvas = fabricCanvasRef.current;
    const activeObject = canvas?.getActiveObject();

    if (!canvas || !activeObject) {
      return;
    }

    if (direction === 'front') {
      canvas.bringObjectToFront(activeObject);
    } else {
      canvas.sendObjectToBack(activeObject);
    }
    canvas.renderAll();
    persistActiveCanvas();
  };

  const handleSaveDraft = () => {
    saveMockupsDraft({
      projectName,
      prompt,
      generationMode,
      selectedSources,
      data,
      screenThumbnails,
    });
    setNotice('Draft saved successfully.');

    setTimeout(() => {
      setNotice('');
    }, 3000);
  };

  const handleResetPrompt = () => {
    setProjectName(defaultProjectName);
    setPrompt(defaultPrompt);
    setGenerationMode('Wireframe');
    setSelectedSources([]);
    setData(null);
    setError('');
    setNotice('Form reset successfully.');
    setActiveScreenId(null);
    canvasSnapshotsRef.current = {};
    setScreenThumbnails({});
    setIsGenerateMenuOpen(false);
    fabricCanvasRef.current?.dispose();
    fabricCanvasRef.current = null;
    fabricModuleRef.current = null;
    setIsCanvasReady(false);
    setSelectedObjectLabel('');
    setSelectedObjectProperties(defaultInspectorValues);
    setActiveTool('select');
    setZoomLevel(1);

    setTimeout(() => {
      setNotice('');
    }, 3000);
    
  };

  function formatErrorMessage(error) {
    if (!error) {
      return 'Generation failed.';
    }

    if (typeof error === 'string') {
      return error;
    }

    if (error instanceof Error) {
      return error.message || 'Generation failed.';
    }

    if (typeof error === 'object') {
      return error.message || error.detail || JSON.stringify(error);
    }

    return String(error);
  }

  function hasRenderableScreens(result) {
    return Boolean(result && Array.isArray(result.screens) && result.screens.length);
  }

  function buildLocalMockupResult(mode, generationPrompt, sources) {
    const isMockup = mode === 'Mockup';
    const sourceCount = sources.length;
    const modeLabel = isMockup ? 'Mockup' : 'Wireframe';
    const screenCount = Math.max(3, Math.min(5, sourceCount + 2));
    const promptSnippet = generationPrompt.trim().slice(0, 180);

    const screens = Array.from({ length: screenCount }, (_, index) => {
      const step = index + 1;
      return {
        id: `${isMockup ? 'MK' : 'WF'}-${String(step).padStart(2, '0')}`,
        title: `${modeLabel} Screen ${step}`,
        type: modeLabel,
        status: 'Generated',
        description: promptSnippet || `${modeLabel} guidance for screen ${step}`,
        sections: isMockup
          ? ['Hero area', 'Primary actions', 'Content summary', 'Footer actions']
          : ['Header', 'Metrics', 'Chart area', 'Table area'],
        notes: sourceCount
          ? `Generated from ${sourceCount} selected source${sourceCount === 1 ? '' : 's'}`
          : 'Generated from prompt only',
        primary_actions: isMockup ? ['Review', 'Edit', 'Submit'] : ['Filter', 'Add'],
        data_points: sourceCount
          ? sources.map((source) => source.name || source.path).slice(0, 3)
          : ['No selected sources'],
      };
    });

    const componentLibrary = [
      { id: 'block-1', label: 'Title block', type: 'Generated section' },
      { id: 'block-2', label: 'Content block', type: 'Generated section' },
      { id: 'block-3', label: 'Action block', type: 'Generated section' },
    ];

    return {
      summary: {
        totalScreens: screens.length,
        selectedFlow: sourceCount
          ? `Generated from ${sourceCount} selected source${sourceCount === 1 ? '' : 's'}`
          : 'Generated from prompt only',
        exportedViews: ['Preview', 'JSON'],
        mode: modeLabel,
      },
      screens,
      componentLibrary,
      canvasPreset: componentLibrary.map((component) => component.id),
      jsonView: {
        layout: mode.toLowerCase(),
        fidelity: isMockup ? 'medium' : 'low',
        generatedFrom: 'Local fallback generator',
        prompt: promptSnippet,
      },
      designNotes: [
        'Backend generation unavailable. Showing a local fallback so the canvas stays usable.',
      ],
      metadata: {
        generation_id: `local-${Date.now()}`,
        project_id: projectName || '',
        provider: 'local-fallback',
        model: mode.toLowerCase(),
        prompt_version: 'local',
        created_at: new Date().toISOString(),
        token_usage: {
          input_tokens: 0,
          output_tokens: 0,
          prompt_tokens: 0,
          completion_tokens: 0,
          total_tokens: 0,
        },
      },
      artifact: {
        screens,
        wireframe_strategy: sourceCount
          ? `Local fallback using ${sourceCount} selected source${sourceCount === 1 ? '' : 's'}`
          : 'Local fallback from prompt',
        design_notes: [
          'Backend generation unavailable. Showing a local fallback so the canvas stays usable.',
        ],
      },
      module: 'local-fallback',
    };
  }

  return (
    <DashboardLayout>
      <section className="rounded-[1.75rem] border border-[#243244] bg-[#111827] p-6 text-slate-100 shadow-[0_24px_70px_rgba(0,0,0,0.24)]">
          <h2 className="text-3xl font-semibold tracking-tight text-white">
            Wireframe & Mockup Generator
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-400">
            Choose the output type and review the generated screens.
          </p>

        

          <label className="mt-6 block">
            <span className="text-sm font-medium text-white">Requirements input</span>
            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              className="mt-3 h-40 w-full rounded-[1.5rem] border border-[#2c3b52] bg-[#1a2638] p-4 text-sm leading-7 text-white outline-none transition placeholder:text-slate-500 focus:border-sky-400"
              placeholder="Use the approved requirements to describe the screens you want to generate..."
            />
          </label>

          <div className="mockup-source-picker mt-5 rounded-[1.5rem] border border-[#2c3b52] bg-[#1a2638] p-4">
            <SourcePicker onSelectionChange={setSelectedSources} />
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsGenerateMenuOpen((current) => !current)}
                disabled={loading}
                className="flex items-center gap-2 rounded-xl bg-[#020617] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#0b1120] disabled:opacity-70"
              >
                {loading ? `Generating ${generationMode.toLowerCase()}...` : `Generate ${generationMode}`}
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4 fill-none stroke-current stroke-[1.8]"
                >
                  <path
                    d="M7 9l5 5 5-5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {isGenerateMenuOpen && (
                <div className="absolute left-0 top-14 z-20 w-52 rounded-xl border border-[#2c3b52] bg-[#0f172a] p-2 shadow-xl">
                  {generationOptions.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        setIsGenerateMenuOpen(false);
                        loadMode(option);
                      }}
                      className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium transition ${
                        generationMode === option
                          ? 'bg-sky-500 text-white'
                          : 'text-slate-200 hover:bg-[#1e293b]'
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleSaveDraft}
              className="rounded-xl border border-[#2c3b52] bg-transparent px-5 py-3 text-sm font-medium text-white transition hover:bg-[#1e293b]"
            >
              Save Draft
            </button>

            <button
              type="button"
              onClick={handleResetPrompt}
              className="rounded-xl border border-[#2c3b52] bg-transparent px-5 py-3 text-sm font-medium text-white transition hover:bg-[#1e293b]"
            >
              Reset Prompt
            </button>
          </div>

          {notice && (
            <div className="mt-5 rounded-[1.25rem] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {notice}
            </div>
          )}

          {error && (
            <div className="mt-5 rounded-[1.25rem] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}
      </section>

      <DashboardFullWidth>
        {data ? (
          <section className="grid min-h-[460px] w-full min-w-0 rounded-[1.25rem] border border-[#243244] bg-[#0b1020] shadow-[0_24px_70px_rgba(0,0,0,0.28)] xl:grid-cols-[190px_minmax(0,1fr)_240px]">
            <aside className="border-b border-[#243244] bg-[#080d1b] p-3 xl:border-b-0 xl:border-r">
              <p className="px-2 pt-1 text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
                Screens
              </p>
              <div className="hide-scrollbar mt-4 max-h-[640px] space-y-3 overflow-y-auto pr-1">
                {data.screens.map((screen, index) => (
                  <button
                    key={screen.id}
                    type="button"
                    onClick={() => selectScreen(screen.id)}
                    className={`w-full rounded-xl border p-2 text-left transition ${
                      screen.id === activeScreen?.id
                        ? 'border-sky-400 bg-[#082f49] shadow-sm'
                        : 'border-[#22314a] bg-[#111827] hover:border-slate-500'
                    }`}
                  >
                    <div className="aspect-[16/10] overflow-hidden rounded-lg border border-[#2c3b52] bg-[#e5e7eb]">
                      {screenThumbnails[screen.id] ? (
                        <img
                          src={screenThumbnails[screen.id]}
                          alt={`${screen.title} thumbnail`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="h-full rounded-md border border-slate-300 bg-white p-2">
                          <div className="h-2 w-14 rounded-full bg-slate-800" />
                          <div className="mt-3 grid grid-cols-[1fr_0.7fr] gap-2">
                            <div className="space-y-1.5">
                              <div className="h-2 rounded-full bg-slate-200" />
                              <div className="h-2 w-4/5 rounded-full bg-slate-200" />
                              <div className="h-9 rounded-md border border-slate-200 bg-white" />
                            </div>
                            <div className="space-y-1.5">
                              <div className="h-5 rounded-md border border-slate-200 bg-white" />
                              <div className="h-8 rounded-md border border-slate-200 bg-white" />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                    <p className="mt-2 text-xs font-semibold text-slate-400">
                      {index + 1}. {screen.id}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold leading-5 text-white">
                      {screen.title}
                    </p>
                  </button>
                ))}
              </div>
            </aside>

            <article className="min-w-0 overflow-hidden bg-[#0f172a]">
              <div className="border-b border-[#243244] bg-[#111827] p-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
                    Toolbar
                  </p>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-lg font-semibold text-white">{activeScreen?.title}</h3>
                    <p className="text-sm text-slate-400">
                    {selectedObjectLabel ? `Selected: ${selectedObjectLabel}` : 'Select, drag, resize, or edit any object on the canvas.'}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <IconButton label="Select" onClick={setSelectMode} isActive={activeTool === 'select'}>
                    <PointerIcon />
                  </IconButton>
                  <IconButton label="Draw" onClick={toggleDrawMode} isActive={activeTool === 'draw'}>
                    <PencilIcon />
                  </IconButton>
                  <IconButton label="Add text" onClick={addTextToCanvas}>
                    <TextIcon />
                  </IconButton>
                  <IconButton label="Rectangle" onClick={addShapeToCanvas}>
                    <ShapeIcon />
                  </IconButton>
                  <IconButton label="Circle" onClick={addCircleToCanvas}>
                    <CircleIcon />
                  </IconButton>
                  <IconButton label="Line" onClick={addLineToCanvas}>
                    <LineIcon />
                  </IconButton>
                  <div className="mx-1 h-8 w-px bg-[#2c3b52]" />
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setIsColorPlateOpen((current) => !current)}
                      title="Color plate"
                      aria-label="Color plate"
                      aria-expanded={isColorPlateOpen}
                      className="flex h-9 items-center gap-2 rounded-lg border border-[#2c3b52] bg-[#0b1020] px-2.5 text-xs font-semibold text-slate-200 transition hover:border-sky-400 hover:bg-[#172033]"
                    >
                      <span
                        className="h-5 w-5 rounded-md border border-white/20 shadow-inner"
                        style={{ backgroundColor: selectedColor }}
                      />
                      <PaletteIcon />
                    </button>

                    {isColorPlateOpen && (
                      <div className="absolute left-0 top-11 z-30 w-[304px] rounded-lg border border-[#2c3b52] bg-[#111827] p-3 shadow-[0_18px_48px_rgba(0,0,0,0.38)]">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
                            Color
                          </p>
                          <span className="rounded-md border border-[#2c3b52] px-2 py-1 text-xs font-semibold text-slate-300">
                            {selectedColor.toUpperCase()}
                          </span>
                        </div>

                        <div className="mt-3 space-y-3">
                          {colorPlateGroups.map((group) => (
                            <div key={group.label}>
                              <p className="mb-1.5 text-[11px] font-semibold text-slate-400">{group.label}</p>
                              <div className="grid grid-cols-8 gap-1.5">
                                {group.colors.map((color) => (
                                  <button
                                    key={`${group.label}-${color}`}
                                    type="button"
                                    onClick={() => {
                                      applySelectedColor(color);
                                      setIsColorPlateOpen(false);
                                    }}
                                    title={color}
                                    aria-label={`Apply ${color}`}
                                    className={`h-7 w-7 rounded-md border transition ${
                                      selectedColor === color
                                        ? 'border-sky-300 ring-2 ring-sky-500/35'
                                        : 'border-[#2c3b52]'
                                    }`}
                                    style={{ backgroundColor: color }}
                                  />
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>

                        <label className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-[#2c3b52] bg-[#0b1020] px-3 py-2">
                          <span className="text-xs font-semibold text-slate-300">Custom color</span>
                          <input
                            type="color"
                            value={selectedColor}
                            onChange={(event) => applySelectedColor(event.target.value)}
                            className="h-8 w-12 cursor-pointer rounded border-0 bg-transparent p-0"
                            aria-label="Choose custom color"
                          />
                        </label>
                      </div>
                    )}
                  </div>
                  <div className="mx-1 h-8 w-px bg-[#2c3b52]" />
                  <IconButton label="Bring forward" onClick={() => moveSelectedObject('front')}>
                    <LayerUpIcon />
                  </IconButton>
                  <IconButton label="Send backward" onClick={() => moveSelectedObject('back')}>
                    <LayerDownIcon />
                  </IconButton>
                  <IconButton label="Duplicate" onClick={duplicateSelectedObject}>
                    <DuplicateIcon />
                  </IconButton>
                  <IconButton label="Reset screen" onClick={resetActiveScreenCanvas}>
                    <ResetIcon />
                  </IconButton>
                  <IconButton label="Zoom out" onClick={() => updateZoom(zoomLevel - 0.1)}>
                    <MinusIcon />
                  </IconButton>
                  <span className="min-w-12 text-center text-xs font-semibold text-slate-300">
                    {Math.round(zoomLevel * 100)}%
                  </span>
                  <IconButton label="Zoom in" onClick={() => updateZoom(zoomLevel + 0.1)}>
                    <PlusIcon />
                  </IconButton>
                  <IconButton label="Delete selected" onClick={deleteSelectedObject}>
                    <TrashIcon />
                  </IconButton>
                  <div className="ml-auto" />
                  <button
                    type="button"
                    onClick={exportCanvasPNG}
                    className="flex h-9 items-center gap-2 rounded-lg border border-sky-500/40 bg-sky-500 px-3 text-sm font-semibold text-white transition hover:bg-sky-400"
                  >
                    <DownloadIcon />
                    Export
                  </button>
                </div>
              </div>

              <div ref={canvasViewportRef} className="h-[calc(100vh-17rem)] min-h-[520px] w-full overflow-auto bg-[#0b1020] p-4">
                <div className="flex min-h-full w-full items-start justify-center">
                  <div className="max-w-full rounded-md border border-[#2c3b52] bg-[#111827] p-2 shadow-[0_18px_50px_rgba(0,0,0,0.32)]">
                    <canvas ref={canvasElementRef} />
                  </div>
                </div>
              </div>
            </article>

            <aside className="border-t border-[#243244] bg-[#080d1b] p-4 xl:border-l xl:border-t-0">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
                Insert
              </p>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <label className="mt-4 block">
                <span className="sr-only">Search components</span>
                <input
                  value={toolSearch}
                  onChange={(event) => setToolSearch(event.target.value)}
                  placeholder="Search components"
                  className="w-full rounded-lg border border-[#22314a] bg-[#111827] px-3 py-2 text-sm text-white outline-none placeholder:text-slate-500 focus:border-sky-400"
                />
              </label>

              <div className="hide-scrollbar mt-4 max-h-[320px] space-y-3 overflow-y-auto pr-1">
                {filteredToolGroups.map((group) => (
                  <section key={group.label}>
                    <button
                      type="button"
                      onClick={() => toggleToolGroup(group.label)}
                      className="mb-2 flex w-full items-center justify-between rounded-md px-1 py-1 text-left transition hover:bg-[#111827]"
                      aria-expanded={expandedToolGroups[group.label] ?? true}
                    >
                      <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                        {group.label}
                      </span>
                      <span className="text-xs text-slate-600">
                        {(expandedToolGroups[group.label] ?? true) ? 'v' : '>'}
                      </span>
                    </button>
                    {(expandedToolGroups[group.label] ?? true) && (
                      <div className="grid grid-cols-3 gap-2">
                        {group.tools.map((tool) => (
                          <button
                            key={tool.id}
                            type="button"
                            onClick={() => addToolToCanvas(tool.id)}
                            title={tool.label}
                            className="flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-lg border border-[#22314a] bg-[#111827] px-2 py-2 text-center transition hover:border-sky-400 hover:bg-[#0f2741]"
                          >
                            <span className="flex h-6 min-w-6 items-center justify-center rounded border border-[#2c3b52] px-1 text-[10px] font-semibold text-slate-300">
                              {tool.icon}
                            </span>
                            <span className="text-[11px] font-medium leading-4 text-slate-300">{tool.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </section>
                ))}
              </div>

              <div className="mt-5 rounded-lg bg-white text-slate-900 shadow-[0_12px_28px_rgba(0,0,0,0.24)]">
                <div className="border-b border-slate-200 px-3 py-3">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-600">
                    Properties
                  </p>
                  <p className="mt-1 truncate text-xs font-semibold text-slate-500">
                    {selectedObjectLabel || 'No object selected'}
                  </p>
                </div>

                <div className="hide-scrollbar max-h-[520px] space-y-0 overflow-y-auto px-3 pb-3">
                  {selectedObjectLabel ? (
                    <>
                      <div className="py-3">
                        <div className="mb-3 flex items-center justify-between">
                          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-600">
                            Sizing
                          </p>
                          <span className="text-xs text-slate-500">⊙</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <InspectorNumberInput
                            label="W"
                            value={selectedObjectProperties.width}
                            onChange={(value) => updateSelectedObjectProperty('width', value)}
                          />
                          <InspectorNumberInput
                            label="H"
                            value={selectedObjectProperties.height}
                            onChange={(value) => updateSelectedObjectProperty('height', value)}
                          />
                          <InspectorNumberInput
                            label="X"
                            value={selectedObjectProperties.x}
                            onChange={(value) => updateSelectedObjectProperty('x', value)}
                          />
                          <InspectorNumberInput
                            label="Y"
                            value={selectedObjectProperties.y}
                            onChange={(value) => updateSelectedObjectProperty('y', value)}
                          />
                        </div>
                        <label className="mt-3 flex items-center gap-2 text-xs font-semibold text-slate-700">
                          <input
                            type="checkbox"
                            checked={selectedObjectProperties.fixed}
                            onChange={(event) => updateSelectedObjectProperty('fixed', event.target.checked)}
                            className="h-3.5 w-3.5 rounded border-slate-300 accent-blue-600"
                          />
                          Fixed
                        </label>
                      </div>

                      <InspectorSection title="Auto layout">
                        <div className="flex flex-wrap items-center gap-2">
                          {['Grid', 'Row', 'Column', 'Free'].map((item, index) => (
                            <button
                              key={item}
                              type="button"
                              className={`relative flex h-7 w-7 items-center justify-center rounded border text-[0px] font-semibold ${
                                index === 0
                                  ? 'border-blue-200 bg-blue-50 text-blue-600'
                                  : 'border-slate-200 bg-white text-slate-500'
                              }`}
                              title={item}
                            >
                              <span className={`text-xs ${index === 0 ? 'text-blue-600' : 'text-slate-500'}`}>
                                {item.slice(0, 2).toUpperCase()}
                              </span>
                              {index === 0 ? '╞' : index === 1 ? '╥' : index === 2 ? '▦' : '□'}
                            </button>
                          ))}
                          <button
                            type="button"
                            className="ml-2 flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-white text-xs font-semibold text-slate-500"
                            title="More layout"
                          >
                            +
                          </button>
                        </div>
                        <div className="mt-2 grid grid-cols-[1fr_auto] gap-3">
                          <InspectorNumberInput label="Gap" value={16} suffix="px" onChange={() => {}} />
                          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                            <input type="checkbox" className="h-3.5 w-3.5 rounded border-slate-300 accent-blue-600" />
                            Wrap
                          </label>
                        </div>
                      </InspectorSection>

                      <InspectorSection title="Appearance">
                        <InspectorNumberInput
                          label="○"
                          value={selectedObjectProperties.opacity}
                          min={0}
                          max={100}
                          suffix="%"
                          onChange={(value) => updateSelectedObjectProperty('opacity', value)}
                        />
                      </InspectorSection>

                      <InspectorSection title="Fill">
                        <div className="grid grid-cols-[1fr_76px] gap-2">
                          <InspectorColorInput
                            value={selectedObjectProperties.fill}
                            onChange={(value) => updateSelectedObjectProperty('fill', value)}
                          />
                          <InspectorNumberInput
                            label=""
                            value={selectedObjectProperties.fillOpacity}
                            min={0}
                            max={100}
                            suffix="%"
                            onChange={(value) => updateSelectedObjectProperty('fillOpacity', value)}
                          />
                        </div>
                      </InspectorSection>

                      <InspectorSection title="Stroke">
                        <div className="grid grid-cols-[1fr_72px] gap-2">
                          <InspectorColorInput
                            value={selectedObjectProperties.stroke}
                            onChange={(value) => updateSelectedObjectProperty('stroke', value)}
                          />
                          <InspectorNumberInput
                            label=""
                            value={selectedObjectProperties.strokeWidth}
                            min={0}
                            onChange={(value) => updateSelectedObjectProperty('strokeWidth', value)}
                          />
                        </div>
                      </InspectorSection>

                      <InspectorSection title="Effects">
                        <button
                          type="button"
                          className="w-full rounded-md px-2 py-2 text-left text-xs font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-blue-600"
                        >
                          + Add shadow
                        </button>
                      </InspectorSection>

                      <InspectorSection title="Interactions">
                        <button
                          type="button"
                          className="w-full rounded-md px-2 py-2 text-left text-xs font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-blue-600"
                        >
                          + Add interaction
                        </button>
                      </InspectorSection>
                    </>
                  ) : (
                    <p className="my-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm leading-6 text-slate-500">
                      Select an object on the canvas to edit size, position, color, stroke, opacity, and locks.
                    </p>
                  )}
                </div>
              </div>
            </aside>
          </section>
        ) : (
          <div className="rounded-[1.5rem] border border-[#243244] bg-[#111827] p-8 text-sm text-slate-400 shadow-[0_18px_45px_rgba(0,0,0,0.18)]">
            Generate wireframes or mockups from requirements to review the stored output.
          </div>
        )}
      </DashboardFullWidth>
    </DashboardLayout>
  );
}

function buildGeneratedLayout(fabric, canvas, screen, data, mode) {
  const isMockup = mode === 'Mockup';

  if (!isMockup) {
    buildWireframeLayout(fabric, canvas, screen);
    return;
  }

  const accent = isMockup ? '#2563eb' : '#64748b';
  const softAccent = isMockup ? '#dbeafe' : '#f1f5f9';

  const artboard = new fabric.Rect({
    left: 24,
    top: 22,
    width: 592,
    height: 344,
    rx: 14,
    ry: 14,
    fill: '#ffffff',
    stroke: '#cbd5e1',
    strokeWidth: 1,
    selectable: false,
    evented: false,
    label: 'Artboard',
  });

  const title = new fabric.Textbox(screen.title, {
    left: 50,
    top: 48,
    width: 280,
    fontSize: 20,
    fontWeight: 700,
    fill: '#0f172a',
    fontFamily: 'Arial',
    label: 'Screen title',
  });

  const badge = new fabric.Textbox(screen.type, {
    left: 486,
    top: 55,
    width: 78,
    fontSize: 10,
    fontWeight: 700,
    textAlign: 'center',
    fill: '#ffffff',
    fontFamily: 'Arial',
    label: 'Mode badge',
  });

  const badgeShape = new fabric.Rect({
    left: 470,
    top: 48,
    width: 112,
    height: 28,
    rx: 12,
    ry: 12,
    fill: accent,
    label: 'Mode badge background',
  });

  const intro = new fabric.Textbox(screen.description || '', {
    left: 50,
    top: 88,
    width: 360,
    fontSize: 12,
    lineHeight: 1.35,
    fill: '#475569',
    fontFamily: 'Arial',
    label: 'Description',
  });

  canvas.add(artboard, title, badgeShape, badge, intro);

  (screen.sections || []).slice(0, 4).forEach((section, index) => {
    const left = 50 + (index % 2) * 195;
    const top = 145 + Math.floor(index / 2) * 78;
    addLabeledPanel(fabric, canvas, {
      label: section,
      left,
      top,
      width: 172,
      height: 58,
      fill: index === 0 ? softAccent : '#ffffff',
      accent,
    });
  });

  const presetComponents = (data.canvasPreset || [])
    .map((id) => data.componentLibrary?.find((component) => component.id === id))
    .filter(Boolean);

  presetComponents.forEach((component, index) => {
    addComponentObject(fabric, canvas, component, {
      left: 445,
      top: 118 + index * 68,
    });
  });

  if (screen.notes) {
    canvas.add(
      new fabric.Textbox(screen.notes, {
        left: 50,
        top: 318,
        width: 520,
        fontSize: 11,
        fill: '#64748b',
        fontFamily: 'Arial',
        label: 'Notes',
      })
    );
  }
}

function buildWireframeLayout(fabric, canvas, screen) {
  const ink = '#425979';
  const dash = '#8aa1bf';
  const muted = '#dbe3ed';

  const artboard = new fabric.Rect({
    left: 18,
    top: 16,
    width: 604,
    height: 358,
    fill: '#ffffff',
    stroke: '#cbd5e1',
    strokeWidth: 1,
    selectable: false,
    evented: false,
    label: 'Wireframe artboard',
  });
  canvas.add(artboard);

  canvas.add(
    new fabric.Textbox((screen.title || 'Screen').toUpperCase(), {
      left: 32,
      top: 30,
      width: 260,
      fontSize: 10,
      charSpacing: 120,
      fontWeight: 700,
      fill: ink,
      fontFamily: 'Arial',
      label: 'Page header',
    })
  );
  addPlaceholderBar(fabric, canvas, 32, 58, 148, 10, muted);
  addWireframeButton(fabric, canvas, 500, 54, '[ Filter ]');
  addWireframeButton(fabric, canvas, 560, 54, '[ + Add ]');

  canvas.add(
    new fabric.Textbox('METRIC CARDS (4 COL GRID)', {
      left: 32,
      top: 92,
      width: 250,
      fontSize: 9,
      charSpacing: 120,
      fontWeight: 700,
      fill: ink,
      fontFamily: 'Arial',
      label: 'Metric section label',
    })
  );

  for (let index = 0; index < 4; index += 1) {
    const left = 32 + index * 145;
    addDashedPanel(fabric, canvas, left, 108, 132, 62, `Metric ${index + 1}`);
    addPlaceholderBar(fabric, canvas, left + 10, 118, 44, 6, muted);
    addPlaceholderBar(fabric, canvas, left + 10, 132, 34, 12, '#cfd9e6');
    addPlaceholderBar(fabric, canvas, left + 10, 150, 66, 4, '#e5ebf2');
  }

  canvas.add(
    new fabric.Textbox('CHART + DATA TABLE (2/3 - 1/3 SPLIT)', {
      left: 32,
      top: 184,
      width: 290,
      fontSize: 9,
      charSpacing: 90,
      fontWeight: 700,
      fill: ink,
      fontFamily: 'Arial',
      label: 'Chart table label',
    })
  );

  addDashedPanel(fabric, canvas, 32, 200, 380, 104, 'Chart panel');
  addPlaceholderBar(fabric, canvas, 42, 214, 78, 7, muted);
  [28, 42, 24, 50, 34, 62, 48, 58].forEach((height, index) => {
    canvas.add(
      new fabric.Rect({
        left: 42 + index * 46,
        top: 286 - height,
        width: 34,
        height,
        fill: '#f8fafc',
        stroke: dash,
        strokeDashArray: [3, 2],
        strokeWidth: 1,
        label: 'Bar placeholder',
      })
    );
  });
  addWireframeCaption(fabric, canvas, 42, 284, 'Bar chart - monthly data');

  addDashedPanel(fabric, canvas, 422, 200, 180, 104, 'Table panel');
  addPlaceholderBar(fabric, canvas, 434, 214, 64, 7, muted);
  for (let index = 0; index < 6; index += 1) {
    addPlaceholderBar(fabric, canvas, 434, 236 + index * 11, index % 2 ? 110 : 150, 4, '#dfe7f1');
    addPlaceholderBar(fabric, canvas, 562, 236 + index * 11, 30, 4, '#dfe7f1');
  }
  addWireframeCaption(fabric, canvas, 434, 284, 'List / table rows');

  canvas.add(
    new fabric.Textbox('SECONDARY PANELS (2 COL EQUAL)', {
      left: 32,
      top: 318,
      width: 250,
      fontSize: 9,
      charSpacing: 90,
      fontWeight: 700,
      fill: ink,
      fontFamily: 'Arial',
      label: 'Secondary section label',
    })
  );

  addDashedPanel(fabric, canvas, 32, 334, 280, 32, 'Recent orders');
  addPlaceholderBar(fabric, canvas, 42, 344, 88, 6, muted);
  addPlaceholderBar(fabric, canvas, 42, 358, 150, 4, '#e5ebf2');
  addPlaceholderBar(fabric, canvas, 248, 358, 52, 4, '#e5ebf2');

  addDashedPanel(fabric, canvas, 322, 334, 280, 32, 'Activity feed');
  addPlaceholderBar(fabric, canvas, 334, 344, 78, 6, muted);
  addPlaceholderBar(fabric, canvas, 334, 358, 190, 4, '#e5ebf2');
  addWireframeCaption(fabric, canvas, 334, 360, 'Activity / feed');
}

function addDashedPanel(fabric, canvas, left, top, width, height, label) {
  canvas.add(
    new fabric.Rect({
      left,
      top,
      width,
      height,
      fill: '#ffffff',
      stroke: '#8aa1bf',
      strokeDashArray: [4, 3],
      strokeWidth: 1,
      label,
    })
  );
}

function addPlaceholderBar(fabric, canvas, left, top, width, height, fill) {
  canvas.add(
    new fabric.Rect({
      left,
      top,
      width,
      height,
      rx: 2,
      ry: 2,
      fill,
      strokeWidth: 0,
      label: 'Placeholder',
    })
  );
}

function addWireframeButton(fabric, canvas, left, top, label) {
  addDashedPanel(fabric, canvas, left, top, 48, 20, label);
  canvas.add(
    new fabric.Textbox(label, {
      left: left + 6,
      top: top + 6,
      width: 38,
      fontSize: 7,
      textAlign: 'center',
      fill: '#607391',
      fontFamily: 'Arial',
      label,
    })
  );
}

function addWireframeCaption(fabric, canvas, left, top, text) {
  canvas.add(
    new fabric.Textbox(text, {
      left,
      top,
      width: 160,
      fontSize: 8,
      fontStyle: 'italic',
      fill: '#7386a3',
      fontFamily: 'Arial',
      label: text,
    })
  );
}

function addLabeledPanel(fabric, canvas, options) {
  const rect = new fabric.Rect({
    left: options.left,
    top: options.top,
    width: options.width,
    height: options.height,
    rx: 16,
    ry: 16,
    fill: options.fill,
    stroke: '#cbd5e1',
    strokeWidth: 1,
    label: `${options.label} panel`,
  });

  const heading = new fabric.Textbox(options.label, {
    left: options.left + 12,
    top: options.top + 12,
    width: options.width - 24,
    fontSize: 12,
    fontWeight: 700,
    fill: '#0f172a',
    fontFamily: 'Arial',
    label: options.label,
  });

  const line = new fabric.Rect({
    left: options.left + 12,
    top: options.top + 38,
    width: options.width - 44,
    height: 5,
    rx: 4,
    ry: 4,
    fill: options.accent,
    opacity: 0.22,
    label: `${options.label} placeholder`,
  });

  canvas.add(rect, heading, line);
}

function addComponentObject(fabric, canvas, component, position) {
  const fillByType = component.type?.toLowerCase().includes('form')
    ? '#ecfeff'
    : component.type?.toLowerCase().includes('stats')
      ? '#f0fdf4'
      : component.type?.toLowerCase().includes('hero')
        ? '#eff6ff'
        : '#ffffff';

  const rect = new fabric.Rect({
    left: position.left,
    top: position.top,
    width: 150,
    height: 50,
    rx: 10,
    ry: 10,
    fill: fillByType,
    stroke: '#94a3b8',
    strokeWidth: 1,
    label: component.label,
    componentId: component.id,
  });

  const label = new fabric.Textbox(component.label, {
    left: position.left + 10,
    top: position.top + 9,
    width: 130,
    fontSize: 11,
    fontWeight: 700,
    fill: '#0f172a',
    fontFamily: 'Arial',
    label: component.label,
    componentId: component.id,
  });

  const type = new fabric.Textbox(component.type, {
    left: position.left + 10,
    top: position.top + 29,
    width: 130,
    fontSize: 9,
    fill: '#64748b',
    fontFamily: 'Arial',
    label: `${component.label} type`,
    componentId: component.id,
  });

  canvas.add(rect, label, type);
}

function IconButton({ label, onClick, children, isActive = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`flex h-9 w-9 items-center justify-center rounded-lg border text-slate-200 transition hover:border-sky-400 hover:bg-[#172033] ${
        isActive ? 'border-sky-400 bg-[#0f2741]' : 'border-[#2c3b52] bg-[#0b1020]'
      }`}
    >
      {children}
    </button>
  );
}

function InspectorSection({ title, children }) {
  return (
    <section className="border-t border-slate-200 py-3">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[11px] font-bold text-slate-600">{title}</p>
        <span className="text-xs font-bold text-slate-500">⌄</span>
      </div>
      {children}
    </section>
  );
}

function InspectorNumberInput({ label, value, onChange, min, max, suffix = '' }) {
  return (
    <label className="flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-white px-2 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      {label ? <span className="min-w-4 text-[11px] font-bold text-slate-500">{label}</span> : null}
      <input
        type="number"
        value={Number.isFinite(value) ? value : 0}
        min={min}
        max={max}
        onChange={(event) => onChange(event.target.value)}
        className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-slate-700 outline-none"
      />
      {suffix ? <span className="text-[11px] font-semibold text-slate-400">{suffix}</span> : null}
    </label>
  );
}

function InspectorColorInput({ value, onChange }) {
  return (
    <label className="flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-white px-2 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <input
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-5 w-5 cursor-pointer rounded border border-slate-200 bg-transparent p-0"
        aria-label="Object color"
      />
      <input
        value={value.toUpperCase()}
        onChange={(event) => onChange(event.target.value)}
        className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-slate-700 outline-none"
      />
    </label>
  );
}

function PointerIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
      <path d="M6 4l10 15 1.4-6.1L22 9.5 6 4z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
      <path d="M4 20l4.5-1 10-10a2.1 2.1 0 00-3-3l-10 10L4 20z" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 7l3 3" strokeLinecap="round" />
    </svg>
  );
}

function TextIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
      <path d="M5 6h14M12 6v12M9 18h6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ShapeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
      <rect x="5" y="6" width="14" height="12" rx="3" />
    </svg>
  );
}

function CircleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
      <circle cx="12" cy="12" r="7" />
    </svg>
  );
}

function LineIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
      <path d="M5 19L19 5" strokeLinecap="round" />
    </svg>
  );
}

function PaletteIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
      <path
        d="M12 4a8 8 0 00-2.2 15.7c.9.2 1.5-.5 1.5-1.3v-.8c0-.8.7-1.5 1.5-1.5h1.5A5.7 5.7 0 0020 10.4C20 6.9 16.4 4 12 4z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M7.8 11.2h.1M9.5 8.2h.1M12.8 7.4h.1M15.9 9.1h.1" strokeLinecap="round" />
    </svg>
  );
}

function LayerUpIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
      <path d="M12 4l7 4-7 4-7-4 7-4z" strokeLinejoin="round" />
      <path d="M5 13l7 4 7-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LayerDownIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
      <path d="M5 8l7 4 7-4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 12l7 4-7 4-7-4 7-4z" strokeLinejoin="round" />
    </svg>
  );
}

function DuplicateIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
      <rect x="8" y="8" width="10" height="10" rx="2" />
      <path d="M6 16H5a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v1" strokeLinecap="round" />
    </svg>
  );
}

function ResetIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
      <path d="M5 12a7 7 0 111.8 4.7" strokeLinecap="round" />
      <path d="M5 17v-5h5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MinusIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
      <path d="M6 12h12" strokeLinecap="round" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
      <path d="M12 6v12M6 12h12" strokeLinecap="round" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
      <path d="M12 4v10M8 10l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 19h14" strokeLinecap="round" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
      <path d="M4 7h16M10 11v6M14 11v6M9 7l1-3h4l1 3M7 7l1 13h8l1-13" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
