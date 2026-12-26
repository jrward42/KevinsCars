(() => {
  'use strict';

  const STORAGE_KEY = 'classicCarGarage_v1';
  const THEME_KEY = 'classicCarGarage_theme';
  const SCHEME_KEY = 'kevinsCars_colorScheme_v1';
  const TEXT_SETTINGS_KEY = 'kevinsCars_textSettings_v1';
  const RENEWAL_WARN_DAYS = 60;

  const FONT_PRESETS = {
    midcentury: {
      display: '"Century Gothic", "Futura", "Trebuchet MS", "Segoe UI", sans-serif',
      body: '"Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif',
      lineHeight: '1.5',
      letterSpacing: 'normal',
    },
    editorial: {
      display: 'Georgia, Cambria, "Times New Roman", serif',
      body: 'Georgia, Cambria, "Times New Roman", serif',
      lineHeight: '1.55',
      letterSpacing: 'normal',
    },
    readable: {
      display: 'Verdana, "Segoe UI", Tahoma, sans-serif',
      body: 'Verdana, "Segoe UI", Tahoma, sans-serif',
      lineHeight: '1.55',
      letterSpacing: '0.01em',
    },
    accessible: {
      display: '"Atkinson Hyperlegible", Tahoma, Arial, Helvetica, sans-serif',
      body: '"Atkinson Hyperlegible", Tahoma, Arial, Helvetica, sans-serif',
      lineHeight: '1.65',
      letterSpacing: '0.02em',
    },
    technical: {
      display: '"Century Gothic", "Futura", "Segoe UI", sans-serif',
      body: 'ui-monospace, "Cascadia Mono", Consolas, "SFMono-Regular", Menlo, monospace',
      lineHeight: '1.55',
      letterSpacing: 'normal',
    },
  };

  const FONT_SIZES = {
    small: '13.5px',
    default: '15px',
    large: '17px',
    xlarge: '19px',
    xxlarge: '21.5px',
  };

  let currentTextSettings = { font: 'midcentury', size: 'default' };

  const COLOR_SCHEMES = [
    {
      id: 'malibu55',
      name: "'55 Coral & Shadow Grey",
      subtitle: '1955 Chevrolet Two-Tone',
      banner: '#de6870',
      dark: '#282c2e',
    },
    {
      id: 'belair57',
      name: "'57 Tropical Turquoise",
      subtitle: 'Turquoise & Charcoal',
      banner: '#3db2b8',
      dark: '#252c2f',
    },
    {
      id: 'racingGreen',
      name: 'British Racing Green',
      subtitle: 'Heritage Green & Slate',
      banner: '#1e4d3b',
      dark: '#1c211f',
    },
    {
      id: 'burgundy66',
      name: "'66 Vintage Burgundy",
      subtitle: 'Maroon & Charcoal',
      banner: '#8f2d38',
      dark: '#262426',
    },
    {
      id: 'mustangGold',
      name: "'68 Sunlit Gold",
      subtitle: 'Classic Gold & Graphite',
      banner: '#d9a441',
      dark: '#27292c',
    },
    {
      id: 'rallyBlue',
      name: "'70 Marina Rally Blue",
      subtitle: 'Steel Blue & Dark Slate',
      banner: '#3b6ea0',
      dark: '#222830',
    },
  ];

  let currentScheme = { id: 'malibu55', banner: '#de6870', dark: '#282c2e' };

  // =========================================================================
  // Utilities
  // =========================================================================

  function uid(prefix = 'id') {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return `${prefix}_${window.crypto.randomUUID().slice(0, 8)}`;
    }
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHtml(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function parseLocalDate(isoStr) {
    if (!isoStr || typeof isoStr !== 'string') return null;
    const parts = isoStr.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function toIsoDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function addDaysIso(daysFromToday) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + daysFromToday);
    return toIsoDate(d);
  }

  function formatDate(isoStr) {
    const d = parseLocalDate(isoStr);
    if (!d) return '—';
    return d.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  function formatCurrency(val) {
    const num = Number(val);
    if (!Number.isFinite(num) || num === 0) return '—';
    return num.toLocaleString(undefined, {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: num % 1 === 0 ? 0 : 2,
    });
  }

  function formatCurrencyZero(val) {
    const num = Number(val) || 0;
    return num.toLocaleString(undefined, {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: num % 1 === 0 ? 0 : 2,
    });
  }

  function formatNumber(val) {
    const num = Number(val);
    if (!Number.isFinite(num) || val === '' || val === null || val === undefined) return '—';
    return num.toLocaleString();
  }

  function getInsuranceStatus(endDateIso) {
    if (!endDateIso) {
      return { code: 'missing', label: 'No Expiry Set', badgeClass: 'badge-neutral', daysLeft: Infinity };
    }
    const end = parseLocalDate(endDateIso);
    if (!end) {
      return { code: 'missing', label: 'Invalid Date', badgeClass: 'badge-neutral', daysLeft: Infinity };
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffMs = end.getTime() - today.getTime();
    const daysLeft = Math.ceil(diffMs / 86400000);

    if (daysLeft < 0) {
      return {
        code: 'expired',
        label: `Expired ${Math.abs(daysLeft)}d ago`,
        badgeClass: 'badge-danger',
        daysLeft,
      };
    }
    if (daysLeft === 0) {
      return {
        code: 'soon',
        label: 'Expires Today',
        badgeClass: 'badge-danger',
        daysLeft: 0,
      };
    }
    if (daysLeft <= RENEWAL_WARN_DAYS) {
      return {
        code: 'soon',
        label: `Renews in ${daysLeft}d`,
        badgeClass: 'badge-warn',
        daysLeft,
      };
    }
    return {
      code: 'ok',
      label: 'Current',
      badgeClass: 'badge-ok',
      daysLeft,
    };
  }

  function getMaintStatusBadge(status) {
    switch (status) {
      case 'needed':
        return '<span class="badge badge-warn">Needed / Planned</span>';
      case 'ordered':
        return '<span class="badge badge-info">Parts Ordered</span>';
      case 'completed':
      default:
        return '<span class="badge badge-ok">Completed</span>';
    }
  }

  function carDisplayName(car) {
    if (!car) return 'Unknown Vehicle';
    return `${car.year} ${car.make} ${car.model}`;
  }

  function carSilhouetteSvg() {
    return `
      <svg viewBox="0 0 180 76" width="150" height="64" fill="none" aria-hidden="true">
        <path d="M16 49h148l-8-14c-3-5-8-8-14-8h-20l-17-14c-4-3-9-5-14-5H60c-6 0-12 3-16 8L32 27H22c-5 0-9 4-10 9l-2 13h6Z" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>
        <circle cx="48" cy="51" r="12" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="3.2"/>
        <circle cx="134" cy="51" r="12" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="3.2"/>
        <path d="M52 27l10-12h31l14 12" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
      </svg>
    `;
  }

  function defaultSchema() {
    return {
      builtInExtraFields: {
        vehicle: [],
        insurance: [],
      },
      customSections: [],
    };
  }

  function normalizeSchema(raw) {
    const base = defaultSchema();
    if (!raw || typeof raw !== 'object') return base;
    return {
      builtInExtraFields: {
        vehicle: Array.isArray(raw.builtInExtraFields?.vehicle) ? raw.builtInExtraFields.vehicle : [],
        insurance: Array.isArray(raw.builtInExtraFields?.insurance) ? raw.builtInExtraFields.insurance : [],
      },
      customSections: Array.isArray(raw.customSections)
        ? raw.customSections.map((sec) => ({
            id: sec.id || uid('sec'),
            title: sec.title || 'Custom Section',
            fields: Array.isArray(sec.fields) ? sec.fields : [],
          }))
        : [],
    };
  }

  function normalizeCar(car) {
    return {
      ...car,
      photos: Array.isArray(car.photos) ? car.photos : [],
      customValues: car.customValues && typeof car.customValues === 'object' ? car.customValues : {},
      insuranceHistory: Array.isArray(car.insuranceHistory) ? car.insuranceHistory : [],
    };
  }

  function fieldTypeLabel(type) {
    switch (type) {
      case 'textarea': return 'Long Text';
      case 'number': return 'Number';
      case 'currency': return 'Currency ($)';
      case 'date': return 'Date';
      case 'checkbox': return 'Yes / No';
      case 'text':
      default: return 'Short Text';
    }
  }

  function formatCustomValue(field, rawVal) {
    if (field.type === 'checkbox') {
      return rawVal === true || rawVal === 'true'
        ? '<span class="badge badge-ok">Yes</span>'
        : '<span class="badge badge-neutral">No</span>';
    }
    if (rawVal === null || rawVal === undefined || rawVal === '') return '—';
    if (field.type === 'currency') return `<span class="mono">${escapeHtml(formatCurrency(rawVal))}</span>`;
    if (field.type === 'date') return escapeHtml(formatDate(rawVal));
    if (field.type === 'number') return `<span class="mono">${escapeHtml(formatNumber(rawVal))}</span>`;
    return escapeHtml(rawVal);
  }

  // =========================================================================
  // Sample Data Generator
  // =========================================================================

  function createSampleData() {
    const car1 = 'car_mustang67';
    const car2 = 'car_belair57';
    const car3 = 'car_challenger70';

    return {
      isSample: true,
      bannerDismissed: false,
      schema: defaultSchema(),
      cars: [
        {
          id: car1,
          year: 1967,
          make: 'Ford',
          model: 'Mustang Fastback',
          vin: '7R02C184920',
          plate: '67 STANG',
          plateState: 'CA — Historic',
          color: 'Highland Green',
          swatch: '#1e4d3b',
          mileage: 64250,
          engine: '289 V8 / 4-Speed Manual',
          photo: '',
          insurance: {
            provider: 'Hagerty Classic Car',
            policyNumber: 'HAG-904821-01',
            startDate: addDaysIso(-335),
            endDate: addDaysIso(30),
            agreedValue: 68000,
          },
          notes: 'Numbers-matching 289ci V8. Kept on battery tender in Bay 1. Uses 10W-30 oil with ZDDP zinc additive.',
        },
        {
          id: car2,
          year: 1957,
          make: 'Chevrolet',
          model: 'Bel Air Sport Coupe',
          vin: 'VC57O142819',
          plate: '57 BELAIR',
          plateState: 'CA — Year of Manufacture',
          color: 'Matador Red & India Ivory',
          swatch: '#8f2424',
          mileage: 48910,
          engine: '283 V8 Power Pack / Powerglide',
          photo: '',
          insurance: {
            provider: 'Hagerty Classic Car',
            policyNumber: 'HAG-904821-02',
            startDate: addDaysIso(-120),
            endDate: addDaysIso(245),
            agreedValue: 82000,
          },
          notes: 'Original two-tone trim restored in 2019. Wide whitewall bias-look radials installed. Spare chrome bezel in top cabinet.',
        },
        {
          id: car3,
          year: 1970,
          make: 'Dodge',
          model: 'Challenger R/T',
          vin: 'JS23N0B219483',
          plate: '70 RT 383',
          plateState: 'CA — Classic',
          color: 'Plum Crazy Purple',
          swatch: '#4b2a6e',
          mileage: 57340,
          engine: '383 Magnum V8 / TorqueFlite 727',
          photo: '',
          insurance: {
            provider: 'Grundy Worldwide',
            policyNumber: 'GRD-551039-A',
            startDate: addDaysIso(-90),
            endDate: addDaysIso(275),
            agreedValue: 74500,
          },
          notes: 'Fender tag decoded and documented in binder. Front disc brake conversion completed.',
        },
      ],
      maintenance: [
        {
          id: 'm_1',
          carId: car1,
          date: addDaysIso(-45),
          category: 'Fluids & Oil',
          status: 'completed',
          title: 'Spring Oil Change & ZDDP Additive + Filter',
          partNumber: 'WIX-51515',
          vendor: 'Home Garage',
          mileage: 64120,
          cost: 68.5,
          notes: 'Valvoline VR1 10W-30 + Wix filter. Checked rear differential fluid — clean.',
        },
        {
          id: 'm_2',
          carId: car1,
          date: addDaysIso(-12),
          category: 'Parts',
          status: 'ordered',
          title: 'Weatherstripping Kit — Driver & Passenger Doors',
          partNumber: 'CJ-WSK67F',
          vendor: 'CJ Pony Parts',
          mileage: 64250,
          cost: 142.0,
          notes: 'Expected next week; replace before fall rain.',
        },
        {
          id: 'm_3',
          carId: car2,
          date: addDaysIso(-110),
          category: 'Brakes & Suspension',
          status: 'completed',
          title: 'Master Cylinder Replacement & Brake Fluid Flush',
          partNumber: 'DANCHUK-1142',
          vendor: "Miller's Classic Auto",
          mileage: 48700,
          cost: 415.0,
          notes: 'Pedal feels firm and balanced. Kept original casting in box.',
        },
        {
          id: 'm_4',
          carId: car3,
          date: addDaysIso(-20),
          category: 'Engine & Drivetrain',
          status: 'needed',
          title: 'Tune Holley 4-Barrel Carburetor & Set Timing',
          partNumber: '',
          vendor: 'Valley Muscle Shop',
          mileage: 57340,
          cost: 225.0,
          notes: 'Slight hesitation on cold start; schedule before next cruise-in.',
        },
      ],
      shows: [
        {
          id: 's_1',
          carId: car2,
          date: addDaysIso(-85),
          name: 'Goodguys West Coast Nationals',
          location: 'Pleasanton Fairgrounds, CA',
          award: 'Best 1950s Tri-Five',
          fee: 65,
          notes: 'Sunny Saturday, huge crowd around the two-tone interior. Great photo by the main pavilion.',
        },
        {
          id: 's_2',
          carId: car1,
          date: addDaysIso(-40),
          name: 'Main Street Heritage Cruise-In',
          location: 'Downtown Main St.',
          award: "People's Choice Top 10",
          fee: 25,
          notes: 'Drove out with the local Mustang club. Zero overheating in parade traffic.',
        },
        {
          id: 's_3',
          carId: car3,
          date: addDaysIso(-150),
          name: 'Mopar Spring Fling',
          location: 'Woodley Park, Van Nuys',
          award: '',
          fee: 45,
          notes: 'Met two original 1970 Challenger owners and picked up an NOS trunk mat at the swap meet.',
        },
      ],
    };
  }

  // =========================================================================
  // State & Persistence
  // =========================================================================

  let state = loadState();
  let currentView = 'garage';
  let activeCarId = null;
  let activeSubTab = 'overview';
  let pendingPhotoDataUrl = '';
  let pendingGalleryUploads = [];
  let lightboxPhotoId = null;
  let confirmCallback = null;
  let toastTimer = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.cars)) {
          return {
            isSample: Boolean(parsed.isSample),
            bannerDismissed: Boolean(parsed.bannerDismissed),
            schema: normalizeSchema(parsed.schema),
            cars: parsed.cars.map(normalizeCar),
            maintenance: Array.isArray(parsed.maintenance) ? parsed.maintenance : [],
            shows: Array.isArray(parsed.shows) ? parsed.shows : [],
          };
        }
      }
    } catch (err) {
      console.warn('Could not load saved state:', err);
    }
    const sample = createSampleData();
    sample.cars = sample.cars.map(normalizeCar);
    saveState(sample);
    return sample;
  }

  function saveState(nextState = state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch (err) {
      console.error('Failed to save to localStorage:', err);
      showToast('Storage full — try using smaller car photos or exporting a backup.');
    }
  }

  // =========================================================================
  // Theme & Color Scheme Handling
  // =========================================================================

  function hexToRgb(hex) {
    const clean = String(hex || '').replace('#', '');
    if (clean.length !== 6) return { r: 222, g: 104, b: 112 };
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }

  function getRelativeLuminance(hex) {
    const { r, g, b } = hexToRgb(hex);
    const toLin = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
  }

  function shiftHex(hex, amount) {
    const { r, g, b } = hexToRgb(hex);
    const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
    const toHex = (v) => clamp(v).toString(16).padStart(2, '0');
    return `#${toHex(r + amount)}${toHex(g + amount)}${toHex(b + amount)}`;
  }

  function applyColorScheme(scheme, persist = true) {
    const banner = /^#[0-9a-f]{6}$/i.test(scheme?.banner || '') ? scheme.banner : '#de6870';
    const dark = /^#[0-9a-f]{6}$/i.test(scheme?.dark || '') ? scheme.dark : '#282c2e';
    currentScheme = { id: scheme?.id || 'custom', banner, dark };

    const root = document.documentElement;
    const isLightBanner = getRelativeLuminance(banner) > 0.22;
    const { r, g, b } = hexToRgb(banner);
    const isDarkTheme = root.getAttribute('data-theme') === 'dark';

    // Banner & Accent Tokens
    root.style.setProperty('--coral', banner);
    root.style.setProperty('--primary', banner);
    root.style.setProperty('--brass', banner);
    root.style.setProperty('--topbar-bg', banner);
    root.style.setProperty('--charcoal', dark);
    root.style.setProperty('--plate-border', banner);
    root.style.setProperty('--plate-bg', dark);

    // Readable accent text & soft tint
    const textAccent = isDarkTheme
      ? shiftHex(banner, isLightBanner ? 18 : 65)
      : isLightBanner
        ? shiftHex(banner, -28)
        : banner;
    root.style.setProperty('--primary-text', textAccent);
    root.style.setProperty('--primary-soft', `rgba(${r}, ${g}, ${b}, ${isDarkTheme ? 0.2 : 0.14})`);

    // Automatic readable banner foreground & pill contrast
    if (isLightBanner) {
      root.style.setProperty('--banner-text', '#1c1f21');
      root.style.setProperty('--banner-subtext', dark);
      root.style.setProperty('--banner-hover', 'rgba(28, 31, 33, 0.13)');
      root.style.setProperty('--banner-pill-bg', dark);
      root.style.setProperty('--banner-pill-text', '#f7f8f9');
      root.style.setProperty('--banner-badge-active-bg', banner);
      root.style.setProperty('--banner-badge-active-text', '#1c1f21');
    } else {
      root.style.setProperty('--banner-text', '#f6f7f8');
      root.style.setProperty('--banner-subtext', 'rgba(246, 247, 248, 0.82)');
      root.style.setProperty('--banner-hover', 'rgba(255, 255, 255, 0.14)');
      root.style.setProperty('--banner-pill-bg', 'rgba(255, 255, 255, 0.18)');
      root.style.setProperty('--banner-pill-text', '#ffffff');
      root.style.setProperty('--banner-badge-active-bg', '#ffffff');
      root.style.setProperty('--banner-badge-active-text', dark);
    }

    // Dark-mode surface tint derived from chosen dark color
    if (isDarkTheme) {
      root.style.setProperty('--surface', dark);
      root.style.setProperty('--bg', shiftHex(dark, -10));
      root.style.setProperty('--surface-subtle', shiftHex(dark, 10));
      root.style.setProperty('--surface-hover', shiftHex(dark, 18));
    } else {
      root.style.removeProperty('--surface');
      root.style.removeProperty('--bg');
      root.style.removeProperty('--surface-subtle');
      root.style.removeProperty('--surface-hover');
    }

    if (persist) {
      localStorage.setItem(SCHEME_KEY, JSON.stringify(currentScheme));
    }
  }

  function applyTextSettings(settings, persist = true) {
    const fontKey = FONT_PRESETS[settings?.font] ? settings.font : 'midcentury';
    const sizeKey = FONT_SIZES[settings?.size] ? settings.size : 'default';
    currentTextSettings = { font: fontKey, size: sizeKey };

    const preset = FONT_PRESETS[fontKey];
    const root = document.documentElement;
    root.style.setProperty('--font-display', preset.display);
    root.style.setProperty('--font-serif', preset.display);
    root.style.setProperty('--font-sans', preset.body);
    root.style.setProperty('--base-line-height', preset.lineHeight);
    root.style.setProperty('--base-letter-spacing', preset.letterSpacing);
    root.style.setProperty('--base-font-size', FONT_SIZES[sizeKey]);

    if (persist) {
      localStorage.setItem(TEXT_SETTINGS_KEY, JSON.stringify(currentTextSettings));
    }
  }

  function loadTextSettings() {
    try {
      const raw = localStorage.getItem(TEXT_SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed) {
          applyTextSettings(parsed, false);
          return;
        }
      }
    } catch {
      // fall through to default
    }
    applyTextSettings({ font: 'midcentury', size: 'default' }, false);
  }

  function loadColorScheme() {
    try {
      const raw = localStorage.getItem(SCHEME_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.banner && parsed.dark) {
          applyColorScheme(parsed, false);
          return;
        }
      }
    } catch {
      // fall through to default
    }
    applyColorScheme(COLOR_SCHEMES[0], false);
  }

  function openSettingsModal() {
    renderSettingsModal();
    openModal('settingsModal');
  }

  function renderSettingsModal() {
    const grid = document.getElementById('schemePresetsGrid');
    if (grid) {
      grid.innerHTML = COLOR_SCHEMES.map((s) => {
        const selected =
          currentScheme.id === s.id ||
          (currentScheme.banner.toLowerCase() === s.banner.toLowerCase() &&
            currentScheme.dark.toLowerCase() === s.dark.toLowerCase());
        return `
          <button type="button" class="scheme-card ${selected ? 'is-selected' : ''}" data-select-scheme="${escapeHtml(s.id)}" role="radio" aria-checked="${selected}">
            <span class="scheme-swatch" aria-hidden="true">
              <span class="scheme-swatch-top" style="background: ${escapeHtml(s.banner)};"></span>
              <span class="scheme-swatch-chrome"></span>
              <span class="scheme-swatch-bottom" style="background: ${escapeHtml(s.dark)};"></span>
            </span>
            <span class="scheme-meta">
              <span class="scheme-name">${escapeHtml(s.name)}</span>
              <span class="scheme-sub">${escapeHtml(s.subtitle)}</span>
            </span>
          </button>
        `;
      }).join('');
    }

    const bannerInput = document.getElementById('customBannerColor');
    const darkInput = document.getElementById('customDarkColor');
    if (bannerInput) bannerInput.value = currentScheme.banner;
    if (darkInput) darkInput.value = currentScheme.dark;
    const bannerHex = document.getElementById('customBannerHex');
    const darkHex = document.getElementById('customDarkHex');
    if (bannerHex) bannerHex.textContent = currentScheme.banner.toLowerCase();
    if (darkHex) darkHex.textContent = currentScheme.dark.toLowerCase();

    const activeTheme = document.documentElement.getAttribute('data-theme') || 'light';
    document.querySelectorAll('.mode-choice-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.setTheme === activeTheme);
    });

    const fontSelect = document.getElementById('fontChoiceSelect');
    if (fontSelect) fontSelect.value = currentTextSettings.font;
    document.querySelectorAll('.size-choice-btn').forEach((btn) => {
      const isActive = btn.dataset.fontSize === currentTextSettings.size;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-checked', String(isActive));
    });
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') {
      applyTheme(saved);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      applyTheme('dark');
    } else {
      applyTheme('light');
    }
    loadColorScheme();
    loadTextSettings();
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const icon = document.getElementById('themeIcon');
    if (icon) {
      icon.textContent = theme === 'dark' ? '☀' : '☾';
    }
    localStorage.setItem(THEME_KEY, theme);
    applyColorScheme(currentScheme, false);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    applyTheme(current === 'dark' ? 'light' : 'dark');
    if (document.getElementById('settingsModal')?.open) {
      renderSettingsModal();
    }
  }

  // =========================================================================
  // Toast & Clipboard
  // =========================================================================

  function showToast(message) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 3000);
  }

  async function copyToClipboard(text, label) {
    if (!text) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      showToast(`${label} copied to clipboard`);
    } catch {
      showToast(`Could not copy ${label}`);
    }
  }

  // =========================================================================
  // Modal Helpers (native <dialog> + backdrop click fallback)
  // =========================================================================

  function openModal(id) {
    const dlg = document.getElementById(id);
    if (dlg && typeof dlg.showModal === 'function') {
      dlg.showModal();
    }
  }

  function closeModal(id) {
    const dlg = document.getElementById(id);
    if (dlg && dlg.open) {
      dlg.close();
    }
  }

  function openConfirm({ title, message, confirmText = 'Delete', onConfirm }) {
    document.getElementById('confirmTitle').textContent = title;
    document.getElementById('confirmMessage').textContent = message;
    document.getElementById('confirmProceedBtn').textContent = confirmText;
    confirmCallback = onConfirm;
    openModal('confirmModal');
  }

  // =========================================================================
  // Navigation & Rendering
  // =========================================================================

  function setView(viewName, carId = null) {
    currentView = viewName;
    if (viewName === 'car-detail' && carId) {
      activeCarId = carId;
    }

    document.querySelectorAll('.view-section').forEach((sec) => {
      sec.hidden = sec.id !== `view-${viewName}`;
    });

    document.querySelectorAll('.nav-tab').forEach((btn) => {
      const match = btn.dataset.view === viewName || (viewName === 'car-detail' && btn.dataset.view === 'garage');
      btn.classList.toggle('is-active', match);
      if (match) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });

    renderAll();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function setSubTab(tabName) {
    activeSubTab = tabName;
    document.querySelectorAll('.sub-tab').forEach((btn) => {
      const isSelected = btn.dataset.subtab === tabName;
      btn.classList.toggle('is-active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
    });
    document.querySelectorAll('.sub-panel').forEach((panel) => {
      panel.hidden = panel.id !== `panel-${tabName}`;
    });
  }

  function renderAll() {
    updateSampleBanner();
    updateNavBadges();

    if (currentView === 'garage') {
      renderGarageView();
    } else if (currentView === 'car-detail') {
      renderCarDetailView();
    } else if (currentView === 'insurance') {
      renderInsuranceView();
    } else if (currentView === 'maintenance') {
      renderAllMaintView();
    } else if (currentView === 'shows') {
      renderAllShowsView();
    }
  }

  function updateSampleBanner() {
    const banner = document.getElementById('sampleBanner');
    banner.hidden = !(state.isSample && !state.bannerDismissed && state.cars.length > 0);
  }

  function updateNavBadges() {
    const urgentCount = state.cars.filter((c) => {
      const st = getInsuranceStatus(c.insurance?.endDate);
      return st.code === 'expired' || st.code === 'soon';
    }).length;

    const badge = document.getElementById('navInsuranceBadge');
    if (urgentCount > 0) {
      badge.textContent = String(urgentCount);
      badge.hidden = false;
    } else {
      badge.hidden = true;
    }
  }

  // --- VIEW 1: MY GARAGE ---
  function renderGarageView() {
    const query = (document.getElementById('garageSearch').value || '').trim().toLowerCase();
    const cars = state.cars
      .slice()
      .sort((a, b) => (a.year || 0) - (b.year || 0) || a.make.localeCompare(b.make));

    const filtered = query
      ? cars.filter((c) => {
          const hay = [
            c.year,
            c.make,
            c.model,
            c.vin,
            c.plate,
            c.color,
            c.insurance?.provider,
            c.insurance?.policyNumber,
          ]
            .join(' ')
            .toLowerCase();
          return hay.includes(query);
        })
      : cars;

    // Stats
    const totalAgreed = state.cars.reduce((sum, c) => sum + (Number(c.insurance?.agreedValue) || 0), 0);
    const totalMaintSpend = state.maintenance.reduce((sum, m) => sum + (Number(m.cost) || 0), 0);
    const neededCount = state.maintenance.filter((m) => m.status === 'needed' || m.status === 'ordered').length;
    const renewingCount = state.cars.filter((c) => {
      const st = getInsuranceStatus(c.insurance?.endDate);
      return st.code === 'expired' || st.code === 'soon';
    }).length;
    const expiredCount = state.cars.filter((c) => getInsuranceStatus(c.insurance?.endDate).code === 'expired').length;
    const awardsCount = state.shows.filter((s) => (s.award || '').trim() !== '').length;

    const statsEl = document.getElementById('garageStats');
    statsEl.innerHTML = `
      <div class="stat-card">
        <span class="stat-label">Vehicles in Garage</span>
        <span class="stat-value">${state.cars.length}</span>
        <span class="stat-note">${totalAgreed > 0 ? `${formatCurrencyZero(totalAgreed)} insured value` : 'Classic collection'}</span>
      </div>
      <div class="stat-card ${expiredCount > 0 ? 'is-danger' : renewingCount > 0 ? 'is-warn' : ''}">
        <span class="stat-label">Insurance Attention</span>
        <span class="stat-value">${renewingCount}</span>
        <span class="stat-note">${renewingCount === 0 ? 'All policies current' : `${expiredCount > 0 ? `${expiredCount} expired, ` : ''}due within ${RENEWAL_WARN_DAYS} days`}</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">Parts &amp; Maintenance</span>
        <span class="stat-value">${formatCurrencyZero(totalMaintSpend)}</span>
        <span class="stat-note">${state.maintenance.length} records${neededCount > 0 ? ` · ${neededCount} open` : ''}</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">Car Shows Attended</span>
        <span class="stat-value">${state.shows.length}</span>
        <span class="stat-note">${awardsCount} ${awardsCount === 1 ? 'award' : 'awards'} earned</span>
      </div>
    `;

    const grid = document.getElementById('carsGrid');
    const emptyEl = document.getElementById('garageEmpty');

    if (state.cars.length === 0) {
      grid.innerHTML = '';
      emptyEl.hidden = false;
      return;
    }

    emptyEl.hidden = true;

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3>No matching cars found</h3>
          <p>No vehicles matched "${escapeHtml(query)}". Try searching by make, model, plate, or VIN.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered
      .map((car) => {
        const insStatus = getInsuranceStatus(car.insurance?.endDate);
        const maintCount = state.maintenance.filter((m) => m.carId === car.id).length;
        const showCount = state.shows.filter((s) => s.carId === car.id).length;
        const photoCount = (car.photos || []).length;
        const swatch = car.swatch || '#1e4d3b';
        const bannerBg = `linear-gradient(135deg, ${escapeHtml(swatch)} 0%, #141c18 100%)`;

        return `
          <article class="car-card" data-open-car="${escapeHtml(car.id)}" tabindex="0" role="button" aria-label="Open binder for ${escapeHtml(carDisplayName(car))}">
            <div class="car-card-banner" style="background: ${bannerBg};">
              ${car.photo ? `<img src="${escapeHtml(car.photo)}" alt="${escapeHtml(carDisplayName(car))}">` : `<div class="car-card-silhouette">${carSilhouetteSvg()}</div>`}
              <div class="car-card-banner-scrim"></div>
              <div class="car-card-banner-top">
                <span class="car-card-year-pill">${escapeHtml(car.year)}</span>
                <span class="badge ${insStatus.badgeClass}">${escapeHtml(insStatus.label)}</span>
              </div>
            </div>

            <div class="car-card-body">
              <div class="car-card-title-row">
                <div>
                  <h2 class="car-card-title">${escapeHtml(car.make)} ${escapeHtml(car.model)}</h2>
                  <p class="car-card-sub">${escapeHtml(car.color || 'Classic Paint')}${car.engine ? ` · ${escapeHtml(car.engine)}` : ''}</p>
                </div>
                <span class="plate-badge" title="License Plate">${escapeHtml(car.plate || 'NO PLATE')}</span>
              </div>

              <div class="car-specs-list">
                <div class="car-spec-row">
                  <span class="car-spec-label">VIN</span>
                  <span class="car-spec-val mono">${escapeHtml(car.vin || '—')}</span>
                </div>
                <div class="car-spec-row">
                  <span class="car-spec-label">Insurance</span>
                  <span class="car-spec-val">${escapeHtml(car.insurance?.provider || 'Not listed')}</span>
                </div>
                <div class="car-spec-row">
                  <span class="car-spec-label">Policy #</span>
                  <span class="car-spec-val mono">${escapeHtml(car.insurance?.policyNumber || '—')}</span>
                </div>
                <div class="car-spec-row">
                  <span class="car-spec-label">Renewal Date</span>
                  <span class="car-spec-val">${formatDate(car.insurance?.endDate)}</span>
                </div>
              </div>

              <div class="car-card-footer">
                <div class="car-card-counts">
                  <span>📷 ${photoCount}</span>
                  <span>🔧 ${maintCount}</span>
                  <span>🏆 ${showCount}</span>
                </div>
                <span style="color: var(--primary); font-weight: 700;">Open Binder →</span>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  // --- VIEW 2: SINGLE CAR BINDER ---
  function renderCarDetailView() {
    const car = state.cars.find((c) => c.id === activeCarId);
    if (!car) {
      setView('garage');
      return;
    }

    const insStatus = getInsuranceStatus(car.insurance?.endDate);
    const carMaint = state.maintenance
      .filter((m) => m.carId === car.id)
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const carShows = state.shows
      .filter((s) => s.carId === car.id)
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const carPhotos = (car.photos || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    document.getElementById('detailPhotoCount').textContent = String(carPhotos.length);
    document.getElementById('detailMaintCount').textContent = String(carMaint.length);
    document.getElementById('detailShowCount').textContent = String(carShows.length);

    // Hero
    const swatch = car.swatch || '#1e4d3b';
    const mediaBg = `linear-gradient(135deg, ${escapeHtml(swatch)} 0%, #141c18 100%)`;
    document.getElementById('carDetailHero').innerHTML = `
      <div class="car-hero-media" style="background: ${mediaBg};">
        ${car.photo ? `<img src="${escapeHtml(car.photo)}" alt="${escapeHtml(carDisplayName(car))}">` : carSilhouetteSvg()}
      </div>
      <div class="car-hero-body">
        <div class="car-hero-top">
          <div>
            <h1 id="carDetailTitle" class="car-hero-title">${escapeHtml(carDisplayName(car))}</h1>
            <p class="car-hero-meta">
              ${escapeHtml(car.color || 'Classic Finish')}
              ${car.engine ? ` · ${escapeHtml(car.engine)}` : ''}
              ${car.mileage ? ` · ${formatNumber(car.mileage)} mi` : ''}
            </p>
          </div>
          <span class="plate-badge plate-badge-lg">${escapeHtml(car.plate || 'NO PLATE')}</span>
        </div>

        <div class="car-hero-chips">
          <div class="vin-chip">
            <span style="color: var(--text-muted); font-size: 0.78rem;">VIN</span>
            <span class="mono" style="font-weight: 700;">${escapeHtml(car.vin || '—')}</span>
            ${car.vin ? `<button type="button" class="copy-btn" data-copy="${escapeHtml(car.vin)}" data-copy-label="VIN">Copy</button>` : ''}
          </div>
          ${
            car.insurance?.policyNumber
              ? `<div class="vin-chip">
                  <span style="color: var(--text-muted); font-size: 0.78rem;">Policy #</span>
                  <span class="mono" style="font-weight: 700;">${escapeHtml(car.insurance.policyNumber)}</span>
                  <button type="button" class="copy-btn" data-copy="${escapeHtml(car.insurance.policyNumber)}" data-copy-label="Policy number">Copy</button>
                </div>`
              : ''
          }
          <span class="badge ${insStatus.badgeClass}">${escapeHtml(insStatus.label)}</span>
        </div>
      </div>
    `;

    // Panel 1: Overview, Insurance & Global Custom Sections
    const vehicleExtraFields = state.schema.builtInExtraFields.vehicle || [];
    const insuranceExtraFields = state.schema.builtInExtraFields.insurance || [];
    const customSections = state.schema.customSections || [];
    const customVals = car.customValues || {};

    const renderExtraKvRows = (fields) =>
      fields
        .map(
          (f) =>
            `<div class="kv-row"><span class="kv-key">${escapeHtml(f.label)}</span><span class="kv-val">${formatCustomValue(f, customVals[f.id])}</span></div>`
        )
        .join('');

    const customSectionCardsHtml = customSections
      .map((sec) => {
        const fieldsHtml =
          sec.fields.length === 0
            ? `<p class="schema-field-empty">No fields in this section yet. Click <strong>+ Field</strong> to add one across all cars.</p>`
            : `<div class="kv-list">${renderExtraKvRows(sec.fields)}</div>`;

        return `
          <div class="info-card">
            <div class="info-card-header">
              <h2 class="info-card-title">${escapeHtml(sec.title)}</h2>
              <div class="info-card-actions no-print">
                <button type="button" class="btn btn-ghost btn-xs" data-open-customizer-sec="${escapeHtml(sec.id)}">+ Field</button>
                <button type="button" class="btn btn-ghost btn-xs" data-edit-car="${escapeHtml(car.id)}">Edit</button>
              </div>
            </div>
            ${fieldsHtml}
          </div>
        `;
      })
      .join('');

    const policyHistory = (car.insuranceHistory || []).slice();
    const policyHistoryHtml =
      policyHistory.length > 0
        ? `
          <details class="policy-history-details">
            <summary>Past / Archived Policies <span class="tab-count">${policyHistory.length}</span></summary>
            <div class="policy-history-list">
              ${policyHistory
                .map(
                  (p) => `
                  <div class="policy-history-item">
                    <div class="policy-history-meta">
                      <div><strong>${escapeHtml(p.provider || 'Previous Policy')}</strong> · <span class="mono">${escapeHtml(p.policyNumber || '—')}</span></div>
                      <div style="color: var(--text-muted);">${formatDate(p.startDate)} – ${formatDate(p.endDate)}${p.agreedValue ? ` · Agreed: ${formatCurrency(p.agreedValue)}` : ''}</div>
                      ${p.notes ? `<div style="color: var(--text-muted);">${escapeHtml(p.notes)}</div>` : ''}
                    </div>
                    <button type="button" class="btn btn-danger-ghost btn-xs no-print" data-delete-archived-policy="${escapeHtml(p.id)}" data-policy-car="${escapeHtml(car.id)}">Remove</button>
                  </div>
                `
                )
                .join('')}
            </div>
          </details>
        `
        : '';

    document.getElementById('carOverviewContent').innerHTML = `
      <div class="info-card">
        <div class="info-card-header">
          <h2 class="info-card-title">Vehicle Details</h2>
          <div class="info-card-actions no-print">
            <button type="button" class="btn btn-ghost btn-xs" data-open-customizer-sec="__vehicle__">+ Field</button>
            <button type="button" class="btn btn-ghost btn-xs" id="inlineEditCarBtn">Edit</button>
          </div>
        </div>
        <div class="kv-list">
          <div class="kv-row"><span class="kv-key">Year / Make / Model</span><span class="kv-val">${escapeHtml(carDisplayName(car))}</span></div>
          <div class="kv-row"><span class="kv-key">VIN</span><span class="kv-val mono">${escapeHtml(car.vin || '—')}</span></div>
          <div class="kv-row"><span class="kv-key">License Plate</span><span class="kv-val mono">${escapeHtml(car.plate || '—')}</span></div>
          <div class="kv-row"><span class="kv-key">State / Registration</span><span class="kv-val">${escapeHtml(car.plateState || '—')}</span></div>
          <div class="kv-row"><span class="kv-key">Exterior Color</span><span class="kv-val">${escapeHtml(car.color || '—')}</span></div>
          <div class="kv-row"><span class="kv-key">Engine / Drivetrain</span><span class="kv-val">${escapeHtml(car.engine || '—')}</span></div>
          <div class="kv-row"><span class="kv-key">Odometer</span><span class="kv-val mono">${car.mileage ? `${formatNumber(car.mileage)} miles` : '—'}</span></div>
          ${renderExtraKvRows(vehicleExtraFields)}
        </div>
        ${car.notes ? `<div class="notes-box">${escapeHtml(car.notes)}</div>` : ''}
      </div>

      <div class="info-card">
        <div class="info-card-header">
          <h2 class="info-card-title">Insurance Policy</h2>
          <div class="info-card-actions">
            <button type="button" class="btn btn-ghost btn-xs no-print" data-open-customizer-sec="__insurance__">+ Field</button>
            <span class="badge ${insStatus.badgeClass}">${escapeHtml(insStatus.label)}</span>
          </div>
        </div>
        <div class="kv-list">
          <div class="kv-row"><span class="kv-key">Provider</span><span class="kv-val">${escapeHtml(car.insurance?.provider || '—')}</span></div>
          <div class="kv-row"><span class="kv-key">Policy Number</span><span class="kv-val mono">${escapeHtml(car.insurance?.policyNumber || '—')}</span></div>
          <div class="kv-row"><span class="kv-key">Effective / Start Date</span><span class="kv-val">${formatDate(car.insurance?.startDate)}</span></div>
          <div class="kv-row"><span class="kv-key">Renewal / Expiration Date</span><span class="kv-val">${formatDate(car.insurance?.endDate)}</span></div>
          <div class="kv-row"><span class="kv-key">Agreed Value</span><span class="kv-val mono">${formatCurrency(car.insurance?.agreedValue)}</span></div>
          ${car.insurance?.notes ? `<div class="kv-row"><span class="kv-key">Policy Notes</span><span class="kv-val">${escapeHtml(car.insurance.notes)}</span></div>` : ''}
          ${renderExtraKvRows(insuranceExtraFields)}
        </div>
        <div class="no-print" style="margin-top: 1.15rem; display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <button type="button" class="btn btn-primary btn-sm" data-new-policy="${escapeHtml(car.id)}">+ New Policy</button>
          <button type="button" class="btn btn-outline btn-sm" id="inlineEditInsBtn">Edit Current</button>
        </div>
        ${policyHistoryHtml}
      </div>

      ${customSectionCardsHtml}
    `;

    // Bind inline edit buttons
    document.getElementById('inlineEditCarBtn')?.addEventListener('click', () => openCarModal(car));
    document.getElementById('inlineEditInsBtn')?.addEventListener('click', () => openCarModal(car));

    // Panel 2: Photos Gallery
    document.getElementById('carPhotoSummary').innerHTML = `
      <strong>${carPhotos.length}</strong> ${carPhotos.length === 1 ? 'photo' : 'photos'} in gallery
    `;

    const photoGalleryEl = document.getElementById('carPhotoGallery');
    if (carPhotos.length === 0) {
      photoGalleryEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon" aria-hidden="true">📷</div>
          <h3>No photos added yet</h3>
          <p>Upload exterior shots, engine bay photos, restoration progress, car show trophies, or fender tag photos for your ${escapeHtml(carDisplayName(car))}.</p>
          <button type="button" class="btn btn-primary btn-sm" data-quick-add-photo="${escapeHtml(car.id)}">+ Add Photos</button>
        </div>
      `;
    } else {
      photoGalleryEl.innerHTML = `<div class="photo-gallery-grid">${carPhotos
        .map((p) => {
          const isCover = car.photo && car.photo === p.dataUrl;
          return `
            <article class="photo-card">
              <button type="button" class="photo-thumb-btn" data-open-lightbox="${escapeHtml(p.id)}" aria-label="View full-size photo: ${escapeHtml(p.caption || p.category || 'Car photo')}">
                <img src="${escapeHtml(p.dataUrl)}" alt="${escapeHtml(p.caption || carDisplayName(car))}">
                ${isCover ? '<span class="photo-cover-pill">Cover Photo</span>' : ''}
              </button>
              <div class="photo-card-body">
                <div class="photo-card-caption">${escapeHtml(p.caption || p.category || 'Classic Car Photo')}</div>
                <div class="photo-card-meta">
                  <span class="badge badge-neutral">${escapeHtml(p.category || 'Photo')}</span>
                  <span>${formatDate(p.date)}</span>
                </div>
                <div class="photo-card-actions no-print">
                  ${
                    isCover
                      ? '<span class="field-hint">Current Cover</span>'
                      : `<button type="button" class="btn btn-ghost btn-xs" data-set-cover="${escapeHtml(p.id)}">Set as Cover</button>`
                  }
                  <button type="button" class="btn btn-danger-ghost btn-xs" data-delete-photo="${escapeHtml(p.id)}">Delete</button>
                </div>
              </div>
            </article>
          `;
        })
        .join('')}</div>`;
    }

    // Panel 2: Parts & Maintenance
    const maintFilter = document.getElementById('carMaintFilter').value;
    const filteredMaint = maintFilter === 'all' ? carMaint : carMaint.filter((m) => m.status === maintFilter);
    const totalCarMaint = carMaint.reduce((sum, m) => sum + (Number(m.cost) || 0), 0);

    document.getElementById('carMaintSummary').innerHTML = `
      <strong>${carMaint.length}</strong> ${carMaint.length === 1 ? 'record' : 'records'} · Total invested: <strong class="mono">${formatCurrencyZero(totalCarMaint)}</strong>
    `;

    const maintListEl = document.getElementById('carMaintList');
    if (filteredMaint.length === 0) {
      maintListEl.innerHTML = `
        <div class="empty-state">
          <h3>No parts or maintenance records${maintFilter !== 'all' ? ' in this filter' : ' yet'}</h3>
          <p>Log oil changes, replacement parts, shop invoices, or upcoming repairs for your ${escapeHtml(carDisplayName(car))}.</p>
          <button type="button" class="btn btn-primary btn-sm" data-quick-add-maint="${escapeHtml(car.id)}">+ Log Parts / Maintenance</button>
        </div>
      `;
    } else {
      maintListEl.innerHTML = `<div class="record-list">${filteredMaint
        .map(
          (m) => `
          <div class="record-card">
            <div class="record-main">
              <div class="record-top">
                <span class="record-title">${escapeHtml(m.title)}</span>
                ${getMaintStatusBadge(m.status)}
                <span class="badge badge-neutral">${escapeHtml(m.category || 'Maintenance')}</span>
              </div>
              <div class="record-meta">
                <span>📅 ${formatDate(m.date)}</span>
                ${m.partNumber ? `<span class="mono">Part #: ${escapeHtml(m.partNumber)}</span>` : ''}
                ${m.vendor ? `<span>🏪 ${escapeHtml(m.vendor)}</span>` : ''}
                ${m.mileage ? `<span class="mono">🧭 ${formatNumber(m.mileage)} mi</span>` : ''}
              </div>
              ${m.notes ? `<p class="record-notes">${escapeHtml(m.notes)}</p>` : ''}
            </div>
            <div class="record-side">
              <span class="record-cost">${formatCurrency(m.cost)}</span>
              <div class="record-actions no-print">
                <button type="button" class="btn btn-ghost btn-xs" data-edit-maint="${escapeHtml(m.id)}">Edit</button>
                <button type="button" class="btn btn-danger-ghost btn-xs" data-delete-maint="${escapeHtml(m.id)}">Delete</button>
              </div>
            </div>
          </div>
        `
        )
        .join('')}</div>`;
    }

    // Panel 3: Car Shows
    const awards = carShows.filter((s) => (s.award || '').trim() !== '').length;
    document.getElementById('carShowSummary').innerHTML = `
      <strong>${carShows.length}</strong> ${carShows.length === 1 ? 'show attended' : 'shows attended'} · <strong>${awards}</strong> ${awards === 1 ? 'award' : 'awards'}
    `;

    const showListEl = document.getElementById('carShowList');
    if (carShows.length === 0) {
      showListEl.innerHTML = `
        <div class="empty-state">
          <h3>No car shows logged yet</h3>
          <p>Keep a scrapbook of every cruise-in, concourse, and trophy earned with your ${escapeHtml(carDisplayName(car))}.</p>
          <button type="button" class="btn btn-primary btn-sm" data-quick-add-show="${escapeHtml(car.id)}">+ Log Car Show</button>
        </div>
      `;
    } else {
      showListEl.innerHTML = `<div class="record-list">${carShows
        .map(
          (s) => `
          <div class="record-card">
            <div class="record-main">
              <div class="record-top">
                <span class="record-title">${escapeHtml(s.name)}</span>
                ${s.award ? `<span class="badge badge-trophy">🏆 ${escapeHtml(s.award)}</span>` : ''}
              </div>
              <div class="record-meta">
                <span>📅 ${formatDate(s.date)}</span>
                ${s.location ? `<span>📍 ${escapeHtml(s.location)}</span>` : ''}
                ${s.fee ? `<span class="mono">Entry: ${formatCurrency(s.fee)}</span>` : ''}
              </div>
              ${s.notes ? `<p class="record-notes">${escapeHtml(s.notes)}</p>` : ''}
            </div>
            <div class="record-side">
              <div class="record-actions no-print">
                <button type="button" class="btn btn-ghost btn-xs" data-edit-show="${escapeHtml(s.id)}">Edit</button>
                <button type="button" class="btn btn-danger-ghost btn-xs" data-delete-show="${escapeHtml(s.id)}">Delete</button>
              </div>
            </div>
          </div>
        `
        )
        .join('')}</div>`;
    }

    setSubTab(activeSubTab);
  }

  // --- VIEW 3: INSURANCE & RENEWALS ---
  function renderInsuranceView() {
    const rows = state.cars
      .map((car) => ({
        car,
        status: getInsuranceStatus(car.insurance?.endDate),
      }))
      .sort((a, b) => a.status.daysLeft - b.status.daysLeft);

    const totalAgreed = state.cars.reduce((sum, c) => sum + (Number(c.insurance?.agreedValue) || 0), 0);
    const expired = rows.filter((r) => r.status.code === 'expired').length;
    const soon = rows.filter((r) => r.status.code === 'soon').length;
    const current = rows.filter((r) => r.status.code === 'ok').length;

    document.getElementById('insuranceStats').innerHTML = `
      <div class="stat-card">
        <span class="stat-label">Total Agreed Value</span>
        <span class="stat-value">${formatCurrencyZero(totalAgreed)}</span>
        <span class="stat-note">Across ${state.cars.length} ${state.cars.length === 1 ? 'vehicle' : 'vehicles'}</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">Policies Current</span>
        <span class="stat-value">${current}</span>
        <span class="stat-note">More than ${RENEWAL_WARN_DAYS} days remaining</span>
      </div>
      <div class="stat-card ${soon > 0 ? 'is-warn' : ''}">
        <span class="stat-label">Renewing Soon</span>
        <span class="stat-value">${soon}</span>
        <span class="stat-note">Due within ${RENEWAL_WARN_DAYS} days</span>
      </div>
      <div class="stat-card ${expired > 0 ? 'is-danger' : ''}">
        <span class="stat-label">Expired</span>
        <span class="stat-value">${expired}</span>
        <span class="stat-note">Needs immediate renewal</span>
      </div>
    `;

    const tbody = document.getElementById('insuranceTableBody');
    if (rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding: 2rem; color: var(--text-muted);">No vehicles in garage yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = rows
      .map(({ car, status }) => {
        const ins = car.insurance || {};
        return `
          <tr>
            <td>
              <button type="button" class="table-link-btn" data-open-car="${escapeHtml(car.id)}">${escapeHtml(carDisplayName(car))}</button>
              <span class="table-sub">${escapeHtml(car.color || '')}</span>
            </td>
            <td>
              <span class="plate-badge">${escapeHtml(car.plate || '—')}</span>
              <span class="table-sub mono">${escapeHtml(car.vin || '—')}</span>
            </td>
            <td>
              <strong>${escapeHtml(ins.provider || '—')}</strong>
              <span class="table-sub mono">
                ${escapeHtml(ins.policyNumber || 'No policy #')}
                ${ins.policyNumber ? `<button type="button" class="copy-btn no-print" data-copy="${escapeHtml(ins.policyNumber)}" data-copy-label="Policy number">Copy</button>` : ''}
              </span>
            </td>
            <td style="white-space: nowrap;">
              <strong>Renews ${formatDate(ins.endDate)}</strong>
              <span class="table-sub">Started ${formatDate(ins.startDate)}</span>
            </td>
            <td class="num">${formatCurrency(ins.agreedValue)}</td>
            <td><span class="badge ${status.badgeClass}">${escapeHtml(status.label)}</span></td>
            <td class="no-print" style="white-space: nowrap;">
              <button type="button" class="btn btn-primary btn-xs" data-new-policy="${escapeHtml(car.id)}">+ New Policy</button>
              <button type="button" class="btn btn-outline btn-xs" data-edit-car="${escapeHtml(car.id)}">Edit</button>
            </td>
          </tr>
        `;
      })
      .join('');

    // Archived / Past Policies across all cars
    const archivedAll = [];
    state.cars.forEach((car) => {
      (car.insuranceHistory || []).forEach((p) => {
        archivedAll.push({ car, policy: p });
      });
    });
    archivedAll.sort((a, b) => (b.policy.endDate || b.policy.archivedAt || '').localeCompare(a.policy.endDate || a.policy.archivedAt || ''));

    const historySection = document.getElementById('insuranceHistorySection');
    const historyBody = document.getElementById('insuranceHistoryTableBody');
    document.getElementById('archivedPolicyCount').textContent = String(archivedAll.length);

    if (archivedAll.length === 0) {
      historySection.hidden = true;
      historyBody.innerHTML = '';
    } else {
      historySection.hidden = false;
      historyBody.innerHTML = archivedAll
        .map(
          ({ car, policy }) => `
          <tr>
            <td>
              <button type="button" class="table-link-btn" data-open-car="${escapeHtml(car.id)}">${escapeHtml(carDisplayName(car))}</button>
              <span class="table-sub mono">${escapeHtml(car.plate || '')}</span>
            </td>
            <td>
              <strong>${escapeHtml(policy.provider || '—')}</strong>
              <span class="table-sub mono">
                ${escapeHtml(policy.policyNumber || 'No policy #')}
                ${policy.policyNumber ? `<button type="button" class="copy-btn no-print" data-copy="${escapeHtml(policy.policyNumber)}" data-copy-label="Archived policy number">Copy</button>` : ''}
              </span>
            </td>
            <td style="white-space: nowrap;">
              ${formatDate(policy.startDate)} – ${formatDate(policy.endDate)}
            </td>
            <td class="num">${formatCurrency(policy.agreedValue)}</td>
            <td>${escapeHtml(policy.notes || '—')}</td>
            <td class="no-print">
              <button type="button" class="btn btn-danger-ghost btn-xs" data-delete-archived-policy="${escapeHtml(policy.id)}" data-policy-car="${escapeHtml(car.id)}">Remove</button>
            </td>
          </tr>
        `
        )
        .join('');
    }
  }

  // --- VIEW 4: ALL PARTS & MAINTENANCE ---
  function renderAllMaintView() {
    populateCarFilterSelect('allMaintCarFilter');
    const carFilter = document.getElementById('allMaintCarFilter').value;
    const statusFilter = document.getElementById('allMaintStatusFilter').value;

    const list = state.maintenance
      .filter((m) => (carFilter === 'all' || m.carId === carFilter) && (statusFilter === 'all' || m.status === statusFilter))
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const totalCost = list.reduce((sum, m) => sum + (Number(m.cost) || 0), 0);
    const needed = list.filter((m) => m.status === 'needed').length;
    const ordered = list.filter((m) => m.status === 'ordered').length;
    const completed = list.filter((m) => m.status === 'completed').length;

    document.getElementById('allMaintStats').innerHTML = `
      <div class="stat-card">
        <span class="stat-label">Matching Records</span>
        <span class="stat-value">${list.length}</span>
        <span class="stat-note">${completed} completed</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">Total Spent</span>
        <span class="stat-value">${formatCurrencyZero(totalCost)}</span>
        <span class="stat-note">Parts &amp; labor in view</span>
      </div>
      <div class="stat-card ${needed > 0 ? 'is-warn' : ''}">
        <span class="stat-label">Needed / Planned</span>
        <span class="stat-value">${needed}</span>
        <span class="stat-note">${ordered} parts currently ordered</span>
      </div>
    `;

    const tbody = document.getElementById('allMaintTableBody');
    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding: 2rem; color: var(--text-muted);">No parts or maintenance records match this filter.</td></tr>`;
      return;
    }

    tbody.innerHTML = list
      .map((m) => {
        const car = state.cars.find((c) => c.id === m.carId);
        return `
          <tr>
            <td style="white-space: nowrap;">
              ${formatDate(m.date)}
              ${m.mileage ? `<span class="table-sub mono">${formatNumber(m.mileage)} mi</span>` : ''}
            </td>
            <td>
              ${
                car
                  ? `<button type="button" class="table-link-btn" data-open-car="${escapeHtml(car.id)}">${escapeHtml(carDisplayName(car))}</button>`
                  : 'Unknown'
              }
            </td>
            <td>
              <strong>${escapeHtml(m.title)}</strong>
              <span class="table-sub">
                ${escapeHtml(m.category || 'Maintenance')}${m.partNumber ? ` · <span class="mono">Part #: ${escapeHtml(m.partNumber)}</span>` : ''}
              </span>
              ${m.notes ? `<span class="table-sub">${escapeHtml(m.notes)}</span>` : ''}
            </td>
            <td>${escapeHtml(m.vendor || '—')}</td>
            <td>${getMaintStatusBadge(m.status)}</td>
            <td class="num">${formatCurrency(m.cost)}</td>
            <td class="no-print" style="white-space: nowrap;">
              <button type="button" class="btn btn-ghost btn-xs" data-edit-maint="${escapeHtml(m.id)}">Edit</button>
              <button type="button" class="btn btn-danger-ghost btn-xs" data-delete-maint="${escapeHtml(m.id)}">Delete</button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  // --- VIEW 5: ALL CAR SHOWS ---
  function renderAllShowsView() {
    populateCarFilterSelect('allShowsCarFilter');
    const carFilter = document.getElementById('allShowsCarFilter').value;

    const list = state.shows
      .filter((s) => carFilter === 'all' || s.carId === carFilter)
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const awardsCount = list.filter((s) => (s.award || '').trim() !== '').length;
    const totalFees = list.reduce((sum, s) => sum + (Number(s.fee) || 0), 0);

    document.getElementById('allShowsStats').innerHTML = `
      <div class="stat-card">
        <span class="stat-label">Shows Attended</span>
        <span class="stat-value">${list.length}</span>
        <span class="stat-note">Logged in collection</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">Awards &amp; Trophies</span>
        <span class="stat-value">${awardsCount}</span>
        <span class="stat-note">Honors earned</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">Total Entry Fees</span>
        <span class="stat-value">${formatCurrencyZero(totalFees)}</span>
        <span class="stat-note">Registration total</span>
      </div>
    `;

    const tbody = document.getElementById('allShowsTableBody');
    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding: 2rem; color: var(--text-muted);">No car shows logged yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = list
      .map((s) => {
        const car = state.cars.find((c) => c.id === s.carId);
        return `
          <tr>
            <td style="white-space: nowrap;">${formatDate(s.date)}</td>
            <td>
              <strong>${escapeHtml(s.name)}</strong>
              ${s.notes ? `<span class="table-sub">${escapeHtml(s.notes)}</span>` : ''}
            </td>
            <td>
              ${
                car
                  ? `<button type="button" class="table-link-btn" data-open-car="${escapeHtml(car.id)}">${escapeHtml(carDisplayName(car))}</button>`
                  : 'Unknown'
              }
            </td>
            <td>${escapeHtml(s.location || '—')}</td>
            <td>${s.award ? `<span class="badge badge-trophy">🏆 ${escapeHtml(s.award)}</span>` : '—'}</td>
            <td class="num">${formatCurrency(s.fee)}</td>
            <td class="no-print" style="white-space: nowrap;">
              <button type="button" class="btn btn-ghost btn-xs" data-edit-show="${escapeHtml(s.id)}">Edit</button>
              <button type="button" class="btn btn-danger-ghost btn-xs" data-delete-show="${escapeHtml(s.id)}">Delete</button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function populateCarFilterSelect(selectId) {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    const prev = sel.value || 'all';
    sel.innerHTML =
      `<option value="all">All Vehicles (${state.cars.length})</option>` +
      state.cars
        .slice()
        .sort((a, b) => (a.year || 0) - (b.year || 0))
        .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(carDisplayName(c))}</option>`)
        .join('');
    if ([...sel.options].some((o) => o.value === prev)) {
      sel.value = prev;
    } else {
      sel.value = 'all';
    }
  }

  function populateCarFormSelect(selectId, preselectId = '') {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    sel.innerHTML = state.cars
      .slice()
      .sort((a, b) => (a.year || 0) - (b.year || 0))
      .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(carDisplayName(c))} (${escapeHtml(c.plate || 'No Plate')})</option>`)
      .join('');
    if (preselectId && [...sel.options].some((o) => o.value === preselectId)) {
      sel.value = preselectId;
    }
  }

  // =========================================================================
  // Modals: Car CRUD
  // =========================================================================

  function renderCustomFieldInput(field, currentVal) {
    const fid = escapeHtml(field.id);
    const label = escapeHtml(field.label);
    const val = currentVal === null || currentVal === undefined ? '' : currentVal;

    if (field.type === 'textarea') {
      return `
        <div class="form-field form-field-full">
          <label for="cf_${fid}">${label}</label>
          <textarea id="cf_${fid}" data-custom-field-id="${fid}" data-custom-field-type="textarea" rows="2">${escapeHtml(val)}</textarea>
        </div>
      `;
    }
    if (field.type === 'checkbox') {
      const checked = val === true || val === 'true' ? 'checked' : '';
      return `
        <div class="form-field" style="justify-content: center;">
          <label class="checkbox-row" for="cf_${fid}">
            <input type="checkbox" id="cf_${fid}" data-custom-field-id="${fid}" data-custom-field-type="checkbox" ${checked}>
            <span>${label}</span>
          </label>
        </div>
      `;
    }
    const inputType =
      field.type === 'date' ? 'date' : field.type === 'number' || field.type === 'currency' ? 'number' : 'text';
    const extraAttr = field.type === 'currency' ? 'step="0.01" min="0" placeholder="0.00"' : '';
    return `
      <div class="form-field">
        <label for="cf_${fid}">${label}</label>
        <input type="${inputType}" id="cf_${fid}" data-custom-field-id="${fid}" data-custom-field-type="${escapeHtml(field.type || 'text')}" value="${escapeHtml(val)}" ${extraAttr}>
      </div>
    `;
  }

  function renderCarModalCustomFields(car = null) {
    const vals = car?.customValues || {};

    const vehSlot = document.getElementById('carModalVehicleCustomFields');
    const vehFields = state.schema.builtInExtraFields.vehicle || [];
    vehSlot.innerHTML = vehFields.map((f) => renderCustomFieldInput(f, vals[f.id])).join('');

    const insSlot = document.getElementById('carModalInsuranceCustomFields');
    const insFields = state.schema.builtInExtraFields.insurance || [];
    insSlot.innerHTML = insFields.map((f) => renderCustomFieldInput(f, vals[f.id])).join('');

    const secContainer = document.getElementById('carModalCustomSections');
    const sections = state.schema.customSections || [];
    secContainer.innerHTML = sections
      .map((sec) => {
        const body =
          sec.fields.length === 0
            ? `<p class="field-hint">No fields added to this section yet. Use "Customize" to add fields.</p>`
            : `<div class="form-grid form-grid-2">${sec.fields.map((f) => renderCustomFieldInput(f, vals[f.id])).join('')}</div>`;
        return `
          <fieldset class="form-fieldset">
            <legend>${escapeHtml(sec.title)}</legend>
            ${body}
          </fieldset>
        `;
      })
      .join('');
  }

  function openCarModal(car = null) {
    const form = document.getElementById('carForm');
    form.reset();

    document.getElementById('carModalTitle').textContent = car ? `Edit ${carDisplayName(car)}` : 'Add Classic Car';
    document.getElementById('saveCarBtn').textContent = car ? 'Save Changes' : 'Save Classic Car';

    document.getElementById('carId').value = car ? car.id : '';
    document.getElementById('carYear').value = car?.year ?? '';
    document.getElementById('carMake').value = car?.make ?? '';
    document.getElementById('carModel').value = car?.model ?? '';
    document.getElementById('carVin').value = car?.vin ?? '';
    document.getElementById('carPlate').value = car?.plate ?? '';
    document.getElementById('carPlateState').value = car?.plateState ?? '';
    document.getElementById('carColor').value = car?.color ?? '';
    document.getElementById('carSwatch').value = car?.swatch || '#de6870';
    document.getElementById('carMileage').value = car?.mileage ?? '';
    document.getElementById('carEngine').value = car?.engine ?? '';
    document.getElementById('carNotes').value = car?.notes ?? '';

    document.getElementById('insProvider').value = car?.insurance?.provider ?? '';
    document.getElementById('insPolicyNumber').value = car?.insurance?.policyNumber ?? '';
    document.getElementById('insStartDate').value = car?.insurance?.startDate ?? '';
    document.getElementById('insEndDate').value = car?.insurance?.endDate ?? '';
    document.getElementById('insAgreedValue').value = car?.insurance?.agreedValue ?? '';

    pendingPhotoDataUrl = car?.photo || '';
    updatePhotoPreview();
    renderCarModalCustomFields(car);

    openModal('carModal');
  }

  function updatePhotoPreview() {
    const img = document.getElementById('carPhotoPreview');
    const removeBtn = document.getElementById('removePhotoBtn');
    if (pendingPhotoDataUrl) {
      img.src = pendingPhotoDataUrl;
      img.hidden = false;
      removeBtn.hidden = false;
    } else {
      img.removeAttribute('src');
      img.hidden = true;
      removeBtn.hidden = true;
    }
  }

  function resizeImageToDataUrl(file, maxWidth = 900) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const scale = Math.min(1, maxWidth / img.width);
          const w = Math.round(img.width * scale);
          const h = Math.round(img.height * scale);
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function handleCarSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('carId').value.trim();
    const existingCar = id ? state.cars.find((c) => c.id === id) : null;

    const customValues = { ...(existingCar?.customValues || {}) };
    document.querySelectorAll('#carForm [data-custom-field-id]').forEach((el) => {
      const fid = el.dataset.customFieldId;
      const ftype = el.dataset.customFieldType;
      if (ftype === 'checkbox') {
        customValues[fid] = el.checked;
      } else if (ftype === 'number' || ftype === 'currency') {
        customValues[fid] = el.value !== '' ? Number(el.value) : '';
      } else {
        customValues[fid] = el.value.trim();
      }
    });

    const photos = existingCar && Array.isArray(existingCar.photos) ? existingCar.photos.slice() : [];
    if (pendingPhotoDataUrl && !photos.some((p) => p.dataUrl === pendingPhotoDataUrl)) {
      photos.unshift({
        id: uid('photo'),
        dataUrl: pendingPhotoDataUrl,
        caption: 'Cover Photo',
        category: 'Exterior',
        date: toIsoDate(new Date()),
      });
    }

    const carObj = {
      id: id || uid('car'),
      year: Number(document.getElementById('carYear').value) || new Date().getFullYear(),
      make: document.getElementById('carMake').value.trim(),
      model: document.getElementById('carModel').value.trim(),
      vin: document.getElementById('carVin').value.trim().toUpperCase(),
      plate: document.getElementById('carPlate').value.trim().toUpperCase(),
      plateState: document.getElementById('carPlateState').value.trim(),
      color: document.getElementById('carColor').value.trim(),
      swatch: document.getElementById('carSwatch').value || '#de6870',
      mileage: document.getElementById('carMileage').value ? Number(document.getElementById('carMileage').value) : '',
      engine: document.getElementById('carEngine').value.trim(),
      photo: pendingPhotoDataUrl,
      photos,
      customValues,
      insuranceHistory: existingCar && Array.isArray(existingCar.insuranceHistory) ? existingCar.insuranceHistory.slice() : [],
      notes: document.getElementById('carNotes').value.trim(),
      insurance: {
        provider: document.getElementById('insProvider').value.trim(),
        policyNumber: document.getElementById('insPolicyNumber').value.trim(),
        startDate: document.getElementById('insStartDate').value,
        endDate: document.getElementById('insEndDate').value,
        agreedValue: document.getElementById('insAgreedValue').value ? Number(document.getElementById('insAgreedValue').value) : '',
        notes: existingCar?.insurance?.notes || '',
      },
    };

    if (id) {
      const idx = state.cars.findIndex((c) => c.id === id);
      if (idx !== -1) state.cars[idx] = carObj;
      showToast(`Updated ${carDisplayName(carObj)}`);
    } else {
      state.cars.push(carObj);
      state.isSample = false;
      showToast(`Added ${carDisplayName(carObj)} to your garage`);
    }

    saveState();
    closeModal('carModal');
    renderAll();
  }

  function requestDeleteCar(carId) {
    const car = state.cars.find((c) => c.id === carId);
    if (!car) return;
    const mCount = state.maintenance.filter((m) => m.carId === carId).length;
    const sCount = state.shows.filter((s) => s.carId === carId).length;
    const extras = [];
    if (mCount > 0) extras.push(`${mCount} maintenance ${mCount === 1 ? 'record' : 'records'}`);
    if (sCount > 0) extras.push(`${sCount} car show ${sCount === 1 ? 'entry' : 'entries'}`);

    openConfirm({
      title: `Delete ${carDisplayName(car)}?`,
      message:
        extras.length > 0
          ? `This will permanently remove this vehicle along with ${extras.join(' and ')}. Consider exporting a backup first if you want a copy.`
          : 'This will permanently remove this vehicle from your garage.',
      confirmText: 'Delete Car',
      onConfirm: () => {
        state.cars = state.cars.filter((c) => c.id !== carId);
        state.maintenance = state.maintenance.filter((m) => m.carId !== carId);
        state.shows = state.shows.filter((s) => s.carId !== carId);
        saveState();
        showToast(`Deleted ${carDisplayName(car)}`);
        if (activeCarId === carId) {
          activeCarId = null;
          setView('garage');
        } else {
          renderAll();
        }
      },
    });
  }

  // =========================================================================
  // Modals: Maintenance CRUD
  // =========================================================================

  function openMaintModal(record = null, preselectCarId = '') {
    if (state.cars.length === 0) {
      showToast('Add a classic car first before logging parts or maintenance.');
      return;
    }

    const form = document.getElementById('maintForm');
    form.reset();
    populateCarFormSelect('maintCarId', record?.carId || preselectCarId || activeCarId || '');

    document.getElementById('maintModalTitle').textContent = record ? 'Edit Parts & Maintenance' : 'Log Parts & Maintenance';
    document.getElementById('maintId').value = record?.id || '';
    document.getElementById('maintDate').value = record?.date || toIsoDate(new Date());
    document.getElementById('maintCategory').value = record?.category || 'Maintenance';
    document.getElementById('maintStatus').value = record?.status || 'completed';
    document.getElementById('maintCost').value = record?.cost ?? '';
    document.getElementById('maintTitle').value = record?.title || '';
    document.getElementById('maintPartNumber').value = record?.partNumber || '';
    document.getElementById('maintVendor').value = record?.vendor || '';
    document.getElementById('maintMileage').value = record?.mileage ?? '';
    document.getElementById('maintNotes').value = record?.notes || '';

    openModal('maintModal');
  }

  function handleMaintSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('maintId').value.trim();
    const record = {
      id: id || uid('maint'),
      carId: document.getElementById('maintCarId').value,
      date: document.getElementById('maintDate').value,
      category: document.getElementById('maintCategory').value,
      status: document.getElementById('maintStatus').value,
      cost: document.getElementById('maintCost').value ? Number(document.getElementById('maintCost').value) : 0,
      title: document.getElementById('maintTitle').value.trim(),
      partNumber: document.getElementById('maintPartNumber').value.trim(),
      vendor: document.getElementById('maintVendor').value.trim(),
      mileage: document.getElementById('maintMileage').value ? Number(document.getElementById('maintMileage').value) : '',
      notes: document.getElementById('maintNotes').value.trim(),
    };

    if (id) {
      const idx = state.maintenance.findIndex((m) => m.id === id);
      if (idx !== -1) state.maintenance[idx] = record;
      showToast('Maintenance record updated');
    } else {
      state.maintenance.push(record);
      showToast('Maintenance record saved');
    }

    // Update car's odometer if this service has a higher mileage
    const car = state.cars.find((c) => c.id === record.carId);
    if (car && record.mileage && (!car.mileage || record.mileage > Number(car.mileage))) {
      car.mileage = record.mileage;
    }

    saveState();
    closeModal('maintModal');
    renderAll();
  }

  function requestDeleteMaint(maintId) {
    const rec = state.maintenance.find((m) => m.id === maintId);
    if (!rec) return;
    openConfirm({
      title: 'Delete Maintenance Record?',
      message: `Remove "${rec.title}" (${formatDate(rec.date)}) from your maintenance log?`,
      confirmText: 'Delete Record',
      onConfirm: () => {
        state.maintenance = state.maintenance.filter((m) => m.id !== maintId);
        saveState();
        showToast('Maintenance record deleted');
        renderAll();
      },
    });
  }

  // =========================================================================
  // Modals: Car Show CRUD
  // =========================================================================

  function openShowModal(entry = null, preselectCarId = '') {
    if (state.cars.length === 0) {
      showToast('Add a classic car first before logging a car show.');
      return;
    }

    const form = document.getElementById('showForm');
    form.reset();
    populateCarFormSelect('showCarId', entry?.carId || preselectCarId || activeCarId || '');

    document.getElementById('showModalTitle').textContent = entry ? 'Edit Car Show Entry' : 'Log Car Show Attendance';
    document.getElementById('showId').value = entry?.id || '';
    document.getElementById('showDate').value = entry?.date || toIsoDate(new Date());
    document.getElementById('showName').value = entry?.name || '';
    document.getElementById('showLocation').value = entry?.location || '';
    document.getElementById('showAward').value = entry?.award || '';
    document.getElementById('showFee').value = entry?.fee ?? '';
    document.getElementById('showNotes').value = entry?.notes || '';

    openModal('showModal');
  }

  function handleShowSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('showId').value.trim();
    const entry = {
      id: id || uid('show'),
      carId: document.getElementById('showCarId').value,
      date: document.getElementById('showDate').value,
      name: document.getElementById('showName').value.trim(),
      location: document.getElementById('showLocation').value.trim(),
      award: document.getElementById('showAward').value.trim(),
      fee: document.getElementById('showFee').value ? Number(document.getElementById('showFee').value) : 0,
      notes: document.getElementById('showNotes').value.trim(),
    };

    if (id) {
      const idx = state.shows.findIndex((s) => s.id === id);
      if (idx !== -1) state.shows[idx] = entry;
      showToast('Car show entry updated');
    } else {
      state.shows.push(entry);
      showToast('Car show logged');
    }

    saveState();
    closeModal('showModal');
    renderAll();
  }

  function requestDeleteShow(showId) {
    const rec = state.shows.find((s) => s.id === showId);
    if (!rec) return;
    openConfirm({
      title: 'Delete Car Show Entry?',
      message: `Remove "${rec.name}" (${formatDate(rec.date)}) from your car show history?`,
      confirmText: 'Delete Entry',
      onConfirm: () => {
        state.shows = state.shows.filter((s) => s.id !== showId);
        saveState();
        showToast('Car show entry deleted');
        renderAll();
      },
    });
  }

  // =========================================================================
  // Photos Gallery & Lightbox
  // =========================================================================

  function openPhotoModal() {
    const car = state.cars.find((c) => c.id === activeCarId);
    if (!car) return;

    document.getElementById('photoForm').reset();
    document.getElementById('photoDate').value = toIsoDate(new Date());
    document.getElementById('photoSetCover').checked = !car.photo;
    pendingGalleryUploads = [];
    const preview = document.getElementById('galleryUploadPreview');
    preview.innerHTML = '';
    preview.hidden = true;

    openModal('photoModal');
  }

  async function handleGalleryFilesChange(e) {
    const files = Array.from(e.target.files || []);
    pendingGalleryUploads = [];
    const preview = document.getElementById('galleryUploadPreview');
    preview.innerHTML = '';

    if (files.length === 0) {
      preview.hidden = true;
      return;
    }

    for (const file of files) {
      try {
        const dataUrl = await resizeImageToDataUrl(file, 1100);
        pendingGalleryUploads.push({ dataUrl, name: file.name });
      } catch {
        showToast(`Could not read ${file.name}`);
      }
    }

    if (pendingGalleryUploads.length > 0) {
      preview.innerHTML = pendingGalleryUploads
        .map((item) => `<img src="${escapeHtml(item.dataUrl)}" alt="${escapeHtml(item.name)}">`)
        .join('');
      preview.hidden = false;
    } else {
      preview.hidden = true;
    }
  }

  function handlePhotoSubmit(e) {
    e.preventDefault();
    const car = state.cars.find((c) => c.id === activeCarId);
    if (!car) return;

    if (pendingGalleryUploads.length === 0) {
      showToast('Please select at least one photo.');
      return;
    }

    const category = document.getElementById('photoCategory').value || 'Exterior';
    const date = document.getElementById('photoDate').value || toIsoDate(new Date());
    const caption = document.getElementById('photoCaption').value.trim();
    const setCover = document.getElementById('photoSetCover').checked;

    if (!Array.isArray(car.photos)) car.photos = [];

    pendingGalleryUploads.forEach((item, idx) => {
      car.photos.unshift({
        id: uid('photo'),
        dataUrl: item.dataUrl,
        caption: caption || item.name.replace(/\.[^.]+$/, ''),
        category,
        date,
      });
      if (setCover && idx === 0) {
        car.photo = item.dataUrl;
      }
    });

    if (!car.photo && car.photos.length > 0) {
      car.photo = car.photos[0].dataUrl;
    }

    saveState();
    closeModal('photoModal');
    showToast(`Added ${pendingGalleryUploads.length} ${pendingGalleryUploads.length === 1 ? 'photo' : 'photos'}`);
    pendingGalleryUploads = [];
    renderAll();
  }

  function setCarCoverPhoto(photoId) {
    const car = state.cars.find((c) => c.id === activeCarId);
    if (!car) return;
    const photo = (car.photos || []).find((p) => p.id === photoId);
    if (!photo) return;
    car.photo = photo.dataUrl;
    saveState();
    showToast('Cover photo updated');
    renderAll();
    if (document.getElementById('lightboxModal').open && lightboxPhotoId === photoId) {
      renderLightbox();
    }
  }

  function requestDeletePhoto(photoId) {
    const car = state.cars.find((c) => c.id === activeCarId);
    if (!car) return;
    const photo = (car.photos || []).find((p) => p.id === photoId);
    if (!photo) return;

    openConfirm({
      title: 'Delete Photo?',
      message: `Remove "${photo.caption || 'this photo'}" from ${carDisplayName(car)}?`,
      confirmText: 'Delete Photo',
      onConfirm: () => {
        const wasCover = car.photo === photo.dataUrl;
        car.photos = (car.photos || []).filter((p) => p.id !== photoId);
        if (wasCover) {
          car.photo = car.photos.length > 0 ? car.photos[0].dataUrl : '';
        }
        saveState();
        closeModal('lightboxModal');
        showToast('Photo deleted');
        renderAll();
      },
    });
  }

  function openLightbox(photoId) {
    lightboxPhotoId = photoId;
    renderLightbox();
    openModal('lightboxModal');
  }

  function renderLightbox() {
    const car = state.cars.find((c) => c.id === activeCarId);
    if (!car) return;
    const photos = (car.photos || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const idx = photos.findIndex((p) => p.id === lightboxPhotoId);
    if (idx === -1) {
      closeModal('lightboxModal');
      return;
    }
    const photo = photos[idx];
    document.getElementById('lightboxCaption').textContent = photo.caption || photo.category || 'Car Photo';
    document.getElementById('lightboxMeta').textContent = `${photo.category || 'Photo'} · ${formatDate(photo.date)} · ${idx + 1} of ${photos.length}`;
    const img = document.getElementById('lightboxImage');
    img.src = photo.dataUrl;
    img.alt = photo.caption || carDisplayName(car);

    document.getElementById('lightboxPrevBtn').disabled = photos.length <= 1;
    document.getElementById('lightboxNextBtn').disabled = photos.length <= 1;
    const isCover = car.photo === photo.dataUrl;
    const coverBtn = document.getElementById('lightboxSetCoverBtn');
    coverBtn.disabled = isCover;
    coverBtn.textContent = isCover ? 'Current Cover Photo' : 'Set as Cover Photo';
  }

  function navigateLightbox(delta) {
    const car = state.cars.find((c) => c.id === activeCarId);
    if (!car) return;
    const photos = (car.photos || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    if (photos.length <= 1) return;
    const idx = photos.findIndex((p) => p.id === lightboxPhotoId);
    const nextIdx = (idx + delta + photos.length) % photos.length;
    lightboxPhotoId = photos[nextIdx].id;
    renderLightbox();
  }

  // =========================================================================
  // Global Custom Sections & Fields Customizer
  // =========================================================================

  function openCustomizeModal(preselectSection = '') {
    renderCustomizerModal(preselectSection);
    openModal('customizeModal');
  }

  function renderCustomizerModal(preselectSection = '') {
    const sel = document.getElementById('newFieldSection');
    const prevVal = preselectSection || sel.value || '__vehicle__';

    const options = [
      { value: '__vehicle__', label: 'Vehicle Details (Built-in)' },
      { value: '__insurance__', label: 'Insurance Policy (Built-in)' },
      ...state.schema.customSections.map((sec) => ({
        value: sec.id,
        label: `${sec.title} (Custom Section)`,
      })),
    ];

    sel.innerHTML = options
      .map((o) => `<option value="${escapeHtml(o.value)}">${escapeHtml(o.label)}</option>`)
      .join('');
    if (options.some((o) => o.value === prevVal)) {
      sel.value = prevVal;
    }

    const renderFieldRows = (fields, sectionKey) => {
      if (!fields || fields.length === 0) {
        return `<div class="schema-field-empty">No custom fields added to this section yet.</div>`;
      }
      return fields
        .map(
          (f) => `
          <div class="schema-field-row">
            <div>
              <strong>${escapeHtml(f.label)}</strong>
              <span class="badge badge-neutral" style="margin-left: 0.4rem;">${escapeHtml(fieldTypeLabel(f.type))}</span>
            </div>
            <button type="button" class="btn btn-danger-ghost btn-xs" data-delete-custom-field="${escapeHtml(f.id)}" data-field-sec="${escapeHtml(sectionKey)}">Remove</button>
          </div>
        `
        )
        .join('');
    };

    const listEl = document.getElementById('customizerSchemaList');
    const builtInCards = `
      <div class="schema-section-item">
        <div class="schema-section-head">
          <span class="schema-section-title">Vehicle Details <span class="badge badge-neutral">Built-in</span></span>
        </div>
        <div class="schema-fields-list">
          ${renderFieldRows(state.schema.builtInExtraFields.vehicle, '__vehicle__')}
        </div>
      </div>
      <div class="schema-section-item">
        <div class="schema-section-head">
          <span class="schema-section-title">Insurance Policy <span class="badge badge-neutral">Built-in</span></span>
        </div>
        <div class="schema-fields-list">
          ${renderFieldRows(state.schema.builtInExtraFields.insurance, '__insurance__')}
        </div>
      </div>
    `;

    const customCards = state.schema.customSections
      .map(
        (sec) => `
        <div class="schema-section-item">
          <div class="schema-section-head">
            <span class="schema-section-title">${escapeHtml(sec.title)} <span class="badge badge-info">Custom Section</span></span>
            <button type="button" class="btn btn-danger-ghost btn-xs" data-delete-custom-section="${escapeHtml(sec.id)}">Delete Section</button>
          </div>
          <div class="schema-fields-list">
            ${renderFieldRows(sec.fields, sec.id)}
          </div>
        </div>
      `
      )
      .join('');

    listEl.innerHTML = builtInCards + customCards;
  }

  function handleAddSection(e) {
    e.preventDefault();
    const input = document.getElementById('newSectionTitle');
    const title = input.value.trim();
    if (!title) return;

    const newSec = { id: uid('sec'), title, fields: [] };
    state.schema.customSections.push(newSec);
    saveState();
    input.value = '';
    renderCustomizerModal(newSec.id);
    renderAll();
    showToast(`Added "${title}" section to all cars`);
  }

  function handleAddField(e) {
    e.preventDefault();
    const secKey = document.getElementById('newFieldSection').value;
    const labelInput = document.getElementById('newFieldLabel');
    const typeSel = document.getElementById('newFieldType');
    const label = labelInput.value.trim();
    if (!label) return;

    const field = { id: uid('fld'), label, type: typeSel.value || 'text' };

    if (secKey === '__vehicle__') {
      state.schema.builtInExtraFields.vehicle.push(field);
    } else if (secKey === '__insurance__') {
      state.schema.builtInExtraFields.insurance.push(field);
    } else {
      const sec = state.schema.customSections.find((s) => s.id === secKey);
      if (!sec) return;
      sec.fields.push(field);
    }

    saveState();
    labelInput.value = '';
    renderCustomizerModal(secKey);
    renderAll();
    showToast(`Added "${label}" field to all cars`);
  }

  function requestDeleteCustomField(fieldId, secKey) {
    let fieldLabel = 'this field';
    if (secKey === '__vehicle__') {
      fieldLabel = state.schema.builtInExtraFields.vehicle.find((f) => f.id === fieldId)?.label || fieldLabel;
    } else if (secKey === '__insurance__') {
      fieldLabel = state.schema.builtInExtraFields.insurance.find((f) => f.id === fieldId)?.label || fieldLabel;
    } else {
      const sec = state.schema.customSections.find((s) => s.id === secKey);
      fieldLabel = sec?.fields.find((f) => f.id === fieldId)?.label || fieldLabel;
    }

    openConfirm({
      title: `Remove "${fieldLabel}" Field?`,
      message: 'This will remove the field and any saved values for it across all cars in your garage.',
      confirmText: 'Remove Field',
      onConfirm: () => {
        if (secKey === '__vehicle__') {
          state.schema.builtInExtraFields.vehicle = state.schema.builtInExtraFields.vehicle.filter((f) => f.id !== fieldId);
        } else if (secKey === '__insurance__') {
          state.schema.builtInExtraFields.insurance = state.schema.builtInExtraFields.insurance.filter((f) => f.id !== fieldId);
        } else {
          const sec = state.schema.customSections.find((s) => s.id === secKey);
          if (sec) sec.fields = sec.fields.filter((f) => f.id !== fieldId);
        }
        state.cars.forEach((c) => {
          if (c.customValues && fieldId in c.customValues) {
            delete c.customValues[fieldId];
          }
        });
        saveState();
        renderCustomizerModal();
        renderAll();
        showToast(`Removed "${fieldLabel}" from all cars`);
      },
    });
  }

  function requestDeleteCustomSection(secId) {
    const sec = state.schema.customSections.find((s) => s.id === secId);
    if (!sec) return;
    openConfirm({
      title: `Delete "${sec.title}" Section?`,
      message: `This will remove the "${sec.title}" section and its ${sec.fields.length} ${sec.fields.length === 1 ? 'field' : 'fields'} across all cars in your garage.`,
      confirmText: 'Delete Section',
      onConfirm: () => {
        const fieldIds = new Set(sec.fields.map((f) => f.id));
        state.schema.customSections = state.schema.customSections.filter((s) => s.id !== secId);
        state.cars.forEach((c) => {
          if (c.customValues) {
            fieldIds.forEach((fid) => delete c.customValues[fid]);
          }
        });
        saveState();
        renderCustomizerModal();
        renderAll();
        showToast(`Deleted "${sec.title}" section`);
      },
    });
  }

  // =========================================================================
  // New Insurance Policy (Archives Previous Policy)
  // =========================================================================

  function addOneYearIso(isoStr) {
    const base = parseLocalDate(isoStr) || new Date();
    const next = new Date(base.getFullYear() + 1, base.getMonth(), base.getDate());
    return toIsoDate(next);
  }

  function hasPolicyData(ins) {
    if (!ins) return false;
    return Boolean(
      (ins.provider || '').trim() ||
        (ins.policyNumber || '').trim() ||
        ins.startDate ||
        ins.endDate ||
        ins.agreedValue
    );
  }

  function updatePolicyArchivePreview() {
    const carId = document.getElementById('policyCarId').value;
    const car = state.cars.find((c) => c.id === carId);
    const notice = document.getElementById('policyArchivePreview');
    if (!car || !hasPolicyData(car.insurance)) {
      notice.hidden = true;
      notice.innerHTML = '';
      return;
    }
    const ins = car.insurance;
    notice.hidden = false;
    notice.innerHTML = `<strong>Archiving current policy:</strong> ${escapeHtml(ins.provider || 'Current Policy')} (${escapeHtml(ins.policyNumber || 'No #')}) · ${formatDate(ins.startDate)} – ${formatDate(ins.endDate)}`;
  }

  function prefillPolicyDefaultsForCar(carId) {
    const car = state.cars.find((c) => c.id === carId);
    const ins = car?.insurance || {};
    const startDefault = ins.endDate || toIsoDate(new Date());
    document.getElementById('newInsProvider').value = ins.provider || '';
    document.getElementById('newInsPolicyNumber').value = '';
    document.getElementById('newInsStartDate').value = startDefault;
    document.getElementById('newInsEndDate').value = addOneYearIso(startDefault);
    document.getElementById('newInsAgreedValue').value = ins.agreedValue ?? '';
    document.getElementById('newInsNotes').value = '';
    updatePolicyArchivePreview();
  }

  function openNewPolicyModal(preselectCarId = '') {
    if (state.cars.length === 0) {
      showToast('Add a classic car first before creating an insurance policy.');
      return;
    }
    document.getElementById('policyForm').reset();
    populateCarFormSelect('policyCarId', preselectCarId || activeCarId || state.cars[0].id);
    prefillPolicyDefaultsForCar(document.getElementById('policyCarId').value);
    openModal('policyModal');
  }

  function handlePolicySubmit(e) {
    e.preventDefault();
    const carId = document.getElementById('policyCarId').value;
    const car = state.cars.find((c) => c.id === carId);
    if (!car) return;

    if (!Array.isArray(car.insuranceHistory)) car.insuranceHistory = [];

    // Archive existing policy if it has any data
    if (hasPolicyData(car.insurance)) {
      car.insuranceHistory.unshift({
        id: uid('pol'),
        provider: car.insurance.provider || '',
        policyNumber: car.insurance.policyNumber || '',
        startDate: car.insurance.startDate || '',
        endDate: car.insurance.endDate || '',
        agreedValue: car.insurance.agreedValue ?? '',
        notes: car.insurance.notes || '',
        archivedAt: new Date().toISOString(),
      });
    }

    car.insurance = {
      provider: document.getElementById('newInsProvider').value.trim(),
      policyNumber: document.getElementById('newInsPolicyNumber').value.trim(),
      startDate: document.getElementById('newInsStartDate').value,
      endDate: document.getElementById('newInsEndDate').value,
      agreedValue: document.getElementById('newInsAgreedValue').value
        ? Number(document.getElementById('newInsAgreedValue').value)
        : '',
      notes: document.getElementById('newInsNotes').value.trim(),
    };

    saveState();
    closeModal('policyModal');
    renderAll();
    showToast(`New policy saved for ${carDisplayName(car)} — previous policy archived`);
  }

  function requestDeleteArchivedPolicy(carId, policyId) {
    const car = state.cars.find((c) => c.id === carId);
    if (!car) return;
    const pol = (car.insuranceHistory || []).find((p) => p.id === policyId);
    if (!pol) return;

    openConfirm({
      title: 'Remove Archived Policy?',
      message: `Remove archived policy ${pol.policyNumber || pol.provider || ''} (${formatDate(pol.startDate)} – ${formatDate(pol.endDate)}) from ${carDisplayName(car)}?`,
      confirmText: 'Remove Policy',
      onConfirm: () => {
        car.insuranceHistory = (car.insuranceHistory || []).filter((p) => p.id !== policyId);
        saveState();
        renderAll();
        showToast('Archived policy removed');
      },
    });
  }

  // =========================================================================
  // Print Sheet Builder (Simple Table vs. Card Format)
  // =========================================================================

  function getAllCustomFieldsFlat() {
    const list = [];
    (state.schema.builtInExtraFields.vehicle || []).forEach((f) =>
      list.push({ ...f, sectionTitle: 'Vehicle Details' })
    );
    (state.schema.builtInExtraFields.insurance || []).forEach((f) =>
      list.push({ ...f, sectionTitle: 'Insurance Policy' })
    );
    (state.schema.customSections || []).forEach((sec) => {
      (sec.fields || []).forEach((f) => list.push({ ...f, sectionTitle: sec.title }));
    });
    return list;
  }

  function formatCustomPlain(field, rawVal) {
    if (field.type === 'checkbox') {
      return rawVal === true || rawVal === 'true' ? 'Yes' : 'No';
    }
    if (rawVal === null || rawVal === undefined || rawVal === '') return '';
    if (field.type === 'currency') return formatCurrency(rawVal);
    if (field.type === 'date') return formatDate(rawVal);
    if (field.type === 'number') return formatNumber(rawVal);
    return String(rawVal);
  }

  function getActivePrintCar() {
    if (currentView === 'car-detail' && activeCarId) {
      return state.cars.find((c) => c.id === activeCarId) || null;
    }
    return null;
  }

  function openPrintModal(defaultFormat = 'table') {
    const targetCar = getActivePrintCar();
    const titleEl = document.getElementById('printModalTitle');
    const subEl = document.querySelector('#printModal .modal-header .field-hint');
    if (targetCar) {
      titleEl.textContent = `Print ${carDisplayName(targetCar)}`;
      if (subEl) subEl.textContent = 'Printing details, maintenance, and shows for this vehicle only.';
    } else {
      titleEl.textContent = 'Print Collection';
      if (subEl) subEl.textContent = "Choose how you would like Kevin's Cars formatted on paper or PDF.";
    }

    const radio = document.querySelector(`input[name="printFormat"][value="${defaultFormat}"]`);
    if (radio) radio.checked = true;
    openModal('printModal');
  }

  function buildPrintSheet(format, includeMaint, includeShows, targetCar = null) {
    const cars = targetCar
      ? [targetCar]
      : state.cars
          .slice()
          .sort((a, b) => (a.year || 0) - (b.year || 0) || a.make.localeCompare(b.make));
    const scopedMaint = targetCar
      ? state.maintenance.filter((m) => m.carId === targetCar.id)
      : state.maintenance;
    const scopedShows = targetCar
      ? state.shows.filter((s) => s.carId === targetCar.id)
      : state.shows;
    const customFields = getAllCustomFieldsFlat();
    const todayLabel = new Date().toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    let carsHtml = '';
    if (format === 'cards') {
      const sectionHeading = targetCar
        ? `Vehicle Binder — ${escapeHtml(carDisplayName(targetCar))}`
        : `Classic Car Collection (${cars.length})`;
      carsHtml = `
        <h2 class="print-section-title">${sectionHeading}</h2>
        <div class="print-cards-grid${targetCar ? ' is-single' : ''}">
          ${cars
            .map((car) => {
              const ins = car.insurance || {};
              const carMaint = state.maintenance.filter((m) => m.carId === car.id);
              const carShows = state.shows.filter((s) => s.carId === car.id);
              const customRows = customFields
                .map((f) => {
                  const val = formatCustomPlain(f, car.customValues?.[f.id]);
                  if (!val) return '';
                  return `<div class="print-kv-row"><span class="print-kv-key">${escapeHtml(f.label)}</span><span class="print-kv-val">${escapeHtml(val)}</span></div>`;
                })
                .join('');

              return `
                <div class="print-card">
                  <div class="print-card-head">
                    <div>
                      <div class="print-card-title">${escapeHtml(carDisplayName(car))}</div>
                      <div style="font-size: 8.5pt; color: #555;">${escapeHtml(car.color || '')}${car.engine ? ` · ${escapeHtml(car.engine)}` : ''}</div>
                    </div>
                    <span class="print-card-plate">${escapeHtml(car.plate || 'NO PLATE')}</span>
                  </div>
                  ${car.photo ? `<img class="print-card-photo" src="${escapeHtml(car.photo)}" alt="${escapeHtml(carDisplayName(car))}">` : ''}
                  <div class="print-kv">
                    <div class="print-kv-row"><span class="print-kv-key">VIN</span><span class="print-kv-val mono">${escapeHtml(car.vin || '—')}</span></div>
                    <div class="print-kv-row"><span class="print-kv-key">Plate / Reg</span><span class="print-kv-val">${escapeHtml(car.plateState || '—')}</span></div>
                    <div class="print-kv-row"><span class="print-kv-key">Mileage</span><span class="print-kv-val mono">${car.mileage ? formatNumber(car.mileage) : '—'}</span></div>
                    <div class="print-kv-row"><span class="print-kv-key">Insurance</span><span class="print-kv-val">${escapeHtml(ins.provider || '—')}</span></div>
                    <div class="print-kv-row"><span class="print-kv-key">Policy #</span><span class="print-kv-val mono">${escapeHtml(ins.policyNumber || '—')}</span></div>
                    <div class="print-kv-row"><span class="print-kv-key">Policy Dates</span><span class="print-kv-val">${formatDate(ins.startDate)} – ${formatDate(ins.endDate)}</span></div>
                    <div class="print-kv-row"><span class="print-kv-key">Agreed Value</span><span class="print-kv-val mono">${formatCurrency(ins.agreedValue)}</span></div>
                    ${customRows}
                  </div>
                  ${car.notes ? `<div class="print-subblock"><div class="print-subblock-title">Notes</div>${escapeHtml(car.notes)}</div>` : ''}
                  <div class="print-subblock" style="display:flex; justify-content:space-between; color:#555;">
                    <span>Maintenance records: <strong>${carMaint.length}</strong></span>
                    <span>Car shows: <strong>${carShows.length}</strong></span>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    } else {
      const extraHeaders = customFields.map((f) => `<th>${escapeHtml(f.label)}</th>`).join('');
      const tableHeading = targetCar
        ? `Vehicle &amp; Insurance — ${escapeHtml(carDisplayName(targetCar))}`
        : `Classic Car Collection &amp; Insurance (${cars.length})`;
      carsHtml = `
        <h2 class="print-section-title">${tableHeading}</h2>
        <table class="print-table">
          <thead>
            <tr>
              <th>Vehicle</th>
              <th>Plate</th>
              <th>VIN</th>
              <th>Insurance Provider &amp; Policy #</th>
              <th>Policy Dates</th>
              <th class="num">Agreed Value</th>
              ${extraHeaders}
            </tr>
          </thead>
          <tbody>
            ${cars
              .map((car) => {
                const ins = car.insurance || {};
                const extraCells = customFields
                  .map((f) => `<td>${escapeHtml(formatCustomPlain(f, car.customValues?.[f.id]) || '—')}</td>`)
                  .join('');
                return `
                  <tr>
                    <td><strong>${escapeHtml(carDisplayName(car))}</strong><br><span style="color:#555; font-size:8.5pt;">${escapeHtml(car.color || '')}</span></td>
                    <td class="mono">${escapeHtml(car.plate || '—')}</td>
                    <td class="mono">${escapeHtml(car.vin || '—')}</td>
                    <td>${escapeHtml(ins.provider || '—')}<br><span class="mono" style="font-size:8.5pt;">${escapeHtml(ins.policyNumber || '')}</span></td>
                    <td>${formatDate(ins.startDate)} –<br><strong>${formatDate(ins.endDate)}</strong></td>
                    <td class="num">${formatCurrency(ins.agreedValue)}</td>
                    ${extraCells}
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      `;
    }

    let maintHtml = '';
    if (includeMaint && scopedMaint.length > 0) {
      const maintRows = scopedMaint
        .slice()
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      maintHtml = `
        <h2 class="print-section-title">Parts &amp; Maintenance Log (${maintRows.length})</h2>
        <table class="print-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Vehicle</th>
              <th>Work / Part</th>
              <th>Part #</th>
              <th>Vendor / Shop</th>
              <th>Status</th>
              <th class="num">Cost</th>
            </tr>
          </thead>
          <tbody>
            ${maintRows
              .map((m) => {
                const car = state.cars.find((c) => c.id === m.carId);
                return `
                  <tr>
                    <td>${formatDate(m.date)}</td>
                    <td>${escapeHtml(carDisplayName(car))}</td>
                    <td><strong>${escapeHtml(m.title)}</strong>${m.notes ? `<br><span style="color:#555; font-size:8.5pt;">${escapeHtml(m.notes)}</span>` : ''}</td>
                    <td class="mono">${escapeHtml(m.partNumber || '—')}</td>
                    <td>${escapeHtml(m.vendor || '—')}</td>
                    <td>${escapeHtml(m.status || 'completed')}</td>
                    <td class="num">${formatCurrency(m.cost)}</td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      `;
    }

    let showsHtml = '';
    if (includeShows && scopedShows.length > 0) {
      const showRows = scopedShows
        .slice()
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      showsHtml = `
        <h2 class="print-section-title">Car Show Attendance (${showRows.length})</h2>
        <table class="print-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Show / Event</th>
              <th>Vehicle</th>
              <th>Location</th>
              <th>Award</th>
              <th class="num">Entry Fee</th>
            </tr>
          </thead>
          <tbody>
            ${showRows
              .map((s) => {
                const car = state.cars.find((c) => c.id === s.carId);
                return `
                  <tr>
                    <td>${formatDate(s.date)}</td>
                    <td><strong>${escapeHtml(s.name)}</strong>${s.notes ? `<br><span style="color:#555; font-size:8.5pt;">${escapeHtml(s.notes)}</span>` : ''}</td>
                    <td>${escapeHtml(carDisplayName(car))}</td>
                    <td>${escapeHtml(s.location || '—')}</td>
                    <td>${escapeHtml(s.award || '—')}</td>
                    <td class="num">${formatCurrency(s.fee)}</td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      `;
    }

    const sheet = document.getElementById('printSheet');
    const headerTitle = targetCar ? `Kevin's Cars — ${escapeHtml(carDisplayName(targetCar))}` : "Kevin's Cars";
    sheet.innerHTML = `
      <div class="print-header">
        <h1>${headerTitle}</h1>
        <span class="print-header-meta">Printed ${escapeHtml(todayLabel)} · ${format === 'cards' ? 'Card Format' : 'Simple Table'}</span>
      </div>
      ${carsHtml}
      ${maintHtml}
      ${showsHtml}
    `;
  }

  function handlePrintSubmit(e) {
    e.preventDefault();
    const format = document.querySelector('input[name="printFormat"]:checked')?.value || 'table';
    const includeMaint = document.getElementById('printIncludeMaint').checked;
    const includeShows = document.getElementById('printIncludeShows').checked;
    buildPrintSheet(format, includeMaint, includeShows, getActivePrintCar());
    closeModal('printModal');
    setTimeout(() => window.print(), 60);
  }

  // =========================================================================
  // Native Multi-Sheet Excel (.xlsx) Export (Zero External Dependencies)
  // =========================================================================

  function xmlEscape(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function colIndexToLetter(idx) {
    let n = idx + 1;
    let out = '';
    while (n > 0) {
      const rem = (n - 1) % 26;
      out = String.fromCharCode(65 + rem) + out;
      n = Math.floor((n - 1) / 26);
    }
    return out;
  }

  function buildWorksheetXml(rows) {
    const colWidths = [];
    rows.forEach((row) => {
      row.forEach((cell, cIdx) => {
        const len = String(cell ?? '').length;
        colWidths[cIdx] = Math.min(48, Math.max(colWidths[cIdx] || 10, len + 3));
      });
    });

    const colsXml = colWidths.length
      ? `<cols>${colWidths
          .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
          .join('')}</cols>`
      : '';

    const rowsXml = rows
      .map((row, rIdx) => {
        const rNum = rIdx + 1;
        const isHeader = rIdx === 0;
        const cellsXml = row
          .map((cell, cIdx) => {
            const ref = `${colIndexToLetter(cIdx)}${rNum}`;
            const styleAttr = isHeader ? ' s="1"' : '';
            if (typeof cell === 'number' && Number.isFinite(cell)) {
              return `<c r="${ref}"${styleAttr}><v>${cell}</v></c>`;
            }
            const text = String(cell ?? '');
            if (!text) return `<c r="${ref}"${styleAttr}/>`;
            return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t xml:space="preserve">${xmlEscape(text)}</t></is></c>`;
          })
          .join('');
        return `<row r="${rNum}">${cellsXml}</row>`;
      })
      .join('');

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
${colsXml}
<sheetData>${rowsXml}</sheetData>
</worksheet>`;
  }

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc ^= bytes[i];
      for (let j = 0; j < 8; j++) {
        crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
      }
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function buildZipStore(files) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    files.forEach(({ name, content }) => {
      const nameBytes = encoder.encode(name);
      const dataBytes = encoder.encode(content);
      const crc = crc32(dataBytes);

      const localHeader = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(localHeader.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, dataBytes.length, true);
      lv.setUint32(22, dataBytes.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      localHeader.set(nameBytes, 30);

      localParts.push(localHeader, dataBytes);

      const centralHeader = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(centralHeader.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, dataBytes.length, true);
      cv.setUint32(24, dataBytes.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      centralHeader.set(nameBytes, 46);

      centralParts.push(centralHeader);
      offset += localHeader.length + dataBytes.length;
    });

    const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, eocd], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
  }

  function exportToExcel() {
    const customFields = getAllCustomFieldsFlat();
    const carsSorted = state.cars
      .slice()
      .sort((a, b) => (a.year || 0) - (b.year || 0) || a.make.localeCompare(b.make));

    const carsRows = [
      [
        'Year',
        'Make',
        'Model',
        'License Plate',
        'Plate State / Reg',
        'VIN',
        'Exterior Color',
        'Engine / Transmission',
        'Mileage',
        'Insurance Provider',
        'Policy Number',
        'Policy Start Date',
        'Policy Renewal Date',
        'Agreed Value ($)',
        'Notes',
        ...customFields.map((f) => `${f.label} (${f.sectionTitle})`),
      ],
      ...carsSorted.map((c) => [
        Number(c.year) || '',
        c.make || '',
        c.model || '',
        c.plate || '',
        c.plateState || '',
        c.vin || '',
        c.color || '',
        c.engine || '',
        c.mileage !== '' && c.mileage !== undefined ? Number(c.mileage) : '',
        c.insurance?.provider || '',
        c.insurance?.policyNumber || '',
        c.insurance?.startDate || '',
        c.insurance?.endDate || '',
        c.insurance?.agreedValue !== '' && c.insurance?.agreedValue !== undefined
          ? Number(c.insurance.agreedValue)
          : '',
        c.notes || '',
        ...customFields.map((f) => {
          const val = c.customValues?.[f.id];
          if ((f.type === 'number' || f.type === 'currency') && val !== '' && val !== undefined && val !== null) {
            return Number(val);
          }
          return formatCustomPlain(f, val);
        }),
      ]),
    ];

    const maintRows = [
      ['Date', 'Vehicle', 'Category', 'Status', 'Work Performed / Part Name', 'Part Number', 'Vendor / Shop', 'Mileage', 'Cost ($)', 'Notes'],
      ...state.maintenance
        .slice()
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
        .map((m) => {
          const car = state.cars.find((c) => c.id === m.carId);
          return [
            m.date || '',
            carDisplayName(car),
            m.category || '',
            m.status || '',
            m.title || '',
            m.partNumber || '',
            m.vendor || '',
            m.mileage !== '' && m.mileage !== undefined ? Number(m.mileage) : '',
            Number(m.cost) || 0,
            m.notes || '',
          ];
        }),
    ];

    const showRows = [
      ['Date', 'Show / Event Name', 'Vehicle', 'Location', 'Award / Recognition', 'Entry Fee ($)', 'Notes'],
      ...state.shows
        .slice()
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
        .map((s) => {
          const car = state.cars.find((c) => c.id === s.carId);
          return [
            s.date || '',
            s.name || '',
            carDisplayName(car),
            s.location || '',
            s.award || '',
            Number(s.fee) || 0,
            s.notes || '',
          ];
        }),
    ];

    const historyRows = [
      ['Vehicle', 'License Plate', 'Provider', 'Policy Number', 'Start Date', 'Expiration Date', 'Agreed Value ($)', 'Notes'],
    ];
    carsSorted.forEach((c) => {
      (c.insuranceHistory || []).forEach((p) => {
        historyRows.push([
          carDisplayName(c),
          c.plate || '',
          p.provider || '',
          p.policyNumber || '',
          p.startDate || '',
          p.endDate || '',
          p.agreedValue !== '' && p.agreedValue !== undefined ? Number(p.agreedValue) : '',
          p.notes || '',
        ]);
      });
    });

    const files = [
      {
        name: '[Content_Types].xml',
        content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet3.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet4.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`,
      },
      {
        name: '_rels/.rels',
        content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`,
      },
      {
        name: 'xl/workbook.xml',
        content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Cars &amp; Insurance" sheetId="1" r:id="rId1"/>
    <sheet name="Parts &amp; Maintenance" sheetId="2" r:id="rId2"/>
    <sheet name="Car Shows" sheetId="3" r:id="rId3"/>
    <sheet name="Insurance History" sheetId="4" r:id="rId4"/>
  </sheets>
</workbook>`,
      },
      {
        name: 'xl/_rels/workbook.xml.rels',
        content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet3.xml"/>
  <Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet4.xml"/>
  <Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`,
      },
      {
        name: 'xl/styles.xml',
        content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF282C2E"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="2">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
  </cellXfs>
</styleSheet>`,
      },
      { name: 'xl/worksheets/sheet1.xml', content: buildWorksheetXml(carsRows) },
      { name: 'xl/worksheets/sheet2.xml', content: buildWorksheetXml(maintRows) },
      { name: 'xl/worksheets/sheet3.xml', content: buildWorksheetXml(showRows) },
      { name: 'xl/worksheets/sheet4.xml', content: buildWorksheetXml(historyRows) },
    ];

    const blob = buildZipStore(files);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kevins-cars-${toIsoDate(new Date())}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Excel workbook (.xlsx) downloaded');
  }

  // =========================================================================
  // Backup Export & Import
  // =========================================================================

  function exportBackup() {
    const payload = {
      app: "Kevin's Cars",
      version: 2,
      exportedAt: new Date().toISOString(),
      schema: state.schema,
      cars: state.cars,
      maintenance: state.maintenance,
      shows: state.shows,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kevins-cars-backup-${toIsoDate(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Backup file downloaded');
  }

  function handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.cars)) {
          showToast('Invalid backup file format.');
          return;
        }
        openConfirm({
          title: 'Restore Garage Backup?',
          message: `This backup contains ${parsed.cars.length} vehicles, ${(parsed.maintenance || []).length} maintenance records, and ${(parsed.shows || []).length} car shows. Restoring will replace your current garage data.`,
          confirmText: 'Restore Backup',
          onConfirm: () => {
            state = {
              isSample: false,
              bannerDismissed: true,
              schema: normalizeSchema(parsed.schema),
              cars: parsed.cars.map(normalizeCar),
              maintenance: Array.isArray(parsed.maintenance) ? parsed.maintenance : [],
              shows: Array.isArray(parsed.shows) ? parsed.shows : [],
            };
            saveState();
            activeCarId = null;
            setView('garage');
            showToast('Garage backup restored');
          },
        });
      } catch {
        showToast('Could not read backup JSON file.');
      }
    };
    reader.readAsText(file);
  }

  // =========================================================================
  // Event Binding
  // =========================================================================

  function bindEvents() {
    // Primary nav
    document.getElementById('brandHomeBtn').addEventListener('click', () => setView('garage'));
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => setView(btn.dataset.view));
    });

    // Topbar actions
    document.getElementById('customizeBtn').addEventListener('click', () => openCustomizeModal());
    document.getElementById('settingsBtn').addEventListener('click', openSettingsModal);
    document.getElementById('detailCustomizeBtn').addEventListener('click', () => openCustomizeModal());
    document.getElementById('addCarTopBtn').addEventListener('click', () => openCarModal(null));
    document.getElementById('addCarHeroBtn').addEventListener('click', () => openCarModal(null));
    document.getElementById('emptyAddCarBtn').addEventListener('click', () => openCarModal(null));
    document.getElementById('themeToggleBtn').addEventListener('click', toggleTheme);
    document.getElementById('exportExcelBtn').addEventListener('click', exportToExcel);
    document.getElementById('exportBtn').addEventListener('click', exportBackup);
    document.getElementById('printBtn').addEventListener('click', () => openPrintModal('table'));
    document.getElementById('printInsuranceBtn').addEventListener('click', () => openPrintModal('table'));
    document.getElementById('addGlobalPolicyBtn').addEventListener('click', () => openNewPolicyModal(''));
    document.getElementById('printForm').addEventListener('submit', handlePrintSubmit);
    document.getElementById('policyForm').addEventListener('submit', handlePolicySubmit);
    document.getElementById('policyCarId').addEventListener('change', (e) => prefillPolicyDefaultsForCar(e.target.value));

    const importInput = document.getElementById('importFileInput');
    document.getElementById('importBtn').addEventListener('click', () => importInput.click());
    importInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      handleImportFile(file);
      importInput.value = '';
    });

    // Sample banner
    document.getElementById('dismissSampleBtn').addEventListener('click', () => {
      state.bannerDismissed = true;
      saveState();
      updateSampleBanner();
    });
    document.getElementById('clearSampleBtn').addEventListener('click', () => {
      openConfirm({
        title: 'Start With an Empty Garage?',
        message: 'This will remove the sample classic cars and records so you can enter your own collection from scratch.',
        confirmText: 'Clear Sample Data',
        onConfirm: () => {
          state = { isSample: false, bannerDismissed: true, schema: state.schema, cars: [], maintenance: [], shows: [] };
          saveState();
          setView('garage');
          showToast('Garage cleared — ready for your cars');
        },
      });
    });
    document.getElementById('loadSampleBtn').addEventListener('click', () => {
      const sample = createSampleData();
      sample.schema = state.schema;
      sample.cars = sample.cars.map(normalizeCar);
      state = sample;
      saveState();
      renderAll();
      showToast('Sample collection loaded');
    });

    // Search & Filters
    document.getElementById('garageSearch').addEventListener('input', renderGarageView);
    document.getElementById('carMaintFilter').addEventListener('change', renderCarDetailView);
    document.getElementById('allMaintCarFilter').addEventListener('change', renderAllMaintView);
    document.getElementById('allMaintStatusFilter').addEventListener('change', renderAllMaintView);
    document.getElementById('allShowsCarFilter').addEventListener('change', renderAllShowsView);

    // Car Detail buttons
    document.getElementById('backToGarageBtn').addEventListener('click', () => setView('garage'));
    document.getElementById('editCarDetailBtn').addEventListener('click', () => {
      const car = state.cars.find((c) => c.id === activeCarId);
      if (car) openCarModal(car);
    });
    document.getElementById('deleteCarDetailBtn').addEventListener('click', () => {
      if (activeCarId) requestDeleteCar(activeCarId);
    });
    document.getElementById('addCarPhotoBtn').addEventListener('click', openPhotoModal);
    document.getElementById('addCarMaintBtn').addEventListener('click', () => openMaintModal(null, activeCarId));
    document.getElementById('addCarShowBtn').addEventListener('click', () => openShowModal(null, activeCarId));
    document.getElementById('addGlobalMaintBtn').addEventListener('click', () => {
      const selected = document.getElementById('allMaintCarFilter').value;
      openMaintModal(null, selected !== 'all' ? selected : '');
    });
    document.getElementById('addGlobalShowBtn').addEventListener('click', () => {
      const selected = document.getElementById('allShowsCarFilter').value;
      openShowModal(null, selected !== 'all' ? selected : '');
    });

    // Sub-tabs in Car Binder
    document.querySelectorAll('.sub-tab').forEach((btn) => {
      btn.addEventListener('click', () => setSubTab(btn.dataset.subtab));
    });

    // Forms
    document.getElementById('carForm').addEventListener('submit', handleCarSubmit);
    document.getElementById('maintForm').addEventListener('submit', handleMaintSubmit);
    document.getElementById('showForm').addEventListener('submit', handleShowSubmit);
    document.getElementById('photoForm').addEventListener('submit', handlePhotoSubmit);
    document.getElementById('galleryPhotoFiles').addEventListener('change', handleGalleryFilesChange);
    document.getElementById('addSectionForm').addEventListener('submit', handleAddSection);
    document.getElementById('addFieldForm').addEventListener('submit', handleAddField);

    // Lightbox controls
    document.getElementById('lightboxPrevBtn').addEventListener('click', () => navigateLightbox(-1));
    document.getElementById('lightboxNextBtn').addEventListener('click', () => navigateLightbox(1));
    document.getElementById('lightboxSetCoverBtn').addEventListener('click', () => {
      if (lightboxPhotoId) setCarCoverPhoto(lightboxPhotoId);
    });
    document.getElementById('lightboxDeleteBtn').addEventListener('click', () => {
      if (lightboxPhotoId) requestDeletePhoto(lightboxPhotoId);
    });
    document.addEventListener('keydown', (e) => {
      if (!document.getElementById('lightboxModal').open) return;
      if (e.key === 'ArrowLeft') navigateLightbox(-1);
      if (e.key === 'ArrowRight') navigateLightbox(1);
    });

    // Settings & Color Scheme Picker events
    document.getElementById('schemePresetsGrid').addEventListener('click', (e) => {
      const card = e.target.closest('[data-select-scheme]');
      if (!card) return;
      const preset = COLOR_SCHEMES.find((s) => s.id === card.dataset.selectScheme);
      if (!preset) return;
      applyColorScheme(preset, true);
      renderSettingsModal();
      showToast(`Color scheme set to ${preset.name}`);
    });

    const handleCustomColorInput = () => {
      const banner = document.getElementById('customBannerColor').value;
      const dark = document.getElementById('customDarkColor').value;
      applyColorScheme({ id: 'custom', banner, dark }, true);
      renderSettingsModal();
    };
    document.getElementById('customBannerColor').addEventListener('input', handleCustomColorInput);
    document.getElementById('customDarkColor').addEventListener('input', handleCustomColorInput);

    document.getElementById('resetSchemeBtn').addEventListener('click', () => {
      applyColorScheme(COLOR_SCHEMES[0], true);
      renderSettingsModal();
      showToast("Reset to '55 Coral & Shadow Grey");
    });

    document.querySelectorAll('.mode-choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyTheme(btn.dataset.setTheme);
        renderSettingsModal();
      });
    });

    document.getElementById('fontChoiceSelect').addEventListener('change', (e) => {
      applyTextSettings({ ...currentTextSettings, font: e.target.value }, true);
      renderSettingsModal();
    });

    document.getElementById('fontSizeGroup').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-font-size]');
      if (!btn) return;
      applyTextSettings({ ...currentTextSettings, size: btn.dataset.fontSize }, true);
      renderSettingsModal();
    });

    document.getElementById('resetTextBtn').addEventListener('click', () => {
      applyTextSettings({ font: 'midcentury', size: 'default' }, true);
      renderSettingsModal();
      showToast('Text settings reset to default');
    });

    // Customizer modal delegated delete buttons
    document.getElementById('customizerSchemaList').addEventListener('click', (e) => {
      const delFieldBtn = e.target.closest('[data-delete-custom-field]');
      if (delFieldBtn) {
        requestDeleteCustomField(delFieldBtn.dataset.deleteCustomField, delFieldBtn.dataset.fieldSec);
        return;
      }
      const delSecBtn = e.target.closest('[data-delete-custom-section]');
      if (delSecBtn) {
        requestDeleteCustomSection(delSecBtn.dataset.deleteCustomSection);
      }
    });

    // Photo Upload
    const photoInput = document.getElementById('carPhotoInput');
    photoInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        pendingPhotoDataUrl = await resizeImageToDataUrl(file);
        updatePhotoPreview();
      } catch {
        showToast('Could not process that image file.');
      }
    });
    document.getElementById('removePhotoBtn').addEventListener('click', () => {
      pendingPhotoDataUrl = '';
      photoInput.value = '';
      updatePhotoPreview();
    });

    // Modal close buttons & backdrop-click fallback
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('dialog.modal-dialog').forEach((dlg) => {
      dlg.addEventListener('click', (e) => {
        if (e.target === dlg) dlg.close();
      });
    });

    // Confirm modal proceed
    document.getElementById('confirmProceedBtn').addEventListener('click', () => {
      const cb = confirmCallback;
      confirmCallback = null;
      closeModal('confirmModal');
      if (typeof cb === 'function') cb();
    });

    // Delegated clicks inside main content
    document.getElementById('mainContent').addEventListener('click', (e) => {
      const copyBtn = e.target.closest('[data-copy]');
      if (copyBtn) {
        e.stopPropagation();
        copyToClipboard(copyBtn.dataset.copy, copyBtn.dataset.copyLabel || 'Text');
        return;
      }

      const newPolicyBtn = e.target.closest('[data-new-policy]');
      if (newPolicyBtn) {
        e.stopPropagation();
        openNewPolicyModal(newPolicyBtn.dataset.newPolicy);
        return;
      }

      const delArchivedPolicyBtn = e.target.closest('[data-delete-archived-policy]');
      if (delArchivedPolicyBtn) {
        e.stopPropagation();
        requestDeleteArchivedPolicy(delArchivedPolicyBtn.dataset.policyCar, delArchivedPolicyBtn.dataset.deleteArchivedPolicy);
        return;
      }

      const editCarBtn = e.target.closest('[data-edit-car]');
      if (editCarBtn) {
        e.stopPropagation();
        const car = state.cars.find((c) => c.id === editCarBtn.dataset.editCar);
        if (car) openCarModal(car);
        return;
      }

      const editMaintBtn = e.target.closest('[data-edit-maint]');
      if (editMaintBtn) {
        e.stopPropagation();
        const rec = state.maintenance.find((m) => m.id === editMaintBtn.dataset.editMaint);
        if (rec) openMaintModal(rec);
        return;
      }

      const delMaintBtn = e.target.closest('[data-delete-maint]');
      if (delMaintBtn) {
        e.stopPropagation();
        requestDeleteMaint(delMaintBtn.dataset.deleteMaint);
        return;
      }

      const editShowBtn = e.target.closest('[data-edit-show]');
      if (editShowBtn) {
        e.stopPropagation();
        const rec = state.shows.find((s) => s.id === editShowBtn.dataset.editShow);
        if (rec) openShowModal(rec);
        return;
      }

      const delShowBtn = e.target.closest('[data-delete-show]');
      if (delShowBtn) {
        e.stopPropagation();
        requestDeleteShow(delShowBtn.dataset.deleteShow);
        return;
      }

      const quickPhotoBtn = e.target.closest('[data-quick-add-photo]');
      if (quickPhotoBtn) {
        openPhotoModal();
        return;
      }

      const openLightboxBtn = e.target.closest('[data-open-lightbox]');
      if (openLightboxBtn) {
        openLightbox(openLightboxBtn.dataset.openLightbox);
        return;
      }

      const setCoverBtn = e.target.closest('[data-set-cover]');
      if (setCoverBtn) {
        setCarCoverPhoto(setCoverBtn.dataset.setCover);
        return;
      }

      const delPhotoBtn = e.target.closest('[data-delete-photo]');
      if (delPhotoBtn) {
        requestDeletePhoto(delPhotoBtn.dataset.deletePhoto);
        return;
      }

      const customSecBtn = e.target.closest('[data-open-customizer-sec]');
      if (customSecBtn) {
        openCustomizeModal(customSecBtn.dataset.openCustomizerSec);
        return;
      }

      const quickMaintBtn = e.target.closest('[data-quick-add-maint]');
      if (quickMaintBtn) {
        openMaintModal(null, quickMaintBtn.dataset.quickAddMaint);
        return;
      }

      const quickShowBtn = e.target.closest('[data-quick-add-show]');
      if (quickShowBtn) {
        openShowModal(null, quickShowBtn.dataset.quickAddShow);
        return;
      }

      const openCarTarget = e.target.closest('[data-open-car]');
      if (openCarTarget) {
        activeSubTab = 'overview';
        setView('car-detail', openCarTarget.dataset.openCar);
      }
    });

    // Keyboard activation for car cards
    document.getElementById('carsGrid').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const card = e.target.closest('[data-open-car]');
        if (card) {
          e.preventDefault();
          activeSubTab = 'overview';
          setView('car-detail', card.dataset.openCar);
        }
      }
    });
  }

  // =========================================================================
  // Init
  // =========================================================================

  initTheme();
  bindEvents();
  renderAll();
})();
