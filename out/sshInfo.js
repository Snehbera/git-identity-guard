"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSshInfo = getSshInfo;
const fs = __importStar(require("fs"));
const os = __importStar(require("os"));
const path = __importStar(require("path"));
const gitInfo_1 = require("./gitInfo");
const TTL_MS = 60000;
const cache = new Map();
const expand = (p) => (p.startsWith('~') ? path.join(os.homedir(), p.slice(1)) : p);
async function resolveIdentityFile(host, user) {
    const { out } = await (0, gitInfo_1.exec)('ssh', ['-G', `${user}@${host}`]);
    const files = out
        .split(/\r?\n/)
        .filter(l => l.toLowerCase().startsWith('identityfile '))
        .map(l => expand(l.slice('identityfile '.length).trim()));
    return files.find(f => fs.existsSync(f)) ?? files[0] ?? '';
}
async function getSshInfo(host, user = 'git', force = false) {
    const key = `${user}@${host}`;
    const hit = cache.get(key);
    if (!force && hit && Date.now() - hit.at < TTL_MS)
        return hit.info;
    const identityFile = await resolveIdentityFile(host, user);
    const { out, err } = await (0, gitInfo_1.exec)('ssh', ['-T', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=5', `${user}@${host}`], undefined, 8000);
    // GitHub prints "Hi <username>! You've successfully authenticated..." to stderr (exit code 1).
    const text = `${err}\n${out}`;
    const m = text.match(/Hi ([^!\s]+)!/);
    const info = {
        identityFile,
        keyName: identityFile ? path.basename(identityFile) : '',
        githubUser: m ? m[1] : '',
        error: m ? undefined : text.split('\n').find(l => l.trim()) || 'No response'
    };
    cache.set(key, { at: Date.now(), info });
    return info;
}
//# sourceMappingURL=sshInfo.js.map