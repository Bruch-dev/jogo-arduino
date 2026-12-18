let rotacaoY = 0.65;
let rotacaoX = 0.50;
let zoomPrincipal = 12.8;
let ctxPrincipal = null;

// Estado do Inspetor de Peça Isolada 3D
let ctxPeca = null;
let pecaInspecaoId = 'arduino';
let pecaRotY = 0.6;
let pecaRotX = 0.42;
let fatorZoomPeca = 1.0;
let arrastandoPeca = false;
let animacaoPecaAtiva = false;

let ctxAtivo = null;

function criarMalhaCache(gl, pos, norm) {
    const bufPos = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufPos);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);

    const bufNorm = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufNorm);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(norm), gl.STATIC_DRAW);

    return { bufPos, bufNorm, count: pos.length / 3 };
}

// Gera malhas ocas/vazadas por revolução ao redor do eixo X (perfil horário no plano [x, r])
function criarRevolucaoX(gl, pontos, lados = 36) {
    const p = [], n = [];
    const total = pontos.length;

    for (let s = 0; s < total; s++) {
        const [x1, r1] = pontos[s];
        const [x2, r2] = pontos[(s + 1) % total];
        const dx = x2 - x1;
        const dr = r2 - r1;
        const len = Math.hypot(dx, dr);
        if (len < 1e-6) continue;

        const nx = -dr / len;
        const nr = dx / len;

        for (let i = 0; i < lados; i++) {
            const a1 = (i / lados) * Math.PI * 2;
            const a2 = ((i + 1) / lados) * Math.PI * 2;
            const c1 = Math.cos(a1), s1 = Math.sin(a1);
            const c2 = Math.cos(a2), s2 = Math.sin(a2);

            const v11 = [x1, r1 * c1, r1 * s1];
            const v21 = [x2, r2 * c1, r2 * s1];
            const v22 = [x2, r2 * c2, r2 * s2];
            const v12 = [x1, r1 * c2, r1 * s2];

            const n1 = [nx, nr * c1, nr * s1];
            const n2 = [nx, nr * c2, nr * s2];

            p.push(...v11, ...v21, ...v22, ...v11, ...v22, ...v12);
            n.push(...n1, ...n1, ...n2, ...n1, ...n2, ...n2);
        }
    }

    return criarMalhaCache(gl, p, n);
}

function criarGeometrias(gl) {
    const malhas = {};

    const cuboP = [
        -0.5,-0.5,0.5, 0.5,-0.5,0.5, 0.5,0.5,0.5, -0.5,-0.5,0.5, 0.5,0.5,0.5, -0.5,0.5,0.5,
        0.5,-0.5,-0.5, -0.5,-0.5,-0.5, -0.5,0.5,-0.5, 0.5,-0.5,-0.5, -0.5,0.5,-0.5, 0.5,0.5,-0.5,
        -0.5,0.5,0.5, 0.5,0.5,0.5, 0.5,0.5,-0.5, -0.5,0.5,0.5, 0.5,0.5,-0.5, -0.5,0.5,-0.5,
        -0.5,-0.5,-0.5, 0.5,-0.5,-0.5, 0.5,-0.5,0.5, -0.5,-0.5,-0.5, 0.5,-0.5,0.5, -0.5,-0.5,0.5,
        0.5,-0.5,0.5, 0.5,-0.5,-0.5, 0.5,0.5,-0.5, 0.5,-0.5,0.5, 0.5,0.5,-0.5, 0.5,0.5,0.5,
        -0.5,-0.5,-0.5, -0.5,-0.5,0.5, -0.5,0.5,0.5, -0.5,-0.5,-0.5, -0.5,0.5,0.5, -0.5,0.5,-0.5
    ];
    const cuboN = [
        0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1, 0,0,-1,0,0,-1,0,0,-1,0,0,-1,0,0,-1,0,0,-1,
        0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0, 0,-1,0,0,-1,0,0,-1,0,0,-1,0,0,-1,0,0,-1,0,
        1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0, -1,0,0,-1,0,0,-1,0,0,-1,0,0,-1,0,0,-1,0,0
    ];
    malhas.cubo = criarMalhaCache(gl, cuboP, cuboN);

    let p = [], n = [], lados = 28;
    for (let i = 0; i < lados; i++) {
        const a1 = (i / lados) * Math.PI * 2, a2 = ((i + 1) / lados) * Math.PI * 2;
        const y1 = Math.cos(a1) * 0.5, z1 = Math.sin(a1) * 0.5, y2 = Math.cos(a2) * 0.5, z2 = Math.sin(a2) * 0.5;
        p.push(-0.5,y1,z1, 0.5,y1,z1, 0.5,y2,z2, -0.5,y1,z1, 0.5,y2,z2, -0.5,y2,z2);
        n.push(0,y1*2,z1*2, 0,y1*2,z1*2, 0,y2*2,z2*2, 0,y1*2,z1*2, 0,y2*2,z2*2, 0,y2*2,z2*2);
        p.push(0.5,0,0, 0.5,y1,z1, 0.5,y2,z2, -0.5,0,0, -0.5,y2,z2, -0.5,y1,z1);
        n.push(1,0,0, 1,0,0, 1,0,0, -1,0,0, -1,0,0, -1,0,0);
    }
    malhas.cilX = criarMalhaCache(gl, p, n);

    p = []; n = [];
    for (let i = 0; i < lados; i++) {
        const a1 = (i / lados) * Math.PI * 2, a2 = ((i + 1) / lados) * Math.PI * 2;
        const x1 = Math.cos(a1) * 0.5, z1 = Math.sin(a1) * 0.5, x2 = Math.cos(a2) * 0.5, z2 = Math.sin(a2) * 0.5;
        p.push(x1,-0.5,z1, x2,-0.5,z2, x2,0.5,z2, x1,-0.5,z1, x2,0.5,z2, x1,0.5,z1);
        n.push(x1*2,0,z1*2, x2*2,0,z2*2, x2*2,0,z2*2, x1*2,0,z1*2, x2*2,0,z2*2, x1*2,0,z1*2);
        p.push(0,0.5,0, x1,0.5,z1, x2,0.5,z2, 0,-0.5,0, x2,-0.5,z2, x1,-0.5,z1);
        n.push(0,1,0, 0,1,0, 0,1,0, 0,-1,0, 0,-1,0, 0,-1,0);
    }
    malhas.cilY = criarMalhaCache(gl, p, n);

    p = []; n = []; lados = 24;
    for (let i = 0; i < lados; i++) {
        const a1 = (i / lados) * Math.PI * 2, a2 = ((i + 1) / lados) * Math.PI * 2;
        const x1 = Math.cos(a1) * 0.5, y1 = Math.sin(a1) * 0.5, x2 = Math.cos(a2) * 0.5, y2 = Math.sin(a2) * 0.5;
        p.push(x1,y1,-0.5, x2,y2,-0.5, x2,y2,0.5, x1,y1,-0.5, x2,y2,0.5, x1,y1,0.5);
        n.push(x1*2,y1*2,0, x2*2,y2*2,0, x2*2,y2*2,0, x1*2,y1*2,0, x2*2,y2*2,0, x1*2,y1*2,0);
        p.push(0,0,0.5, x1,y1,0.5, x2,y2,0.5, 0,0,-0.5, x2,y2,-0.5, x1,y1,-0.5);
        n.push(0,0,1, 0,0,1, 0,0,1, 0,0,-1, 0,0,-1, 0,0,-1);
    }
    malhas.cilZ = criarMalhaCache(gl, p, n);

    p = []; n = []; const seg = 18;
    for (let i = 0; i < seg; i++) {
        const t1 = (i / seg) * Math.PI, t2 = ((i + 1) / seg) * Math.PI;
        for (let j = 0; j < seg; j++) {
            const p1 = (j / seg) * Math.PI * 2, p2 = ((j + 1) / seg) * Math.PI * 2;
            const pt = (t, ph) => [Math.sin(t) * Math.cos(ph) * 0.5, Math.cos(t) * 0.5, Math.sin(t) * Math.sin(ph) * 0.5];
            const nm = (t, ph) => [Math.sin(t) * Math.cos(ph), Math.cos(t), Math.sin(t) * Math.sin(ph)];
            const v1 = pt(t1, p1), v2 = pt(t2, p1), v3 = pt(t2, p2), v4 = pt(t1, p2);
            const n1 = nm(t1, p1), n2 = nm(t2, p1), n3 = nm(t2, p2), n4 = nm(t1, p2);
            p.push(...v1, ...v2, ...v3, ...v1, ...v3, ...v4);
            n.push(...n1, ...n2, ...n3, ...n1, ...n3, ...n4);
        }
    }
    malhas.esfera = criarMalhaCache(gl, p, n);

    // Pneu oco de borracha com chanfros nos ombros e sulco lateral
    malhas.pneu = criarRevolucaoX(gl, [
        [-0.148, 0.575], [ 0.148, 0.575],
        [ 0.175, 0.548], [ 0.182, 0.512],
        [ 0.168, 0.478], [ 0.176, 0.442],
        [ 0.164, 0.415], [-0.164, 0.415],
        [-0.176, 0.442], [-0.168, 0.478],
        [-0.182, 0.512], [-0.175, 0.548]
    ], 40);

    // Aro oco (deep-dish) com borda externa em degrau e canal interno usinado
    malhas.aroRoda = criarRevolucaoX(gl, [
        [-0.162, 0.414], [ 0.162, 0.414],
        [ 0.176, 0.430], [ 0.188, 0.425],
        [ 0.188, 0.394], [ 0.170, 0.382],
        [ 0.132, 0.365], [ 0.088, 0.362],
        [ 0.072, 0.370], [-0.072, 0.370],
        [-0.115, 0.364], [-0.168, 0.378],
        [-0.186, 0.394], [-0.186, 0.425],
        [-0.174, 0.430]
    ], 40);

    // Anel beadlock metálico na borda frontal do aro
    malhas.aroLip = criarRevolucaoX(gl, [
        [ 0.183, 0.422], [ 0.198, 0.418],
        [ 0.198, 0.395], [ 0.183, 0.392]
    ], 40);

    // Cubo central oco (rebaixado dentro do aro para criar profundidade real)
    malhas.hubRoda = criarRevolucaoX(gl, [
        [-0.125, 0.156], [ 0.056, 0.156],
        [ 0.068, 0.144], [ 0.068, 0.068],
        [-0.125, 0.068]
    ], 32);

    // Colar metálico do cubo central
    malhas.hubCollar = criarRevolucaoX(gl, [
        [ 0.060, 0.102], [ 0.084, 0.098],
        [ 0.084, 0.068], [ 0.060, 0.068]
    ], 28);

    return malhas;
}

function criarContextoWebGL(container, largPadrao, altPadrao) {
    container.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.width = container.clientWidth || largPadrao;
    canvas.height = container.clientHeight || altPadrao;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const gl = canvas.getContext('webgl', { antialias: true });
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const vs = `
        attribute vec3 aPos;
        attribute vec3 aNorm;
        uniform mat4 uProj;
        uniform mat4 uView;
        uniform vec3 uPos;
        uniform vec3 uEscala;
        uniform vec3 uRot;
        uniform vec3 uGrupoPos;
        uniform vec3 uGrupoEscala;
        uniform float uGrupoRotY;
        varying vec3 vNorm;
        varying vec3 vWorldNorm;
        varying vec3 vViewPos;

        vec3 safeNorm(vec3 v) {
            float l = length(v);
            return l > 0.0001 ? v / l : vec3(0.0, 1.0, 0.0);
        }
        vec3 rotX(vec3 v, float a) {
            float c = cos(a), s = sin(a);
            return vec3(v.x, v.y * c - v.z * s, v.y * s + v.z * c);
        }
        vec3 rotY(vec3 v, float a) {
            float c = cos(a), s = sin(a);
            return vec3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
        }
        vec3 rotZ(vec3 v, float a) {
            float c = cos(a), s = sin(a);
            return vec3(v.x * c - v.y * s, v.x * s + v.y * c, v.z);
        }

        void main() {
            vec3 lp = aPos * uEscala;
            vec3 ln = aNorm / max(abs(uEscala), vec3(0.0001));
            if (uRot.x != 0.0 || uRot.y != 0.0 || uRot.z != 0.0) {
                lp = rotX(rotY(rotZ(lp, uRot.z), uRot.y), uRot.x);
                ln = rotX(rotY(rotZ(ln, uRot.z), uRot.y), uRot.x);
            }
            vec3 p = (lp + uPos) * uGrupoEscala;
            vec3 nScaled = ln / max(abs(uGrupoEscala), vec3(0.0001));

            vec3 pRot = rotY(p, uGrupoRotY);
            vec3 nRot = rotY(nScaled, uGrupoRotY);

            vec3 worldPos = pRot + uGrupoPos;
            vec4 viewPos = uView * vec4(worldPos, 1.0);
            gl_Position = uProj * viewPos;
            vNorm = mat3(uView) * nRot;
            vWorldNorm = safeNorm(nRot);
            vViewPos = viewPos.xyz;
        }`;

    const fs = `
        precision mediump float;
        uniform vec3 uCor;
        uniform float uBrilho;
        uniform float uAlpha;
        varying vec3 vNorm;
        varying vec3 vWorldNorm;
        varying vec3 vViewPos;

        vec3 safeNorm(vec3 v) {
            float l = length(v);
            return l > 0.0001 ? v / l : vec3(0.0, 1.0, 0.0);
        }

        void main() {
            if (uAlpha < 0.99) {
                gl_FragColor = vec4(uCor, uAlpha);
                return;
            }

            vec3 n = safeNorm(vNorm);
            vec3 viewDir = safeNorm(-vViewPos);

            vec3 lKey = normalize(vec3(0.45, 0.80, 0.55));
            vec3 lFill = normalize(vec3(-0.75, 0.25, 0.45));
            vec3 lBack = normalize(vec3(0.10, 0.35, -0.90));

            float key = max(dot(n, lKey), 0.0);
            float fill = max(dot(n, lFill), 0.0);
            float back = max(dot(n, lBack), 0.0);

            float ndv = clamp(dot(n, viewDir), 0.0, 1.0);
            float rim = pow(max(1.0 - ndv, 0.0001), 3.0) * (0.08 + uBrilho * 0.14);

            // Iluminação uniforme de estúdio, sem sombras pesadas nem bordas escuras
            float hemi = 0.85 + 0.15 * vWorldNorm.y;

            float potSpec = mix(18.0, 52.0, clamp(uBrilho, 0.0, 1.0));
            vec3 halfKey = safeNorm(lKey + viewDir);
            vec3 halfFill = safeNorm(lFill + viewDir);
            vec3 corSpec = mix(vec3(1.0), uCor, 0.30 * uBrilho);
            float specKey = pow(max(dot(n, halfKey), 0.0001), potSpec) * uBrilho * 0.85;
            float specFill = pow(max(dot(n, halfFill), 0.0001), 20.0) * uBrilho * 0.25;

            vec3 luzTotal = (vec3(0.52, 0.54, 0.58) * hemi)
                          + (vec3(0.95, 0.94, 0.92) * key * 0.46)
                          + (vec3(0.84, 0.89, 0.98) * fill * 0.24)
                          + (vec3(0.88, 0.91, 0.96) * back * 0.18);

            vec3 reflexos = corSpec * (specKey + specFill) + vec3(rim * 0.35);
            vec3 corFinal = uCor * luzTotal + reflexos;

            gl_FragColor = vec4(clamp(corFinal, 0.0, 1.0), 1.0);
        }`;

    const compilar = (tipo, src) => {
        const s = gl.createShader(tipo);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
    };

    const prog = gl.createProgram();
    gl.attachShader(prog, compilar(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, compilar(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    return {
        canvas,
        gl,
        prog,
        uProj: gl.getUniformLocation(prog, 'uProj'),
        uView: gl.getUniformLocation(prog, 'uView'),
        uPos: gl.getUniformLocation(prog, 'uPos'),
        uEscala: gl.getUniformLocation(prog, 'uEscala'),
        uRot: gl.getUniformLocation(prog, 'uRot'),
        uGrupoPos: gl.getUniformLocation(prog, 'uGrupoPos'),
        uGrupoEscala: gl.getUniformLocation(prog, 'uGrupoEscala'),
        uGrupoRotY: gl.getUniformLocation(prog, 'uGrupoRotY'),
        uCor: gl.getUniformLocation(prog, 'uCor'),
        uBrilho: gl.getUniformLocation(prog, 'uBrilho'),
        uAlpha: gl.getUniformLocation(prog, 'uAlpha'),
        aPosLoc: gl.getAttribLocation(prog, 'aPos'),
        aNormLoc: gl.getAttribLocation(prog, 'aNorm'),
        malhas: criarGeometrias(gl)
    };
}

function abrirOuAtualizar3D() {
    const contPrincipal = document.getElementById('container3D');
    if (!ctxPrincipal) {
        ctxPrincipal = criarContextoWebGL(contPrincipal, 600, 500);
        let arrastando = false, ant = { x: 0, y: 0 };

        contPrincipal.addEventListener('mousedown', e => { arrastando = true; ant = { x: e.clientX, y: e.clientY }; });
        window.addEventListener('mouseup', () => arrastando = false);
        window.addEventListener('mousemove', e => {
            if (!arrastando) return;
            rotacaoY += (e.clientX - ant.x) * 0.012;
            rotacaoX += (e.clientY - ant.y) * 0.012;
            ant = { x: e.clientX, y: e.clientY };
            desenharCena3D();
        });

        contPrincipal.addEventListener('wheel', e => {
            e.preventDefault();
            zoomPrincipal += e.deltaY * 0.01;
            zoomPrincipal = Math.max(6.0, Math.min(24.0, zoomPrincipal));
            desenharCena3D();
        }, { passive: false });

        contPrincipal.addEventListener('touchstart', e => {
            if (e.touches.length === 1) {
                arrastando = true;
                ant = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            }
        }, { passive: true });
        window.addEventListener('touchend', () => arrastando = false);
        window.addEventListener('touchmove', e => {
            if (!arrastando || e.touches.length !== 1) return;
            rotacaoY += (e.touches[0].clientX - ant.x) * 0.012;
            rotacaoX += (e.touches[0].clientY - ant.y) * 0.012;
            ant = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            desenharCena3D();
        }, { passive: true });
    } else {
        ctxPrincipal.canvas.width = contPrincipal.clientWidth || 600;
        ctxPrincipal.canvas.height = contPrincipal.clientHeight || 500;
    }

    const contPeca = document.getElementById('containerPeca3D');
    if (!ctxPeca) {
        ctxPeca = criarContextoWebGL(contPeca, 245, 185);
        let antP = { x: 0, y: 0 };

        contPeca.addEventListener('mousedown', e => {
            e.stopPropagation();
            arrastandoPeca = true;
            antP = { x: e.clientX, y: e.clientY };
        });
        window.addEventListener('mouseup', () => arrastandoPeca = false);
        window.addEventListener('mousemove', e => {
            if (!arrastandoPeca) return;
            pecaRotY += (e.clientX - antP.x) * 0.016;
            pecaRotX += (e.clientY - antP.y) * 0.016;
            antP = { x: e.clientX, y: e.clientY };
            desenharCenaPecaIsolada();
        });

        contPeca.addEventListener('wheel', e => {
            e.preventDefault();
            e.stopPropagation();
            fatorZoomPeca += e.deltaY * 0.0015;
            fatorZoomPeca = Math.max(0.55, Math.min(2.5, fatorZoomPeca));
            desenharCenaPecaIsolada();
        }, { passive: false });

        contPeca.addEventListener('touchstart', e => {
            if (e.touches.length === 1) {
                e.stopPropagation();
                arrastandoPeca = true;
                antP = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            }
        }, { passive: true });
        window.addEventListener('touchend', () => arrastandoPeca = false);
        window.addEventListener('touchmove', e => {
            if (!arrastandoPeca || e.touches.length !== 1) return;
            pecaRotY += (e.touches[0].clientX - antP.x) * 0.016;
            pecaRotX += (e.touches[0].clientY - antP.y) * 0.016;
            antP = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            desenharCenaPecaIsolada();
        }, { passive: true });

        iniciarLoopRotacaoPeca();
    } else {
        ctxPeca.canvas.width = contPeca.clientWidth || 245;
        ctxPeca.canvas.height = contPeca.clientHeight || 185;
    }

    desenharCena3D();
    desenharCenaPecaIsolada();
}

function iniciarLoopRotacaoPeca() {
    if (animacaoPecaAtiva) return;
    animacaoPecaAtiva = true;

    function animar() {
        const modal = document.getElementById('modalMontagem');
        const inspetor = document.getElementById('inspetorPeca3D');
        if (ctxPeca && modal && !modal.classList.contains('escondido') && inspetor && !inspetor.classList.contains('escondido')) {
            if (!arrastandoPeca) {
                pecaRotY += 0.011;
                desenharCenaPecaIsolada();
            }
        }
        requestAnimationFrame(animar);
    }
    requestAnimationFrame(animar);
}

function selecionarPecaInspecao(id, nome) {
    pecaInspecaoId = id;
    pecaRotY = 0.6;
    pecaRotX = 0.42;
    fatorZoomPeca = 1.0;

    const inspetor = document.getElementById('inspetorPeca3D');
    const nomeEl = document.getElementById('nomePeca3D');
    if (nomeEl && nome) nomeEl.textContent = nome;
    if (inspetor) inspetor.classList.remove('escondido');

    if (ctxPeca) {
        const contPeca = document.getElementById('containerPeca3D');
        ctxPeca.canvas.width = contPeca.clientWidth || 245;
        ctxPeca.canvas.height = contPeca.clientHeight || 185;
        desenharCenaPecaIsolada();
    }
}

function atualizarVisibilidade3D() {
    if (ctxPrincipal) desenharCena3D();
}

function multMat(a, b) {
    const r = new Float32Array(16);
    for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++)
            r[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3];
    return r;
}

function aplicarCamera(ctx, rxAng, ryAng, distZ, offsetY = 0) {
    const { gl, canvas, uProj, uView } = ctx;
    const asp = canvas.width / canvas.height;
    const f = 1 / Math.tan(Math.PI / 8);
    const nf = 1 / (0.1 - 50);
    const proj = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (50 + 0.1) * nf, -1, 0, 0, 2 * 50 * 0.1 * nf, 0]);
    const trans = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, offsetY, -distZ, 1];
    const cx = Math.cos(rxAng), sx = Math.sin(rxAng);
    const rx = [1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1];
    const cy = Math.cos(ryAng), sy = Math.sin(ryAng);
    const ry = [cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1];
    const view = multMat(trans, multMat(rx, ry));

    gl.uniformMatrix4fv(uProj, false, proj);
    gl.uniformMatrix4fv(uView, false, view);
    definirGrupo(0, 0, 0, 1, 1, 1, 0);
}

function definirGrupo(x, y, z, sx = 1, sy = 1, sz = 1, rotY = 0) {
    const { gl, uGrupoPos, uGrupoEscala, uGrupoRotY } = ctxAtivo;
    gl.uniform3f(uGrupoPos, x, y, z);
    gl.uniform3f(uGrupoEscala, sx, sy, sz);
    gl.uniform1f(uGrupoRotY, rotY);
}

function posicionarPeca(id, x, y, z, esc = 1, rotY = 0) {
    const sx = Array.isArray(esc) ? esc[0] : esc;
    const sy = Array.isArray(esc) ? esc[1] : esc;
    const sz = Array.isArray(esc) ? esc[2] : esc;
    definirGrupo(x, y, z, sx, sy, sz, rotY);
    desenharPecaDetalhada3D(id);
    definirGrupo(0, 0, 0, 1, 1, 1, 0);
}

function desenharMalha(malha, cor, tx, ty, tz, sx, sy, sz, brilho = 0.15, borda = 0.0, alpha = 1.0, rx = 0, ry = 0, rz = 0) {
    const { gl, uPos, uEscala, uRot, uCor, uBrilho, uAlpha, aPosLoc, aNormLoc } = ctxAtivo;
    gl.uniform3f(uPos, tx, ty, tz);
    gl.uniform3f(uEscala, sx, sy, sz);
    gl.uniform3f(uRot, rx, ry, rz);
    gl.uniform3fv(uCor, cor);
    gl.uniform1f(uBrilho, brilho);
    gl.uniform1f(uAlpha, alpha);

    gl.bindBuffer(gl.ARRAY_BUFFER, malha.bufPos);
    gl.enableVertexAttribArray(aPosLoc);
    gl.vertexAttribPointer(aPosLoc, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, malha.bufNorm);
    gl.enableVertexAttribArray(aNormLoc);
    gl.vertexAttribPointer(aNormLoc, 3, gl.FLOAT, false, 0, 0);

    gl.drawArrays(gl.TRIANGLES, 0, malha.count);
}

function desenharCubo(x, y, z, w, h, d, cor, brilho = 0.15, borda = 0.0) {
    desenharMalha(ctxAtivo.malhas.cubo, cor, x, y, z, w, h, d, brilho, borda, 1.0);
}
function desenharCuboR(x, y, z, w, h, d, rx, ry, rz, cor, brilho = 0.15, borda = 0.0) {
    desenharMalha(ctxAtivo.malhas.cubo, cor, x, y, z, w, h, d, brilho, borda, 1.0, rx, ry, rz);
}
function desenharCilindroX(x, y, z, raio, larg, cor, brilho = 0.15) {
    desenharMalha(ctxAtivo.malhas.cilX, cor, x, y, z, larg, raio * 2, raio * 2, brilho, 0.0, 1.0);
}
function desenharCilindroY(x, y, z, raio, alt, cor, brilho = 0.15) {
    desenharMalha(ctxAtivo.malhas.cilY, cor, x, y, z, raio * 2, alt, raio * 2, brilho, 0.0, 1.0);
}
function desenharCilindroZ(x, y, z, raio, prof, cor, brilho = 0.15) {
    desenharMalha(ctxAtivo.malhas.cilZ, cor, x, y, z, raio * 2, raio * 2, prof, brilho, 0.0, 1.0);
}
function desenharEsfera(x, y, z, raio, cor, brilho = 0.25) {
    desenharMalha(ctxAtivo.malhas.esfera, cor, x, y, z, raio * 2, raio * 2, raio * 2, brilho, 0.0, 1.0);
}

const COR = {
    metal: [0.78, 0.82, 0.86],
    aluminio: [0.77, 0.81, 0.86],
    aluminioEsc: [0.56, 0.60, 0.67],
    grafite: [0.24, 0.26, 0.30],
    cromo: [0.89, 0.92, 0.97],
    ouro: [0.88, 0.72, 0.22],
    cobre: [0.82, 0.45, 0.22],
    pcbAzul: [0.06, 0.32, 0.68],
    pcbTeal: [0.04, 0.46, 0.56],
    pcbVermelho: [0.76, 0.11, 0.13],
    pcbVerde: [0.08, 0.48, 0.24],
    pcbPreto: [0.14, 0.15, 0.18],
    chip: [0.18, 0.19, 0.22],
    cavidade: [0.05, 0.05, 0.07],
    borracha: [0.17, 0.18, 0.20],
    cravo: [0.12, 0.13, 0.15],
    amareloTT: [0.96, 0.76, 0.06]
};

// ================= MODELOS 3D DETALHADOS (USADOS NO ROBÔ E NO INSPETOR) =================

function desenharCelulaBateria(zLocal = 0) {
    desenharCilindroX(0, 0, zLocal, 0.15, 1.12, [0.04, 0.64, 0.44], 0.48);
    desenharCilindroX(0.565, 0, zLocal, 0.135, 0.025, [0.95, 0.96, 0.98], 0.2);
    desenharCilindroX(0.588, 0, zLocal, 0.072, 0.045, COR.cromo, 0.96);
    desenharCilindroX(-0.565, 0, zLocal, 0.135, 0.025, COR.cromo, 0.92);
}

// Cabo USB liso com cilindros e juntas, passando livre do espaçador amarelo, das baterias e da roda
function desenharCaboUsbNoRobo(yArd) {
    const xPorta = -0.224;
    const yPorta = yArd + 0.337;
    const zBackUsb = -0.583;
    const rCabo = 0.028;
    const corCabo = [0.18, 0.52, 0.92];
    const corPlug = [0.12, 0.42, 0.82];

    // Conector USB-B encaixado na porta do Arduino
    desenharCubo(xPorta, yPorta, zBackUsb - 0.012, 0.10, 0.085, 0.04, COR.cromo, 0.92);
    desenharCubo(xPorta, yPorta, zBackUsb - 0.057, 0.12, 0.105, 0.06, corPlug, 0.28);

    const zCorredor = -0.695;
    const xLateral = -0.92;
    const zFim = -1.24;

    // Trecho 1: sai reto da porta até o corredor entre Arduino e baterias
    const zPlugFim = zBackUsb - 0.082;
    desenharCilindroZ(xPorta, yPorta, (zPlugFim + zCorredor) / 2, rCabo, Math.abs(zCorredor - zPlugFim), corCabo, 0.32);
    desenharEsfera(xPorta, yPorta, zCorredor, rCabo, corCabo, 0.32);

    // Trecho 2: segue reto para a esquerda em frente às baterias e ao espaçador amarelo
    desenharCilindroX((xPorta + xLateral) / 2, yPorta, zCorredor, rCabo, Math.abs(xLateral - xPorta), corCabo, 0.32);
    desenharEsfera(xLateral, yPorta, zCorredor, rCabo, corCabo, 0.32);

    // Trecho 3: segue para trás entre o espaçador (-0.83) e a face interna da roda (-1.00)
    desenharCilindroZ(xLateral, yPorta, (zCorredor + zFim) / 2, rCabo, Math.abs(zFim - zCorredor), corCabo, 0.32);

    // Ponta USB-A livre na traseira esquerda
    desenharCubo(xLateral, yPorta, zFim - 0.07, 0.14, 0.07, 0.15, corPlug, 0.28);
    desenharCubo(xLateral, yPorta, zFim - 0.19, 0.11, 0.048, 0.10, COR.cromo, 0.92);
}

function desenharPecaDetalhada3D(id) {
    switch (id) {
        case 'chassi':
            desenharCubo(0, 0, -0.35, 1.95, 0.10, 2.00, [0.15, 0.16, 0.19], 0.35);
            desenharCubo(0, 0, 0.80, 1.72, 0.10, 0.35, [0.15, 0.16, 0.19], 0.35);
            desenharCubo(0, 0, 1.10, 1.35, 0.10, 0.28, [0.15, 0.16, 0.19], 0.35);
            desenharCubo(0, 0, 1.33, 0.85, 0.10, 0.20, [0.15, 0.16, 0.19], 0.35);
            [[-0.75,-0.95],[0.75,-0.95],[-0.75,0.45],[0.75,0.45],[0,1.15]].forEach(([x,z]) => {
                desenharCilindroY(x, 0.052, z, 0.07, 0.015, COR.metal, 0.7);
                desenharCilindroY(x, 0.056, z, 0.04, 0.015, COR.cavidade, 0.0);
            });
            desenharCubo(0, 0.052, -0.25, 0.72, 0.015, 0.10, COR.cavidade, 0.0);
            desenharCubo(0, 0.052, 0.20, 0.72, 0.015, 0.10, COR.cavidade, 0.0);
            break;

        case 'chassiSuperior':
            [[-0.78, 0.55], [0.78, 0.55], [-0.78, -0.85], [0.78, -0.85]].forEach(([x, z]) => {
                desenharCilindroY(x, -0.25, z, 0.05, 0.68, COR.ouro, 0.85);
                desenharCilindroY(x, 0.15, z, 0.075, 0.035, COR.cromo, 0.9);
            });
            desenharCubo(0, 0.10, -0.15, 1.80, 0.09, 1.85, [0.18, 0.19, 0.23], 0.35);
            desenharCubo(0, 0.10, 0.92, 1.40, 0.09, 0.32, [0.18, 0.19, 0.23], 0.35);
            break;

        case 'motores':
            desenharCubo(0, 0, 0.12, 0.38, 0.40, 0.90, COR.amareloTT, 0.25);
            desenharCubo(0, 0.22, 0.15, 0.10, 0.09, 0.46, COR.amareloTT, 0.25);
            desenharCubo(0, -0.22, 0.15, 0.10, 0.09, 0.46, COR.amareloTT, 0.25);
            desenharCilindroX(0, 0.12, -0.16, 0.04, 0.40, COR.cavidade, 0.0);
            desenharCilindroX(0, -0.12, -0.16, 0.04, 0.40, COR.cavidade, 0.0);
            desenharCilindroZ(0, 0, -0.48, 0.17, 0.34, COR.metal, 0.88);
            desenharCilindroZ(0, 0, -0.66, 0.16, 0.06, COR.chip, 0.12);
            desenharCubo(-0.07, 0.16, -0.68, 0.04, 0.11, 0.03, COR.cobre, 0.75);
            desenharCubo(0.07, 0.16, -0.68, 0.04, 0.11, 0.03, COR.cobre, 0.75);
            desenharCilindroX(0, 0.04, 0.30, 0.07, 0.76, [0.95, 0.96, 0.98], 0.25);
            break;

        case 'rodas': {
            // Pneu oco de borracha + 20 pares de cravos escalonados ao redor da banda
            desenharMalha(ctxAtivo.malhas.pneu, COR.borracha, 0, 0, 0, 1, 1, 1, 0.06, 0.0, 1.0);
            const numCravos = 20;
            for (let k = 0; k < numCravos; k++) {
                const a1 = (k / numCravos) * Math.PI * 2;
                const a2 = ((k + 0.5) / numCravos) * Math.PI * 2;
                desenharCuboR( 0.088, Math.cos(a1) * 0.578, Math.sin(a1) * 0.578, 0.135, 0.036, 0.064, a1, 0, 0, COR.cravo, 0.04);
                desenharCuboR(-0.088, Math.cos(a2) * 0.578, Math.sin(a2) * 0.578, 0.135, 0.036, 0.064, a2, 0, 0, COR.cravo, 0.04);
            }

            // Aro amarelo verdadeiramente vazado (deep-dish) + anel beadlock prateado
            desenharMalha(ctxAtivo.malhas.aroRoda, COR.amareloTT, 0, 0, 0, 1, 1, 1, 0.38, 0.0, 1.0);
            desenharMalha(ctxAtivo.malhas.aroLip, COR.aluminioEsc, 0, 0, 0, 1, 1, 1, 0.78, 0.0, 1.0);

            // 12 parafusos cromados no anel beadlock
            for (let b = 0; b < 12; b++) {
                const ang = (b / 12) * Math.PI * 2;
                desenharCilindroX(0.198, Math.cos(ang) * 0.408, Math.sin(ang) * 0.408, 0.013, 0.016, COR.cromo, 0.94);
            }

            // 6 raios duplos em V inclinados para dentro (vazão real e profundidade)
            const rMid = 0.260;
            const xMid = 0.066;
            const dxR = 0.096;
            const drR = 0.232;
            const dtR = 0.040;
            const compRaio = Math.hypot(dxR, drR, dtR);
            const angDish = Math.atan2(dxR, Math.hypot(drR, dtR));
            const angSplay = Math.atan2(dtR, drR);

            for (let r = 0; r < 6; r++) {
                const angBase = (r / 6) * Math.PI * 2;
                const ca = Math.cos(angBase), sa = Math.sin(angBase);
                [-1, 1].forEach(lado => {
                    const tMid = lado * 0.052;
                    const py = rMid * ca - tMid * sa;
                    const pz = rMid * sa + tMid * ca;
                    desenharCuboR(
                        xMid, py, pz,
                        0.052, compRaio, 0.034,
                        angBase + lado * angSplay, 0, -angDish,
                        COR.amareloTT, 0.38
                    );
                });
            }

            // Cubo central rebaixado, colar de alumínio, 6 porcas e furo do eixo
            desenharMalha(ctxAtivo.malhas.hubRoda, COR.amareloTT, 0, 0, 0, 1, 1, 1, 0.38, 0.0, 1.0);
            desenharMalha(ctxAtivo.malhas.hubCollar, COR.aluminio, 0, 0, 0, 1, 1, 1, 0.82, 0.0, 1.0);
            for (let p = 0; p < 6; p++) {
                const ang = (p / 6) * Math.PI * 2 + Math.PI / 6;
                desenharCilindroX(0.072, Math.cos(ang) * 0.122, Math.sin(ang) * 0.122, 0.017, 0.022, COR.cromo, 0.94);
            }
            desenharCilindroX(0.005, 0, 0, 0.063, 0.095, COR.cavidade, 0.0);
            desenharCilindroX(0.046, 0, 0, 0.026, 0.018, COR.metal, 0.90);
            break;
        }

        case 'rodaBoba':
            desenharCubo(0, 0.22, 0, 0.50, 0.07, 0.50, COR.metal, 0.82);
            [[-0.17,-0.17],[0.17,-0.17],[-0.17,0.17],[0.17,0.17]].forEach(([x,z]) => {
                desenharCilindroY(x, 0.26, z, 0.038, 0.035, COR.cromo, 0.92);
            });
            desenharCilindroY(0, 0.08, 0, 0.22, 0.22, COR.metal, 0.78);
            desenharCilindroY(0, -0.02, 0, 0.23, 0.04, COR.cromo, 0.9);
            desenharEsfera(0, -0.10, 0, 0.19, COR.cromo, 0.96);
            break;

        case 'encoders':
            desenharCilindroX(0, 0, 0, 0.44, 0.05, COR.chip, 0.2);
            desenharCilindroX(0, 0, 0, 0.13, 0.08, COR.metal, 0.75);
            desenharCilindroX(0, 0, 0, 0.05, 0.09, COR.cavidade, 0.0);
            for (let k = 0; k < 12; k++) {
                const ang = (k / 12) * Math.PI * 2;
                desenharCuboR(0, Math.cos(ang) * 0.32, Math.sin(ang) * 0.32, 0.06, 0.085, 0.038, ang, 0, 0, [0.88, 0.90, 0.94], 0.1);
            }
            break;

        case 'fixadores':
            desenharCilindroY(-0.26, 0, 0, 0.05, 0.48, COR.metal, 0.85);
            desenharCilindroY(-0.26, 0.26, 0, 0.105, 0.09, COR.cromo, 0.92);
            desenharCubo(-0.26, 0.31, 0, 0.12, 0.015, 0.025, COR.cavidade, 0.0);
            desenharCilindroY(0, 0, 0, 0.085, 0.50, COR.ouro, 0.88);
            desenharCilindroY(0, 0.26, 0, 0.04, 0.02, COR.cavidade, 0.0);
            desenharCilindroY(0.26, -0.08, 0, 0.115, 0.10, COR.metal, 0.85);
            desenharCilindroY(0.26, 0.12, 0, 0.115, 0.10, COR.metal, 0.85);
            break;

        case 'arduino':
            desenharCubo(0, -0.05, 0, 0.96, 0.075, 1.16, COR.pcbTeal, 0.28);
            desenharCubo(-0.26, 0.09, -0.48, 0.25, 0.21, 0.28, COR.cromo, 0.92);
            desenharCubo(-0.26, 0.09, -0.615, 0.17, 0.14, 0.03, COR.cavidade, 0.0);
            desenharCubo(0.30, 0.07, -0.46, 0.19, 0.19, 0.25, COR.chip, 0.18);
            desenharCilindroZ(0.30, 0.07, -0.585, 0.06, 0.02, COR.cavidade, 0.0);
            desenharCubo(0.14, 0.01, 0.16, 0.19, 0.05, 0.58, COR.pcbPreto, 0.12);
            desenharCubo(0.14, 0.05, 0.16, 0.16, 0.055, 0.54, COR.chip, 0.18);
            desenharCubo(0.05, 0.01, 0.16, 0.03, 0.05, 0.52, COR.cromo, 0.9);
            desenharCubo(0.23, 0.01, 0.16, 0.03, 0.05, 0.52, COR.cromo, 0.9);
            desenharCubo(-0.41, 0.06, 0.05, 0.09, 0.15, 0.84, COR.pcbPreto, 0.15);
            desenharCubo(-0.41, 0.14, 0.05, 0.04, 0.01, 0.78, COR.cavidade, 0.0);
            desenharCubo(0.41, 0.06, 0.05, 0.09, 0.15, 0.84, COR.pcbPreto, 0.15);
            desenharCubo(0.41, 0.14, 0.05, 0.04, 0.01, 0.78, COR.cavidade, 0.0);
            desenharCubo(-0.10, 0.02, -0.08, 0.08, 0.06, 0.19, COR.cromo, 0.95);
            desenharCubo(-0.36, 0.02, -0.45, 0.10, 0.06, 0.10, [0.90, 0.92, 0.95], 0.3);
            desenharCubo(-0.36, 0.06, -0.45, 0.055, 0.04, 0.055, [0.88, 0.18, 0.18], 0.35);
            desenharCubo(-0.10, 0.005, 0.35, 0.045, 0.03, 0.045, [0.15, 0.95, 0.30], 0.5);
            desenharCubo(-0.10, 0.005, 0.25, 0.045, 0.03, 0.045, [0.98, 0.72, 0.10], 0.5);
            desenharCubo(0.0, 0.05, 0.48, 0.13, 0.11, 0.08, COR.ouro, 0.88);
            break;

        case 'ponteH':
            desenharCubo(0, -0.14, 0, 0.90, 0.075, 0.90, COR.pcbVermelho, 0.28);
            desenharCubo(0, 0.09, -0.04, 0.44, 0.40, 0.09, COR.metal, 0.92);
            [-0.18, -0.06, 0.06, 0.18].forEach(x => {
                desenharCubo(x, 0.09, -0.19, 0.045, 0.40, 0.25, COR.cromo, 0.92);
            });
            desenharCubo(0, 0.05, 0.04, 0.30, 0.24, 0.09, COR.chip, 0.18);
            desenharCubo(-0.35, -0.01, 0.06, 0.17, 0.20, 0.30, [0.10, 0.40, 0.85], 0.28);
            desenharCilindroY(-0.35, 0.10, 0.00, 0.04, 0.02, COR.cromo, 0.9);
            desenharCilindroY(-0.35, 0.10, 0.12, 0.04, 0.02, COR.cromo, 0.9);
            desenharCubo(0.35, -0.01, 0.06, 0.17, 0.20, 0.30, [0.10, 0.40, 0.85], 0.28);
            desenharCilindroY(0.35, 0.10, 0.00, 0.04, 0.02, COR.cromo, 0.9);
            desenharCilindroY(0.35, 0.10, 0.12, 0.04, 0.02, COR.cromo, 0.9);
            desenharCubo(-0.10, -0.01, 0.35, 0.36, 0.20, 0.17, [0.10, 0.40, 0.85], 0.28);
            [-0.20, -0.10, 0.00].forEach(x => desenharCilindroY(x, 0.10, 0.35, 0.038, 0.02, COR.cromo, 0.9));
            desenharCilindroY(-0.26, 0.01, 0.24, 0.08, 0.24, COR.chip, 0.3);
            desenharCilindroY(-0.26, 0.135, 0.24, 0.072, 0.015, COR.cromo, 0.92);
            desenharCilindroY(0.24, 0.01, 0.24, 0.08, 0.24, COR.chip, 0.3);
            desenharCilindroY(0.24, 0.135, 0.24, 0.072, 0.015, COR.cromo, 0.92);
            break;

        case 'sensorShield':
            desenharCubo(0, -0.05, 0, 0.94, 0.075, 1.04, COR.pcbAzul, 0.28);
            desenharCubo(-0.28, 0.05, 0.0, 0.075, 0.14, 0.72, COR.chip, 0.15);
            desenharCubo(-0.18, 0.05, 0.0, 0.075, 0.14, 0.72, [0.85, 0.15, 0.15], 0.25);
            desenharCubo(-0.08, 0.05, 0.0, 0.075, 0.14, 0.72, COR.amareloTT, 0.28);
            desenharCubo(0.24, 0.05, 0.05, 0.18, 0.13, 0.56, COR.ouro, 0.85);
            desenharCubo(0.24, 0.06, -0.36, 0.24, 0.18, 0.17, [0.10, 0.45, 0.90], 0.28);
            desenharCubo(-0.30, 0.04, -0.40, 0.10, 0.09, 0.10, [0.88, 0.20, 0.20], 0.3);
            break;

        case 'pca9685':
            desenharCubo(0, -0.05, 0, 0.44, 0.075, 1.00, COR.pcbAzul, 0.28);
            desenharCubo(-0.10, 0.05, 0.04, 0.065, 0.14, 0.78, COR.amareloTT, 0.28);
            desenharCubo(0.0, 0.05, 0.04, 0.065, 0.14, 0.78, [0.85, 0.16, 0.16], 0.25);
            desenharCubo(0.10, 0.05, 0.04, 0.065, 0.14, 0.78, COR.chip, 0.15);
            desenharCubo(-0.08, 0.06, -0.40, 0.22, 0.18, 0.17, COR.pcbVerde, 0.25);
            desenharCilindroY(0.12, 0.08, -0.40, 0.075, 0.20, COR.chip, 0.3);
            desenharCilindroY(0.12, 0.185, -0.40, 0.065, 0.015, COR.cromo, 0.9);
            break;

        case 'caboUsb':
            desenharCilindroZ(0, 0, 0, 0.06, 0.76, [0.18, 0.52, 0.92], 0.32);
            desenharCubo(0, 0, 0.44, 0.19, 0.17, 0.22, [0.12, 0.42, 0.82], 0.28);
            desenharCubo(0, 0, 0.62, 0.14, 0.13, 0.15, COR.cromo, 0.92);
            desenharCubo(0, 0, 0.695, 0.09, 0.08, 0.02, COR.cavidade, 0.0);
            desenharCubo(0, 0, -0.44, 0.23, 0.11, 0.22, [0.12, 0.42, 0.82], 0.28);
            desenharCubo(0, 0, -0.62, 0.18, 0.07, 0.15, COR.cromo, 0.92);
            break;

        case 'suporteBateria':
            desenharCubo(0, -0.11, 0, 1.34, 0.06, 0.68, COR.pcbPreto, 0.18);
            desenharCubo(0, 0.04, -0.32, 1.34, 0.28, 0.055, COR.pcbPreto, 0.18);
            desenharCubo(0, 0.04, 0.32, 1.34, 0.28, 0.055, COR.pcbPreto, 0.18);
            desenharCubo(-0.65, 0.04, 0, 0.055, 0.28, 0.68, COR.pcbPreto, 0.18);
            desenharCubo(0.65, 0.04, 0, 0.055, 0.28, 0.68, COR.pcbPreto, 0.18);
            desenharCubo(0, 0.03, 0, 1.24, 0.24, 0.045, [0.20, 0.21, 0.25], 0.18);
            [-0.16, 0.16].forEach(z => {
                desenharCilindroX(-0.56, 0.03, z, 0.075, 0.12, COR.cromo, 0.92);
                desenharCubo(0.59, 0.03, z, 0.035, 0.16, 0.15, COR.cromo, 0.92);
            });
            break;

        case 'baterias':
            desenharCelulaBateria(-0.16);
            desenharCelulaBateria(0.16);
            break;

        case 'bateriaUnica':
            desenharCelulaBateria(0);
            break;

        case 'chaveLiga':
            desenharCubo(0, -0.02, 0, 0.35, 0.34, 0.46, COR.pcbPreto, 0.22);
            desenharCubo(0, 0.15, 0, 0.44, 0.06, 0.56, COR.chip, 0.22);
            desenharCubo(0, 0.24, 0.04, 0.25, 0.15, 0.34, [0.86, 0.14, 0.14], 0.45);
            desenharCubo(0, -0.25, -0.10, 0.13, 0.18, 0.03, COR.metal, 0.88);
            desenharCubo(0, -0.25, 0.10, 0.13, 0.18, 0.03, COR.metal, 0.88);
            break;

        case 'conectorP4':
            desenharCilindroZ(0, 0, 0.14, 0.145, 0.40, COR.pcbPreto, 0.28);
            desenharCilindroZ(0, 0, -0.22, 0.095, 0.34, COR.cromo, 0.96);
            desenharCilindroZ(0, 0, -0.40, 0.048, 0.04, COR.cavidade, 0.0);
            desenharCilindroZ(0, 0, 0.40, 0.065, 0.18, COR.chip, 0.15);
            break;

        case 'stepDown':
            desenharCubo(0, -0.06, 0, 0.54, 0.075, 0.80, COR.pcbAzul, 0.28);
            desenharCubo(-0.10, 0.07, -0.16, 0.23, 0.20, 0.23, COR.chip, 0.22);
            desenharCubo(0.12, 0.07, 0.16, 0.16, 0.20, 0.16, [0.10, 0.45, 0.95], 0.32);
            desenharCilindroY(0.12, 0.18, 0.16, 0.045, 0.04, COR.ouro, 0.92);
            desenharCilindroY(0.12, 0.05, -0.18, 0.085, 0.17, COR.cromo, 0.88);
            desenharCilindroY(-0.12, 0.05, 0.18, 0.085, 0.17, COR.cromo, 0.88);
            break;

        case 'jumpers':
            const coresJ = [[0.92,0.18,0.18],[0.96,0.58,0.08],[0.14,0.74,0.34],[0.18,0.48,0.94],[0.62,0.22,0.88]];
            coresJ.forEach((cor, i) => {
                const x = -0.32 + i * 0.16;
                desenharCilindroZ(x, 0, 0, 0.034, 0.88, cor, 0.28);
                desenharCubo(x, 0, 0.50, 0.09, 0.09, 0.17, COR.pcbPreto, 0.18);
                desenharCubo(x, 0, -0.50, 0.09, 0.09, 0.17, COR.pcbPreto, 0.18);
                desenharCilindroZ(x, 0, 0.63, 0.016, 0.11, COR.cromo, 0.92);
                desenharCilindroZ(x, 0, -0.63, 0.016, 0.11, COR.cromo, 0.92);
            });
            break;

        case 'protoboard':
            desenharCubo(0, 0, 0, 0.58, 0.16, 0.88, [0.95, 0.96, 0.98], 0.22);
            desenharCubo(0, 0.078, 0, 0.07, 0.025, 0.86, [0.76, 0.80, 0.86], 0.1);
            for (let row = -3; row <= 3; row++) {
                [-0.19, -0.11, 0.11, 0.19].forEach(col => {
                    desenharCubo(col, 0.083, row * 0.105, 0.038, 0.01, 0.038, COR.cavidade, 0.0);
                });
            }
            break;

        case 'fitaDuplaFace':
            desenharCilindroY(0, 0, 0, 0.52, 0.24, [0.14, 0.68, 0.32], 0.38);
            desenharCilindroY(0, 0, 0, 0.30, 0.25, [0.94, 0.95, 0.97], 0.15);
            desenharCilindroY(0, 0, 0, 0.23, 0.26, [0.76, 0.79, 0.84], 0.1);
            break;

        case 'garra': {
            desenharCubo(0, -0.085, -0.20, 0.72, 0.042, 0.40, COR.aluminio, 0.74);
            desenharCubo(0,  0.085, -0.18, 0.68, 0.042, 0.34, COR.aluminio, 0.74);
            desenharCubo(0, -0.085,  0.03, 0.28, 0.042, 0.15, COR.aluminio, 0.74);
            desenharCubo(0,  0.085,  0.03, 0.28, 0.042, 0.15, COR.aluminio, 0.74);

            desenharCubo(0, 0.0, -0.41, 0.58, 0.21, 0.042, COR.aluminioEsc, 0.72);
            [[-0.20, 0.055], [0.20, 0.055], [-0.20, -0.055], [0.20, -0.055]].forEach(([x, y]) => {
                desenharCilindroZ(x, y, -0.435, 0.028, 0.024, COR.cromo, 0.94);
            });

            [[-0.29, -0.28], [0.29, -0.28]].forEach(([x, z]) => {
                desenharCilindroY(x, 0, z, 0.030, 0.14, COR.cromo, 0.92);
                desenharCilindroY(x,  0.112, z, 0.034, 0.02, COR.cromo, 0.95);
                desenharCilindroY(x, -0.112, z, 0.034, 0.02, COR.cromo, 0.95);
            });
            [[-0.14, -0.34], [0.14, -0.34]].forEach(([x, z]) => {
                desenharCilindroY(x, 0, z, 0.026, 0.14, COR.aluminioEsc, 0.82);
            });

            desenharCubo(0.155, 0.194, -0.14, 0.21, 0.175, 0.28, COR.grafite, 0.45);
            desenharCubo(0.155, 0.145, -0.14, 0.22, 0.024, 0.36, COR.aluminio, 0.76);
            desenharCilindroY(0.155, 0.160, -0.30, 0.018, 0.018, COR.cromo, 0.94);
            desenharCilindroY(0.155, 0.160,  0.02, 0.018, 0.018, COR.cromo, 0.94);
            desenharCilindroY(0.155, 0.115, -0.06, 0.068, 0.045, COR.cromo, 0.92);
            desenharCilindroY(0.155, 0.292, -0.06, 0.062, 0.025, COR.aluminio, 0.84);
            desenharCilindroY(0.155, 0.306, -0.06, 0.022, 0.012, COR.cromo, 0.96);

            desenharCilindroY(-0.155, 0.115, -0.06, 0.044, 0.032, COR.cromo, 0.95);
            desenharCilindroY(-0.155, 0.132, -0.06, 0.020, 0.010, COR.cavidade, 0.0);

            [-1, 1].forEach(lado => {
                const gx = lado * 0.155;
                const gz = -0.06;
                desenharCilindroY(gx, 0, gz, 0.128, 0.095, COR.aluminioEsc, 0.78);
                desenharCilindroY(gx, 0, gz, 0.082, 0.115, COR.aluminio, 0.80);
                desenharCilindroY(gx, 0, gz, 0.030, 0.220, COR.cromo, 0.94);
                const fase = lado === 1 ? 0.5 : 0.0;
                for (let t = 0; t < 10; t++) {
                    const ang = ((t + fase) / 10) * Math.PI * 2;
                    desenharCuboR(
                        gx + Math.sin(ang) * 0.146, 0, gz + Math.cos(ang) * 0.146,
                        0.036, 0.088, 0.048,
                        0, ang, 0,
                        COR.aluminio, 0.78
                    );
                }
            });

            [-1, 1].forEach(lado => {
                const angBraco = lado * Math.atan2(0.195, 0.260);
                const compBraco = Math.hypot(0.195, 0.260);
                desenharCuboR(lado * 0.2525,  0.056, 0.070, 0.076, 0.032, compBraco + 0.05, 0, angBraco, 0, COR.aluminio, 0.76);
                desenharCuboR(lado * 0.2525, -0.056, 0.070, 0.076, 0.032, compBraco + 0.05, 0, angBraco, 0, COR.aluminio, 0.76);
                desenharCilindroY(lado * 0.350, 0, 0.200, 0.032, 0.165, COR.cromo, 0.94);

                desenharCuboR(lado * 0.1655, 0, 0.195, 0.046, 0.044, compBraco + 0.04, 0, angBraco, 0, COR.aluminioEsc, 0.80);
                desenharCilindroY(lado * 0.068, 0, 0.065, 0.028, 0.225, COR.cromo, 0.94);
                desenharCilindroY(lado * 0.263, 0, 0.325, 0.028, 0.160, COR.cromo, 0.94);

                const angPulso = -lado * Math.atan2(0.087, 0.125);
                const compPulso = Math.hypot(0.087, 0.125);
                desenharCuboR(lado * 0.306,  0.056, 0.262, 0.066, 0.032, compPulso + 0.05, 0, angPulso, 0, COR.aluminio, 0.76);
                desenharCuboR(lado * 0.306, -0.056, 0.262, 0.066, 0.032, compPulso + 0.05, 0, angPulso, 0, COR.aluminio, 0.76);
                desenharCuboR(lado * 0.306,  0.000, 0.262, 0.042, 0.086, compPulso * 0.75, 0, angPulso, 0, COR.aluminioEsc, 0.74);

                const angGarra = -lado * Math.atan2(0.150, 0.400);
                const compGarra = Math.hypot(0.150, 0.400);
                const fx = Math.sin(angGarra), fz = Math.cos(angGarra);
                const rx = Math.cos(angGarra), rz = -Math.sin(angGarra);
                const midX = lado * 0.265, midZ = 0.400;

                desenharCuboR(midX,  0.048, midZ, 0.062, 0.026, compGarra, 0, angGarra, 0, COR.aluminio, 0.78);
                desenharCuboR(midX, -0.048, midZ, 0.062, 0.026, compGarra, 0, angGarra, 0, COR.aluminio, 0.78);
                desenharCuboR(
                    midX + lado * 0.020 * rx, 0, midZ + lado * 0.020 * rz,
                    0.022, 0.072, compGarra * 0.92,
                    0, angGarra, 0,
                    COR.aluminioEsc, 0.76
                );

                const angBico = -lado * Math.atan2(0.065, 0.070);
                const compBico = Math.hypot(0.065, 0.070);
                desenharCuboR(lado * 0.158, 0, 0.635, 0.052, 0.118, compBico + 0.02, 0, angBico, 0, COR.cromo, 0.88);

                desenharCuboR(
                    midX - lado * 0.031 * rx, 0, midZ - lado * 0.031 * rz,
                    0.014, 0.096, 0.28,
                    0, angGarra, 0,
                    COR.borracha, 0.10
                );
                [-0.06, 0.01, 0.08, 0.15].forEach(s => {
                    desenharCuboR(
                        midX + fx * s - lado * 0.039 * rx,
                        0,
                        midZ + fz * s - lado * 0.039 * rz,
                        0.024, 0.112, 0.024,
                        0, angGarra + lado * 0.28, 0,
                        COR.cromo, 0.88
                    );
                });
            });
            break;
        }

        case 'servo':
            desenharCubo(0, -0.06, 0, 0.33, 0.44, 0.52, [0.12, 0.44, 0.92], 0.42);
            desenharCubo(0, 0.08, 0, 0.35, 0.055, 0.74, [0.12, 0.44, 0.92], 0.42);
            desenharCilindroY(0, 0.20, 0.10, 0.135, 0.11, [0.12, 0.44, 0.92], 0.42);
            desenharCilindroY(0, 0.28, 0.10, 0.075, 0.09, [0.95, 0.96, 0.98], 0.25);
            desenharCubo(0, 0.32, 0.22, 0.095, 0.045, 0.36, [0.95, 0.96, 0.98], 0.25);
            desenharCilindroY(0, 0.35, 0.10, 0.032, 0.025, COR.cromo, 0.92);
            break;

        case 'faroisLed':
            desenharCubo(0, 0, -0.10, 0.29, 0.25, 0.26, COR.pcbPreto, 0.22);
            desenharCilindroZ(0, 0, 0.05, 0.145, 0.07, COR.cromo, 0.92);
            desenharEsfera(0, 0, 0.13, 0.135, [1.0, 0.96, 0.72], 0.88);
            break;

        case 'lanternaLed':
            desenharCubo(0, 0, -0.10, 0.29, 0.25, 0.26, COR.pcbPreto, 0.22);
            desenharCilindroZ(0, 0, 0.05, 0.145, 0.07, COR.cromo, 0.92);
            desenharEsfera(0, 0, 0.13, 0.135, [0.95, 0.18, 0.18], 0.88);
            break;

        case 'buzzer':
            desenharCilindroY(0, 0, 0, 0.29, 0.30, COR.pcbPreto, 0.28);
            desenharCilindroY(0, 0.155, 0, 0.08, 0.02, COR.cavidade, 0.0);
            desenharCilindroY(-0.09, -0.23, 0, 0.02, 0.19, COR.cromo, 0.92);
            desenharCilindroY(0.09, -0.21, 0, 0.02, 0.15, COR.cromo, 0.92);
            break;

        case 'displayOled':
            desenharCubo(0, 0, 0, 0.72, 0.54, 0.075, COR.pcbAzul, 0.28);
            desenharCubo(0, -0.02, 0.048, 0.62, 0.38, 0.04, [0.03, 0.05, 0.09], 0.75);
            desenharCubo(0, 0.09, 0.072, 0.44, 0.032, 0.01, [0.98, 0.84, 0.18], 0.5);
            desenharCubo(-0.05, 0.01, 0.072, 0.34, 0.026, 0.01, [0.22, 0.78, 0.98], 0.5);
            desenharCubo(-0.08, -0.06, 0.072, 0.28, 0.026, 0.01, [0.22, 0.78, 0.98], 0.5);
            [-0.12, -0.04, 0.04, 0.12].forEach(x => {
                desenharCilindroY(x, 0.31, 0, 0.018, 0.13, COR.ouro, 0.92);
            });
            break;

        case 'ultrassonico':
            desenharCubo(0, 0, -0.06, 1.08, 0.46, 0.075, COR.pcbAzul, 0.28);
            [-0.29, 0.29].forEach(x => {
                desenharCilindroZ(x, 0, 0.10, 0.195, 0.28, COR.cromo, 0.92);
                desenharCilindroZ(x, 0, 0.14, 0.15, 0.22, COR.cavidade, 0.1);
                desenharCilindroZ(x, 0, 0.22, 0.055, 0.04, COR.metal, 0.85);
            });
            desenharCubo(0, 0.13, 0.02, 0.15, 0.085, 0.08, COR.cromo, 0.95);
            [-0.12, -0.04, 0.04, 0.12].forEach(x => {
                desenharCilindroY(x, -0.29, -0.06, 0.018, 0.17, COR.ouro, 0.92);
            });
            break;

        case 'sensorLinha':
            desenharCubo(0, 0, 0, 0.35, 0.075, 0.66, COR.pcbAzul, 0.28);
            desenharCubo(0, 0.08, 0.20, 0.25, 0.11, 0.17, COR.pcbPreto, 0.22);
            desenharEsfera(-0.06, 0.13, 0.20, 0.052, [0.18, 0.48, 0.96], 0.7);
            desenharEsfera(0.06, 0.13, 0.20, 0.052, [0.06, 0.06, 0.08], 0.7);
            desenharCubo(0, 0.08, -0.05, 0.15, 0.11, 0.15, [0.10, 0.45, 0.95], 0.32);
            break;

        case 'sensorObstaculoIR':
            desenharCubo(0, 0, 0, 0.33, 0.075, 0.68, COR.pcbAzul, 0.28);
            desenharCilindroZ(-0.07, 0.04, 0.39, 0.052, 0.20, [0.92, 0.95, 0.98], 0.75);
            desenharCilindroZ(0.07, 0.04, 0.39, 0.052, 0.20, COR.pcbPreto, 0.65);
            desenharCubo(0, 0.08, -0.06, 0.15, 0.11, 0.15, [0.10, 0.45, 0.95], 0.32);
            break;

        case 'sensorCor':
            desenharCubo(0, 0, 0, 0.56, 0.075, 0.56, COR.pcbAzul, 0.28);
            desenharCubo(0, 0.07, 0, 0.19, 0.07, 0.19, COR.chip, 0.4);
            [[-0.17,-0.17],[0.17,-0.17],[-0.17,0.17],[0.17,0.17]].forEach(([x,z]) => {
                desenharEsfera(x, 0.08, z, 0.058, [1.0, 0.98, 0.88], 0.88);
            });
            break;

        case 'giroscopio':
            desenharCubo(0, 0, 0, 0.44, 0.07, 0.58, COR.pcbAzul, 0.28);
            desenharCubo(0, 0.05, 0, 0.14, 0.04, 0.14, COR.chip, 0.25);
            for (let i = -3; i <= 3; i++) {
                desenharCilindroY(i * 0.05, 0.05, -0.22, 0.016, 0.12, COR.ouro, 0.92);
            }
            break;

        case 'bluetooth':
            desenharCubo(0, 0, 0, 0.39, 0.66, 0.07, COR.pcbTeal, 0.28);
            desenharCubo(0, 0.08, 0.05, 0.29, 0.39, 0.05, COR.pcbVerde, 0.22);
            desenharCubo(0, 0.20, 0.08, 0.20, 0.10, 0.018, COR.ouro, 0.88);
            for (let i = -2; i <= 2; i++) {
                desenharCilindroY(i * 0.06, -0.37, 0, 0.016, 0.15, COR.ouro, 0.92);
            }
            break;

        case 'wifiEsp':
            desenharCubo(0, 0, 0, 0.37, 0.56, 0.07, COR.pcbPreto, 0.28);
            desenharCubo(0, 0.14, 0.04, 0.26, 0.14, 0.018, COR.ouro, 0.88);
            desenharCubo(0, -0.06, 0.048, 0.15, 0.15, 0.035, COR.chip, 0.22);
            break;

        case 'sensorIR':
            desenharCubo(0, 0.04, 0, 0.27, 0.32, 0.22, COR.pcbPreto, 0.32);
            desenharEsfera(0, 0.04, 0.11, 0.105, [0.05, 0.05, 0.07], 0.78);
            [-0.08, 0, 0.08].forEach(x => {
                desenharCilindroY(x, -0.21, 0, 0.018, 0.23, COR.cromo, 0.92);
            });
            break;

        default:
            desenharCubo(0, 0, 0, 0.5, 0.5, 0.5, COR.pcbAzul, 0.22);
    }
}

// ================= CENA DO QUADRO DE PEÇA ISOLADA =================

function obterZoomPeca(id) {
    const grandes = ['chassi', 'chassiSuperior'];
    const medias = ['motores', 'rodas', 'garra', 'suporteBateria', 'baterias', 'arduino', 'sensorShield', 'ponteH', 'ultrassonico', 'fitaDuplaFace', 'jumpers'];
    if (grandes.includes(id)) return 8.2;
    if (medias.includes(id)) return 4.4;
    return 3.0;
}

function desenharCenaPecaIsolada() {
    if (!ctxPeca) return;
    ctxAtivo = ctxPeca;
    const { gl, canvas } = ctxPeca;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.92, 0.94, 0.97, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const zoom = obterZoomPeca(pecaInspecaoId) * fatorZoomPeca;
    aplicarCamera(ctxPeca, pecaRotX, pecaRotY, zoom, 0.0);

    desenharPecaDetalhada3D(pecaInspecaoId);
}

// ================= CENA PRINCIPAL DO ROBÔ COMPLETO =================

function desenharCena3D() {
    if (!ctxPrincipal) return;
    ctxAtivo = ctxPrincipal;
    const { gl, canvas } = ctxPrincipal;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.94, 0.96, 0.98, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    aplicarCamera(ctxPrincipal, rotacaoX, rotacaoY, zoomPrincipal, -0.05);

    // Grade do chão
    for (let i = -3; i <= 3; i++) {
        desenharCubo(i, -0.66, 0, 0.015, 0.004, 6, [0.84, 0.87, 0.92], 0.0);
        desenharCubo(0, -0.66, i, 6, 0.004, 0.015, [0.84, 0.87, 0.92], 0.0);
    }

    const temSegundoAndar = estadoPecas.chassiSuperior > 0;
    const altSegundoAndar = 0.72;
    const yOffset = (id) => (temSegundoAndar && andarPecas[id] === 2) ? altSegundoAndar : 0;

    // 1. Estrutura e Tração
    if (estadoPecas.chassi > 0) posicionarPeca('chassi', 0, 0, 0.05, 1.0);
    if (temSegundoAndar) posicionarPeca('chassiSuperior', 0, 0.62, -0.10, 1.0);
    if (estadoPecas.rodaBoba > 0) posicionarPeca('rodaBoba', 0, -0.17, 1.15, 0.56);

    const qtdMotores = estadoPecas.motores || 0;
    if (qtdMotores >= 2) {
        posicionarPeca('motores', -0.80, -0.20, -0.60, [0.80, 0.80, 0.86]);
        posicionarPeca('motores', 0.80, -0.20, -0.60, [0.80, 0.80, 0.86]);
    }
    if (qtdMotores >= 4) {
        posicionarPeca('motores', -0.80, -0.20, 0.55, [0.80, 0.80, 0.86]);
        posicionarPeca('motores', 0.80, -0.20, 0.55, [0.80, 0.80, 0.86]);
    }

    const qtdEncoders = estadoPecas.encoders || 0;
    if (qtdEncoders >= 1) posicionarPeca('encoders', -0.58, -0.16, -0.35, 0.50);
    if (qtdEncoders >= 2) posicionarPeca('encoders', 0.58, -0.16, -0.35, 0.50);
    if (qtdEncoders >= 3) posicionarPeca('encoders', -0.58, -0.16, 0.80, 0.50);
    if (qtdEncoders >= 4) posicionarPeca('encoders', 0.58, -0.16, 0.80, 0.50);

    const qtdRodas = estadoPecas.rodas || 0;
    if (qtdRodas >= 1) posicionarPeca('rodas', -1.16, -0.12, -0.35, 0.88, Math.PI);
    if (qtdRodas >= 2) posicionarPeca('rodas',  1.16, -0.12, -0.35, 0.88, 0);
    if (qtdRodas >= 3) posicionarPeca('rodas', -1.16, -0.12,  0.80, 0.88, Math.PI);
    if (qtdRodas >= 4) posicionarPeca('rodas',  1.16, -0.12,  0.80, 0.88, 0);

    // 2. Fixação e Energia
    if (estadoPecas.fixadores > 0) {
        [[-0.48, 0.25], [0.48, 0.25], [-0.48, -0.35], [0.48, -0.35]].forEach(([x, z]) => {
            desenharCilindroY(x, 0.14, z, 0.038, 0.20, COR.ouro, 0.88);
            desenharCilindroY(x, 0.25, z, 0.052, 0.025, COR.cromo, 0.92);
        });
    }
    if (estadoPecas.fitaDuplaFace > 0) {
        desenharCubo(0, 0.06, -1.02, 1.15, 0.035, 0.50, [0.14, 0.68, 0.32], 0.3);
    }

    const yBat = yOffset('suporteBateria');
    if (estadoPecas.suporteBateria >= 1) posicionarPeca('suporteBateria', 0, yBat + 0.18, -1.02, [0.96, 0.84, 0.86]);
    if (estadoPecas.suporteBateria >= 2) posicionarPeca('suporteBateria', 0, yBat + 0.44, -1.02, [0.96, 0.84, 0.86]);

    const qtdBat = estadoPecas.baterias || 0;
    if (qtdBat >= 1) posicionarPeca('bateriaUnica', 0, yBat + 0.24, -0.90, [0.96, 0.72, 0.72]);
    if (qtdBat >= 2) posicionarPeca('bateriaUnica', 0, yBat + 0.24, -1.14, [0.96, 0.72, 0.72]);
    if (qtdBat >= 3) posicionarPeca('bateriaUnica', 0, yBat + 0.50, -0.90, [0.96, 0.72, 0.72]);
    if (qtdBat >= 4) posicionarPeca('bateriaUnica', 0, yBat + 0.50, -1.14, [0.96, 0.72, 0.72]);

    const yChave = yOffset('chaveLiga');
    if (estadoPecas.chaveLiga > 0) posicionarPeca('chaveLiga', 0.78, yChave + 0.16, -1.02, 0.54);

    const yStep = yOffset('stepDown');
    if (estadoPecas.stepDown > 0) posicionarPeca('stepDown', -0.78, yStep + 0.12, -1.02, 0.54);

    // 3. Cérebro e Drivers
    const yArd = yOffset('arduino');
    if (estadoPecas.arduino > 0) posicionarPeca('arduino', 0, yArd + 0.26, -0.05, 0.86);

    const yShield = yOffset('sensorShield');
    if (estadoPecas.sensorShield > 0) posicionarPeca('sensorShield', 0, yShield + 0.42, -0.05, 0.86);

    const yPca = yOffset('pca9685');
    if (estadoPecas.pca9685 > 0) posicionarPeca('pca9685', -0.64, yPca + 0.14, -0.15, 0.62);

    if (estadoPecas.caboUsb > 0) desenharCaboUsbNoRobo(yArd);
    if (estadoPecas.conectorP4 > 0) posicionarPeca('conectorP4', 0.258, yArd + 0.32, -0.60, 0.34, 0);

    const yPonte = yOffset('ponteH');
    if (estadoPecas.ponteH > 0) posicionarPeca('ponteH', 0, yPonte + 0.22, 0.76, 0.78);

    const yProto = yOffset('protoboard');
    if (estadoPecas.protoboard >= 1) posicionarPeca('protoboard', -0.65, yProto + 0.12, 0.55, 0.62);
    if (estadoPecas.protoboard >= 2) posicionarPeca('protoboard', 0.65, yProto + 0.12, 0.55, 0.62);

    // 4. Atuadores e Luzes
    if (estadoPecas.garra > 0) posicionarPeca('garra', 0, 0.14, 1.82, 0.84);
    if (estadoPecas.servo > 0) posicionarPeca('servo', 0, 0.22, 1.25, 0.70);

    const qtdLeds = estadoPecas.faroisLed || 0;
    if (qtdLeds >= 2) {
        posicionarPeca('faroisLed', -0.52, 0.13, 1.33, 0.50);
        posicionarPeca('faroisLed', 0.52, 0.13, 1.33, 0.50);
    }
    if (qtdLeds >= 4) {
        posicionarPeca('lanternaLed', -0.52, 0.13, -1.28, 0.50, Math.PI);
        posicionarPeca('lanternaLed', 0.52, 0.13, -1.28, 0.50, Math.PI);
    }

    const yBuz = yOffset('buzzer');
    if (estadoPecas.buzzer >= 1) posicionarPeca('buzzer', 0.62, yBuz + 0.15, 0.15, 0.46);
    if (estadoPecas.buzzer >= 2) posicionarPeca('buzzer', 0.62, yBuz + 0.15, -0.15, 0.46);

    const yOled = yOffset('displayOled');
    if (estadoPecas.displayOled > 0) posicionarPeca('displayOled', 0, yOled + 0.24, 1.18, 0.56);

    // 5. Sensores e Comunicação
    const qtdUltra = estadoPecas.ultrassonico || 0;
    const yUltra = yOffset('ultrassonico');
    if (qtdUltra >= 1) posicionarPeca('ultrassonico', 0, yUltra + 0.52, 1.36, 0.78, 0);
    if (qtdUltra >= 2) posicionarPeca('ultrassonico', 0, yUltra + 0.38, -1.36, 0.78, Math.PI);
    if (qtdUltra >= 3) posicionarPeca('ultrassonico', 0.92, yUltra + 0.28, 0.15, 0.78, Math.PI / 2);

    const qtdLinha = estadoPecas.sensorLinha || 0;
    if (qtdLinha >= 1) posicionarPeca('sensorLinha', -0.36, -0.10, 1.35, 0.44);
    if (qtdLinha >= 2) posicionarPeca('sensorLinha', 0.36, -0.10, 1.35, 0.44);
    if (qtdLinha >= 3) posicionarPeca('sensorLinha', 0, -0.10, 1.42, 0.44);

    const qtdIrObs = estadoPecas.sensorObstaculoIR || 0;
    const yIrObs = yOffset('sensorObstaculoIR');
    const posIr = [
        [-0.85, 0.55, -Math.PI / 2],
        [0.85, 0.55, Math.PI / 2],
        [-0.85, -0.75, -Math.PI / 2],
        [0.85, -0.75, Math.PI / 2]
    ];
    for (let i = 0; i < qtdIrObs; i++) {
        posicionarPeca('sensorObstaculoIR', posIr[i][0], yIrObs + 0.12, posIr[i][1], 0.44, posIr[i][2]);
    }

    if (estadoPecas.sensorCor > 0) posicionarPeca('sensorCor', 0, -0.09, 0.85, 0.52);
    if (estadoPecas.giroscopio > 0) posicionarPeca('giroscopio', 0.55, yOffset('giroscopio') + 0.10, -0.25, 0.52);
    if (estadoPecas.bluetooth > 0) posicionarPeca('bluetooth', 0.54, yOffset('bluetooth') + 0.42, 0.20, 0.54);
    if (estadoPecas.wifiEsp > 0) posicionarPeca('wifiEsp', -0.54, yOffset('wifiEsp') + 0.40, 0.20, 0.54);
    if (estadoPecas.sensorIR > 0) posicionarPeca('sensorIR', 0.64, yOffset('sensorIR') + 0.18, 0.85, 0.54);

    // 6. Fios Jumpers conectando o Arduino aos módulos instalados
    if (estadoPecas.jumpers > 0) {
        const yArdPino = yArd + (estadoPecas.sensorShield > 0 ? 0.46 : 0.34);
        const conexoes = [];
        if (estadoPecas.ponteH > 0) conexoes.push({ x: 0.15, y: yPonte + 0.18, z: 0.72, cor: [0.95, 0.55, 0.10] });
        if (qtdUltra >= 1) conexoes.push({ x: -0.12, y: yUltra + 0.48, z: 1.30, cor: [0.20, 0.55, 0.95] });
        if (qtdUltra >= 2) conexoes.push({ x: 0.12, y: yUltra + 0.35, z: -1.28, cor: [0.15, 0.75, 0.85] });
        if (qtdUltra >= 3) conexoes.push({ x: 0.85, y: yUltra + 0.28, z: 0.15, cor: [0.40, 0.80, 0.40] });
        if (estadoPecas.garra > 0) conexoes.push({ x: 0.0, y: 0.25, z: 1.50, cor: [0.92, 0.20, 0.25] });
        if (estadoPecas.buzzer > 0) conexoes.push({ x: 0.60, y: yBuz + 0.15, z: 0.15, cor: [0.95, 0.82, 0.10] });
        if (estadoPecas.displayOled > 0) conexoes.push({ x: -0.05, y: yOled + 0.22, z: 1.15, cor: [0.65, 0.25, 0.90] });
        if (estadoPecas.protoboard > 0) conexoes.push({ x: -0.60, y: yProto + 0.16, z: 0.50, cor: [0.15, 0.78, 0.42] });

        conexoes.forEach((c, idx) => {
            const xOrigem = -0.25 + (idx % 6) * 0.10;
            const yTopo = Math.max(yArdPino, c.y) + 0.14;
            desenharCubo(xOrigem, yArdPino + (yTopo - yArdPino) / 2, 0.05, 0.024, yTopo - yArdPino, 0.024, c.cor, 0.25);
            desenharCubo((xOrigem + c.x) / 2, yTopo, (0.05 + c.z) / 2, Math.abs(c.x - xOrigem) + 0.024, 0.024, Math.abs(c.z - 0.05) + 0.024, c.cor, 0.25);
            desenharCubo(c.x, c.y + (yTopo - c.y) / 2, c.z, 0.024, yTopo - c.y, 0.024, c.cor, 0.25);
        });
    }
}