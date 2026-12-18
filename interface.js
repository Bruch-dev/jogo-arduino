let timerToast = null;

function mostrarToast(mensagem, tipo = 'info', duracao = 3200) {
    const toast = document.getElementById('toastAviso');
    if (!toast) return;
    toast.textContent = mensagem;
    toast.className = `toast-aviso ${tipo}`;
    clearTimeout(timerToast);
    timerToast = setTimeout(() => {
        toast.classList.add('escondido');
    }, duracao);
}

function contarExtrasNoPrimeiroAndar() {
    let total = 0;
    catalogoPecas.forEach(cat => {
        cat.itens.forEach(item => {
            if (item.extra && (estadoPecas[item.id] || 0) > 0 && (andarPecas[item.id] || 1) === 1) {
                total += estadoPecas[item.id];
            }
        });
    });
    return total;
}

function verificarFuncionamento() {
    const faltando = [];

    if (estadoPecas.chassi < 1) faltando.push("Chassi Principal");
    if (estadoPecas.motores < 2) faltando.push("Mínimo de 2 Motores DC");
    if (estadoPecas.rodas < estadoPecas.motores) {
        faltando.push(`Rodas de Borracha (faltam ${estadoPecas.motores - estadoPecas.rodas})`);
    } else if (estadoPecas.rodas > estadoPecas.motores) {
        faltando.push(`Excesso de Rodas (${estadoPecas.rodas} rodas para ${estadoPecas.motores} motores)`);
    }
    if (estadoPecas.rodas === 2 && estadoPecas.rodaBoba < 1) faltando.push("Roda Boba");
    if (estadoPecas.arduino < 1) faltando.push("Arduino Uno R3");
    if (estadoPecas.ponteH < 1) faltando.push("Driver Ponte H (L298N)");
    if (estadoPecas.suporteBateria < 1 || estadoPecas.baterias < 2) {
        faltando.push("Suporte + 2 Baterias 18650");
    } else if (estadoPecas.baterias > estadoPecas.suporteBateria * 2) {
        faltando.push(`Suporte de Baterias insuficiente (máx. ${estadoPecas.suporteBateria * 2} células)`);
    }
    if (estadoPecas.chaveLiga < 1) faltando.push("Chave Gangorra");
    if (estadoPecas.jumpers < 1) faltando.push("Fios Jumpers");
    if (estadoPecas.chassiSuperior < 1 && contarExtrasNoPrimeiroAndar() > 3) {
        faltando.push("2º Andar (muitos módulos apertados no 1º andar)");
    }

    return faltando;
}

function atualizarStatusUI() {
    const faltando = verificarFuncionamento();
    const statusEl = document.getElementById('statusSistema');
    const resumoEl = document.getElementById('resumoTecnico');
    const alertaEl = document.getElementById('alertaErro');
    const oledEl = document.getElementById('hudOled');

    if (oledEl) {
        if ((estadoPecas.displayOled || 0) > 0) {
            oledEl.classList.remove('escondido');
        } else {
            oledEl.classList.add('escondido');
        }
    }

    if (faltando.length === 0) {
        statusEl.textContent = "Status: Operacional (100% funcional)";
        statusEl.className = "status-ok";
        resumoEl.innerHTML = "<strong style='color:#16a34a'>✔ Circuito validado!</strong> Espaço e ligações aprovados.";
        alertaEl.classList.add('escondido');
    } else {
        statusEl.textContent = `Status: Inoperante (${faltando.length} falha(s))`;
        statusEl.className = "status-ok status-erro";
        resumoEl.innerHTML = `<strong style='color:#dc2626'>✖ Atenção:</strong> ${faltando[0]}.`;
    }
}

const listaContainer = document.getElementById('listaCategorias');

function tentarAdicionarPeca(item, novaQtd) {
    const qtdAnterior = estadoPecas[item.id] || 0;
    if (novaQtd > qtdAnterior && item.extra) {
        if (estadoPecas.chassiSuperior < 1 && contarExtrasNoPrimeiroAndar() >= 3) {
            mostrarToast("O 1º andar já está cheio! Instale o '2º Andar (Deck Superior)' na Categoria 1.", "erro", 4000);
            return false;
        }
        if (estadoPecas.chassiSuperior > 0 && contarExtrasNoPrimeiroAndar() >= 3) {
            andarPecas[item.id] = 2;
        }
    }
    estadoPecas[item.id] = novaQtd;
    if (novaQtd > qtdAnterior && typeof selecionarPecaInspecao === 'function') {
        selecionarPecaInspecao(item.id, item.nome);
    }
    return true;
}

function renderizarChecklist() {
    listaContainer.innerHTML = '';
    catalogoPecas.forEach(cat => {
        const bloco = document.createElement('div');
        bloco.className = 'categoria-bloco';
        
        const titulo = document.createElement('h3');
        titulo.textContent = cat.categoria;
        bloco.appendChild(titulo);

        cat.itens.forEach(item => {
            const linha = document.createElement('div');
            linha.className = 'item-peca';
            linha.style.flexDirection = 'column';
            linha.style.gap = '4px';

            const badge = item.obrigatorio ? '<span class="tag-obrigatoria">Essencial</span>' : '';
            const info = document.createElement('div');
            info.innerHTML = `<strong>${item.nome}</strong>${badge}<br><span style="color:#64748b">${item.desc}</span>`;
            linha.appendChild(info);

            const controles = document.createElement('div');
            controles.className = 'controles-item';

            const passo = item.passo || 1;
            const qtdAtual = estadoPecas[item.id] || 0;

            if (item.max === 1) {
                const labelCheck = document.createElement('label');
                labelCheck.style.display = 'flex';
                labelCheck.style.alignItems = 'center';
                labelCheck.style.gap = '6px';
                labelCheck.style.cursor = 'pointer';

                const cb = document.createElement('input');
                cb.type = 'checkbox';
                cb.checked = qtdAtual > 0;
                cb.addEventListener('change', (e) => {
                    const ok = tentarAdicionarPeca(item, e.target.checked ? 1 : 0);
                    if (!ok) {
                        e.target.checked = false;
                        return;
                    }
                    if (item.id === 'chassiSuperior' && !e.target.checked) {
                        Object.keys(andarPecas).forEach(k => andarPecas[k] = 1);
                    }
                    renderizarChecklist();
                    atualizarVisibilidade3D();
                    atualizarStatusUI();
                });

                const txtStatus = document.createElement('span');
                txtStatus.textContent = qtdAtual > 0 ? 'Instalado' : 'Não instalado';
                txtStatus.style.fontWeight = '600';
                txtStatus.style.color = qtdAtual > 0 ? '#16a34a' : '#94a3b8';

                labelCheck.appendChild(cb);
                labelCheck.appendChild(txtStatus);
                controles.appendChild(labelCheck);
            } else {
                const boxQtd = document.createElement('div');
                boxQtd.className = 'seletor-qtd';

                const btnMenos = document.createElement('button');
                btnMenos.className = 'btn-qtd';
                btnMenos.textContent = '-';
                btnMenos.addEventListener('click', () => {
                    estadoPecas[item.id] = Math.max(0, (estadoPecas[item.id] || 0) - passo);
                    renderizarChecklist();
                    atualizarVisibilidade3D();
                    atualizarStatusUI();
                });

                const spanValor = document.createElement('span');
                spanValor.className = 'valor-qtd';
                spanValor.textContent = `${qtdAtual} / ${item.max}`;

                const btnMais = document.createElement('button');
                btnMais.className = 'btn-qtd';
                btnMais.textContent = '+';
                btnMais.addEventListener('click', () => {
                    const desejada = Math.min(item.max, (estadoPecas[item.id] || 0) + passo);
                    if (tentarAdicionarPeca(item, desejada)) {
                        renderizarChecklist();
                        atualizarVisibilidade3D();
                        atualizarStatusUI();
                    }
                });

                boxQtd.appendChild(btnMenos);
                boxQtd.appendChild(spanValor);
                boxQtd.appendChild(btnMais);
                controles.appendChild(boxQtd);
            }

            // Botão para visualizar somente esta peça no quadro 3D separado
            const btnVer = document.createElement('button');
            btnVer.className = 'btn-ver-peca';
            btnVer.textContent = '👁 3D';
            btnVer.title = `Ver ${item.nome} em 3D`;
            btnVer.addEventListener('click', () => {
                if (typeof selecionarPecaInspecao === 'function') {
                    selecionarPecaInspecao(item.id, item.nome);
                }
            });
            controles.appendChild(btnVer);

            if (item.podeMudarAndar && estadoPecas.chassiSuperior > 0 && qtdAtual > 0) {
                const andarAtual = andarPecas[item.id] || 1;
                const btnAndar = document.createElement('button');
                btnAndar.className = andarAtual === 2 ? 'btn-andar segundo-andar' : 'btn-andar';
                btnAndar.textContent = andarAtual === 2 ? '⬆ No 2º Andar' : '⬇ No 1º Andar';
                btnAndar.addEventListener('click', () => {
                    if (andarAtual === 2 && item.extra && contarExtrasNoPrimeiroAndar() >= 3) {
                        mostrarToast("O 1º andar já está no limite de 3 módulos extras. Mantenha este no 2º andar.", "erro");
                        return;
                    }
                    andarPecas[item.id] = andarAtual === 1 ? 2 : 1;
                    renderizarChecklist();
                    atualizarVisibilidade3D();
                });
                controles.appendChild(btnAndar);
            }

            linha.appendChild(controles);
            bloco.appendChild(linha);
        });

        listaContainer.appendChild(bloco);
    });
}

const modalMontagem = document.getElementById('modalMontagem');
const menuLateral = document.getElementById('menuLateral');

document.getElementById('btnToggleMenu').addEventListener('click', () => menuLateral.classList.toggle('fechado'));
document.getElementById('btnFecharMenu').addEventListener('click', () => menuLateral.classList.add('fechado'));

document.getElementById('btnFecharInspetor').addEventListener('click', () => {
    document.getElementById('inspetorPeca3D').classList.add('escondido');
});

document.getElementById('btnAbrirMontagem').addEventListener('click', () => {
    menuLateral.classList.add('fechado');
    modalMontagem.classList.remove('escondido');
    setTimeout(() => {
        abrirOuAtualizar3D();
    }, 50);
    atualizarStatusUI();
});

document.getElementById('btnVoltarPista').addEventListener('click', () => {
    modalMontagem.classList.add('escondido');
    atualizarStatusUI();
});

document.getElementById('btnMarcarTudo').addEventListener('click', () => {
    catalogoPecas.forEach(cat => cat.itens.forEach(i => {
        estadoPecas[i.id] = i.max;
        if (i.extra) andarPecas[i.id] = 2;
    }));
    renderizarChecklist();
    atualizarVisibilidade3D();
    atualizarStatusUI();
});

document.getElementById('btnDesmarcarTudo').addEventListener('click', () => {
    catalogoPecas.forEach(cat => cat.itens.forEach(i => estadoPecas[i.id] = 0));
    renderizarChecklist();
    atualizarVisibilidade3D();
    atualizarStatusUI();
});