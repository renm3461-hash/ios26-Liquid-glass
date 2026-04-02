import { useState, useEffect, useCallback, useRef } from 'react';

interface GlassParams {
  refraction: number;
  edgeWidth: number;
  dispersion: number;
  size: number;
}

interface Position {
  x: number;
  y: number;
}

const DEFAULT_PARAMS: GlassParams = {
  refraction: 30,
  edgeWidth: 20,
  dispersion: 25,
  size: 120,
};

export function useGlassInteraction(
  canvasRef: React.RefObject<HTMLCanvasElement>,
  params: GlassParams,
  onRenderRequest: () => void
) {
  const glassPos = useRef<Position>({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const lightDir = useRef<Position>({ x: -1.0, y: -1.0 });
  const isDragging = useRef(false);
  const dragOffset = useRef<Position>({ x: 0, y: 0 });

  const getPointerPos = useCallback((e: MouseEvent | TouchEvent): Position => {
    if ('touches' in e) {
      return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
    return { x: e.clientX, y: e.clientY };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleDown = (e: MouseEvent | TouchEvent) => {
      const pos = getPointerPos(e);
      const dx = pos.x - glassPos.current.x;
      const dy = pos.y - glassPos.current.y;
      if (Math.sqrt(dx * dx + dy * dy) <= params.size) {
        isDragging.current = true;
        dragOffset.current = { x: dx, y: dy };
        canvas.style.cursor = 'grabbing';
        if (e.cancelable) e.preventDefault();
      }
    };

    const handleMove = (e: MouseEvent | TouchEvent) => {
      const pos = getPointerPos(e);
      
      // Hover effect
      if (!isDragging.current && !('touches' in e)) {
        const dx = pos.x - glassPos.current.x;
        const dy = pos.y - glassPos.current.y;
        if (Math.sqrt(dx * dx + dy * dy) <= params.size) {
          canvas.style.cursor = 'grab';
        } else {
          canvas.style.cursor = 'default';
        }
        return;
      }

      if (!isDragging.current) return;

      let newX = pos.x - dragOffset.current.x;
      let newY = pos.y - dragOffset.current.y;

      newX = Math.max(params.size, Math.min(window.innerWidth - params.size, newX));
      newY = Math.max(params.size, Math.min(window.innerHeight - params.size, newY));

      glassPos.current = { x: newX, y: newY };
      onRenderRequest();
    };

    const handleUp = () => {
      isDragging.current = false;
      canvas.style.cursor = 'default';
    };

    canvas.addEventListener('mousedown', handleDown);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);

    canvas.addEventListener('touchstart', handleDown, { passive: false });
    window.addEventListener('touchmove', handleMove, { passive: false });
    window.addEventListener('touchend', handleUp);

    return () => {
      canvas.removeEventListener('mousedown', handleDown);
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      canvas.removeEventListener('touchstart', handleDown);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleUp);
    };
  }, [canvasRef, params.size, onRenderRequest, getPointerPos]);

  return {
    glassPos,
    lightDir,
    updateLightDir: (newDir: Position) => {
      lightDir.current = newDir;
      onRenderRequest();
    },
  };
}

export function useGlassParams() {
  const [params, setParams] = useState<GlassParams>(DEFAULT_PARAMS);

  const updateParam = useCallback(<K extends keyof GlassParams>(key: K, value: GlassParams[K]) => {
    setParams(prev => ({ ...prev, [key]: value }));
  }, []);

  return {
    ...params,
    updateParam,
    setParams,
  };
}
