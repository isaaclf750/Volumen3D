// src/main/resources/static/js/app.js
// Versión completa y corregida

// ---------- definiciones de fórmulas ----------
const formulas = {
    cubo: {
        title: 'Cubo',
        fields: [{id:'a', label:'Arista (a) [m]'}],
        compute: ({a}) => {
            const V = Math.pow(a, 3);
            const steps = `V = a³ = ${a}³ = ${V.toFixed(6)} m³`;
            return {V, steps};
        }
    },
    cilindro: {
        title: 'Cilindro',
        fields: [{id:'r', label:'Radio (r) [m]'}, {id:'h', label:'Altura (h) [m]'}],
        compute: ({r,h}) => {
            const V = Math.PI * Math.pow(r,2) * h;
            const steps = `V = π·r²·h = π·${r}²·${h} = ${V.toFixed(6)} m³`;
            return {V, steps};
        }
    },
    esfera: {
        title: 'Esfera',
        fields: [{id:'r', label:'Radio (r) [m]'}],
        compute: ({r}) => {
            const V = (4/3) * Math.PI * Math.pow(r,3);
            const steps = `V = (4/3)·π·r³ = (4/3)π·${r}³ = ${V.toFixed(6)} m³`;
            return {V, steps};
        }
    },
    cono: {
        title: 'Cono',
        fields: [{id:'r', label:'Radio base (r) [m]'}, {id:'h', label:'Altura (h) [m]'}],
        compute: ({r,h}) => {
            const V = (1/3) * Math.PI * Math.pow(r,2) * h;
            const steps = `V = (1/3)·π·r²·h = (1/3)π·${r}²·${h} = ${V.toFixed(6)} m³`;
            return {V, steps};
        }
    },
    prisma: {
        title: 'Prisma rectangular',
        fields: [
            {id:'a', label:'Largo (a) [m]'},
            {id:'b', label:'Ancho (b) [m]'},
            {id:'h', label:'Altura (h) [m]'}
        ],
        compute: ({a,b,h}) => {
            const V = a * b * h;
            const steps = `V = a·b·h = ${a}·${b}·${h} = ${V.toFixed(6)} m³`;
            return {V, steps};
        }
    }
};

// defaults para vista 3D (valores pequeños para visualización)
const DEFAULT_SIZES = {
    cubo: {a:1.0},
    cilindro: {r:0.6, h:1.5},
    esfera: {r:0.8},
    cono: {r:0.6, h:1.5},
    prisma: {a:1.0, b:0.8, h:1.2}
};

const HISTORY_KEY = 'volumen_historial_v3';
const round = (n, places=6) => {
    if (!isFinite(n) || isNaN(n)) return 0;
    const f = Math.pow(10, places);
    return Math.round((n + Number.EPSILON) * f) / f;
};

// ---------- DOM ----------
const container = document.getElementById('shape-form');
const titleEl = document.getElementById('shape-title');
const resultBox = document.getElementById('result');
const cards = document.querySelectorAll('.menu-3d .card'); // Cambiado a un selector más específico
const historyListEl = document.getElementById('history-list');
const clearHistoryBtn = document.getElementById('clear-history');
const calcMassCheckbox = document.getElementById('calc-mass');
const viewerEl = document.getElementById('viewer');

// Variables Three.js
let scene, camera, renderer, mesh, is3DInitialized = false;

// ---------- historial ----------
function loadHistory(){
    try {
        const hist = localStorage.getItem(HISTORY_KEY);
        return hist ? JSON.parse(hist) : [];
    } catch(e){
        console.error('Error cargando historial:', e);
        return [];
    }
}

function saveHistory(arr){
    try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(arr));
    } catch(e) {
        console.error('Error guardando historial:', e);
    }
}

function renderHistory(){
    const hist = loadHistory();
    historyListEl.innerHTML = '';
    if (!hist.length) {
        historyListEl.innerHTML = '<li style="color:#888;">Sin cálculos aún.</li>';
        return;
    }
    hist.slice().reverse().forEach(h => {
        const li = document.createElement('li');
        const date = new Date(h.t).toLocaleString();
        li.textContent = `${h.shape} — V=${round(h.V)} m³ — ${date}`;
        historyListEl.appendChild(li);
    });
}

if (clearHistoryBtn) {
    clearHistoryBtn.addEventListener('click', () => {
        localStorage.removeItem(HISTORY_KEY);
        renderHistory();
    });
}

// ---------- construir formulario dinámico ----------
function showForm(shapeKey){
    console.log('showForm llamado con:', shapeKey);
    const def = formulas[shapeKey];
    if (!def) {
        console.error('Forma no definida:', shapeKey);
        return;
    }

    // Actualizar tarjetas activas
    cards.forEach(c => {
        c.classList.remove('active');
        if (c.dataset.shape === shapeKey) {
            c.classList.add('active');
        }
    });

    titleEl.textContent = def.title;
    resultBox.innerHTML = '';

    // Crear formulario
    const form = document.createElement('form');
    form.id = 'calcForm';
    form.className = 'shape-form-inner';

    // Campos dinámicos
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
        input.min = 0.001;
        input.step = 'any';
        input.value = DEFAULT_SIZES[shapeKey][f.id] || '';
        input.placeholder = 'Ingrese valor...';
        wrap.appendChild(label);
        wrap.appendChild(input);
        div.appendChild(wrap);
        form.appendChild(div);
    });

    // Densidad
    const densDiv = document.createElement('div');
    densDiv.className = 'row';
    densDiv.innerHTML = `
        <div class="input" style="flex:1">
            <label for="density">Densidad (kg/m³) — opcional</label>
            <input type="number" id="density" name="density" 
                   placeholder="Ej: 7850 para acero" step="any" min="0" />
        </div>
    `;
    form.appendChild(densDiv);

    // Botón calcular
    const btn = document.createElement('button');
    btn.type = 'submit';
    btn.className = 'btn';
    btn.textContent = 'Calcular Volumen';
    form.appendChild(btn);

    // Función para leer parámetros
    function readParams(useDefaults = false) {
        const params = {};
        def.fields.forEach(f => {
            const input = form.querySelector(`#${f.id}`);
            if (input) {
                if (useDefaults || !input.value.trim()) {
                    params[f.id] = DEFAULT_SIZES[shapeKey][f.id] || 1.0;
                } else {
                    const val = parseFloat(input.value);
                    params[f.id] = isFinite(val) ? val : DEFAULT_SIZES[shapeKey][f.id] || 1.0;
                }
            }
        });
        return params;
    }

    // Debounce para live update
    function debounce(fn, wait=150) {
        let timeout;
        return function(...args) {
            clearTimeout(timeout);
            timeout = setTimeout(() => fn.apply(this, args), wait);
        };
    }

    // Live update de figura 3D
    const liveUpdate = debounce(() => {
        const params = readParams(true);
        for (const k in params) {
            if (params[k] <= 0) return;
        }
        update3DFigure(shapeKey, params);
    });

    // Agregar eventos a inputs
    def.fields.forEach(f => {
        const inp = form.querySelector(`#${f.id}`);
        if (inp) {
            inp.addEventListener('input', liveUpdate);
            inp.addEventListener('change', liveUpdate);
        }
    });

    // Evento submit
    form.addEventListener('submit', (ev) => {
        ev.preventDefault();

        const data = {};
        let hasError = false;

        // Validar y obtener datos
        for (const f of def.fields) {
            const inp = form.querySelector(`#${f.id}`);
            if (inp) {
                const val = parseFloat(inp.value);
                if (!isFinite(val) || val <= 0) {
                    showResult({error: `"${f.label}" debe ser un número mayor a 0`});
                    inp.focus();
                    hasError = true;
                    break;
                }
                data[f.id] = val;
            }
        }

        if (hasError) return;

        try {
            // Calcular volumen
            const {V, steps} = def.compute(data);
            const Vround = round(V, 6);

            // Calcular masa si está habilitado
            const densityInput = form.querySelector('#density');
            const density = densityInput ? parseFloat(densityInput.value) : NaN;
            let massText = '';

            if (calcMassCheckbox && calcMassCheckbox.checked && isFinite(density) && density > 0) {
                const mass = V * density;
                massText = `<p><strong>Masa:</strong> ${round(mass, 6)} kg (densidad ${density} kg/m³)</p>`;
            } else if (calcMassCheckbox && calcMassCheckbox.checked && (isNaN(density) || density <= 0)) {
                showResult({error: 'Ingresa una densidad válida (> 0) para calcular masa'});
                return;
            }

            // Guardar en historial
            const hist = loadHistory();
            hist.push({
                shape: def.title,
                V: Vround,
                t: Date.now(),
                inputs: data,
                density: isFinite(density) && density > 0 ? density : null
            });
            saveHistory(hist);
            renderHistory();

            // Mostrar resultados
            showResult({
                ok: true,
                title: def.title,
                V: Vround,
                steps,
                massText
            });

            // Actualizar visualización 3D
            update3DFigure(shapeKey, data);

        } catch (e) {
            console.error('Error en cálculo:', e);
            showResult({error: 'Error en el cálculo. Verifica los valores.'});
        }
    });

    // Limpiar contenedor y agregar formulario
    container.innerHTML = '';
    container.appendChild(form);

    // Inicializar figura 3D
    if (!is3DInitialized) {
        init3D();
        is3DInitialized = true;
    }
    update3DFigure(shapeKey, DEFAULT_SIZES[shapeKey]);
}

// ---------- mostrar resultado ----------
function showResult({error, ok, title, V, steps, massText}){
    if (error) {
        resultBox.innerHTML = `<div class="error"><strong>Error:</strong> ${error}</div>`;
        return;
    }
    if (ok) {
        resultBox.innerHTML = `
            <div class="result-content">
                <h3>${title}</h3>
                <div class="formula"><code>${steps}</code></div>
                <p class="result-value"><strong>Volumen:</strong> ${V} m³</p>
                ${massText || ''}
            </div>
        `;
    }
}

// ---------- activar botones del menú ----------
// Moveremos la asignación de event listeners al final, después de definir showForm, y dentro del DOMContentLoaded

// ---------- Three.js ----------
function init3D() {
    if (!viewerEl) return;

    try {
        // Crear renderer
        renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true
        });
        renderer.setPixelRatio(window.devicePixelRatio || 1);
        renderer.setSize(viewerEl.clientWidth, viewerEl.clientHeight);
        viewerEl.appendChild(renderer.domElement);

        // Crear escena
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x0a192f);

        // Crear cámara
        camera = new THREE.PerspectiveCamera(
            45,
            viewerEl.clientWidth / viewerEl.clientHeight,
            0.1,
            10000
        );
        camera.position.set(5, 5, 10);

        // Luces
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(10, 20, 15);
        scene.add(directionalLight);

        // Grid helper
        const gridSize = 10;
        const gridDivisions = 10;
        const gridHelper = new THREE.GridHelper(gridSize, gridDivisions, 0x444444, 0x222222);
        gridHelper.position.y = -0.01;
        scene.add(gridHelper);

        // Ejes helper (opcional, ayuda a orientación)
        const axesHelper = new THREE.AxesHelper(3);
        scene.add(axesHelper);

        // Animación
        function animate() {
            requestAnimationFrame(animate);
            if (mesh) {
                mesh.rotation.y += 0.005;
            }
            if (renderer && scene && camera) {
                renderer.render(scene, camera);
            }
        }
        animate();

        // Manejar resize
        window.addEventListener('resize', onWindowResize);

    } catch (error) {
        console.error('Error inicializando Three.js:', error);
        viewerEl.innerHTML = '<p style="color:#ff6b6b; padding: 20px;">Error inicializando visualizador 3D</p>';
    }
}

function onWindowResize() {
    if (!camera || !renderer || !viewerEl) return;

    const width = viewerEl.clientWidth;
    const height = viewerEl.clientHeight;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
}

function clearMesh() {
    if (mesh) {
        scene.remove(mesh);
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) mesh.material.dispose();
        mesh = null;
    }
}

function update3DFigure(shapeKey, params = {}) {
    if (!scene || !camera) {
        init3D();
    }

    clearMesh();

    // Crear material
    const material = new THREE.MeshPhongMaterial({
        color: 0x2196f3,
        shininess: 100,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide
    });

    let geometry;
    const minDim = 0.001;

    // Crear geometría según figura
    switch(shapeKey) {
        case 'cubo': {
            const a = Math.max(params.a || DEFAULT_SIZES.cubo.a, minDim);
            geometry = new THREE.BoxGeometry(a, a, a);
            break;
        }
        case 'cilindro': {
            const r = Math.max(params.r || DEFAULT_SIZES.cilindro.r, minDim);
            const h = Math.max(params.h || DEFAULT_SIZES.cilindro.h, minDim);
            geometry = new THREE.CylinderGeometry(r, r, h, 32);
            break;
        }
        case 'esfera': {
            const r = Math.max(params.r || DEFAULT_SIZES.esfera.r, minDim);
            geometry = new THREE.SphereGeometry(r, 32, 32);
            break;
        }
        case 'cono': {
            const r = Math.max(params.r || DEFAULT_SIZES.cono.r, minDim);
            const h = Math.max(params.h || DEFAULT_SIZES.cono.h, minDim);
            geometry = new THREE.ConeGeometry(r, h, 32);
            break;
        }
        case 'prisma': {
            const a = Math.max(params.a || DEFAULT_SIZES.prisma.a, minDim);
            const b = Math.max(params.b || DEFAULT_SIZES.prisma.b, minDim);
            const h = Math.max(params.h || DEFAULT_SIZES.prisma.h, minDim);
            geometry = new THREE.BoxGeometry(a, h, b);
            break;
        }
        default:
            geometry = new THREE.BoxGeometry(1, 1, 1);
    }

    mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    // Ajustar cámara para que la figura se vea completa
    const boundingBox = new THREE.Box3().setFromObject(mesh);
    const center = boundingBox.getCenter(new THREE.Vector3());
    const size = boundingBox.getSize(new THREE.Vector3());

    // Calcular distancia de cámara basada en el tamaño de la figura
    const maxDim = Math.max(size.x, size.y, size.z);
    const fov = camera.fov * (Math.PI / 180);
    const distance = Math.abs(maxDim / Math.tan(fov / 2)) * 1.5;

    // Limitar distancia para valores muy grandes
    const safeDistance = Math.min(Math.max(distance, 5), 100);

    camera.position.set(center.x + safeDistance, center.y + safeDistance * 0.5, center.z + safeDistance);
    camera.lookAt(center);

    // Ajustar near/far para evitar clipping
    camera.near = Math.max(0.1, maxDim * 0.01);
    camera.far = Math.max(1000, maxDim * 10);
    camera.updateProjectionMatrix();
}

// ---------- inicialización ----------
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM cargado, inicializando...');

    // Inicializar historial
    renderHistory();

    // Agregar event listeners a las tarjetas
    console.log('Número de tarjetas:', cards.length);
    cards.forEach(card => {
        console.log('Tarjeta encontrada:', card.dataset.shape);
        card.addEventListener('click', (e) => {
            e.preventDefault();
            const shape = card.dataset.shape;
            console.log('Card clicked:', shape);
            if (shape && formulas[shape]) {
                showForm(shape);
            } else {
                console.error('Forma no encontrada en formulas:', shape);
            }
        });
    });

    // Seleccionar primera figura por defecto
    const firstCard = cards[0];
    if (firstCard) {
        const firstShape = firstCard.dataset.shape;
        console.log('Primera forma:', firstShape);
        showForm(firstShape);
    } else {
        console.error('No se encontraron tarjetas');
    }

    // Inicializar 3D después de un breve delay para asegurar que el DOM esté listo
    setTimeout(() => {
        if (!is3DInitialized) {
            init3D();
            is3DInitialized = true;
        }
    }, 100);
});