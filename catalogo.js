const catalogoPecas = [
    {
        categoria: "1. Estrutura Mecânica (Chassi e Tração)",
        itens: [
            { id: "chassi", nome: "Chassi Principal", desc: "Base cortada a laser (acrílico ou MDF 3mm).", obrigatorio: true, max: 1, padrao: 1 },
            { id: "chassiSuperior", nome: "2º Andar (Deck Superior)", desc: "Libera espaço para empilhar módulos extras sem bater nas placas.", obrigatorio: false, max: 1, padrao: 1 },
            { id: "motores", nome: "Motores DC com Caixa de Redução", desc: "2 motores (2WD) ou 4 motores (4WD).", obrigatorio: true, max: 4, passo: 2, padrao: 2 },
            { id: "rodas", nome: "Rodas de Borracha", desc: "Compatíveis com a quantidade de motores.", obrigatorio: true, max: 4, passo: 2, padrao: 2 },
            { id: "rodaBoba", nome: "Roda Boba (Castor Wheel)", desc: "Esfera metálica dianteira (obrigatória no modo 2 rodas).", obrigatorio: true, max: 1, padrao: 1 },
            { id: "encoders", nome: "Discos de Encoder Óptico", desc: "Discos furados nos motores.", obrigatorio: false, max: 4, padrao: 2 },
            { id: "fixadores", nome: "Kit de Fixadores", desc: "Parafusos, porcas e espaçadores metálicos.", obrigatorio: true, max: 1, padrao: 1 }
        ]
    },
    {
        categoria: "2. Eletrônica Principal (Cérebro e Potência)",
        itens: [
            { id: "arduino", nome: "Placa Arduino Uno R3", desc: "Microcontrolador principal.", obrigatorio: true, max: 1, padrao: 1, podeMudarAndar: true },
            { id: "ponteH", nome: "Driver Ponte H (L298N)", desc: "Controla os motores.", obrigatorio: true, max: 1, padrao: 1, podeMudarAndar: true },
            { id: "sensorShield", nome: "Sensor Shield V5", desc: "Multiplica pinos sobre o Arduino.", obrigatorio: false, max: 1, padrao: 1, podeMudarAndar: true },
            { id: "pca9685", nome: "Driver Servo 16 Canais (PCA9685)", desc: "Expansão PWM (exige 2º andar se o 1º estiver cheio).", obrigatorio: false, max: 1, padrao: 0, podeMudarAndar: true, extra: true },
            { id: "caboUsb", nome: "Cabo USB Tipo A/B", desc: "Transferência de código.", obrigatorio: false, max: 1, padrao: 1 }
        ]
    },
    {
        categoria: "3. Alimentação e Energia",
        itens: [
            { id: "suporteBateria", nome: "Suporte de Baterias", desc: "Case traseiro para células 18650.", obrigatorio: true, max: 2, padrao: 1, podeMudarAndar: true },
            { id: "baterias", nome: "Baterias 18650 Lítio", desc: "Células recarregáveis (mínimo 2).", obrigatorio: true, max: 4, padrao: 2 },
            { id: "chaveLiga", nome: "Chave Gangorra Liga/Desliga", desc: "Interruptor geral.", obrigatorio: true, max: 1, padrao: 1, podeMudarAndar: true },
            { id: "conectorP4", nome: "Conector P4 (Jack DC)", desc: "Entrada de energia.", obrigatorio: true, max: 1, padrao: 1 },
            { id: "stepDown", nome: "Regulador de Tensão LM2596", desc: "Estabiliza 5V (exige 2º andar se o 1º estiver cheio).", obrigatorio: false, max: 1, padrao: 0, podeMudarAndar: true, extra: true }
        ]
    },
    {
        categoria: "4. Conexões e Montagem",
        itens: [
            { id: "jumpers", nome: "Fios Jumpers", desc: "Interliga placas e sensores.", obrigatorio: true, max: 1, padrao: 1 },
            { id: "protoboard", nome: "Mini Protoboard (170 pontos)", desc: "Matriz de contatos sem solda.", obrigatorio: false, max: 2, padrao: 1, podeMudarAndar: true, extra: true },
            { id: "fitaDuplaFace", nome: "Fita Dupla Face", desc: "Fixação de suportes.", obrigatorio: false, max: 1, padrao: 1 }
        ]
    },
    {
        categoria: "5. Garra Robótica e Atuadores",
        itens: [
            { id: "garra", nome: "Garra Robótica Articulada", desc: "Aperte ESPAÇO na pista para pegar/soltar cubos!", obrigatorio: false, max: 1, padrao: 1 },
            { id: "servo", nome: "Micro Servo SG90 (Base Radar)", desc: "Gira o sensor ultrassônico frontal.", obrigatorio: false, max: 1, padrao: 1 },
            { id: "faroisLed", nome: "Faróis LED de Alto Brilho", desc: "Até 4 LEDs frontais/traseiros.", obrigatorio: false, max: 4, passo: 2, padrao: 2 },
            { id: "buzzer", nome: "Buzzer Ativo 5V (Buzina)", desc: "Aperte B na pista para buzinar.", obrigatorio: false, max: 2, padrao: 1, podeMudarAndar: true, extra: true },
            { id: "displayOled", nome: "Display OLED 0.96' I2C", desc: "Tela gráfica de telemetria.", obrigatorio: false, max: 1, padrao: 1, podeMudarAndar: true, extra: true }
        ]
    },
    {
        categoria: "6. Sensores Extras e Comunicação",
        itens: [
            { id: "ultrassonico", nome: "Sensores Ultrassônicos (HC-SR04)", desc: "1: Frontal | 2: +Ré | 3: +Lateral.", obrigatorio: false, max: 3, padrao: 1, podeMudarAndar: true },
            { id: "sensorLinha", nome: "Sensores de Linha (TCRT5000)", desc: "Até 3 sensores inferiores.", obrigatorio: false, max: 3, padrao: 2 },
            { id: "sensorObstaculoIR", nome: "Sensores IR Laterais", desc: "Até 4 sensores laterais.", obrigatorio: false, max: 4, padrao: 0, podeMudarAndar: true, extra: true },
            { id: "sensorCor", nome: "Sensor de Cor (TCS3200)", desc: "Identifica cor dos cubos.", obrigatorio: false, max: 1, padrao: 0 },
            { id: "giroscopio", nome: "Giroscópio (MPU6050)", desc: "Estabilização de direção.", obrigatorio: false, max: 1, padrao: 0, podeMudarAndar: true, extra: true },
            { id: "bluetooth", nome: "Módulo Bluetooth (HC-05)", desc: "Comunicação sem fio.", obrigatorio: false, max: 1, padrao: 1, podeMudarAndar: true, extra: true },
            { id: "wifiEsp", nome: "Módulo Wi-Fi (ESP8266)", desc: "Telemetria Wi-Fi.", obrigatorio: false, max: 1, padrao: 0, podeMudarAndar: true, extra: true },
            { id: "sensorIR", nome: "Receptor IR (VS1838B)", desc: "Controle remoto IR.", obrigatorio: false, max: 1, padrao: 0, podeMudarAndar: true, extra: true }
        ]
    }
];

const estadoPecas = {};
const andarPecas = {};

catalogoPecas.forEach(cat => {
    cat.itens.forEach(item => {
        estadoPecas[item.id] = item.padrao;
        andarPecas[item.id] = ["protoboard", "buzzer", "displayOled"].includes(item.id) ? 2 : 1;
    });
});
