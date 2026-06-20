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
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseRepository = exports.Prisma = exports.PrismaClient = void 0;
exports.createPrismaClient = createPrismaClient;
exports.getPrismaClient = getPrismaClient;
const client_1 = require("@prisma/client");
Object.defineProperty(exports, "PrismaClient", { enumerable: true, get: function () { return client_1.PrismaClient; } });
Object.defineProperty(exports, "Prisma", { enumerable: true, get: function () { return client_1.Prisma; } });
__exportStar(require("@prisma/client"), exports);
function createPrismaClient(databaseUrl) {
    const url = databaseUrl ?? process.env['DATABASE_URL'];
    const client = new client_1.PrismaClient({
        datasources: url ? { db: { url } } : undefined,
        log: process.env['NODE_ENV'] === 'development'
            ? ['query', 'warn', 'error']
            : ['warn', 'error'],
        errorFormat: process.env['NODE_ENV'] === 'development' ? 'pretty' : 'minimal',
    });
    return client;
}
function getPrismaClient(databaseUrl) {
    if (process.env['NODE_ENV'] !== 'production') {
        if (!globalThis.__prisma)
            globalThis.__prisma = createPrismaClient(databaseUrl);
        return globalThis.__prisma;
    }
    return createPrismaClient(databaseUrl);
}
// Base repository with common helpers
class BaseRepository {
    db;
    constructor(db) {
        this.db = db;
    }
    buildSkip(page, limit) {
        return (Math.max(1, page) - 1) * Math.max(1, limit);
    }
    async withTransaction(fn) {
        return this.db.$transaction(fn);
    }
}
exports.BaseRepository = BaseRepository;
