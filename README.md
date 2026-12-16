# Tuya-Api: cliente da Tuya Cloud OpenAPI em Node.js

Script Node.js para controlar uma tomada inteligente Tuya pela Tuya Cloud OpenAPI: autenticação, assinatura das requisições, comandos e temporizadores. Usa só os módulos nativos `https` e `crypto`, sem SDK. Foi o protótipo da skill [alexa-smart-plug-set-timer](https://github.com/CesarOncala/alexa-smart-plug-set-timer).

> 🇺🇸 English version below.

## Funcionalidades

- `getTuyaToken()`: obtém o `access_token` da Tuya.
- `calculateTuyaSign()`: implementa a assinatura HMAC-SHA256 exigida pela Tuya (hash SHA-256 do corpo + método + caminho).
- `setRelayPowerStateAsync(deviceId, status)`: liga ou desliga a tomada (`switch_1`).
- `getT2Timers(deviceId)`: lista os agendamentos do dispositivo (API v2.0).
- `createTuyaScheduleV2(deviceId, loops, horario, status)`: cria um agendamento no fuso `America/Sao_Paulo` (API v2.0).
- `deleteAllTimersV1(deviceId)`: apaga todos os temporizadores do dispositivo (API v1.0).

Ao ser executado, o script lista os agendamentos atuais do dispositivo. As outras chamadas estão no bloco final do `index.js`, comentadas, prontas para testar.

## Tecnologias

Node.js · Tuya Cloud OpenAPI · HMAC-SHA256 (`crypto`) · `https` nativo

## Configuração

Copie `.env.example` para `.env` e preencha:

| Variável | Uso |
|---|---|
| `TUYA_CLIENT_ID` | Access ID do projeto na Tuya IoT Platform |
| `TUYA_SECRET` | Access Secret do projeto na Tuya IoT Platform |
| `TUYA_DEVICE_ID` | ID da tomada inteligente na Tuya |

O host é `openapi.tuyaus.com` (data center Western America).

## Como rodar

Requisitos: Node.js 20 ou mais novo (flag `--env-file`). Não há dependências para instalar.

```bash
cp .env.example .env   # e preencha as credenciais
node --env-file=.env index.js
```

---

## 🇺🇸 English

A dependency-free Node.js script for the Tuya Cloud OpenAPI: it gets an access token, signs requests with HMAC-SHA256, switches a smart plug on/off, and lists, creates and deletes device timers (v1.0 and v2.0 endpoints). Running it prints the device's current schedules; the other calls are ready to uncomment at the end of `index.js`. It was the prototype for the `alexa-smart-plug-set-timer` skill.

**Configuration:** `TUYA_CLIENT_ID` and `TUYA_SECRET` (copy `.env.example` to `.env`); set your device ID in `index.js`.

**Run (Node 20+):** `node --env-file=.env index.js`
