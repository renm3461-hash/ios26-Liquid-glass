import { useState, useEffect, useCallback } from 'react';

export function useGyroscope() {
  const [gyroEnabled, setGyroEnabled] = useState(false);
  const [needsPermission, setNeedsGyroPermission] = useState(false);

  useEffect(() => {
    const DeviceOrientationEvent = (window as any).DeviceOrientationEvent;
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      setNeedsGyroPermission(true);
    } else {
      setGyroEnabled(true);
    }
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    try {
      const DeviceOrientationEvent = (window as any).DeviceOrientationEvent;
      const response = await DeviceOrientationEvent.requestPermission();
      if (response === 'granted') {
        setGyroEnabled(true);
        return true;
      }
      return false;
    } catch (error) {
      console.error(error);
      return false;
    }
  }, []);

  return { gyroEnabled, needsPermission, requestPermission, setGyroEnabled };
}
