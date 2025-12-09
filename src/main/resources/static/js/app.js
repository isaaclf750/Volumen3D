// src/main/resources/static/js/app.js
// Versión adaptada: cilindro, elipsoide, cono elíptico, paraboloide elíptico, torus
// Mantiene live-update 3D y cálculo de volumen + pasos

// ---------- definiciones de fórmulas (actualizadas) ----------
const formulas = {
    cilindro: {
        title: 'Cilindro',
        fields: [{id:'r', label:'Radio (r) [m]'}, {id:'h', label:'Altura (h) [m]'}],
        compute: ({r,h}) => {
            const V = Math.PI * Math.pow(r,2) * h;
            const steps = `V = π·r²·h = π·${r}²·${h} = ${V} m³`;
            return {V, steps};
        }
    },
    elipsoide: {
        title: 'Elipsoide',
        fields: [{id:'a', label:'Semieje a [m]'}, {id:'b', label:'Semieje b [m]'}, {id:'c', label:'Semieje c [m]'}],
        compute: ({a,b,c}) => {
            const V = (4/3) * Math.PI * a * b * c;
            const steps = `V = (4/3)·π·a·b·c = (4/3)π·${a}·${b}·${c} = ${V} m³`;
            return {V, steps};
        }
    },
    cono_eliptico: {
        title: 'Cono Elíptico',
        fields: [{id:'a', label:'Semieje base a [m]'}, {id:'b', label:'Semieje base b [m]'}, {id:'h', label:'Altura h [m]'}],
        compute: ({a,b,h}) => {
            // volumen de cono con base elíptica: (1/3) * π * a * b * h
            const V = (1/3) * Math.PI * a * b * h;
            const steps = `V = (1/3)·π·a·b·h = (1/3)π·${a}·${b}·${h} = ${V} m³`;
            return {V, steps};
        }
    },
    paraboloide: {
        title: 'Paraboloide Elíptico (sólido)',
        fields: [{id:'a', label:'Semieje en x (a) [m]'}, {id:'b', label:'Semieje en y (b) [m]'}, {id:'h', label:'Altura h [m]'}],
        compute: ({a,b,h}) => {
            // Para un paraboloide elíptico sólido con altura h y base elipse semiejes a,b:
            // V = (1/2) * π * a * b * h
            const V = 0.5 * Math.PI * a * b * h;
            const steps = `V = (1/2)·π·a·b·h = 0.5π·${a}·${b}·${h} = ${V} m³`;
            return {V, steps};
        }
    },
    torus: {
        title: 'Torus (donut)',
        fields: [{id:'R', label:'Radio mayor R [m]'}, {id:'r', label:'Radio menor r [m]'}],
        compute: ({R,r}) => {
            // V = 2 * π^2 * R * r^2
            const V = 2 * Math.pow(Math.PI,2) * R * Math.pow(r,2);
            const steps = `V = 2·π²·R·r² = 2π²·${R}·${r}² = ${V} m³`;
            return {V, steps};
        }
    }
};

// defaults para vista 3D cuando inputs estén vacíos
const DEFAULT_SIZES = {
    cilindro: {r:0.6,h:1.5},
    elipsoide: {a:0.9,b:0.6,c:0.5},
    cono_eliptico: {a:0.8,b:0.5,h:1.3},
    paraboloide: {a:0.9,b:0.6,h:1.2},
    torus: {R:1.0,r:0.35}
};

const HISTORY_KEY = 'volumen_historial_v1';
const round = (n, places=6) => {
    if (!isFinite(n)) return n;
    const f = Math.pow(10, places);
    return Math.round((n + Number.EPSILON) * f) / f;
};

// ---------- DOM ----------
const container = document.getElementById('shape-form');
const titleEl = document.getElementById('shape-title');
const resultBox = document.getElementById('result');
const cards = document.querySelectorAll('.card');
const historyListEl = document.getElementById('history-list');
const clearHistoryBtn = document.getElementById('clear-history');
const calcMassCheckbox = document.getElementById('calc-mass');
const viewerEl = document.getElementById('viewer');

// ---------- historial ----------
function loadHistory(){ try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; } catch(e){ return []; } }
function saveHistory(arr){ localStorage.setItem(HISTORY_KEY, JSON.stringify(arr)); }
function renderHistory(){
    const hist = loadHistory();
    historyListEl.innerHTML = '';
    if (!hist.length) {
        historyListEl.innerHTML = '<li style="color:var(--muted)">Sin cálculos aún.</li>';
        return;
    }
    hist.slice().reverse().forEach(h => {
        const li = document.createElement('li');
        const date = new Date(h.t).toLocaleString();
        li.textContent = `${h.shape} — V=${h.V} m³ — ${date}`;
        historyListEl.appendChild(li);
    });
}
clearHistoryBtn && clearHistoryBtn.addEventListener('click', () => {
    localStorage.removeItem(HISTORY_KEY);
    renderHistory();
});

// ---------- construir formulario dinámico ----------
function showForm(shapeKey){
    const def = formulas[shapeKey];
    if (!def) return;
    // marcar tarjeta activa
    cards.forEach(c => c.classList.toggle('active', c.dataset.shape === shapeKey));
    titleEl.textContent = def.title;
    resultBox.innerHTML = '';

    const form = document.createElement('form');
    form.id = 'calcForm';
    form.className = 'shape-form-inner';

    def.fields.forEach(f => {
        const div = document.createElement('div');
        div.className = 'row';
        const wrap = document.createElement('div');
        wrap.className = 'input';
        const label = document.createElement('label');
        label.setAttribute('for', f.id);
        label.textContent = f.label;
        const input = document.createElement('input');
        input.type = 'number';
        input.id = f.id;
        input.name = f.id;
        input.required = true;
        input.min = 0;
        input.step = 'any';
        input.value = '';
        wrap.appendChild(label);
        wrap.appendChild(input);
        div.appendChild(wrap);
        form.appendChild(div);
    });

    // densidad
    const densDiv = document.createElement('div');
    densDiv.className = 'row';
    densDiv.innerHTML = `
    <div class="input" style="flex:1">
      <label for="density">Densidad (kg/m³) — opcional</label>
      <input type="number" id="density" name="density" placeholder="Ej: 7850 para acero" step="any" />
    </div>
  `;
    form.appendChild(densDiv);

    const btn = document.createElement('button');
    btn.type = 'submit';
    btn.className = 'btn';
    btn.textContent = 'Calcular Volumen';
    form.appendChild(btn);

    // función para leer parámetros (numéricos) o usar defaults
    function readParamsOrDefaults(){
        const params = {};
        def.fields.forEach(f => {
            const raw = form[f.id].value;
            if (raw === '' || raw === null) params[f.id] = DEFAULT_SIZES[shapeKey][f.id];
            else {
                const v = parseFloat(raw);
                params[f.id] = isFinite(v) ? v : DEFAULT_SIZES[shapeKey][f.id];
            }
        });
        return params;
    }

    // debounce simple
    function debounce(fn, wait=80){
        let t;
        return function(...args){
            clearTimeout(t);
            t = setTimeout(()=>fn.apply(this,args), wait);
        };
    }

    // live update: actualiza 3D al escribir
    const liveUpdate = debounce(() => {
        const params = readParamsOrDefaults();
        for (const k in params) if (params[k] < 0) return;
        update3DFigure(shapeKey, params);
    }, 60);

    def.fields.forEach(f => {
        const inp = form[f.id];
        inp.addEventListener('input', liveUpdate);
        inp.addEventListener('change', liveUpdate);
    });

    // submit -> calcula y muestra resultado, guarda historial
    form.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const data = {};
        for (const f of def.fields) {
            const val = parseFloat(form[f.id].value);
            if (!isFinite(val) || val < 0) {
                showResult({error: `El valor ${f.id} no es válido. Ingresa número >= 0.`});
                return;
            }
            data[f.id] = val;
        }

        try {
            const {V, steps} = def.compute(data);
            const Vround = round(V,6);
            // masa opcional
            const density = parseFloat(form.density.value);
            let massText = '';
            if (calcMassCheckbox && calcMassCheckbox.checked && isFinite(density)) {
                if (density < 0) { showResult({error: 'Densidad no válida (negativa).'}); return; }
                const mass = V * density;
                massText = `<p><strong>Masa:</strong> ${round(mass,6)} kg (densidad ${density} kg/m³)</p>`;
            }
            // guardar historial
            const hist = loadHistory();
            hist.push({shape:def.title, V: Vround, t: Date.now(), inputs: data});
            saveHistory(hist);
            renderHistory();
            showResult({ok:true, title:def.title, V: Vround, steps, massText});
            // actualizar 3D
            update3DFigure(shapeKey, data);
        } catch (e) {
            showResult({error:'Error en el cálculo.'});
        }
    });

    container.innerHTML = '';
    container.appendChild(form);

    // inicializa 3D con defaults
    update3DFigure(shapeKey, DEFAULT_SIZES[shapeKey]);
}

// ---------- mostrar resultado ----------
function showResult({error, ok, title, V, steps, massText}){
    if (error) {
        resultBox.innerHTML = `<p style="color:#ff8a8a"><strong>Error:</strong> ${error}</p>`;
        return;
    }
    resultBox.innerHTML = `
    <p><strong>${title}</strong></p>
    <div class="formula"><code>${steps}</code></div>
    <p><strong>Resultado:</strong> ${V} m³</p>
    ${massText || ''}
  `;
}

// ---------- activar botones del menú ----------
cards.forEach(c => {
    c.addEventListener('click', () => {
        const shape = c.dataset.shape;
        cards.forEach(x => x.setAttribute('aria-pressed', 'false'));
        c.setAttribute('aria-pressed', 'true');
        showForm(shape);
    });
});

// render historial al inicio
renderHistory();

// ---------- Three.js: escena, cámara, renderizador ----------
let scene, camera, renderer, mesh;
function init3D(){
    if (!renderer) {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(window.devicePixelRatio ? window.devicePixelRatio : 1);
        viewerEl.appendChild(renderer.domElement);

        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x071021);

        camera = new THREE.PerspectiveCamera(45, viewerEl.clientWidth / viewerEl.clientHeight, 0.1, 100);
        camera.position.set(2.5, 2.0, 3.5);

        const amb = new THREE.AmbientLight(0xffffff, 0.35);
        scene.add(amb);
        const dir = new THREE.DirectionalLight(0xffffff, 0.8);
        dir.position.set(5, 10, 7);
        scene.add(dir);

        // grid + axis helpers para "gráfica"
        const grid = new THREE.GridHelper(10, 20, 0x333333, 0x222222);
        grid.rotation.x = Math.PI/2;
        grid.position.y = -0.001; // justo debajo
        scene.add(grid);

        const axes = new THREE.AxesHelper(1.5);
        scene.add(axes);

        animate3D();
        window.addEventListener('resize', onWindowResize);
        onWindowResize();
    } else {
        onWindowResize();
    }
}

function onWindowResize(){
    if (!renderer || !camera) return;
    const w = viewerEl.clientWidth;
    const h = viewerEl.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w/h;
    camera.updateProjectionMatrix();
}

function animate3D(){
    requestAnimationFrame(animate3D);
    if (mesh) {
        mesh.rotation.y += 0.007;
        mesh.rotation.x += 0.003;
    }
    if (renderer && scene && camera) renderer.render(scene, camera);
}

// limpiar mesh anterior
function clearMesh(){
    if (mesh) {
        scene.remove(mesh);
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) mesh.material.dispose();
        mesh = null;
    }
}

// función auxiliar: crear un paraboloide elíptico (BufferGeometry)
function createParaboloidGeometry(a, b, h, radialSegments=64, tubularSegments=32) {
    // parametrización en (u,theta) con u in [0,1] (radial) y theta in [0,2π)
    const vertices = [];
    const normals = [];
    const uCount = radialSegments + 1;
    const vCount = tubularSegments + 1;

    for (let i = 0; i < uCount; i++) {
        const u = i / (uCount - 1); // 0..1
        const radiusFactor = u; // escala radial
        for (let j = 0; j < vCount; j++) {
            const v = (j / (vCount - 1)) * Math.PI * 2;
            const x = radiusFactor * a * Math.cos(v);
            const y = radiusFactor * b * Math.sin(v);
            // forma z = h * (1 - (x^2/a^2 + y^2/b^2))  -> en u=r/a, z = h*(1 - u^2)
            const z = h * (1 - radiusFactor * radiusFactor);
            vertices.push(x, z - h/2, y); // centrar en Y en -h/2..+h/2 para mejor encuadre
            normals.push(0,1,0); // placeholder, threejs calculará si es necesario
        }
    }

    const indices = [];
    for (let i = 0; i < uCount - 1; i++) {
        for (let j = 0; j < vCount - 1; j++) {
            const aIdx = i * vCount + j;
            const bIdx = (i + 1) * vCount + j;
            const cIdx = (i + 1) * vCount + (j + 1);
            const dIdx = i * vCount + (j + 1);
            indices.push(aIdx, bIdx, dIdx);
            indices.push(bIdx, cIdx, dIdx);
        }
    }

    const geo = new THREE.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    // recompute normals
    geo.computeVertexNormals();
    return geo;
}

// crear/actualizar geometría según figura y parámetros
function update3DFigure(shapeKey, params={}){
    init3D();
    clearMesh();

    // colores: usa azul para material por defecto (puedes cambiar)
    const mat = new THREE.MeshPhongMaterial({ color: 0x005a9c, shininess:60, side: THREE.DoubleSide, transparent:true, opacity:0.95 });

    // clamp mínimo para evitar geometrías degeneradas (0 -> problemas).
    const minDim = 0.0001; // muy pequeño visual
    let geom;
    switch(shapeKey){
        case 'cilindro': {
            const r = Math.max((params.r ?? DEFAULT_SIZES.cilindro.r), minDim);
            const h = Math.max((params.h ?? DEFAULT_SIZES.cilindro.h), minDim);
            geom = new THREE.CylinderGeometry(r, r, h, 64, 1, false);
            break;
        }
        case 'elipsoide': {
            // construir esfera y escalar en ejes
            const a = Math.max((params.a ?? DEFAULT_SIZES.elipsoide.a), minDim);
            const b = Math.max((params.b ?? DEFAULT_SIZES.elipsoide.b), minDim);
            const c = Math.max((params.c ?? DEFAULT_SIZES.elipsoide.c), minDim);
            const sphere = new THREE.SphereGeometry(1, 64, 48);
            // transformar con Matrix4 scale
            sphere.scale(a, c, b); // notar: uso Y como c (altura) para alinear ejes
            geom = sphere;
            break;
        }
        case 'cono_eliptico': {
            // hacemos un cilindro con top radius 0 y bottom radius 1 y escalamos x/z
            const a = Math.max((params.a ?? DEFAULT_SIZES.cono_eliptico.a), minDim);
            const b = Math.max((params.b ?? DEFAULT_SIZES.cono_eliptico.b), minDim);
            const h = Math.max((params.h ?? DEFAULT_SIZES.cono_eliptico.h), minDim);
            const base = new THREE.CylinderGeometry(1, 0, h, 64, 1, false);
            // escalar en X y Z para convertir la base circular en elíptica
            base.scale(a, 1, b);
            // centrar en Y
            geom = base;
            break;
        }
        case 'paraboloide': {
            const a = Math.max((params.a ?? DEFAULT_SIZES.paraboloide.a), minDim);
            const b = Math.max((params.b ?? DEFAULT_SIZES.paraboloide.b), minDim);
            const h = Math.max((params.h ?? DEFAULT_SIZES.paraboloide.h), minDim);
            geom = createParaboloidGeometry(a, b, h, 48, 48);
            break;
        }
        case 'torus': {
            const R = Math.max((params.R ?? DEFAULT_SIZES.torus.R), minDim);
            const r = Math.max((params.r ?? DEFAULT_SIZES.torus.r), minDim);
            geom = new THREE.TorusGeometry(R, r, 48, 120);
            break;
        }
        default:
            geom = new THREE.BoxGeometry(1,1,1);
    }

    mesh = new THREE.Mesh(geom, mat);
    // centrar ligeramente
    mesh.position.set(0,0,0);
    scene.add(mesh);

    // ajustar cámara para que la figura quede bien encuadrada
    const bbox = new THREE.Box3().setFromObject(mesh);
    const size = bbox.getSize(new THREE.Vector3()).length();
    const center = bbox.getCenter(new THREE.Vector3());
    const distance = Math.max(size * 1.5, 2.0);
    camera.position.set(center.x + distance, center.y + distance*0.6, center.z + distance);
    camera.lookAt(center);
}

// inicialización: arrancar 3D y seleccionar primer card si existe
(function init(){
    init3D();
    const first = document.querySelector('.card[data-shape="cilindro"]');
    if (first) first.click();
})();
