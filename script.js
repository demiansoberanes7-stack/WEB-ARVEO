window.addEventListener('load', () => window.scrollTo(0, 0));

// 1. Menú hamburguesa y redes dinámicas
const menu = document.querySelector('.nav');
const menuBtn = document.querySelector('.menu-toggle');
if (menu && menuBtn) {
  menuBtn.addEventListener('click', (event) => {
    const open = menu.classList.toggle('open');
    event.currentTarget.setAttribute('aria-expanded', String(open));
  });
  menu.addEventListener('click', (e) => {
    if (e.target.closest('a')) menu.classList.remove('open');
  });
}

const navSocialLinks = document.getElementById('nav-social-links');
if (navSocialLinks) {
  const renderNavRedes = (list) => {
    const active = (Array.isArray(list) ? list : []).filter(r => r && r.nombre && r.url && r.url.trim() !== '');
    if (!active.length) return;
    navSocialLinks.innerHTML = active
      .map(r => `<a href="${r.url.trim()}" target="_blank" rel="noreferrer">${r.nombre.trim()}</a>`)
      .join('');
  };

  fetch('/api/redes')
    .then(r => r.ok ? r.json() : null)
    .then(res => {
      if (res && Array.isArray(res.data)) {
        renderNavRedes(res.data);
        return;
      }
      throw new Error();
    })
    .catch(() => {
      try {
        const saved = localStorage.getItem('arveo_redes');
        if (saved) renderNavRedes(JSON.parse(saved));
      } catch {}
    });
}

// 2. Animación deslizante de la pastilla entre Propiedades y Servicios
(function initPillToggle() {
  const toggle = document.querySelector('.watsi-toggle');
  const indicator = toggle?.querySelector('.watsi-pill-indicator');
  const tabs = [...document.querySelectorAll('.watsi-tab')];
  if (!toggle || !indicator || !tabs.length) return;

  const positionIndicator = (targetTab, animate = true) => {
    if (!targetTab) return;
    if (!animate) indicator.style.transition = 'none';
    indicator.style.width = `${targetTab.offsetWidth}px`;
    indicator.style.transform = `translate3d(${targetTab.offsetLeft}px, 0, 0)`;
    if (!animate) {
      void indicator.offsetWidth;
      indicator.style.transition = '';
    }
  };

  const activeTab = tabs.find(t => t.classList.contains('active')) || tabs[0];
  positionIndicator(activeTab, false);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => positionIndicator(tabs.find(t => t.classList.contains('active')) || activeTab, false));
  }
  window.addEventListener('resize', () => positionIndicator(tabs.find(t => t.classList.contains('active')) || activeTab, false));

  tabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      if (tab.classList.contains('active')) return;
      const href = tab.getAttribute('href');
      if (!href) return;
      e.preventDefault();
      tabs.forEach(t => t.classList.toggle('active', t === tab));
      positionIndicator(tab, true);
      setTimeout(() => {
        window.location.href = href;
      }, 300);
    });
  });
})();

// 3. Texto cambiante en Hero ("Construimos [empresas / marcas / ...]")
(function initHeroTitleSwitch() {
  const titleEl = document.getElementById('hero-title');
  const wrapper = document.querySelector('.title-wrapper');
  if (!titleEl || !wrapper) return;

  const customTitles = titleEl.dataset.titles
    ? titleEl.dataset.titles.split(',').map(s => s.trim()).filter(Boolean)
    : null;

  const titles = customTitles && customTitles.length ? customTitles : [
    'empresas',
    'marcas',
    'oportunidades',
    'sistemas',
    'futuro',
    'soluciones',
    'crecimiento',
    'innovación',
    'liderazgo',
    'resultados'
  ];
  let currentIndex = 0;

  function switchTitle() {
    titleEl.classList.add('switching');
    setTimeout(() => {
      currentIndex = (currentIndex + 1) % titles.length;
      titleEl.innerText = titles[currentIndex];
      titleEl.classList.remove('switching');
      titleEl.classList.add('entering');
      void titleEl.offsetHeight;
      titleEl.classList.remove('entering');
    }, 350);
  }

  setInterval(switchTitle, 2200);
})();

// 4. Scroll-driven text reveal en "¿QUÉ ES ARVEO?"
const revealText = document.querySelector('.about-text p');
if (revealText) {
  const text = revealText.innerText;
  revealText.innerHTML = '';
  const chars = text.split('').map(char => {
    const span = document.createElement('span');
    span.innerText = char;
    span.className = 'char';
    span.style.opacity = '0.28';
    revealText.appendChild(span);
    return span;
  });

  window.addEventListener('scroll', () => {
    const rect = revealText.getBoundingClientRect();
    const start = window.innerHeight * 0.85;
    const end = window.innerHeight * 0.25;
    const progress = Math.max(0, Math.min(1, (start - rect.top) / (start - end)));
    chars.forEach((char, index) => {
      char.style.opacity = progress > index / chars.length ? '1' : '0.28';
    });
  }, { passive: true });
}

// 5. Fondo animado Mesh Gradient en "Nuestro Ecosistema"
(function initEcoMesh() {
  const canvas = document.getElementById('eco-mesh-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const palette = [
    { r: 11, g: 12, b: 16 },
    { r: 19, g: 22, b: 28 },
    { r: 26, g: 30, b: 37 },
    { r: 191, g: 149, b: 63 },
    { r: 252, g: 246, b: 186 },
    { r: 170, g: 119, b: 28 }
  ];

  const orbs = [
    { xi: 0.15, yi: 0.3, r: 0.55, ci: 3 },
    { xi: 0.75, yi: 0.6, r: 0.5, ci: 4 },
    { xi: 0.5, yi: 0.85, r: 0.6, ci: 5 },
    { xi: 0.3, yi: 0.1, r: 0.45, ci: 0 },
    { xi: 0.85, yi: 0.2, r: 0.4, ci: 1 },
    { xi: 0.6, yi: 0.5, r: 0.5, ci: 2 }
  ].map(o => ({
    x: o.xi,
    y: o.yi,
    radius: o.r,
    colorIndex: o.ci,
    ox: Math.random() * 1000,
    oy: Math.random() * 1000
  }));

  let time = 0;

  function resize() {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
  }

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    if (!W || !H) {
      requestAnimationFrame(draw);
      return;
    }

    ctx.fillStyle = `rgb(${palette[0].r},${palette[0].g},${palette[0].b})`;
    ctx.fillRect(0, 0, W, H);
    time += 0.004;

    orbs.forEach(orb => {
      const px = (orb.x + Math.sin(time * 0.7 + orb.ox) * 0.18) * W;
      const py = (orb.y + Math.cos(time * 0.5 + orb.oy) * 0.15) * H;
      const rad = orb.radius * Math.max(W, H);
      const c = palette[orb.colorIndex];
      const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
      const isGold = orb.colorIndex >= 3;
      const alpha = isGold ? 0.42 : 0.25;
      grad.addColorStop(0, `rgba(${c.r},${c.g},${c.b},${alpha})`);
      grad.addColorStop(0.4, `rgba(${c.r},${c.g},${c.b},${alpha * 0.4})`);
      grad.addColorStop(1, `rgba(${c.r},${c.g},${c.b},0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    });

    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize);
  resize();
  draw();
})();

// 6. Inventario y Servicios desde API + Horizontal Scroll-Jacking
const arrowIcon = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>';
const invGrid = document.getElementById('watsi-inventory-grid');
const invStepper = document.getElementById('inventario-stepper');
const servicesGrid = document.getElementById('services-grid');
const srvStepper = document.getElementById('servicios-stepper');

const hscrollControllers = [];

function createHScrollController(section) {
  const wrap = section.querySelector('.hscroll-pin-wrap');
  const viewport = section.querySelector('.hscroll-viewport');
  const track = section.querySelector('.hscroll-track');
  const fill = section.querySelector('.stepper-fill');
  const stepperList = section.querySelector('.stepper-list');
  if (!wrap || !viewport || !track) return null;

  let maxTranslate = 0;
  let scrollDistance = 0;
  const mqDesktop = window.matchMedia('(min-width: 1024px)');
  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  const isJackingActive = () => mqDesktop.matches && !mqReduced.matches;

  const setActiveStep = (index) => {
    if (!stepperList) return;
    const btns = [...stepperList.querySelectorAll('.stepper-btn')];
    btns.forEach((b, i) => b.classList.toggle('active', i === index));
  };

  const measure = () => {
    if (!isJackingActive()) {
      wrap.style.height = 'auto';
      track.style.transform = '';
      if (fill) fill.style.transform = 'scaleY(0)';
      return;
    }
    const trackWidth = track.scrollWidth;
    const viewWidth = viewport.clientWidth;
    maxTranslate = Math.max(0, trackWidth - viewWidth);
    scrollDistance = Math.max(maxTranslate, window.innerHeight * 0.65);
    wrap.style.height = `${window.innerHeight + scrollDistance}px`;
    update();
  };

  const update = () => {
    if (!isJackingActive()) return;
    const rect = wrap.getBoundingClientRect();
    const progress = scrollDistance > 0
      ? Math.max(0, Math.min(1, -rect.top / scrollDistance))
      : 0;

    track.style.transform = `translate3d(${-progress * maxTranslate}px, 0, 0)`;
    if (fill) fill.style.transform = `scaleY(${progress})`;

    const cards = track.children.length;
    if (cards > 0) {
      const idx = Math.min(cards - 1, Math.round(progress * (cards - 1)));
      setActiveStep(idx);
    }
  };

  const bindStepperClicks = () => {
    if (!stepperList) return;
    stepperList.querySelectorAll('.stepper-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.step || 0);
        const cards = track.children.length;
        if (!isJackingActive()) {
          const targetCard = track.children[idx];
          targetCard?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
          setActiveStep(idx);
          return;
        }
        const wrapTop = window.scrollY + wrap.getBoundingClientRect().top;
        const ratio = cards > 1 ? idx / (cards - 1) : 0;
        window.scrollTo({
          top: wrapTop + ratio * scrollDistance,
          behavior: 'smooth'
        });
      });
    });
  };

  viewport.addEventListener('scroll', () => {
    if (isJackingActive()) return;
    const cards = [...track.children];
    if (!cards.length) return;
    const left = viewport.scrollLeft;
    let closest = 0;
    let minDiff = Infinity;
    cards.forEach((c, i) => {
      const diff = Math.abs(c.offsetLeft - left);
      if (diff < minDiff) {
        minDiff = diff;
        closest = i;
      }
    });
    setActiveStep(closest);
  }, { passive: true });

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', measure);
  mqDesktop.addEventListener('change', measure);
  mqReduced.addEventListener('change', measure);

  bindStepperClicks();
  measure();

  return { measure, bindStepperClicks };
}

document.querySelectorAll('[data-hscroll]').forEach((sec) => {
  const ctrl = createHScrollController(sec);
  if (ctrl) hscrollControllers.push(ctrl);
});

const refreshHScroll = () => {
  hscrollControllers.forEach(c => {
    c.bindStepperClicks();
    c.measure();
  });
};

if (invGrid) {
  fetch('/api/inventario')
    .then(r => r.ok ? r.json() : null)
    .then(res => {
      if (!res || !Array.isArray(res.data) || !res.data.length) return;
      invGrid.innerHTML = res.data.map((item, idx) => `
        <article class="watsi-dev-card hscroll-card">
          <a href="${item.url || 'propiedades.html'}">
            <div class="watsi-dev-media"><img src="${item.imagen || 'assets/romano.jpg'}" alt="${item.titulo || 'Desarrollo'}" loading="lazy"></div>
            <div class="watsi-dev-body">
              <span class="hscroll-card-num">${String(idx + 1).padStart(2, '0')}</span>
              <h3>${item.titulo || 'Desarrollo'}</h3>
              <p>${item.subtitulo || ''}</p>
              <span class="watsi-dev-link">Ver detalle ${arrowIcon}</span>
            </div>
          </a>
        </article>
      `).join('');
      if (invStepper) {
        invStepper.innerHTML = res.data.map((item, idx) => `
          <li><button type="button" class="stepper-btn ${idx === 0 ? 'active' : ''}" data-step="${idx}"><span>${String(idx + 1).padStart(2, '0')}</span><strong>${item.titulo || 'Desarrollo'}</strong></button></li>
        `).join('');
      }
      refreshHScroll();
    })
    .catch(() => {});
}

const serviceCatalogs = [
  {
    gridId: 'grid-creditos',
    stepperId: 'stepper-creditos',
    items: [
      {
        foto: 'assets/preventa.png',
        titulo: 'Orientación para precalificación de crédito',
        descripcion: 'Evaluación inicial para conocer tu viabilidad financiera y las mejores opciones disponibles.',
        costo: 'Asesoría personalizada',
        cta: 'Solicitar orientación'
      },
      {
        foto: 'assets/gallery-1.png',
        titulo: 'Asesoría para compra con crédito Infonavit, Bancario, Fovissste, Cofinavit y todos los financiamientos',
        descripcion: 'Acompañamiento experto en cualquier esquema de financiamiento público o privado.',
        costo: 'Todos los esquemas',
        cta: 'Cotizar asesoría'
      },
      {
        foto: 'assets/gallery-2.jpg',
        titulo: 'Revisión de capacidad de compra y presupuesto',
        descripcion: 'Análisis detallado de ingresos, enganche y mensualidades para definir tu rango ideal.',
        costo: 'Diagnóstico financiero',
        cta: 'Revisar capacidad'
      },
      {
        foto: 'assets/romano.jpg',
        titulo: 'Orientación para confirmación de puntos y monto de crédito',
        descripcion: 'Validación de puntaje, subcuenta y monto máximo autorizado antes de elegir propiedad.',
        costo: 'Validación directa',
        cta: 'Confirmar monto'
      },
      {
        foto: 'assets/ventura.jpg',
        titulo: 'Revisión de requisitos del comprador',
        descripcion: 'Checklist completo de documentación personal y laboral para evitar retrasos en tu trámite.',
        costo: 'Gestión preventiva',
        cta: 'Ver requisitos'
      },
      {
        foto: 'assets/calina.png',
        titulo: 'Seguimiento a cartas de autorización y condiciones financieras',
        descripcion: 'Monitoreo continuo ante la institución financiera hasta obtener tu carta de autorización.',
        costo: 'Seguimiento continuo',
        cta: 'Dar seguimiento'
      },
      {
        foto: 'assets/avenue.jpg',
        titulo: 'Coordinación con notaría para la firma con seguimiento hasta la formalización',
        descripcion: 'Enlace directo con notaría para revisión de escritura, firma y cierre definitivo.',
        costo: 'Hasta la escrituración',
        cta: 'Agendar asesoría'
      }
    ]
  },
  {
    gridId: 'grid-comercializacion',
    stepperId: 'stepper-comercializacion',
    items: [
      {
        foto: 'assets/gallery-1.png',
        titulo: 'Asesoría para compra-venta y renta de propiedades',
        descripcion: 'Acompañamiento comercial y estratégico en operaciones de adquisición, venta o arrendamiento.',
        costo: 'Operación integral',
        cta: 'Solicitar asesoría'
      },
      {
        foto: 'assets/romano.jpg',
        titulo: 'Comercialización de casas, departamentos, oficinas y terrenos',
        descripcion: 'Promoción especializada para propiedades residenciales, corporativas y tierra de inversión.',
        costo: 'Todo tipo de inmueble',
        cta: 'Promover inmueble'
      },
      {
        foto: 'assets/avenue.jpg',
        titulo: 'Análisis y estudio de mercado',
        descripcion: 'Comparativos de zona, absorción y precios para posicionar tu propiedad con datos reales.',
        costo: 'Valuación comercial',
        cta: 'Solicitar estudio'
      },
      {
        foto: 'assets/srv-content.png',
        titulo: 'Fotografía y video inmobiliario',
        descripcion: 'Producción visual profesional para destacar los espacios y atributos de cada propiedad.',
        costo: 'Producción profesional',
        cta: 'Agendar sesión'
      },
      {
        foto: 'assets/ventura.jpg',
        titulo: 'Recorridos virtuales y visitas presenciales',
        descripcion: 'Experiencias inmersivas en línea y agenda coordinada de visitas con prospectos calificados.',
        costo: 'Atención a clientes',
        cta: 'Programar recorrido'
      },
      {
        foto: 'assets/calina.png',
        titulo: 'Comercialización compartida de inventario',
        descripcion: 'Red de alianzas y colaboración comercial para acelerar el desplazamiento de propiedades.',
        costo: 'Red de aliados',
        cta: 'Formar alianza'
      }
    ]
  },
  {
    gridId: 'grid-expedientes',
    stepperId: 'stepper-expedientes',
    items: [
      {
        foto: 'assets/gallery-2.jpg',
        titulo: 'Integración de expedientes del propietario, comprador y vendedor',
        descripcion: 'Recopilación, orden y validación de toda la documentación legal de las partes involucradas.',
        costo: 'Expediente completo',
        cta: 'Integrar expediente'
      },
      {
        foto: 'assets/preventa.png',
        titulo: 'Actualización y expedición de documentación del SAT y gubernamental',
        descripcion: 'Gestión de constancias fiscales, certificados y trámites ante dependencias gubernamentales.',
        costo: 'Gestión administrativa',
        cta: 'Solicitar trámite'
      },
      {
        foto: 'assets/gallery-3.jpg',
        titulo: 'Seguimiento y preparación de carpetas para compra-venta y escrituración',
        descripcion: 'Armado final de carpeta notarial lista para firma sin contratiempos ni observaciones.',
        costo: 'Carpeta notarial',
        cta: 'Preparar carpeta'
      }
    ]
  },
  {
    gridId: 'grid-avaluos',
    stepperId: 'stepper-avaluos',
    items: [
      {
        foto: 'assets/avenue.jpg',
        titulo: 'Avalúo comercial',
        descripcion: 'Determinación precisa del valor real de mercado de tu inmueble para compra o venta.',
        costo: 'Valor de mercado',
        cta: 'Cotizar avalúo'
      },
      {
        foto: 'assets/romano.jpg',
        titulo: 'Avalúo bancario y tipos de financiamiento',
        descripcion: 'Avalúo certificado requerido por bancos, Infonavit, Fovissste y entidades financieras.',
        costo: 'Validez bancaria',
        cta: 'Cotizar avalúo'
      },
      {
        foto: 'assets/gallery-4.jpg',
        titulo: 'Avalúo catastral y fiscal',
        descripcion: 'Estimación oficial para trámites fiscales, cálculo de impuestos y regularización catastral.',
        costo: 'Uso fiscal / catastral',
        cta: 'Cotizar avalúo'
      },
      {
        foto: 'assets/gallery-1.png',
        titulo: 'Avalúo para sucesiones y adjudicaciones',
        descripcion: 'Dictamen técnico de valor para procesos sucesorios, herencias y adjudicaciones legales.',
        costo: 'Uso sucesorio',
        cta: 'Cotizar avalúo'
      },
      {
        foto: 'assets/ventura.jpg',
        titulo: 'Avalúo compra-venta',
        descripcion: 'Respaldo técnico objetivo para negociar y formalizar operaciones de compra-venta.',
        costo: 'Operación segura',
        cta: 'Cotizar avalúo'
      },
      {
        foto: 'assets/calina.png',
        titulo: 'Avalúo garantías hipotecarias',
        descripcion: 'Valuación formal para respaldar créditos y garantías hipotecarias ante instituciones.',
        costo: 'Respaldo crediticio',
        cta: 'Cotizar avalúo'
      },
      {
        foto: 'assets/gallery-3.jpg',
        titulo: 'Avalúo de terreno',
        descripcion: 'Análisis de uso de suelo, ubicación y potencial para lotes urbanos, comerciales o rústicos.',
        costo: 'Tierra y lotes',
        cta: 'Cotizar avalúo'
      },
      {
        foto: 'assets/gallery-2.jpg',
        titulo: 'Avalúo de vivienda nueva y usada',
        descripcion: 'Inspección y valuación de casas o departamentos nuevos y usados considerando estado físico.',
        costo: 'Residencial',
        cta: 'Cotizar avalúo'
      }
    ]
  },
  {
    gridId: 'grid-marketing',
    stepperId: 'stepper-marketing',
    items: [
      {
        foto: 'assets/srv-web.png',
        titulo: 'Diseño web',
        descripcion: 'Sitios web, landing pages y portafolios inmobiliarios de alto impacto conectados a tu CRM.',
        costo: 'Presencia digital',
        cta: 'Cotizar sitio web'
      },
      {
        foto: 'assets/srv-meta.png',
        titulo: 'Campañas publicitarias',
        descripcion: 'Estrategia y pauta en Meta Ads y plataformas digitales para captar prospectos calificados.',
        costo: 'Generación de leads',
        cta: 'Cotizar campaña'
      },
      {
        foto: 'assets/srv-content.png',
        titulo: 'Diseño de contenido',
        descripcion: 'Piezas gráficas, video vertical, recorridos y copywriting diseñados para convertir.',
        costo: 'Contenido estratégico',
        cta: 'Cotizar contenido'
      },
      {
        foto: 'assets/preventa.png',
        titulo: 'Automatización y estandarización de procesos',
        descripcion: 'Flujos de atención, seguimiento en CRM y automatización comercial para tu equipo.',
        costo: 'Sistemas y CRM',
        cta: 'Automatizar procesos'
      },
      {
        foto: 'assets/gallery-4.jpg',
        titulo: 'Servicio de imprenta',
        descripcion: 'Material impreso corporativo e inmobiliario: lonas, brochures, carpetas y papelería.',
        costo: 'Impresión profesional',
        cta: 'Cotizar imprenta'
      }
    ]
  }
];

let renderedAnyCatalog = false;
serviceCatalogs.forEach(cat => {
  const grid = document.getElementById(cat.gridId);
  const stepper = document.getElementById(cat.stepperId);
  if (!grid) return;

  grid.innerHTML = cat.items.map((s, idx) => `
    <article class="service-card hscroll-card">
      <div class="service-media"><img src="${s.foto}" alt="${s.titulo}" loading="lazy"></div>
      <div class="service-body">
        <span class="hscroll-card-num">${String(idx + 1).padStart(2, '0')}</span>
        <h3>${s.titulo}</h3>
        <p class="service-desc">${s.descripcion}</p>
        <div class="service-footer">
          <span class="service-cost">${s.costo}</span>
          <a class="service-cta" href="https://wa.link/3eb1xh" target="_blank" rel="noreferrer">${s.cta} ${arrowIcon}</a>
        </div>
      </div>
    </article>
  `).join('');

  if (stepper) {
    stepper.innerHTML = cat.items.map((s, idx) => `
      <li><button type="button" class="stepper-btn ${idx === 0 ? 'active' : ''}" data-step="${idx}"><span>${String(idx + 1).padStart(2, '0')}</span><strong>${s.titulo}</strong></button></li>
    `).join('');
  }
  renderedAnyCatalog = true;
});

if (renderedAnyCatalog) {
  refreshHScroll();
}

// 7. Asesores / Respaldo rotativos (editables desde integracion.html)
(function initAsesoresCarousel() {
  const cardsContainer = document.getElementById('asesores-cards');
  const dotsContainer = document.getElementById('asesores-dots');
  if (!cardsContainer || !dotsContainer) return;

  let tInterval;
  let activeIndex = 0;

  function bindCarousel() {
    const tCards = [...cardsContainer.querySelectorAll('.t-card')];
    const tDots = [...dotsContainer.querySelectorAll('.t-dot')];
    if (!tCards.length) return;

    activeIndex = 0;
    const showCard = (index) => {
      tCards.forEach((c, i) => c.classList.toggle('active', i === index));
      tDots.forEach((d, i) => d.classList.toggle('active', i === index));
      activeIndex = index;
    };

    const resetInterval = () => {
      clearInterval(tInterval);
      if (tCards.length > 1) {
        tInterval = setInterval(() => {
          showCard((activeIndex + 1) % tCards.length);
        }, 6000);
      }
    };

    tDots.forEach((dot, index) => {
      dot.addEventListener('click', () => {
        showCard(index);
        resetInterval();
      });
    });

    showCard(0);
    resetInterval();
  }

  function renderAsesores(items) {
    const list = (Array.isArray(items) ? items : []).filter(a => a && (a.nombre || a.texto));
    if (!list.length) return;

    dotsContainer.innerHTML = list.map((_, idx) => `
      <button class="t-dot ${idx === 0 ? 'active' : ''}" data-index="${idx}" aria-label="Ver asesor ${idx + 1}"></button>
    `).join('');

    cardsContainer.innerHTML = list.map((a, idx) => `
      <div class="t-card ${idx === 0 ? 'active' : ''}" data-index="${idx}">
        <div class="t-card-inner">
          <div class="stars">
            <i class="ri-star-fill"></i><i class="ri-star-fill"></i><i class="ri-star-fill"></i><i class="ri-star-fill"></i><i class="ri-star-fill"></i>
          </div>
          <div class="t-quote-wrap">
            <i class="ri-double-quotes-l t-quote-icon"></i>
            <p>${a.texto || ''}</p>
          </div>
          <div class="t-divider"></div>
          <div class="t-author">
            <img src="${a.foto || 'assets/hero-person.png'}" alt="${a.nombre || 'Asesor'}">
            <div>
              <h4>${a.nombre || ''}</h4>
              <p>${a.cargo || ''}</p>
            </div>
          </div>
        </div>
      </div>
    `).join('') + `
      <div class="t-deco t-deco-bl" aria-hidden="true"></div>
      <div class="t-deco t-deco-tr" aria-hidden="true"></div>
    `;

    bindCarousel();
  }

  bindCarousel();

  fetch('/api/asesores')
    .then(r => r.ok ? r.json() : null)
    .then(res => {
      if (res && Array.isArray(res.data) && res.data.length) {
        renderAsesores(res.data);
        return;
      }
      throw new Error();
    })
    .catch(() => {
      try {
        const saved = localStorage.getItem('arveo_asesores');
        if (saved) renderAsesores(JSON.parse(saved));
      } catch {}
    });
})();

// 8. Mapa de zonas y envío del formulario CRM
const mapToggleBtn = document.getElementById('map-toggle-btn');
const zoneDrawer = document.getElementById('zone-map-drawer');
const zoneInput = document.getElementById('zona-interes');
const zoneFrame = document.getElementById('zone-map-frame');

if (mapToggleBtn && zoneDrawer) {
  mapToggleBtn.addEventListener('click', () => {
    const isHidden = zoneDrawer.hasAttribute('hidden');
    if (isHidden) {
      zoneDrawer.removeAttribute('hidden');
      mapToggleBtn.textContent = 'Ocultar mapa ▴';
      mapToggleBtn.setAttribute('aria-expanded', 'true');
    } else {
      zoneDrawer.setAttribute('hidden', '');
      mapToggleBtn.textContent = 'Ver mapa desplegable de zonas ▾';
      mapToggleBtn.setAttribute('aria-expanded', 'false');
    }
  });

  zoneDrawer.querySelectorAll('.zone-chips button').forEach(btn => {
    btn.addEventListener('click', () => {
      if (zoneInput) zoneInput.value = btn.dataset.zone || '';
      if (zoneFrame && btn.dataset.bbox) {
        zoneFrame.src = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(btn.dataset.bbox)}&layer=mapnik`;
      }
    });
  });
}

const CRM_URL = 'https://lumarketing.digital';

/** Con servidor propio, él la manda al CRM y la guarda si no contesta. Sin servidor (GitHub Pages), va directo. */
async function enviarSolicitud(datos) {
  const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const propio = await post('/api/contacto', datos).catch(() => null);
  if (propio?.headers.get('content-type')?.includes('json')) {
    return { ok: propio.ok, revisar: propio.status === 400 || propio.status === 422, mensaje: (await propio.json().catch(() => ({}))).message };
  }
  const servicios = datos.tipoFormulario === 'servicios' || Boolean(datos.detalleAsesoria);
  const directo = await post(`${CRM_URL}/api/lumark-connect/v1/site/leads`, {
    name: datos.nombre, phone: datos.telefono, email: datos.correo || '',
    leadType: servicios ? 'asesoria_gratuita' : 'propiedad',
    notes: datos.detalleAsesoria || datos.mensaje || '',
    creditType: datos.tipoCredito || '', budget: datos.presupuesto || '', zoneOfInterest: datos.zonaInteres || '',
    source: servicios ? 'landing-asesoria-gratuita' : 'landing-arveo',
    requestId: datos.requestId, tracking: datos.tracking
  });
  return { ok: directo.ok, revisar: directo.status === 422, mensaje: directo.status === 422 ? 'Revisa tu nombre, tu número y tu correo.' : undefined };
}

document.getElementById('contact-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const status = form.querySelector('.form-status');
  const boton = form.querySelector('[type="submit"]');
  if (boton.disabled) return;
  boton.disabled = true;
  status.textContent = 'Enviando solicitud...';
  // El mismo número si vuelve a intentarlo: así el CRM no la repite.
  form.dataset.envio ||= `web-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const datos = { ...Object.fromEntries(new FormData(form).entries()), requestId: form.dataset.envio, tracking: window.ArveoOrigen?.datos() ?? null };
  const resultado = await enviarSolicitud(datos).catch(() => ({ ok: false }));
  boton.disabled = false;
  if (resultado.ok) {
    status.textContent = resultado.mensaje || 'Gracias. Recibimos tu solicitud y un asesor te contactará.';
    delete form.dataset.envio;
    form.reset();
    return;
  }
  if (resultado.revisar) {
    status.textContent = resultado.mensaje || 'Revisa tus datos.';
    return;
  }
  // No se borra lo escrito ni se dan las gracias por algo que no llegó.
  status.textContent = 'No pudimos enviar tu solicitud. Inténtalo de nuevo o ';
  const whatsapp = document.createElement('a');
  whatsapp.href = 'https://wa.link/3eb1xh';
  whatsapp.target = '_blank';
  whatsapp.rel = 'noreferrer';
  whatsapp.textContent = 'escríbenos por WhatsApp';
  status.append(whatsapp, '.');
});

// 9. Barra de progreso de scroll y animaciones globales (Scroll Reveal)
(function initGlobalAnimations() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Barra superior dorada de progreso de scroll
  const progressBar = document.createElement('div');
  progressBar.className = 'scroll-progress-bar';
  progressBar.setAttribute('aria-hidden', 'true');
  document.body.prepend(progressBar);

  const updateScrollProgress = () => {
    const doc = document.documentElement;
    const total = doc.scrollHeight - window.innerHeight;
    const ratio = total > 0 ? Math.max(0, Math.min(1, window.scrollY / total)) : 0;
    progressBar.style.transform = `scaleX(${ratio})`;
  };
  window.addEventListener('scroll', updateScrollProgress, { passive: true });
  window.addEventListener('resize', updateScrollProgress, { passive: true });
  updateScrollProgress();

  // Scroll Reveal con IntersectionObserver (sin ocultar contenido si no hay soporte)
  if ('IntersectionObserver' in window && !reducedMotion) {
    const revealTargets = document.querySelectorAll(
      '.step-copy, .step-media-wrap, .about-card, .hscroll-stepper, .watsi-dev-card, .service-card, .testimonials-content, .testimonials-cards, .contact-grid > div, #contact-form, .footer-grid > div'
    );
    document.documentElement.classList.add('reveal-ready');
    revealTargets.forEach((el, i) => {
      el.classList.add('reveal');
      el.dataset.delay = String(i % 4);
    });

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );

    revealTargets.forEach((el) => revealObserver.observe(el));
  }
})();
