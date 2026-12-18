const canvas = document.getElementById('tela2D');
const ctx = canvas.getContext('2d');

let modoPista = 'livre';
let pilotoAutomaticoLinha = false;
let anguloLinhaAuto = 0;

// Caneta, Borracha e Modo Autônomo Realista na Arena Livre
let ferramentaDesenho = 'nenhuma'; // 'nenhuma' | 'caneta' | 'borracha'
let desenhando = false;
let tracosDesenhados = []; // lista de traços; cada traço é uma lista de { x, y }
let tracoAtual = null;
let pilotoAutomaticoLivre = false;
let mousePos = { x: -100, y: -100 };

// Estado dos sensores e da busca autônoma na Arena Livre
let ultimoLadoLinha = 0; // -1 esq, 1 dir, 0 nenhum
let framesSemLinha = 999;
let direcaoBusca = 1;
let contadorCurvaBusca = 0;
let leituraSensoresLivre = { esq: false, centro: false, dir: false };

let voltaAtual = 1;
const totalVoltas = 3;
let checkpointPassado = false;
let tempoInicio = 0;
let tempoDecorrido = 0;
let melhorTempo = null;
let cronometroAtivo = false;
let largadaLiberada = true;
let timersSemaforo = [];
let ultimoBipeProx = 0;

const carrinho = {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2 + 80,
    angulo: -Math.PI / 2,
    velocidadeAtual: 0,
    velocidadeBase: 4.2,
    velocidadeGiroBase: 0.048,
    garraAberta: true,
    cuboSegurado: null
};

let cubosPista = [];
let barreirasGarraF1 = [];
let zonaEstrategicaF1 = { x: 0, y: 0, raio: 52 };
let pontosPistaSensorCache = [];

const nomesCores = {
    '#ef4444': 'VERMELHO',
    '#2563eb': 'AZUL',
    '#16a34a': 'VERDE',
    '#9333ea': 'ROXO',
    '#f97316': 'LARANJA',
    '#0d9488': 'CIANO',
    '#eab308': 'AMARELO'
};

function recalcularCacheSensor() {
    pontosPistaSensorCache = [];
    for (let a = 0; a < Math.PI * 2; a += 0.04) {
        pontosPistaSensorCache.push(pontoNaPistaSensor(a));
    }
}

function ajustarTela2D() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    recalcularCacheSensor();

    carrinho.x = Math.max(50, Math.min(canvas.width - 50, carrinho.x));
    carrinho.y = Math.max(115, Math.min(canvas.height - 50, carrinho.y));
    cubosPista.forEach(c => {
        c.x = Math.max(30, Math.min(canvas.width - 30, c.x));
        c.y = Math.max(95, Math.min(canvas.height - 30, c.y));
    });

    if (modoPista === 'f1') {
        const pts = obterPontosCircuitoF1();
        zonaEstrategicaF1.x = pts[4].x - 105;
        zonaEstrategicaF1.y = pts[4].y - 10;
    }
}
window.addEventListener('resize', ajustarTela2D);
ajustarTela2D();

function atualizarContadorQuadUI() {
    const el = document.getElementById('contadorQuad');
    if (el) el.textContent = `${cubosPista.length} / 20`;
}

function adicionarQuadradoAleatorio() {
    if (cubosPista.length >= 20) return;
    const cores = ['#ef4444', '#2563eb', '#16a34a', '#9333ea', '#f97316', '#0d9488'];
    const cor = cores[Math.floor(Math.random() * cores.length)];
    let rx, ry, tentativas = 0;
    do {
        rx = 80 + Math.random() * (canvas.width - 160);
        ry = 120 + Math.random() * (canvas.height - 180);
        tentativas++;
    } while (Math.hypot(rx - carrinho.x, ry - carrinho.y) < 95 && tentativas < 25);

    cubosPista.push({ x: rx, y: ry, cor: cor, raio: 15 });
    atualizarContadorQuadUI();
}

adicionarQuadradoAleatorio();
adicionarQuadradoAleatorio();

function formatarTempo(ms) {
    const min = Math.floor(ms / 60000);
    const seg = Math.floor((ms % 60000) / 1000);
    const cent = Math.floor((ms % 1000) / 10);
    return `${String(min).padStart(2, '0')}:${String(seg).padStart(2, '0')}.${String(cent).padStart(2, '0')}`;
}

let audioCtxGlobal = null;
function tocarBuzzer(freq = 880, duracao = 0.15, forcar = false) {
    if (!forcar && (estadoPecas.buzzer || 0) < 1) return;
    try {
        if (!audioCtxGlobal) {
            audioCtxGlobal = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtxGlobal.state === 'suspended') audioCtxGlobal.resume();

        const osc = audioCtxGlobal.createOscillator();
        const gain = audioCtxGlobal.createGain();
        osc.type = 'square';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.06, audioCtxGlobal.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtxGlobal.currentTime + duracao);
        osc.connect(gain);
        gain.connect(audioCtxGlobal.destination);
        osc.start();
        osc.stop(audioCtxGlobal.currentTime + duracao);
    } catch (e) {}
}

function obterPontosCircuitoF1() {
    const w = canvas.width, h = canvas.height;
    const cx = w / 2, cy = h / 2 + 25;
    const rx = Math.min(w * 0.41, 520);
    const ry = Math.min(h * 0.36, 280);
    return [
        { x: cx - rx * 0.75, y: cy + ry * 0.85 },
        { x: cx + rx * 0.65, y: cy + ry * 0.85 },
        { x: cx + rx * 0.95, y: cy + ry * 0.35 },
        { x: cx + rx * 0.55, y: cy + ry * 0.15 },
        { x: cx + rx * 0.92, y: cy - ry * 0.35 },
        { x: cx + rx * 0.65, y: cy - ry * 0.85 },
        { x: cx + rx * 0.05, y: cy - ry * 0.85 },
        { x: cx - rx * 0.15, y: cy - ry * 0.25 },
        { x: cx - rx * 0.45, y: cy - ry * 0.85 },
        { x: cx - rx * 0.92, y: cy - ry * 0.60 },
        { x: cx - rx * 0.70, y: cy + ry * 0.10 },
        { x: cx - rx * 0.95, y: cy + ry * 0.55 }
    ];
}

function pontoNaPistaSensor(a) {
    const cx = canvas.width / 2, cy = canvas.height / 2 + 30;
    const rx = Math.min(canvas.width * 0.36, 440), ry = Math.min(canvas.height * 0.28, 210);
    const onda = Math.sin(a * 3) * 35;
    return {
        x: cx + Math.cos(a) * (rx + onda),
        y: cy + Math.sin(a) * (ry + onda * 0.6)
    };
}

function distSegmento(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    let t = len2 === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const projX = x1 + t * dx, projY = y1 + t * dy;
    return { dist: Math.hypot(px - projX, py - projY), x: projX, y: projY };
}

// Verifica se um sensor óptico na posição (px, py) está sobre alguma linha desenhada
function sensorDetectaLinha(px, py) {
    const tolerancia = 12;
    for (let i = 0; i < tracosDesenhados.length; i++) {
        const traco = tracosDesenhados[i];
        for (let j = 0; j < traco.length - 1; j++) {
            const res = distSegmento(px, py, traco[j].x, traco[j].y, traco[j + 1].x, traco[j + 1].y);
            if (res.dist <= tolerancia) return true;
        }
    }
    return false;
}

// Calcula a posição no mundo dos 3 sensores frontais do carrinho
function obterPosicoesSensoresFrontais() {
    const cosA = Math.cos(carrinho.angulo);
    const sinA = Math.sin(carrinho.angulo);
    const frente = 32;
    const abertura = 13;

    return {
        centro: {
            x: carrinho.x + cosA * (frente + 4),
            y: carrinho.y + sinA * (frente + 4)
        },
        esq: {
            x: carrinho.x + cosA * frente + sinA * abertura,
            y: carrinho.y + sinA * frente - cosA * abertura
        },
        dir: {
            x: carrinho.x + cosA * frente - sinA * abertura,
            y: carrinho.y + sinA * frente + cosA * abertura
        }
    };
}

function medirDistanciaUltrassonico() {
    if ((estadoPecas.ultrassonico || 0) < 1) return null;
    const maxDist = 140;
    const cosA = Math.cos(carrinho.angulo);
    const sinA = Math.sin(carrinho.angulo);
    let menor = maxDist;

    const objetos = [...cubosPista, ...barreirasGarraF1];
    objetos.forEach(obj => {
        if (obj === carrinho.cuboSegurado) return;
        const dx = obj.x - carrinho.x;
        const dy = obj.y - carrinho.y;
        const proj = dx * cosA + dy * sinA;
        if (proj > 20 && proj < maxDist) {
            const perp = Math.abs(-dx * sinA + dy * cosA);
            if (perp < obj.raio + 22) {
                menor = Math.min(menor, Math.max(0, proj - 36 - obj.raio));
            }
        }
    });

    const passo = 12;
    for (let d = 36; d < menor; d += passo) {
        const px = carrinho.x + cosA * d;
        const py = carrinho.y + sinA * d;
        if (px <= 35 || px >= canvas.width - 35 || py <= 95 || py >= canvas.height - 35) {
            menor = Math.min(menor, d - 36);
            break;
        }
    }
    return Math.round(menor);
}

function atualizarOledUI(distUltra) {
    if ((estadoPecas.displayOled || 0) < 1) return;
    const velCm = Math.abs(carrinho.velocidadeAtual * 12).toFixed(1);
    document.getElementById('oledVel').textContent = `VEL: ${velCm} cm/s`;
    document.getElementById('oledDist').textContent = distUltra !== null ? `DIST: ${distUltra} cm` : `DIST: SEM HC-SR04`;

    let corTxt = 'SEM TCS3200';
    if ((estadoPecas.sensorCor || 0) > 0) {
        const alvo = carrinho.cuboSegurado || [...cubosPista, ...barreirasGarraF1].find(c => Math.hypot(c.x - carrinho.x, c.y - carrinho.y) < 75);
        corTxt = alvo ? (nomesCores[alvo.cor] || alvo.cor) : 'NENHUMA';
    }
    document.getElementById('oledCor').textContent = `COR: ${corTxt}`;
    document.getElementById('oledEstab').textContent = (estadoPecas.giroscopio || 0) > 0 ? 'MPU6050: ATIVO' : 'MPU6050: OFF';
}

function iniciarCorridaF1() {
    const pts = obterPontosCircuitoF1();
    voltaAtual = 1;
    checkpointPassado = false;
    tempoDecorrido = 0;
    carrinho.cuboSegurado = null;
    carrinho.garraAberta = true;
    carrinho.velocidadeAtual = 0;

    carrinho.x = pts[0].x + 20;
    carrinho.y = pts[0].y;
    carrinho.angulo = 0;

    zonaEstrategicaF1 = {
        x: pts[4].x - 105,
        y: pts[4].y - 10,
        raio: 46
    };

    barreirasGarraF1 = [
        { x: pts[4].x, y: pts[4].y, cor: '#f97316', raio: 16, naZona: false },
        { x: pts[8].x, y: pts[8].y, cor: '#eab308', raio: 16, naZona: false }
    ];

    document.getElementById('hudCorrida').classList.remove('escondido');
    document.getElementById('hudVolta').textContent = `1 / ${totalVoltas}`;
    document.getElementById('hudTempo').textContent = '00:00.00';

    timersSemaforo.forEach(t => clearTimeout(t));
    timersSemaforo = [];

    const semEl = document.getElementById('semaforoF1');
    largadaLiberada = false;
    cronometroAtivo = false;
    semEl.classList.remove('escondido');
    document.getElementById('textoSemaforo').textContent = 'AGUARDE AS LUZES...';

    for (let i = 1; i <= 5; i++) {
        const luz = document.getElementById(`luz${i}`);
        luz.className = 'luz-f1';
        timersSemaforo.push(setTimeout(() => {
            luz.classList.add('vermelha');
            tocarBuzzer(440, 0.12, true);
        }, i * 650));
    }

    timersSemaforo.push(setTimeout(() => {
        for (let i = 1; i <= 5; i++) document.getElementById(`luz${i}`).className = 'luz-f1 verde';
        document.getElementById('textoSemaforo').textContent = 'VAI! LARGADA AUTORIZADA!';
        tocarBuzzer(880, 0.3, true);
        largadaLiberada = true;
        tempoInicio = performance.now();
        cronometroAtivo = true;
        timersSemaforo.push(setTimeout(() => semEl.classList.add('escondido'), 1500));
    }, 5 * 650 + 700));
}

function definirFerramentaDesenho(nova) {
    ferramentaDesenho = (ferramentaDesenho === nova) ? 'nenhuma' : nova;
    const btnCaneta = document.getElementById('btnCaneta');
    const btnBorracha = document.getElementById('btnBorracha');
    if (btnCaneta) btnCaneta.classList.toggle('ativo', ferramentaDesenho === 'caneta');
    if (btnBorracha) btnBorracha.classList.toggle('ativo', ferramentaDesenho === 'borracha');
    canvas.style.cursor = ferramentaDesenho === 'caneta' ? 'crosshair' : (ferramentaDesenho === 'borracha' ? 'cell' : 'default');
}

function selecionarModoPista(novoModo) {
    modoPista = novoModo;
    pilotoAutomaticoLinha = false;
    pilotoAutomaticoLivre = false;
    carrinho.velocidadeAtual = 0;
    document.querySelectorAll('.btn-opcao-menu').forEach(b => b.classList.remove('ativo'));
    menuLateral.classList.add('fechado');

    const secaoQuad = document.getElementById('secaoQuadrados');
    const barraDesenho = document.getElementById('barraDesenho');

    if (barraDesenho) {
        if (novoModo === 'livre') barraDesenho.classList.remove('escondido');
        else barraDesenho.classList.add('escondido');
    }
    if (novoModo !== 'livre') definirFerramentaDesenho('nenhuma');

    if (novoModo === 'livre') {
        document.getElementById('btnModoLivre').classList.add('ativo');
        document.getElementById('hudCorrida').classList.add('escondido');
        document.getElementById('semaforoF1').classList.add('escondido');
        secaoQuad.classList.remove('escondido');
        largadaLiberada = true;
        cronometroAtivo = false;
    } else if (novoModo === 'sensor') {
        cubosPista = [];
        atualizarContadorQuadUI();
        carrinho.cuboSegurado = null;

        document.getElementById('btnModoSensor').classList.add('ativo');
        document.getElementById('hudCorrida').classList.add('escondido');
        document.getElementById('semaforoF1').classList.add('escondido');
        secaoQuad.classList.add('escondido');
        largadaLiberada = true;
        cronometroAtivo = false;

        const pIni = pontoNaPistaSensor(Math.PI / 2);
        carrinho.x = pIni.x;
        carrinho.y = pIni.y;
        carrinho.angulo = 0;
        anguloLinhaAuto = Math.PI / 2;
    } else if (novoModo === 'f1') {
        cubosPista = [];
        atualizarContadorQuadUI();
        document.getElementById('btnModoF1').classList.add('ativo');
        secaoQuad.classList.add('escondido');
        iniciarCorridaF1();
    }
}

document.getElementById('btnModoLivre').addEventListener('click', () => selecionarModoPista('livre'));
document.getElementById('btnModoSensor').addEventListener('click', () => selecionarModoPista('sensor'));
document.getElementById('btnModoF1').addEventListener('click', () => selecionarModoPista('f1'));

document.getElementById('btnMaisQuad').addEventListener('click', () => adicionarQuadradoAleatorio());
document.getElementById('btnMenosQuad').addEventListener('click', () => {
    if (cubosPista.length > 0) {
        const removido = cubosPista.pop();
        if (carrinho.cuboSegurado === removido) carrinho.cuboSegurado = null;
        atualizarContadorQuadUI();
    }
});

// Controles da Caneta, Borracha e Limpar
const btnCanetaEl = document.getElementById('btnCaneta');
const btnBorrachaEl = document.getElementById('btnBorracha');
const btnLimparEl = document.getElementById('btnLimparDesenho');

if (btnCanetaEl) btnCanetaEl.addEventListener('click', () => definirFerramentaDesenho('caneta'));
if (btnBorrachaEl) btnBorrachaEl.addEventListener('click', () => definirFerramentaDesenho('borracha'));
if (btnLimparEl) {
    btnLimparEl.addEventListener('click', () => {
        tracosDesenhados = [];
        mostrarToast('Caminho apagado!', 'info', 1800);
    });
}

function obterPosicaoCanvas(e) {
    const rect = canvas.getBoundingClientRect();
    const ponto = (e.touches && e.touches.length > 0) ? e.touches[0] : e;
    return { x: ponto.clientX - rect.left, y: ponto.clientY - rect.top };
}

function apagarNoPonto(px, py, raio = 24) {
    const novosTracos = [];
    tracosDesenhados.forEach(traco => {
        let segmento = [];
        traco.forEach(pt => {
            if (Math.hypot(pt.x - px, pt.y - py) > raio) {
                segmento.push(pt);
            } else {
                if (segmento.length >= 2) novosTracos.push(segmento);
                segmento = [];
            }
        });
        if (segmento.length >= 2) novosTracos.push(segmento);
    });
    tracosDesenhados = novosTracos;
}

function iniciarDesenho(e) {
    if (modoPista !== 'livre' || ferramentaDesenho === 'nenhuma') return;
    if (!modalMontagem.classList.contains('escondido')) return;
    desenhando = true;
    const pos = obterPosicaoCanvas(e);
    mousePos = pos;

    if (ferramentaDesenho === 'caneta') {
        tracoAtual = [pos];
        tracosDesenhados.push(tracoAtual);
    } else if (ferramentaDesenho === 'borracha') {
        apagarNoPonto(pos.x, pos.y);
    }
}

function moverDesenho(e) {
    const pos = obterPosicaoCanvas(e);
    mousePos = pos;
    if (!desenhando || modoPista !== 'livre') return;

    if (ferramentaDesenho === 'caneta' && tracoAtual) {
        const ultimo = tracoAtual[tracoAtual.length - 1];
        if (Math.hypot(pos.x - ultimo.x, pos.y - ultimo.y) >= 8) {
            tracoAtual.push(pos);
        }
    } else if (ferramentaDesenho === 'borracha') {
        apagarNoPonto(pos.x, pos.y);
    }
}

function finalizarDesenho() {
    desenhando = false;
    tracoAtual = null;
}

canvas.addEventListener('mousedown', iniciarDesenho);
window.addEventListener('mousemove', moverDesenho);
window.addEventListener('mouseup', finalizarDesenho);
canvas.addEventListener('touchstart', (e) => {
    if (ferramentaDesenho !== 'nenhuma') {
        e.preventDefault();
        iniciarDesenho(e);
    }
}, { passive: false });
window.addEventListener('touchmove', (e) => {
    if (desenhando) {
        e.preventDefault();
        moverDesenho(e);
    }
}, { passive: false });
window.addEventListener('touchend', finalizarDesenho);

const teclas = {};
window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    teclas[k] = true;
    if (!modalMontagem.classList.contains('escondido')) return;

    if (k === 't' && modoPista === 'sensor') {
        if ((estadoPecas.sensorLinha || 0) < 1) {
            mostrarToast("Instale pelo menos 1 'Sensor de Linha (TCRT5000)' para usar o modo autônomo!", "erro");
            return;
        }
        pilotoAutomaticoLinha = !pilotoAutomaticoLinha;
        if (pilotoAutomaticoLinha) {
            let melhorA = 0, menorDist = Infinity;
            for (let a = 0; a < Math.PI * 2; a += 0.05) {
                const pt = pontoNaPistaSensor(a);
                const d = Math.hypot(pt.x - carrinho.x, pt.y - carrinho.y);
                if (d < menorDist) { menorDist = d; melhorA = a; }
            }
            anguloLinhaAuto = melhorA;
            tocarBuzzer(1100, 0.12, true);
        }
    } else if (k === 't' && modoPista === 'livre') {
        if ((estadoPecas.sensorCor || 0) < 1 && (estadoPecas.sensorLinha || 0) < 1) {
            mostrarToast("Instale o 'Sensor de Cor (TCS3200)' ou 'Sensor de Linha' para ativar o modo autônomo!", "erro");
            return;
        }
        pilotoAutomaticoLivre = !pilotoAutomaticoLivre;
        if (pilotoAutomaticoLivre) {
            framesSemLinha = 999;
            ultimoLadoLinha = 0;
            contadorCurvaBusca = 0;
            direcaoBusca = Math.random() < 0.5 ? -1 : 1;
            tocarBuzzer(1100, 0.12, true);
        }
    }

    if (e.code === 'Space' && (estadoPecas.garra || 0) > 0) {
        e.preventDefault();
        carrinho.garraAberta = !carrinho.garraAberta;
        if (!carrinho.garraAberta) {
            const pontaX = carrinho.x + Math.cos(carrinho.angulo) * 48;
            const pontaY = carrinho.y + Math.sin(carrinho.angulo) * 48;
            const todosObjetos = [...cubosPista, ...barreirasGarraF1];
            const alvo = todosObjetos.find(c => Math.hypot(c.x - pontaX, c.y - pontaY) < 40);
            if (alvo) {
                carrinho.cuboSegurado = alvo;
                tocarBuzzer(1200, 0.1);
            }
        } else {
            carrinho.cuboSegurado = null;
        }
    }

    if (k === 'b' && (estadoPecas.buzzer || 0) > 0) {
        tocarBuzzer(estadoPecas.buzzer >= 2 ? 1050 : 850, 0.2);
    }
});
window.addEventListener('keyup', (e) => teclas[e.key.toLowerCase()] = false);

function atualizarPista2D() {
    if (!modalMontagem.classList.contains('escondido')) return;

    if (cronometroAtivo) {
        tempoDecorrido = performance.now() - tempoInicio;
        document.getElementById('hudTempo').textContent = formatarTempo(tempoDecorrido);
    }

    const querMover = teclas['w'] || teclas['arrowup'] || teclas['s'] || teclas['arrowdown'] || teclas['a'] || teclas['arrowleft'] || teclas['d'] || teclas['arrowright'] || pilotoAutomaticoLinha || pilotoAutomaticoLivre;
    const falhas = verificarFuncionamento();
    const alertaEl = document.getElementById('alertaErro');

    if (falhas.length > 0) {
        carrinho.velocidadeAtual = 0;
        if (querMover) {
            alertaEl.innerHTML = `<strong>⚠ O carrinho não responde!</strong> Falta: <u>${falhas.join(', ')}</u>. Abra <b>Montar Carrinho</b> para corrigir.`;
            alertaEl.classList.remove('escondido');
        }
        return;
    } else {
        alertaEl.classList.add('escondido');
    }

    if (!largadaLiberada) return;

    const multMotor = (estadoPecas.motores >= 4) ? 1.25 : 1.0;
    const velMax = (estadoPecas.sensorShield > 0 ? carrinho.velocidadeBase * 1.15 : carrinho.velocidadeBase) * multMotor;
    const temGiroscopio = (estadoPecas.giroscopio || 0) > 0;
    const giroAtual = (estadoPecas.encoders > 0 ? carrinho.velocidadeGiroBase * 1.25 : carrinho.velocidadeGiroBase) * (temGiroscopio ? 1.15 : 1.0);

    // MODO AUTÔNOMO SEGUIDOR DE LINHA (PISTA SENSOR)
    if (modoPista === 'sensor' && pilotoAutomaticoLinha) {
        const alvo = pontoNaPistaSensor(anguloLinhaAuto);
        const dx = alvo.x - carrinho.x;
        const dy = alvo.y - carrinho.y;
        const distAlvo = Math.hypot(dx, dy);

        if (distAlvo < 24) {
            anguloLinhaAuto = (anguloLinhaAuto + 0.045) % (Math.PI * 2);
        }

        const anguloDesejado = Math.atan2(dy, dx);
        let diff = anguloDesejado - carrinho.angulo;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;

        carrinho.angulo += diff * 0.16;
        carrinho.velocidadeAtual = velMax * 0.9;
        carrinho.x += Math.cos(carrinho.angulo) * carrinho.velocidadeAtual;
        carrinho.y += Math.sin(carrinho.angulo) * carrinho.velocidadeAtual;
    } else if (modoPista === 'livre' && pilotoAutomaticoLivre) {
        // MODO AUTÔNOMO REALISTA: SÓ ENXERGA PELOS 3 SENSORES FRONTAIS
        const posS = obterPosicoesSensoresFrontais();
        const viuEsq = sensorDetectaLinha(posS.esq.x, posS.esq.y);
        const viuCentro = sensorDetectaLinha(posS.centro.x, posS.centro.y);
        const viuDir = sensorDetectaLinha(posS.dir.x, posS.dir.y);

        leituraSensoresLivre = { esq: viuEsq, centro: viuCentro, dir: viuDir };
        const viuAlgum = viuEsq || viuCentro || viuDir;

        if (viuAlgum) {
            framesSemLinha = 0;

            if (viuEsq && !viuDir) {
                carrinho.angulo -= giroAtual * 1.5;
                ultimoLadoLinha = -1;
                carrinho.velocidadeAtual = velMax * 0.65;
            } else if (viuDir && !viuEsq) {
                carrinho.angulo += giroAtual * 1.5;
                ultimoLadoLinha = 1;
                carrinho.velocidadeAtual = velMax * 0.65;
            } else {
                // Só centro ou ambos os lados: segue reto
                carrinho.velocidadeAtual = velMax * 0.80;
            }
        } else {
            // Perdeu a linha ou ainda está procurando: continua buscando!
            framesSemLinha++;

            if (framesSemLinha < 26 && ultimoLadoLinha !== 0) {
                // Acabou de perder a linha: tenta recuperar virando para o último lado visto
                carrinho.angulo += ultimoLadoLinha * giroAtual * 1.4;
                carrinho.velocidadeAtual = velMax * 0.45;
            } else {
                // Modo exploração livre pela arena procurando uma linha
                contadorCurvaBusca++;
                if (contadorCurvaBusca > 90) {
                    contadorCurvaBusca = 0;
                    direcaoBusca = -direcaoBusca;
                }

                // Se chegar perto das bordas da arena, gira suavemente para dentro
                const margemBusca = 95;
                const pertoBorda = carrinho.x < margemBusca || carrinho.x > canvas.width - margemBusca ||
                                   carrinho.y < margemBusca + 65 || carrinho.y > canvas.height - margemBusca;

                if (pertoBorda) {
                    const angCentro = Math.atan2((canvas.height / 2 + 30) - carrinho.y, (canvas.width / 2) - carrinho.x);
                    let diff = angCentro - carrinho.angulo;
                    while (diff > Math.PI) diff -= Math.PI * 2;
                    while (diff < -Math.PI) diff += Math.PI * 2;
                    carrinho.angulo += Math.sign(diff) * giroAtual * 1.3;
                } else {
                    carrinho.angulo += direcaoBusca * 0.018;
                }

                carrinho.velocidadeAtual = velMax * 0.68;
            }
        }

        carrinho.x += Math.cos(carrinho.angulo) * carrinho.velocidadeAtual;
        carrinho.y += Math.sin(carrinho.angulo) * carrinho.velocidadeAtual;
    } else {
        leituraSensoresLivre = { esq: false, centro: false, dir: false };

        // Controle Manual com Inércia
        const aceleracao = 0.28;
        const atrito = temGiroscopio ? 0.88 : 0.92;

        if (teclas['w'] || teclas['arrowup']) {
            carrinho.velocidadeAtual = Math.min(velMax, carrinho.velocidadeAtual + aceleracao);
        } else if (teclas['s'] || teclas['arrowdown']) {
            carrinho.velocidadeAtual = Math.max(-velMax * 0.75, carrinho.velocidadeAtual - aceleracao);
        } else {
            carrinho.velocidadeAtual *= atrito;
            if (Math.abs(carrinho.velocidadeAtual) < 0.05) carrinho.velocidadeAtual = 0;
        }

        if (teclas['a'] || teclas['arrowleft']) carrinho.angulo -= giroAtual;
        if (teclas['d'] || teclas['arrowright']) carrinho.angulo += giroAtual;

        carrinho.x += Math.cos(carrinho.angulo) * carrinho.velocidadeAtual;
        carrinho.y += Math.sin(carrinho.angulo) * carrinho.velocidadeAtual;
    }

    // Sensor Ultrassônico
    const distUltra = medirDistanciaUltrassonico();
    if (distUltra !== null && distUltra < 28 && Math.abs(carrinho.velocidadeAtual) > 0.4) {
        const agora = performance.now();
        if (agora - ultimoBipeProx > 320) {
            tocarBuzzer(1400, 0.06);
            ultimoBipeProx = agora;
        }
    }
    atualizarOledUI(distUltra);

    // Física entre carrinho e quadrados
    cubosPista.forEach(c => {
        if (c === carrinho.cuboSegurado) return;
        const dx = c.x - carrinho.x, dy = c.y - carrinho.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 36 + c.raio && dist > 0) {
            const emp = (36 + c.raio) - dist;
            c.x += (dx / dist) * emp;
            c.y += (dy / dist) * emp;
        }
    });

    for (let i = 0; i < cubosPista.length; i++) {
        for (let j = i + 1; j < cubosPista.length; j++) {
            const c1 = cubosPista[i], c2 = cubosPista[j];
            const dx = c2.x - c1.x, dy = c2.y - c1.y;
            const dist = Math.hypot(dx, dy);
            const minDist = c1.raio + c2.raio + 2;
            if (dist < minDist && dist > 0) {
                const empurrao = (minDist - dist) * 0.5;
                const nx = dx / dist, ny = dy / dist;
                if (c1 !== carrinho.cuboSegurado) { c1.x -= nx * empurrao; c1.y -= ny * empurrao; }
                if (c2 !== carrinho.cuboSegurado) { c2.x += nx * empurrao; c2.y += ny * empurrao; }
            }
        }
    }

    cubosPista.forEach(c => {
        c.x = Math.max(30, Math.min(canvas.width - 30, c.x));
        c.y = Math.max(95, Math.min(canvas.height - 30, c.y));
    });

    // Barreiras invisíveis da Pista de Sensor
    if (modoPista === 'sensor') {
        let menorD = Infinity, pontoMaisPerto = { x: carrinho.x, y: carrinho.y };
        for (let i = 0; i < pontosPistaSensorCache.length; i++) {
            const pt = pontosPistaSensorCache[i];
            const d = Math.hypot(carrinho.x - pt.x, carrinho.y - pt.y);
            if (d < menorD) { menorD = d; pontoMaisPerto = pt; }
        }
        if (menorD > 70) {
            const ang = Math.atan2(pontoMaisPerto.y - carrinho.y, pontoMaisPerto.x - carrinho.x);
            carrinho.x = pontoMaisPerto.x - Math.cos(ang) * 70;
            carrinho.y = pontoMaisPerto.y - Math.sin(ang) * 70;
        }
    }

    // Regras do Circuito F1
    if (modoPista === 'f1') {
        const pts = obterPontosCircuitoF1();

        let menorSeg = { dist: Infinity, x: carrinho.x, y: carrinho.y };
        for (let i = 0; i < pts.length; i++) {
            const pA = pts[i];
            const pB = pts[(i + 1) % pts.length];
            const res = distSegmento(carrinho.x, carrinho.y, pA.x, pA.y, pB.x, pB.y);
            if (res.dist < menorSeg.dist) menorSeg = res;
        }
        const limitePistaF1 = 36;
        if (menorSeg.dist > limitePistaF1) {
            const ang = Math.atan2(menorSeg.y - carrinho.y, menorSeg.x - carrinho.x);
            carrinho.x = menorSeg.x - Math.cos(ang) * limitePistaF1;
            carrinho.y = menorSeg.y - Math.sin(ang) * limitePistaF1;
            carrinho.velocidadeAtual *= 0.85;
        }

        barreirasGarraF1.forEach(b => {
            const distZona = Math.hypot(b.x - zonaEstrategicaF1.x, b.y - zonaEstrategicaF1.y);
            b.naZona = distZona < zonaEstrategicaF1.raio;

            if (b === carrinho.cuboSegurado || b.naZona) return;
            const dx = carrinho.x - b.x, dy = carrinho.y - b.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 38 + b.raio && dist > 0) {
                const rep = (38 + b.raio) - dist;
                carrinho.x += (dx / dist) * rep;
                carrinho.y += (dy / dist) * rep;
            }
        });

        const distMeio = Math.hypot(carrinho.x - pts[5].x, carrinho.y - pts[5].y);
        if (distMeio < 90) checkpointPassado = true;

        const distLargada = Math.hypot(carrinho.x - pts[0].x, carrinho.y - pts[0].y);
        if (checkpointPassado && distLargada < 80) {
            checkpointPassado = false;
            if (voltaAtual < totalVoltas) {
                voltaAtual++;
                document.getElementById('hudVolta').textContent = `${voltaAtual} / ${totalVoltas}`;
                tocarBuzzer(980, 0.15, true);
            } else if (cronometroAtivo) {
                cronometroAtivo = false;
                tocarBuzzer(1300, 0.4, true);
                if (!melhorTempo || tempoDecorrido < melhorTempo) {
                    melhorTempo = tempoDecorrido;
                    document.getElementById('hudRecorde').textContent = formatarTempo(melhorTempo);
                }
                mostrarToast(`🏆 Circuito F1 Concluído em 3 Voltas! Tempo Final: ${formatarTempo(tempoDecorrido)}`, "sucesso", 6000);
            }
        }
    }

    const margem = 50;
    carrinho.x = Math.max(margem, Math.min(canvas.width - margem, carrinho.x));
    carrinho.y = Math.max(margem + 65, Math.min(canvas.height - margem, carrinho.y));

    if (carrinho.cuboSegurado) {
        carrinho.cuboSegurado.x = carrinho.x + Math.cos(carrinho.angulo) * 48;
        carrinho.cuboSegurado.y = carrinho.y + Math.sin(carrinho.angulo) * 48;
    }
}

function desenharCenarioPista() {
    if (modoPista === 'livre') {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        tracosDesenhados.forEach(traco => {
            if (traco.length < 2) return;
            ctx.strokeStyle = '#18181b';
            ctx.lineWidth = 20;
            ctx.beginPath();
            traco.forEach((pt, i) => i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
            ctx.stroke();

            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.setLineDash([10, 10]);
            ctx.stroke();
            ctx.setLineDash([]);
        });

        if (ferramentaDesenho === 'borracha') {
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(mousePos.x, mousePos.y, 24, 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    if (modoPista === 'sensor') {
        ctx.strokeStyle = '#f1f5f9';
        ctx.lineWidth = 140;
        ctx.beginPath();
        pontosPistaSensorCache.forEach((pt, i) => i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
        ctx.closePath();
        ctx.stroke();

        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 22;
        ctx.beginPath();
        pontosPistaSensorCache.forEach((pt, i) => i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
        ctx.closePath();
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.setLineDash([12, 12]);
        ctx.stroke();
        ctx.setLineDash([]);
    }

    if (modoPista === 'f1') {
        const pts = obterPontosCircuitoF1();

        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 104;
        ctx.beginPath();
        pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
        ctx.closePath();
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 104;
        ctx.setLineDash([22, 22]);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 90;
        ctx.beginPath();
        pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
        ctx.closePath();
        ctx.stroke();

        const p0 = pts[0];
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(p0.x - 8, p0.y - 42, 16, 84);
        ctx.fillStyle = '#09090b';
        for (let y = -42; y < 42; y += 14) {
            ctx.fillRect(p0.x - 8, p0.y + y, 8, 7);
            ctx.fillRect(p0.x, p0.y + y + 7, 8, 7);
        }

        ctx.fillStyle = 'rgba(34, 197, 94, 0.22)';
        ctx.beginPath();
        ctx.arc(zonaEstrategicaF1.x, zonaEstrategicaF1.y, zonaEstrategicaF1.raio, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#16a34a';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#15803d';
        ctx.font = 'bold 11px Arial';
        ctx.fillText('ZONA ESTRATÉGICA', zonaEstrategicaF1.x - 52, zonaEstrategicaF1.y - zonaEstrategicaF1.raio - 8);

        barreirasGarraF1.forEach(b => {
            ctx.fillStyle = b.naZona ? '#22c55e' : b.cor;
            ctx.fillRect(b.x - 15, b.y - 15, 30, 30);
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 2;
            ctx.strokeRect(b.x - 15, b.y - 15, 30, 30);
            ctx.fillStyle = '#09090b';
            ctx.font = 'bold 10px Arial';
            ctx.fillText(b.naZona ? 'OK!' : 'GARRA', b.x - 16, b.y - 19);
        });
    }
}

function desenharCarrinho2D() {
    desenharCenarioPista();

    cubosPista.forEach(c => {
        ctx.fillStyle = c.cor;
        ctx.fillRect(c.x - 14, c.y - 14, 28, 28);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(c.x - 14, c.y - 14, 28, 28);
    });

    ctx.save();
    ctx.translate(carrinho.x, carrinho.y);
    ctx.rotate(carrinho.angulo);

    if ((estadoPecas.faroisLed || 0) >= 2) {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.50)';
        ctx.beginPath();
        ctx.moveTo(32, -16); ctx.lineTo(120, -40); ctx.lineTo(120, -5); ctx.closePath();
        ctx.moveTo(32, 16);  ctx.lineTo(120, 5);   ctx.lineTo(120, 40);  ctx.closePath();
        ctx.fill();
    }

    const qtdUltra = estadoPecas.ultrassonico || 0;
    if (qtdUltra >= 1) {
        const anguloRadar = estadoPecas.servo > 0 ? Math.sin(Date.now() / 300) * 0.35 : 0;
        ctx.save();
        ctx.translate(36, 0);
        ctx.rotate(anguloRadar);
        const grad = ctx.createLinearGradient(0, 0, 120, 0);
        grad.addColorStop(0, 'rgba(59, 130, 246, 0.35)');
        grad.addColorStop(1, 'rgba(59, 130, 246, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 120, -0.3, 0.3); ctx.closePath(); ctx.fill();
        ctx.restore();
    }
    if (qtdUltra >= 2) {
        const grad = ctx.createLinearGradient(-36, 0, -130, 0);
        grad.addColorStop(0, 'rgba(14, 165, 233, 0.30)');
        grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.moveTo(-36, 0); ctx.arc(-36, 0, 95, Math.PI - 0.3, Math.PI + 0.3); ctx.closePath(); ctx.fill();
    }
    if (qtdUltra >= 3) {
        const grad = ctx.createLinearGradient(0, 24, 0, 110);
        grad.addColorStop(0, 'rgba(16, 185, 129, 0.30)');
        grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.moveTo(0, 24); ctx.arc(0, 24, 85, Math.PI / 2 - 0.3, Math.PI / 2 + 0.3); ctx.closePath(); ctx.fill();
    }

    const qtdRodas = estadoPecas.rodas || 0;
    const desenharRoda2D = (rx) => {
        ctx.fillStyle = '#222222';
        ctx.fillRect(rx, -36, 32, 10);
        ctx.fillRect(rx, 26, 32, 10);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(rx + 4, -34, 24, 6);
        ctx.fillRect(rx + 4, 28, 24, 6);
    };
    if (qtdRodas >= 2) desenharRoda2D(-26);
    if (qtdRodas >= 4) desenharRoda2D(6);

    if (estadoPecas.chassi > 0) {
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.moveTo(-35, -24);
        ctx.lineTo(15, -24);
        ctx.arc(15, 0, 24, -Math.PI / 2, Math.PI / 2);
        ctx.lineTo(-35, 24);
        ctx.closePath();
        ctx.fill();
    }

    if (estadoPecas.suporteBateria > 0) {
        ctx.fillStyle = '#09090b';
        ctx.fillRect(-32, -16, 16, 32);
        if (estadoPecas.baterias >= 2) {
            ctx.fillStyle = '#10b981';
            ctx.fillRect(-30, -13, 12, 11);
            ctx.fillRect(-30, 2, 12, 11);
        }
    }

    if (estadoPecas.ponteH > 0) {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-12, -14, 18, 28);
    }
    if (estadoPecas.arduino > 0) {
        ctx.fillStyle = estadoPecas.sensorShield > 0 ? '#1d4ed8' : '#2563eb';
        ctx.fillRect(-8, -10, 14, 20);
    }

    if (estadoPecas.buzzer > 0) {
        ctx.fillStyle = teclas['b'] ? '#facc15' : '#09090b';
        ctx.beginPath(); ctx.arc(4, 14, 4, 0, Math.PI * 2); ctx.fill();
    }

    if (estadoPecas.garra > 0) {
        const abertura = carrinho.garraAberta ? 14 : 7;
        ctx.fillStyle = '#27272a';
        ctx.fillRect(34, -abertura, 16, 4);
        ctx.fillRect(34, abertura - 4, 16, 4);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(48, -abertura, 4, 7);
        ctx.fillRect(48, abertura - 7, 4, 7);
    }

    // Indicadores visuais dos 3 sensores ópticos quando o modo autônomo está ativo na Arena Livre
    if (modoPista === 'livre' && pilotoAutomaticoLivre) {
        const sensoresVisuais = [
            { x: 32, y: -13, ativo: leituraSensoresLivre.esq },
            { x: 36, y: 0, ativo: leituraSensoresLivre.centro },
            { x: 32, y: 13, ativo: leituraSensoresLivre.dir }
        ];
        sensoresVisuais.forEach(s => {
            ctx.fillStyle = s.ativo ? '#22c55e' : '#ef4444';
            ctx.beginPath();
            ctx.arc(s.x, s.y, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1;
            ctx.stroke();
        });
    }

    ctx.restore();

    ctx.fillStyle = '#475569';
    ctx.font = 'bold 13px Segoe UI, Arial';
    const dicas = [];
    if (modoPista === 'sensor') {
        dicas.push(pilotoAutomaticoLinha ? '[T] MODO AUTÔNOMO ATIVO (Seguindo Linha)' : '[T] Ativar Seguidor de Linha Autônomo');
    }
    if (modoPista === 'livre') {
        if (pilotoAutomaticoLivre) {
            const achou = leituraSensoresLivre.esq || leituraSensoresLivre.centro || leituraSensoresLivre.dir;
            dicas.push(achou ? '[T] AUTÔNOMO: Seguindo Linha' : '[T] AUTÔNOMO: Procurando Linha...');
        } else {
            dicas.push('[T] Ativar Busca/Seguidor de Linha');
        }
    }
    if (estadoPecas.garra > 0) dicas.push('[ESPAÇO] Abrir/Fechar Garra');
    if (estadoPecas.buzzer > 0) dicas.push('[B] Buzinar');
    if (dicas.length > 0) ctx.fillText(dicas.join('   |   '), 20, canvas.height - 18);
}

function loopPrincipal() {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    atualizarPista2D();
    desenharCarrinho2D();
    requestAnimationFrame(loopPrincipal);
}

renderizarChecklist();
atualizarStatusUI();
loopPrincipal();