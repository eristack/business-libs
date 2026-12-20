import express from "express";
import { createPaymentManager } from "../../src/payment-manager/core/create-payment-manager.js";
import {
  createMemoryPaymentDriver,
  createMemoryPaymentManagerStore,
} from "../../src/payment-manager/testing/index.js";
import { createPaymentManagerRouter } from "../../src/payment-manager/express/index.js";

export function createTestPaymentManagerApp(gateway = "memory") {
  const paymentManager = createPaymentManager({
    store: createMemoryPaymentManagerStore(),
    drivers: {
      [gateway]: createMemoryPaymentDriver(gateway),
    },
  });

  const app = express();
  app.use(express.json());
  app.use("/payments", createPaymentManagerRouter({ paymentManager }));

  return { app, paymentManager };
}
