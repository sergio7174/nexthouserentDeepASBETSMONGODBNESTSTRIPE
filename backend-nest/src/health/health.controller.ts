// src/health/health.controller.ts
import { Controller, Get, Inject } from "@nestjs/common";
import { InjectConnection } from "@nestjs/mongoose";
import { Connection } from "mongoose";

@Controller("api/health")
export class HealthController {
  constructor(
    @InjectConnection()
    @Inject("DatabaseConnection")
    private readonly connection: Connection
  ) {}

  @Get()
  check() {
    const readyState = this.connection?.readyState ?? 0;
    const isConnected = readyState === 1;

    return {
      ok: isConnected,
      db: isConnected ? "connected" : "disconnected",
      readyState,
    };
  }
}