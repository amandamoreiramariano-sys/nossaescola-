const canvas = document.getElementById('enduroCanvas');
const ctx = canvas.getContext('2d');

// Configurações do Jogo
let estadoJogo = 'INICIO'; // INICIO, JOGANDO, GAMEOVER
let pontuacao = 0;
let carrosUltrapassados = 0;
let metaDia = 15;
let dia = 1;
let tempoCiclo = 0;

// Jogador
const jogador = {
    x: canvas.width / 2 - 15,
    y: canvas.height - 70,
    largura: 30,
    altura: 45,
    velocidadeX: 0,
    velocidadeBase: 5,
    acelerando: false
};

// Pista e Ambiente
let deslocamentoPista = 0;
let curvaAtual = 0;
let curvaAlvo = 0;
let inimigos = [];
let teclas = {};

// Controles
window.addEventListener('keydown', (e) => {
    teclas[e.key] = true;
    if ((e.key === 'Enter' || e.key === ' ') && estadoJogo !== 'JOGANDO') {
        iniciarJogo();
    }
    // Evita rolar a página com as setas
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
    }
});

window.addEventListener('keyup', (e) => {
    teclas[e.key] = false;
});

function iniciarJogo() {
    estadoJogo = 'JOGANDO';
    pontuacao = 0;
    carrosUltrapassados = 0;
    dia = 1;
    metaDia = 15;
    tempoCiclo = 0;
    jogador.x = canvas.width / 2 - 15;
    inimigos = [];
}

function obterCoresAmbiente() {
    // Alterna entre Dia, Entardecer e Noite baseado no tempo
    const fase = Math.floor((tempoCiclo / 600) % 3);
    if (fase === 0) return { ceu: '#4da6ff', grama: '#2eb82e', pista: '#555555', noite: false }; // Dia
    if (fase === 1) return { ceu: '#ff7733', grama: '#1f7a1f', pista: '#444444', noite: false }; // Tarde
    return { ceu: '#0a0a2a', grama: '#0d330d', pista: '#222222', noite: true }; // Noite
}

function gerarInimigo() {
    if (Math.random() < 0.03 + (dia * 0.005) && inimigos.length < 5) {
        const cores = ['#ff3333', '#33ccff', '#ffcc00', '#cc33ff', '#ffffff'];
        const corAleatoria = cores[Math.floor(Math.random() * cores.length)];
        // Posição relativa ao centro da pista (-1 a 1)
        const posRelativa = (Math.random() * 1.4) - 0.7; 
        inimigos.push({
            z: 0.01, // Distância (0 = horizonte, 1 = perto do jogador)
            posRelativa: posRelativa,
            cor: corAleatoria,
            velocidade: 0.004 + (Math.random() * 0.003)
        });
    }
}

function atualizar() {
    if (estadoJogo !== 'JOGANDO') return;

    tempoCiclo++;
    let velocidadeAtual = teclas['ArrowUp'] ? 10 : 5;
    deslocamentoPista += velocidadeAtual;

    // Movimento lateral do jogador
    if (teclas['ArrowLeft']) jogador.x -= 5;
    if (teclas['ArrowRight']) jogador.x += 5;

    // Curvas dinâmicas
    if (Math.random() < 0.01) {
        curvaAlvo = (Math.random() * 120) - 60;
    }
    curvaAtual += (curvaAlvo - curvaAtual) * 0.02;
    jogador.x -= curvaAtual * 0.03; // Força centrífuga leve

    // Limites da pista na base
    const limiteEsquerdo = 45;
    const limiteDireito = canvas.width - 45 - jogador.largura;
    if (jogador.x < limiteEsquerdo) jogador.x = limiteEsquerdo;
    if (jogador.x > limiteDireito) jogador.x = limiteDireito;

    // Atualizar Inimigos
    gerarInimigo();
    for (let i = inimigos.length - 1; i >= 0; i--) {
        let inimigo = inimigos[i];
        let fatorVelocidade = teclas['ArrowUp'] ? 0.012 : 0.006;
        inimigo.z += (fatorVelocidade - inimigo.velocidade);

        // Calcular posição e tamanho na tela baseado na perspectiva (z)
        const horizonteY = 180;
        const y = horizonteY + (inimigo.z * (canvas.height - horizonteY));
        const larguraPistaNaAltura = 40 + (inimigo.z * 280);
        const centroPistaNaAltura = (canvas.width / 2) + (curvaAtual * (1 - inimigo.z));
        
        const larguraCarro = 8 + (inimigo.z * 26);
        const alturaCarro = 10 + (inimigo.z * 36);
        const x = centroPistaNaAltura + (inimigo.posRelativa * (larguraPistaNaAltura / 2)) - (larguraCarro / 2);

        inimigo.telaX = x;
        inimigo.telaY = y - alturaCarro;
        inimigo.telaW = larguraCarro;
        inimigo.telaH = alturaCarro;

        // Colisão
        if (inimigo.z > 0.82 && inimigo.z < 0.96) {
            if (
                jogador.x < inimigo.telaX + inimigo.telaW &&
                jogador.x + jogador.largura > inimigo.telaX &&
                jogador.y < inimigo.telaY + inimigo.telaH &&
                jogador.y + jogador.altura > inimigo.telaY
            ) {
                estadoJogo = 'GAMEOVER';
            }
        }

        // Ultrapassagem concluída
        if (inimigo.z >= 1.1) {
            inimigos.splice(i, 1);
            pontuacao += 10;
            carrosUltrapassados++;

            if (carrosUltrapassados >= metaDia) {
                dia++;
                carrosUltrapassados = 0;
                metaDia += 5;
            }
        }
    }
}

function desenharCarro(x, y, w, h, cor, isNoite, isJogador) {
    if (isNoite && !isJogador) {
        // De noite, só mostra as lanternas traseiras dos inimigos (igual ao Enduro original!)
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(x + w * 0.15, y + h * 0.6, w * 0.25, h * 0.2);
        ctx.fillRect(x + w * 0.60, y + h * 0.6, w * 0.25, h * 0.2);
        return;
    }

    // Corpo do carro
    ctx.fillStyle = cor;
    ctx.fillRect(x, y + h * 0.3, w, h * 0.5);
    // Cabine
    ctx.fillStyle = '#222';
    ctx.fillRect(x + w * 0.15, y, w * 0.7, h * 0.35);
    // Rodas
    ctx.fillStyle = '#000';
    ctx.fillRect(x - w * 0.1, y + h * 0.2, w * 0.15, h * 0.3);
    ctx.fillRect(x + w * 0.95, y + h * 0.2, w * 0.15, h * 0.3);
    ctx.fillRect(x - w * 0.1, y + h * 0.65, w * 0.15, h * 0.3);
    ctx.fillRect(x + w * 0.95, y + h * 0.65, w * 0.15, h * 0.3);
}

function desenhar() {
    const cores = obterCoresAmbiente();
    const horizonteY = 180;

    // 1. Céu
    ctx.fillStyle = cores.ceu;
    ctx.fillRect(0, 0, canvas.width, horizonteY);

    // Montanhas simples no horizonte
    ctx.fillStyle = cores.noite ? '#050514' : '#336699';
    ctx.beginPath();
    ctx.moveTo(0, horizonteY);
    ctx.lineTo(80 + curvaAtual * 0.2, 130);
    ctx.lineTo(180 + curvaAtual * 0.2, horizonteY);
    ctx.lineTo(280 + curvaAtual * 0.2, 120);
    ctx.lineTo(400, horizonteY);
    ctx.fill();

    // 2. Grama / Chão
    ctx.fillStyle = cores.grama;
    ctx.fillRect(0, horizonteY, canvas.width, canvas.height - horizonteY);

    // 3. Pista em Perspectiva
    ctx.fillStyle = cores.pista;
    ctx.beginPath();
    ctx.moveTo((canvas.width / 2) - 20 + curvaAtual, horizonteY);
    ctx.lineTo((canvas.width / 2) + 20 + curvaAtual, horizonteY);
    ctx.lineTo(canvas.width - 40, canvas.height);
    ctx.lineTo(40, canvas.height);
    ctx.closePath();
    ctx.fill();

    // Faixas da pista (efeito de movimento)
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.setLineDash([20, 20]);
    ctx.lineDashOffset = -deslocamentoPista;
    ctx.beginPath();
    ctx.moveTo((canvas.width / 2) + curvaAtual, horizonteY);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.stroke();
    ctx.setLineDash([]);

    // 4. Inimigos (ordenados do mais distante para o mais próximo)
    inimigos.sort((a, b) => a.z - b.z);
    inimigos.forEach(inimigo => {
        if (inimigo.telaY) {
            desenharCarro(inimigo.telaX, inimigo.telaY, inimigo.telaW, inimigo.telaH, inimigo.cor, cores.noite, false);
        }
    });

    // 5. Jogador
    desenharCarro(jogador.x, jogador.y, jogador.largura, jogador.altura, '#ffffff', cores.noite, true);

    // 6. Painel de Pontuação (HUD estilo Atari)
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, 40);
    ctx.fillStyle = '#ffcc00';
    ctx.font = 'bold 16px Courier New';
    ctx.fillText(`DIA: ${dia}`, 15, 25);
    ctx.fillText(`META: ${carrosUltrapassados}/${metaDia}`, 115, 25);
    ctx.fillText(`PTS: ${pontuacao}`, 280, 25);

    // Telas de Início e Game Over
    if (estadoJogo === 'INICIO') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
        ctx.fillRect(0, 40, canvas.width, canvas.height - 40);
        ctx.fillStyle = '#ffcc00';
        ctx.font = 'bold 28px Courier New';
        ctx.textAlign = 'center';
        ctx.fillText('ENDURO JS', canvas.width / 2, 220);
        ctx.fillStyle = '#ffffff';
        ctx.font = '16px Courier New';
        ctx.fillText('Pressione ENTER para jogar', canvas.width / 2, 270);
        ctx.textAlign = 'left';
    } else if (estadoJogo === 'GAMEOVER') {
        ctx.fillStyle = 'rgba(150, 0, 0, 0.8)';
        ctx.fillRect(0, 40, canvas.width, canvas.height - 40);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 30px Courier New';
        ctx.textAlign = 'center';
        ctx.fillText('BATIDA!', canvas.width / 2, 210);
        ctx.font = '18px Courier New';
        ctx.fillText(`Pontuação Final: ${pontuacao}`, canvas.width / 2, 250);
        ctx.fillText('Pressione ENTER para reiniciar', canvas.width / 2, 300);
        ctx.textAlign = 'left';
    }
}

function loopPrincipal() {
    atualizar();
    desenhar();
    requestAnimationFrame(loopPrincipal);
}

// Inicia o loop de renderização
loopPrincipal();
