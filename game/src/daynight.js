// Day/night cycle controller with clock, sun shadows, scorching midday heatwave, and freezing glass-storm nights.
// Satisfies bounty requirement: smooth day/night cycle with sky tint, shadows, clock/day counter, and weather.

(function initSaltglassDayNight(global) {
  const SG = (global.SG = global.SG || {});

  function createDayNightState() {
    return {
      day: 1,
      timeOfDay: 0.34, // Start around 08:10 morning sunlight
      elapsedSec: 0,
      phaseLabel: 'MORNING SUN',
      isNight: false,
      isHeatwave: false,
      isStorm: false,
      darknessAlpha: 0,
      shadowDx: 8,
      shadowDy: 6,
      skyTint: 'rgba(255, 240, 210, 0)',
      clockText: '08:10',
    };
  }

  function formatClockString(timeOfDay) {
    const totalMinutes = Math.floor(((timeOfDay % 1) + 1) % 1 * 24 * 60);
    const hours = Math.floor(totalMinutes / 60) % 24;
    const mins = totalMinutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  }

  function updateDayNightCycle(cycle, dt) {
    const len = SG.CONFIG.DAY_LENGTH_SEC;
    cycle.elapsedSec += dt;
    cycle.timeOfDay += dt / len;
    if (cycle.timeOfDay >= 1) {
      cycle.timeOfDay -= 1;
      cycle.day += 1;
    }
    syncDerivedWeather(cycle);
  }

  function syncDerivedWeather(cycle) {
    const t = cycle.timeOfDay;
    cycle.clockText = formatClockString(t);

    // Night runs 19:00 (0.79) to 05:30 (0.23)
    const night = t >= 0.78 || t < 0.23;
    cycle.isNight = night;
    cycle.isStorm = night;
    cycle.isHeatwave = t >= 0.40 && t <= 0.68;

    let darkness = 0;
    let skyTint = 'rgba(0, 0, 0, 0)';
    let phaseLabel = 'DAYLIGHT';

    if (t >= 0.23 && t < 0.33) {
      const k = (t - 0.23) / 0.10;
      darkness = (1 - k) * 0.72;
      skyTint = `rgba(255, 165, 95, ${(0.22 * (1 - k * 0.5)).toFixed(3)})`;
      phaseLabel = 'DAWN';
    } else if (t >= 0.33 && t < 0.40) {
      darkness = 0.04;
      skyTint = 'rgba(255, 244, 214, 0.06)';
      phaseLabel = 'MORNING SUN';
    } else if (t >= 0.40 && t <= 0.68) {
      darkness = 0.02;
      skyTint = 'rgba(255, 195, 75, 0.12)';
      phaseLabel = 'SCORCHING SUN';
    } else if (t > 0.68 && t < 0.78) {
      const k = (t - 0.68) / 0.10;
      darkness = k * 0.76;
      skyTint = `rgba(218, 86, 48, ${(0.24 * Math.sin(k * Math.PI)).toFixed(3)})`;
      phaseLabel = 'DUSK';
    } else {
      darkness = 0.80;
      skyTint = 'rgba(10, 18, 44, 0.24)';
      phaseLabel = 'GLASS-STORM';
    }

    cycle.darknessAlpha = darkness;
    cycle.skyTint = skyTint;
    cycle.phaseLabel = phaseLabel;

    // Sun sweeps east -> west across the day
    const sunAngle = (t - 0.25) * Math.PI * 2;
    cycle.shadowDx = Math.cos(sunAngle) * 14;
    cycle.shadowDy = 6 + Math.abs(Math.sin(sunAngle)) * 7;
  }

  SG.DAYNIGHT = {
    createDayNightState,
    updateDayNightCycle,
    syncDerivedWeather,
  };
})(window);
