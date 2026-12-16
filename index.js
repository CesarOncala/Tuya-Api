const https = require('https');
const crypto = require('crypto');

// Credentials
const TUYA_CLIENT_ID = process.env.TUYA_CLIENT_ID;
const TUYA_SECRET = process.env.TUYA_SECRET;
const TUYA_HOST = 'openapi.tuyaus.com';

const deviceId = process.env.TUYA_DEVICE_ID;

function makeHttpRequest(options, postData = null) {
    return new Promise((resolve, reject) => {
        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => {
                try { resolve(JSON.parse(data)); }
                catch (e) { resolve(data); }
            });
        });
        req.on('error', (err) => reject(err));
        if (postData) {
            req.write(JSON.stringify(postData));
        }
        req.end();
    });
}



// Standard algorithm to sign requests
function calculateTuyaSign(method, path, body = null, accessToken = '', timestamp) {
    let contentSha256 = '';
    if (body && Object.keys(body).length > 0) {
        contentSha256 = crypto.createHash('sha256').update(JSON.stringify(body)).digest('hex');
    } else {
        contentSha256 = crypto.createHash('sha256').update('').digest('hex');
    }

    const stringToSign = [
        method.toUpperCase(),
        contentSha256,
        '',
        path
    ].join('\n');

    const signUrl = TUYA_CLIENT_ID + accessToken + timestamp + stringToSign;

    return crypto
        .createHmac('sha256', TUYA_SECRET)
        .update(signUrl)
        .digest('hex')
        .toUpperCase();
}

async function getTuyaToken() {
    const timestamp = Date.now().toString();
    const path = '/v1.0/token?grant_type=1';
    const sign = calculateTuyaSign('GET', path, null, '', timestamp);

    const options = {
        hostname: TUYA_HOST,
        path: path,
        method: 'GET',
        headers: {
            'client_id': TUYA_CLIENT_ID,
            'sign': sign,
            't': timestamp,
            'sign_method': 'HMAC-SHA256'
        }
    };

    try {
        const response = await makeHttpRequest(options);
        if (response && response.result && response.result.access_token) {
            return response.result.access_token;
        }
        console.error('Invalid Token response:', response);
        throw new Error('Failed to extract access_token');
    } catch (error) {
        console.error('Error obtaining Tuya token:', error);
        throw error;
    }
}

// 1. Função de limpeza de todos os temporizadores (Documentação v1.0)
async function deleteAllTimersV1(deviceId) {
    try {
        console.log(`\n[Limpando todos os temporizadores na v1 para o device: ${deviceId}...]`);
        const token = await getTuyaToken();
        const timestamp = Date.now().toString();

        const path = `/v1.0/devices/${deviceId}/timers`;
        const contentSha256 = crypto.createHash('sha256').update('').digest('hex');

        const stringToSign = [
            'DELETE',
            contentSha256,
            '',
            path
        ].join('\n');

        const signUrl = TUYA_CLIENT_ID + token + timestamp + stringToSign;
        const sign = crypto
            .createHmac('sha256', TUYA_SECRET)
            .update(signUrl)
            .digest('hex')
            .toUpperCase();

        const options = {
            hostname: TUYA_HOST,
            path: path,
            method: 'DELETE',
            headers: {
                'client_id': TUYA_CLIENT_ID,
                'sign': sign,
                't': timestamp,
                'sign_method': 'HMAC-SHA256',
                'access_token': token
            }
        };

        const response = await makeHttpRequest(options, null);

        if (response?.success || response === true || response === "true") {
            console.log(` -> ✅ Todos os timers foram limpos com sucesso pela v1!`);
        } else {
            console.log(' -> ❌ Falha ao limpar temporizadores na Tuya Cloud.', JSON.stringify(response));
        }
    } catch (error) {
        console.error('Error clearing timers v1:', error);
    }
}

// 2. Função createTuyaScheduleV2 (Criação de agenda via v2.0)
// 2. Função createTuyaScheduleV2 (Criação de agenda via v2.0 corrigida)
async function createTuyaScheduleV2(deviceId, loops, timeStr, targetStatus) {
    try {
        const token = await getTuyaToken();
        const timestamp = Date.now().toString();

        const path = `/v2.0/cloud/timer/device/${deviceId}`;

        const body = {
            "category": "cz",
            "loops": loops,       // Ex: "1111111" para todos os dias
            "time": timeStr,      // Corrigido de Str para timeStr
            "is_open": true,
            "isAppPush": true,
            "aliasName": "Agenda Plug",
            "timezone_id": "America/Sao_Paulo",
            "functions": [
                {
                    "code": "switch_1",
                    "value": targetStatus
                }
            ]
        };

        const sign = calculateTuyaSign('POST', path, body, token, timestamp);

        const options = {
            hostname: TUYA_HOST,
            path: path,
            method: 'POST',
            headers: {
                'client_id': TUYA_CLIENT_ID,
                'sign': sign,
                't': timestamp,
                'sign_method': 'HMAC-SHA256',
                'access_token': token,
                'Content-Type': 'application/json'
            }
        };

        console.log(`\n[Creating schedule v2 for device ${deviceId} at ${timeStr}...]`); // Corrigido de Str para timeStr
        const response = await makeHttpRequest(options, body);

        if (response?.success) {
            console.log(` -> ✅ Agenda criada com sucesso via v2 para às ${timeStr}!`); // Corrigido de Str para timeStr
        } else {
            console.log(' -> ❌ Falha ao criar agenda na Tuya Cloud.', JSON.stringify(response));
        }

        return response;
    } catch (error) {
        console.error('Error creating schedule v2:', error);
        return null;
    }
}

async function getT2Timers(deviceId) {
    try {
        const token = await getTuyaToken();
        const timestamp = Date.now().toString();
        const path = `/v2.0/cloud/timer/device/${deviceId}`;
        const sign = calculateTuyaSign('GET', path, null, token, timestamp);

        const options = {
            hostname: TUYA_HOST,
            path: path,
            method: 'GET',
            headers: {
                'client_id': TUYA_CLIENT_ID,
                'sign': sign,
                't': timestamp,
                'sign_method': 'HMAC-SHA256',
                'access_token': token
            }
        };

        const response = await makeHttpRequest(options);
        return response?.result || [];
    } catch (error) {
        console.error("Erro ao consultar timers ativos:", error);
        return [];
    }
}

 async function setRelayPowerStateAsync(deviceId, powerStatus) {
    const token = await getTuyaToken();
    const timestamp = Date.now().toString();
    const path = `/v1.0/devices/${deviceId}/commands`;

    const body = {
        "commands": [{"code": "switch_1", "value": powerStatus}]
    };

    const sign = calculateTuyaSign('POST', path, body, token, timestamp);

    const options = {
        hostname: TUYA_HOST,
        path: path,
        method: 'POST',
        headers: {
            'client_id': TUYA_CLIENT_ID,
            'sign': sign,
            't': timestamp,
            'sign_method': 'HMAC-SHA256',
            'access_token': token,
            'Content-Type': 'application/json'
        }
    };

    return await makeHttpRequest(options, body);
}

// ==========================================
// EXECUÇÃO
// ==========================================
(async () => {

    //setRelayPowerStateAsync(deviceId,false)
    // Rota v2 para inspecionar a lista de timers do dispositivo
    const activeTimers = await getT2Timers(deviceId);
    console.log("Estado atual dos agendamentos:", JSON.stringify(activeTimers, null, 2));

     //await deleteAllTimersV1(deviceId);

    // // Parâmetros: deviceId, loops ("1111111" = todos os dias), horário ("08:00"), status (true = ligar)
    //await createTuyaScheduleV2(deviceId, "0000000", "01:37", true);

})();