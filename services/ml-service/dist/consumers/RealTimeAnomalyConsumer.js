"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RealTimeAnomalyConsumer = void 0;
const AnomalyDetector_1 = require("../algorithms/AnomalyDetector");
class RealTimeAnomalyConsumer {
    logger;
    kafka;
    db;
    eventPublisher;
    groupId;
    consumer = null;
    detector = new AnomalyDetector_1.AnomalyDetector();
    constructor(logger, kafka, db, eventPublisher, groupId) {
        this.logger = logger;
        this.kafka = kafka;
        this.db = db;
        this.eventPublisher = eventPublisher;
        this.groupId = groupId;
    }
    async start() {
        this.consumer = this.kafka.consumer({ groupId: this.groupId });
        await this.consumer.connect();
        await this.consumer.subscribe({
            topics: ['booking.events', 'payment.events'],
            fromBeginning: false,
        });
        await this.consumer.run({
            eachMessage: async ({ topic, message }) => {
                const raw = message.value?.toString();
                if (!raw)
                    return;
                let envelope;
                try {
                    envelope = JSON.parse(raw);
                }
                catch {
                    return;
                }
                const eventType = envelope.eventType;
                const payload = envelope.payload;
                const hotelId = payload?.hotelId;
                const organizationId = envelope.organizationId || payload?.organizationId;
                if (!hotelId || !organizationId)
                    return;
                try {
                    const result = this.detector.detect({
                        hotelId,
                        organizationId,
                        eventType,
                        payload,
                    });
                    if (result.isAnomaly) {
                        this.logger.warn({ anomaly: result, hotelId }, 'Anomaly detected in stream event');
                        // Save to DB
                        await this.db.anomalyDetection.create({
                            data: {
                                organizationId,
                                hotelId,
                                anomalyType: result.anomalyType,
                                anomalyPayload: result.details,
                                riskScore: result.riskScore,
                                detectedAt: new Date(),
                            }
                        });
                        // If risk score exceeds 0.7, publish event
                        if (result.riskScore >= 0.7) {
                            await this.eventPublisher.publish('anomaly.events', {
                                eventType: 'anomaly.detected',
                                aggregateId: hotelId,
                                aggregateType: 'Anomaly',
                                organizationId,
                                payload: {
                                    hotelId,
                                    organizationId,
                                    anomalyType: result.anomalyType,
                                    riskScore: result.riskScore,
                                    explanation: result.explanation,
                                }
                            });
                        }
                    }
                }
                catch (err) {
                    this.logger.error({ err, eventType, topic }, 'Error executing real-time anomaly detection');
                }
            },
        });
        this.logger.info('Real-time anomaly consumer started in ML Service');
    }
    async stop() {
        await this.consumer?.disconnect().catch(() => { });
        this.consumer = null;
    }
}
exports.RealTimeAnomalyConsumer = RealTimeAnomalyConsumer;
//# sourceMappingURL=RealTimeAnomalyConsumer.js.map